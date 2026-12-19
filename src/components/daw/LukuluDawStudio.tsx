import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Copy,
  Download,
  FolderOpen,
  Grid3x3,
  Keyboard,
  Layers,
  Music,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Save,
  Send,
  Sliders,
  Square,
  Trash2,
  Upload,
  Volume2,
  Wrench,
} from 'lucide-react';
import { collection, deleteDoc, doc, getDocs, limit, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { createDawPreset, getAllAssignments } from '../../data/curriculum';
import { audioEngine } from '../../lib/audioEngine';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../../lib/firebase';
import type {
  DawPatternPayload,
  DawProjectRecord,
  DawTrack,
  DawTrackType,
  PianoRollNote,
  PlaylistBlock,
  PracticalAssignment,
} from '../../types/academy';

const GUEST_STORAGE_KEY = 'lukulu_guest_daw_projects_v1';

interface SavedGuestProject {
  id: string;
  title: string;
  bpm: number;
  swing: number;
  payload: DawPatternPayload;
  savedAt: string;
}

type DawViewTab = 'channel-rack' | 'piano-roll' | 'playlist' | 'mixer' | 'browser';
type LearningMode = 'guided' | 'practice' | 'assessment';
type LearningLevel = 'beginner' | 'advanced';
type StudioEnv = 'demo' | 'student' | 'developer';

interface LukuluDawStudioProps {
  environment: StudioEnv;
  activeAssignment?: PracticalAssignment | null;
  initialProject?: DawProjectRecord | null;
  onExit?: () => void;
  onOpenTheoryLesson?: () => void;
  onSubmitted?: () => void;
}

const NOTE_LABELS: Record<number, string> = {
  0: 'C', 1: 'C#', 2: 'D', 3: 'D#', 4: 'E', 5: 'F',
  6: 'F#', 7: 'G', 8: 'G#', 9: 'A', 10: 'A#', 11: 'B',
};

const SCALES: Record<string, number[]> = {
  all: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  amin: [9, 11, 0, 2, 4, 5, 7],
  cmaj: [0, 2, 4, 5, 7, 9, 11],
  dmin: [2, 4, 5, 7, 9, 10, 0],
  fmin: [5, 7, 8, 10, 0, 1, 3],
  gmin: [7, 9, 10, 0, 2, 3, 5],
};

function midiLabel(midi: number): string {
  const octave = Math.floor(midi / 12) - 1;
  return `${NOTE_LABELS[midi % 12]}${octave}`;
}

export function LukuluDawStudio({
  environment,
  activeAssignment,
  initialProject,
  onExit,
  onOpenTheoryLesson,
  onSubmitted,
}: LukuluDawStudioProps) {
  const { user, profile, isInstructor } = useAuth();
  const initialPresetKey = activeAssignment?.presetKey ?? 'afrohouse_drums';
  const presetInit = useMemo(() => createDawPreset(initialPresetKey), [initialPresetKey]);

  const [env, setEnv] = useState<StudioEnv>(environment);
  const [projectId, setProjectId] = useState<string>(() => initialProject?.id || makeSafeId('proj'));
  const [projectTitle, setProjectTitle] = useState<string>(
    initialProject?.title || (activeAssignment ? activeAssignment.title.slice(0, 80) : 'Lukulu Afro House Session')
  );
  const [bpm, setBpm] = useState<number>(initialProject?.bpm ?? activeAssignment?.defaultBpm ?? presetInit.bpm);
  const [swing, setSwing] = useState<number>(initialProject?.swing ?? presetInit.swing);
  const [patternLength, setPatternLength] = useState<16 | 32>(
    initialProject?.patternPayload.patternLength ?? presetInit.payload.patternLength ?? 16
  );
  const [tracks, setTracks] = useState<DawTrack[]>(initialProject?.patternPayload.tracks ?? presetInit.payload.tracks);
  const [notes, setNotes] = useState<PianoRollNote[]>(initialProject?.patternPayload.notes ?? presetInit.payload.notes);
  const [playlist, setPlaylist] = useState<PlaylistBlock[]>(initialProject?.patternPayload.playlist ?? presetInit.payload.playlist);
  const [masterVolume, setMasterVolume] = useState<number>(initialProject?.patternPayload.masterVolume ?? presetInit.payload.masterVolume);

  const [activeTab, setActiveTab] = useState<DawViewTab>('channel-rack');
  const [selectedTrackId, setSelectedTrackId] = useState<string>('lead');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [selectedScale, setSelectedScale] = useState<string>('amin');
  const [newChannelType, setNewChannelType] = useState<DawTrackType>('snare');

  const [playScope, setPlayScope] = useState<'pattern' | 'song'>('pattern');
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [loopOn, setLoopOn] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [currentBar, setCurrentBar] = useState(0);

  // Genuine interaction trackers for Educational Mode
  const [hasPlayed, setHasPlayed] = useState(false);
  const [hasSaved, setHasSaved] = useState(false);

  const [panelOpen, setPanelOpen] = useState<boolean>(true);
  const [learningMode, setLearningMode] = useState<LearningMode>('guided');
  const [learningLevel, setLearningLevel] = useState<LearningLevel>('beginner');
  const [submissionNote, setSubmissionNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [guestProjects, setGuestProjects] = useState<SavedGuestProject[]>([]);
  const [studentProjects, setStudentProjects] = useState<DawProjectRecord[]>([]);
  const [devLogs, setDevLogs] = useState<string[]>(['Lukulu Audio Engine ready.']);

  const allAssignments = useMemo(() => getAllAssignments(), []);
  const displayedAssignment = activeAssignment ?? allAssignments[0];

  const playheadRef = useRef({ step: 0, bar: 0 });
  const stateRef = useRef({
    bpm,
    swing,
    tracks,
    notes,
    playlist,
    playScope,
    masterVolume,
    patternLength,
    metronomeOn,
    loopOn,
  });
  stateRef.current = {
    bpm,
    swing,
    tracks,
    notes,
    playlist,
    playScope,
    masterVolume,
    patternLength,
    metronomeOn,
    loopOn,
  };

  const logDev = useCallback((msg: string) => {
    setDevLogs((prev) => [`${new Date().toLocaleTimeString()} — ${msg}`, ...prev.slice(0, 14)]);
  }, []);

  const flashStatus = useCallback((msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage((cur) => (cur === msg ? null : cur)), 3400);
  }, []);

  useEffect(() => {
    audioEngine.setMasterVolume(masterVolume);
  }, [masterVolume]);

  useEffect(() => {
    audioEngine.setDelayTempo(bpm);
  }, [bpm]);

  // Real-time Web Audio lookahead scheduler
  useEffect(() => {
    if (!isPlaying) return;
    const ctx = audioEngine.ensureContext();
    let step = playheadRef.current.step;
    let bar = playheadRef.current.bar;
    let nextNoteTime = ctx.currentTime + 0.04;
    let timerId: number | undefined;
    let stoppedByNoLoop = false;

    const tick = () => {
      if (stoppedByNoLoop) return;
      const s = stateRef.current;
      const stepDuration = 60 / s.bpm / 4;

      while (nextNoteTime < ctx.currentTime + 0.12) {
        const localStep = step;
        const localBar = bar;
        const swingOffset = localStep % 2 === 1 ? (s.swing / 100) * stepDuration * 0.5 : 0;
        const hitTime = nextNoteTime + swingOffset;

        if (s.metronomeOn && localStep % 4 === 0) {
          audioEngine.triggerMetronome(localStep % 16 === 0, hitTime);
        }

        const hasSolo = s.tracks.some((t) => t.solo);
        s.tracks.forEach((track) => {
          if (track.muted || (hasSolo && !track.solo)) return;
          if (s.playScope === 'song') {
            const activeInBar = s.playlist.some(
              (b) => b.trackId === track.id && localBar >= b.barStart && localBar < b.barStart + b.barLength
            );
            if (!activeInBar) return;
          }

          const isMelodic = track.type === 'bass' || track.type === 'chord' || track.type === 'lead';
          if (isMelodic) {
            const stepNotes = s.notes.filter((n) => n.trackId === track.id && n.step === localStep);
            stepNotes.forEach((n) => {
              audioEngine.scheduleStepAt(hitTime, track, n.pitch, n.velocity, n.length * stepDuration);
            });
          } else if (track.steps[localStep]) {
            audioEngine.scheduleStepAt(hitTime, track, undefined, 0.88, stepDuration * 1.6);
          }
        });

        playheadRef.current = { step: localStep, bar: localBar };
        setCurrentStep(localStep);
        setCurrentBar(localBar);

        nextNoteTime += stepDuration;
        const nextStep = (step + 1) % (s.playScope === 'song' ? 16 : s.patternLength);
        if (nextStep === 0) {
          if (s.playScope === 'song') {
            if (bar + 1 >= 8) {
              if (!s.loopOn) {
                stoppedByNoLoop = true;
                setIsPlaying(false);
                setIsPaused(false);
                playheadRef.current = { step: 0, bar: 0 };
                return;
              }
              bar = 0;
            } else {
              bar += 1;
            }
          } else if (!s.loopOn) {
            stoppedByNoLoop = true;
            setIsPlaying(false);
            setIsPaused(false);
            playheadRef.current = { step: 0, bar: 0 };
            return;
          }
        }
        step = nextStep;
      }

      timerId = window.setTimeout(tick, 28);
    };

    tick();
    setHasPlayed(true);
    logDev(`Playback started (${stateRef.current.bpm} BPM, ${stateRef.current.playScope})`);
    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, [isPlaying, logDev]);

  const handlePlay = () => {
    audioEngine.ensureContext();
    setIsPaused(false);
    setIsPlaying(true);
  };

  const handlePause = () => {
    setIsPlaying(false);
    setIsPaused(true);
    logDev(`Paused at bar ${playheadRef.current.bar + 1}, step ${playheadRef.current.step + 1}`);
  };

  const handleStop = () => {
    setIsPlaying(false);
    setIsPaused(false);
    playheadRef.current = { step: 0, bar: 0 };
    setCurrentStep(0);
    setCurrentBar(0);
  };

  const loadGuestList = useCallback(() => {
    try {
      const raw = localStorage.getItem(GUEST_STORAGE_KEY);
      setGuestProjects(raw ? (JSON.parse(raw) as SavedGuestProject[]) : []);
    } catch {
      setGuestProjects([]);
    }
  }, []);

  const loadStudentList = useCallback(async () => {
    if (!user) return;
    try {
      const q = query(collection(db, 'dawProjects'), where('userId', '==', user.uid), limit(25));
      const snap = await getDocs(q);
      setStudentProjects(snap.docs.map((d) => d.data() as DawProjectRecord));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'dawProjects');
    }
  }, [user]);

  useEffect(() => {
    if (env === 'demo') loadGuestList();
    if (env === 'student' && user) void loadStudentList();
  }, [env, user, loadGuestList, loadStudentList]);

  const handleToggleStep = (trackId: string, stepIndex: number) => {
    setTracks((prev) =>
      prev.map((t) => {
        if (t.id !== trackId) return t;
        const padded = t.steps.length < 32 ? [...t.steps, ...Array(32 - t.steps.length).fill(false)] : [...t.steps];
        padded[stepIndex] = !padded[stepIndex];
        if (padded[stepIndex]) {
          audioEngine.triggerTrackHit(t, t.type === 'bass' ? 45 : t.type === 'chord' ? 57 : 69, 0.8);
        }
        return { ...t, steps: padded };
      })
    );
  };

  const handleUpdateTrack = (trackId: string, patch: Partial<DawTrack>) => {
    setTracks((prev) => prev.map((t) => (t.id === trackId ? { ...t, ...patch } : t)));
  };

  const handleAddChannel = (typeOverride?: DawTrackType) => {
    const type = typeOverride ?? newChannelType;
    const id = makeSafeId(type);
    const labelMap: Record<DawTrackType, string> = {
      kick: 'Kick',
      snare: 'Snare',
      clap: 'Clap',
      hat: 'Closed Hat',
      openhat: 'Open Hat',
      perc: 'Perc',
      bass: 'Bass Synth',
      chord: 'Chord Synth',
      lead: 'Lead Synth',
      sample: 'Custom Sample',
    };
    const newTrack: DawTrack = {
      id,
      name: `${labelMap[type]} ${tracks.filter((t) => t.type === type).length + 1}`,
      type,
      volume: 0.72,
      pan: 0,
      muted: false,
      solo: false,
      reverb: 0.1,
      delay: 0.05,
      cutoff: 0.85,
      eqLow: 0,
      eqMid: 0,
      eqHigh: 0,
      steps: Array(32).fill(false),
    };
    setTracks((prev) => [...prev, newTrack]);
    logDev(`Added channel: ${newTrack.name}`);
    flashStatus(`Added "${newTrack.name}" channel.`);
  };

  const handleRemoveChannel = (trackId: string) => {
    if (tracks.length <= 1) return;
    setTracks((prev) => prev.filter((t) => t.id !== trackId));
    setNotes((prev) => prev.filter((n) => n.trackId !== trackId));
    setPlaylist((prev) => prev.filter((p) => p.trackId !== trackId));
  };

  const handleUploadSample = async (trackId: string, file?: File) => {
    if (!file) return;
    try {
      const info = await audioEngine.loadCustomSample(trackId, file);
      handleUpdateTrack(trackId, { customSampleName: info.name, name: file.name.replace(/\.[^/.]+$/, '').slice(0, 22) });
      logDev(`Loaded custom sample: ${info.name} (${info.duration.toFixed(2)}s)`);
      flashStatus(`Loaded sample "${info.name}".`);
    } catch {
      flashStatus('Could not decode this audio file. Try a standard WAV or MP3.');
    }
  };

  const handleToggleNote = (pitch: number, step: number) => {
    const existingNote = notes.find(
      (n) => n.trackId === selectedTrackId && n.pitch === pitch && n.step === step
    );
    const track = tracks.find((t) => t.id === selectedTrackId);
    if (existingNote) {
      if (selectedNoteId === existingNote.id) {
        setNotes((prev) => prev.filter((n) => n.id !== existingNote.id));
        setSelectedNoteId(null);
      } else {
        setSelectedNoteId(existingNote.id);
        if (track) audioEngine.triggerTrackHit(track, pitch, existingNote.velocity, 0.35);
      }
    } else {
      const newNote: PianoRollNote = {
        id: makeSafeId('n'),
        trackId: selectedTrackId,
        pitch,
        step,
        length: selectedTrackId === 'chord' ? 4 : 2,
        velocity: 0.82,
      };
      setNotes((prev) => [...prev, newNote]);
      setSelectedNoteId(newNote.id);
      if (track) audioEngine.triggerTrackHit(track, pitch, 0.82, 0.35);
    }
  };

  const selectedNote = notes.find((n) => n.id === selectedNoteId) || null;

  const updateSelectedNote = (patch: Partial<PianoRollNote>) => {
    if (!selectedNote) return;
    setNotes((prev) => prev.map((n) => (n.id === selectedNote.id ? { ...n, ...patch } : n)));
  };

  const handlePlaylistCellClick = (trackId: string, barIdx: number) => {
    const hit = playlist.find(
      (b) => b.trackId === trackId && barIdx >= b.barStart && barIdx < b.barStart + b.barLength
    );
    if (hit) {
      setSelectedClipId(hit.id);
      return;
    }
    const track = tracks.find((t) => t.id === trackId);
    const newBlock: PlaylistBlock = {
      id: makeSafeId('pl'),
      trackId,
      barStart: barIdx,
      barLength: 1,
      label: track?.name || trackId,
    };
    setPlaylist((prev) => [...prev, newBlock]);
    setSelectedClipId(newBlock.id);
  };

  const selectedClip = playlist.find((b) => b.id === selectedClipId) || null;

  const handleModifyClip = (action: 'left' | 'right' | 'shorter' | 'longer' | 'duplicate' | 'delete') => {
    if (!selectedClip) return;
    if (action === 'delete') {
      setPlaylist((prev) => prev.filter((b) => b.id !== selectedClip.id));
      setSelectedClipId(null);
      return;
    }
    if (action === 'duplicate') {
      const nextStart = Math.min(7, selectedClip.barStart + selectedClip.barLength);
      const copy: PlaylistBlock = {
        ...selectedClip,
        id: makeSafeId('pl'),
        barStart: nextStart,
        barLength: Math.min(selectedClip.barLength, 8 - nextStart),
      };
      setPlaylist((prev) => [...prev, copy]);
      setSelectedClipId(copy.id);
      return;
    }
    setPlaylist((prev) =>
      prev.map((b) => {
        if (b.id !== selectedClip.id) return b;
        if (action === 'left') return { ...b, barStart: Math.max(0, b.barStart - 1) };
        if (action === 'right') return { ...b, barStart: Math.min(8 - b.barLength, b.barStart + 1) };
        if (action === 'shorter') return { ...b, barLength: Math.max(1, b.barLength - 1) };
        return { ...b, barLength: Math.min(8 - b.barStart, b.barLength + 1) };
      })
    );
  };

  const handleLoadPreset = (key: 'afrohouse_drums' | 'midi_melody' | 'full_arrangement' | 'blank') => {
    const preset = createDawPreset(key);
    setBpm(preset.bpm);
    setSwing(preset.swing);
    setTracks(preset.payload.tracks);
    setNotes(preset.payload.notes);
    setPlaylist(preset.payload.playlist);
    setMasterVolume(preset.payload.masterVolume);
    setPatternLength(preset.payload.patternLength ?? 16);
    logDev(`Loaded preset: ${key}`);
    flashStatus(`Loaded "${key.replace('_', ' ')}" preset.`);
  };

  const buildPayload = (): DawPatternPayload => ({
    tracks,
    notes,
    playlist,
    masterVolume,
    patternLength,
  });

  const handleSaveProject = async () => {
    setSaving(true);
    const cleanTitle = projectTitle.trim().slice(0, 120) || 'Untitled Project';
    const payload = buildPayload();

    if (env === 'demo' || !user) {
      try {
        const listRaw = localStorage.getItem(GUEST_STORAGE_KEY);
        const list: SavedGuestProject[] = listRaw ? JSON.parse(listRaw) : [];
        const item: SavedGuestProject = {
          id: projectId,
          title: cleanTitle,
          bpm,
          swing,
          payload,
          savedAt: new Date().toISOString(),
        };
        const updated = [item, ...list.filter((x) => x.id !== projectId)].slice(0, 12);
        localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(updated));
        setGuestProjects(updated);
        setHasSaved(true);
        logDev(`Saved demo locally: ${cleanTitle}`);
        flashStatus('Saved locally in Guest Demo Mode.');
      } catch {
        flashStatus('Unable to save demo project in browser storage.');
      } finally {
        setSaving(false);
      }
      return;
    }

    try {
      const existingSnap = await getDocs(
        query(collection(db, 'dawProjects'), where('userId', '==', user.uid), limit(50))
      );
      const existsAlready = existingSnap.docs.some((d) => d.id === projectId);
      const record: Record<string, unknown> = {
        id: projectId,
        userId: user.uid,
        assignmentId: activeAssignment?.id || '',
        title: cleanTitle,
        bpm: Math.round(bpm),
        swing: Math.round(swing),
        patternPayload: payload,
        updatedAt: serverTimestamp(),
      };
      if (!existsAlready) record.createdAt = serverTimestamp();

      await setDoc(doc(db, 'dawProjects', projectId), record, { merge: existsAlready });
      await loadStudentList();
      setHasSaved(true);
      logDev(`Saved to cloud account: ${projectId}`);
      flashStatus('Project saved to your student account.');
    } catch (err) {
      flashStatus('Could not save project right now.');
      handleFirestoreError(err, OperationType.WRITE, `dawProjects/${projectId}`);
    } finally {
      setSaving(false);
    }
  };

  const handleLoadProject = (proj: { id: string; title: string; bpm: number; swing: number; payload: DawPatternPayload }) => {
    handleStop();
    setProjectId(proj.id);
    setProjectTitle(proj.title);
    setBpm(proj.bpm);
    setSwing(proj.swing);
    setTracks(proj.payload.tracks);
    setNotes(proj.payload.notes);
    setPlaylist(proj.payload.playlist);
    setMasterVolume(proj.payload.masterVolume ?? 0.82);
    setPatternLength(proj.payload.patternLength ?? 16);
    setShowLoadModal(false);
    flashStatus(`Opened "${proj.title}".`);
  };

  const handleDeleteGuest = (id: string) => {
    const next = guestProjects.filter((p) => p.id !== id);
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(next));
    setGuestProjects(next);
  };

  const handleDeleteStudent = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'dawProjects', id));
      setStudentProjects((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `dawProjects/${id}`);
    }
  };

  const handleExportWav = async () => {
    setExporting(true);
    try {
      const blob = await audioEngine.renderToWav(buildPayload(), bpm, swing, playScope);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${projectTitle.replace(/[^a-zA-Z0-9_-]/g, '_') || 'lukulu_mix'}_${playScope}.wav`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      logDev(`Exported ${playScope} WAV (${(blob.size / 1024).toFixed(0)} KB)`);
      flashStatus(`Exported stereo WAV (${playScope === 'song' ? '8-bar song' : `${patternLength}-step pattern`}).`);
    } catch (err) {
      logDev(`Export error: ${err instanceof Error ? err.message : String(err)}`);
      flashStatus('Unable to export audio in this browser.');
    } finally {
      setExporting(false);
    }
  };

  const handleSubmitAssignment = async () => {
    if (!user || !displayedAssignment) {
      flashStatus('Sign in to your student account to submit practical assignments.');
      return;
    }
    setSubmitting(true);
    const subId = makeSafeId('sub');
    try {
      await handleSaveProject();
      await setDoc(doc(db, 'submissions', subId), {
        id: subId,
        userId: user.uid,
        studentName: (profile?.displayName || user.displayName || 'Student').slice(0, 120),
        assignmentId: displayedAssignment.id,
        assignmentTitle: displayedAssignment.title,
        courseId: displayedAssignment.courseId,
        projectId,
        projectTitle: projectTitle.trim().slice(0, 120) || 'Untitled Project',
        notes: submissionNote.trim().slice(0, 2000),
        status: 'submitted',
        feedback: '',
        reviewedBy: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'activityLogs', makeSafeId('log')), {
        userId: user.uid,
        type: 'assignment_submitted',
        title: `Submitted practical: ${displayedAssignment.title}`,
        detail: `Project: ${projectTitle}`,
        createdAt: serverTimestamp(),
      });
      setSubmissionNote('');
      flashStatus('Assignment submitted for instructor review.');
      onSubmitted?.();
    } catch (err) {
      flashStatus('Unable to submit assignment right now.');
      handleFirestoreError(err, OperationType.CREATE, `submissions/${subId}`);
    } finally {
      setSubmitting(false);
    }
  };

  // REAL live state checks for Educational Mode (M02 Afro House beat)
  const eduChecks = useMemo(() => {
    const kickTracks = tracks.filter((t) => t.type === 'kick');
    const hasFourOnFloor = kickTracks.some(
      (t) => t.steps[0] && t.steps[4] && t.steps[8] && t.steps[12]
    );
    const hasBackbeat = tracks
      .filter((t) => t.type === 'clap' || t.type === 'snare')
      .some((t) => t.steps[4] || t.steps[12]);
    const hasHats = tracks
      .filter((t) => t.type === 'hat' || t.type === 'openhat')
      .some((t) => t.steps.slice(0, patternLength).filter(Boolean).length >= 2);
    const hasPerc = tracks
      .filter((t) => t.type === 'perc')
      .some((t) => t.steps.slice(0, patternLength).some(Boolean));
    const coversEightBars = playlist.some((b) => b.barStart + b.barLength >= 8);

    return [
      { id: 'bpm', label: 'Tempo between 118 and 124 BPM', done: bpm >= 118 && bpm <= 124 },
      { id: 'kick', label: 'Kick programmed on beats 1–4 (steps 1, 5, 9, 13)', done: hasFourOnFloor },
      { id: 'clap', label: 'Clap or snare added on beat 2 or 4', done: hasBackbeat },
      { id: 'hats', label: 'Hi-hat pattern active (2+ hits)', done: hasHats },
      { id: 'perc', label: 'Syncopated percussion layer added', done: hasPerc },
      { id: 'arr', label: 'Playlist arrangement spans 8 bars', done: coversEightBars },
      { id: 'play', label: 'Auditioned pattern with transport Play', done: hasPlayed },
      { id: 'save', label: 'Project saved', done: hasSaved },
    ];
  }, [tracks, playlist, bpm, patternLength, hasPlayed, hasSaved]);

  const completedChecksCount = eduChecks.filter((c) => c.done).length;

  const pianoRange = useMemo(() => {
    if (selectedTrackId === 'bass') return Array.from({ length: 13 }, (_, i) => 55 - i);
    if (selectedTrackId === 'chord') return Array.from({ length: 13 }, (_, i) => 67 - i);
    return Array.from({ length: 13 }, (_, i) => 79 - i);
  }, [selectedTrackId]);

  const melodicTracks = tracks.filter((t) => t.type === 'bass' || t.type === 'chord' || t.type === 'lead');

  const shortcutHandlersRef = useRef({
    togglePlay: () => {
      if (isPlaying) handleStop();
      else handlePlay();
    },
    save: () => void handleSaveProject(),
    exportWav: () => void handleExportWav(),
  });
  shortcutHandlersRef.current = {
    togglePlay: () => {
      if (isPlaying) handleStop();
      else handlePlay();
    },
    save: () => void handleSaveProject(),
    exportWav: () => void handleExportWav(),
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const mod = e.metaKey || e.ctrlKey;

      if (e.code === 'Space' && !mod) {
        e.preventDefault();
        shortcutHandlersRef.current.togglePlay();
      } else if (e.key === 'F5') {
        e.preventDefault();
        setActiveTab('playlist');
      } else if (e.key === 'F6') {
        e.preventDefault();
        setActiveTab('channel-rack');
      } else if (e.key === 'F7') {
        e.preventDefault();
        setActiveTab('piano-roll');
      } else if (e.key === 'F8') {
        e.preventDefault();
        setActiveTab('browser');
      } else if (e.key === 'F9') {
        e.preventDefault();
        setActiveTab('mixer');
      } else if ((e.key === 'l' || e.key === 'L') && !mod && !e.shiftKey) {
        setPlayScope((s) => (s === 'pattern' ? 'song' : 'pattern'));
      } else if (mod && (e.key === 'm' || e.key === 'M')) {
        e.preventDefault();
        setMetronomeOn((v) => !v);
      } else if (mod && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        shortcutHandlersRef.current.save();
      } else if (mod && (e.key === 'r' || e.key === 'R')) {
        e.preventDefault();
        shortcutHandlersRef.current.exportWav();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="daw-scope bg-[#101012] text-[#F4F4F5] min-h-screen flex flex-col">
      {/* Main DAW Toolbar */}
      <div className="bg-[#17171A] border-b border-[#2C2C33] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {onExit && (
            <button
              onClick={() => {
                handleStop();
                onExit();
              }}
              className="text-xs font-medium text-[#B0B0BA] hover:text-white px-2.5 py-1.5 rounded-md border border-[#2C2C33] hover:border-[#45454F] cursor-pointer whitespace-nowrap"
            >
              Exit Studio
            </button>
          )}
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-display text-sm font-semibold text-[#C9964B] whitespace-nowrap">
              Lukulu DAW
            </span>
            <span className="text-[#3C3C45]" aria-hidden="true">·</span>
            <input
              type="text"
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              maxLength={120}
              aria-label="Project title"
              className="bg-transparent text-sm font-medium text-white border-b border-transparent hover:border-[#3C3C45] focus:border-[#C9964B] outline-none w-40 sm:w-52 truncate"
            />
          </div>
        </div>

        {/* Transport Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center bg-[#101012] border border-[#2C2C33] rounded-lg p-0.5">
            <button
              onClick={handleStop}
              className="p-2 text-[#B0B0BA] hover:text-white cursor-pointer"
              title="Stop & rewind"
              aria-label="Stop and rewind"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>
            <button
              onClick={isPlaying ? handlePause : handlePlay}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                isPlaying ? 'bg-[#C9964B] text-[#101012]' : 'text-white hover:bg-[#1F1F24]'
              }`}
              aria-label={isPlaying ? 'Pause playback' : 'Play'}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              {isPlaying ? 'Pause' : isPaused ? 'Resume' : 'Play'}
            </button>
            <button
              onClick={() => {
                playheadRef.current = { step: 0, bar: 0 };
                setCurrentStep(0);
                setCurrentBar(0);
              }}
              className="p-2 text-[#B0B0BA] hover:text-white cursor-pointer"
              title="Jump to Bar 1"
              aria-label="Reset playhead"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            onClick={() => setMetronomeOn((v) => !v)}
            className={`px-2.5 py-1.5 text-xs rounded-lg border cursor-pointer ${
              metronomeOn
                ? 'bg-[#2A2216] border-[#C9964B] text-[#C9964B]'
                : 'bg-[#101012] border-[#2C2C33] text-[#A1A1AA] hover:text-white'
            }`}
            title="Toggle metronome click"
          >
            Click
          </button>

          <button
            onClick={() => setLoopOn((v) => !v)}
            className={`p-1.5 rounded-lg border cursor-pointer ${
              loopOn
                ? 'bg-[#2A2216] border-[#C9964B] text-[#C9964B]'
                : 'bg-[#101012] border-[#2C2C33] text-[#A1A1AA]'
            }`}
            title={loopOn ? 'Loop enabled' : 'Loop disabled'}
            aria-label="Toggle loop"
          >
            <Repeat className="w-3.5 h-3.5" />
          </button>

          <div className="inline-flex items-center gap-1 bg-[#101012] border border-[#2C2C33] rounded-lg p-0.5 text-xs">
            <button
              onClick={() => setPlayScope('pattern')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${playScope === 'pattern' ? 'bg-[#1F1F24] text-[#C9964B]' : 'text-[#A1A1AA]'}`}
            >
              Pat
            </button>
            <button
              onClick={() => setPlayScope('song')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${playScope === 'song' ? 'bg-[#1F1F24] text-[#C9964B]' : 'text-[#A1A1AA]'}`}
            >
              Song
            </button>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 bg-[#101012] border border-[#2C2C33] rounded-lg">
            <span className="text-[11px] text-[#7A7A85]">BPM</span>
            <input
              type="range"
              min={70}
              max={160}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="studio-slider w-16"
              aria-label="Tempo BPM"
            />
            <span className="font-mono text-xs text-white tabular-nums w-7 text-right">{bpm}</span>
          </div>

          <div className="hidden xl:flex items-center px-3 py-1.5 bg-[#101012] border border-[#2C2C33] rounded-lg font-mono text-xs text-[#A1A1AA] tabular-nums">
            <span>4/4</span>
            <span className="mx-2 text-[#3C3C45]">·</span>
            <span>B{currentBar + 1}:S{String(currentStep + 1).padStart(2, '0')}</span>
          </div>
        </div>

        {/* Save / Load / Export */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowLoadModal(true)}
            className="px-3 py-1.5 text-xs font-medium text-[#E4E4E7] bg-[#1F1F24] border border-[#2C2C33] rounded-lg hover:border-[#45454F] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            Load
          </button>
          <button
            onClick={() => void handleSaveProject()}
            disabled={saving}
            className="px-3 py-1.5 text-xs font-semibold text-[#101012] bg-[#C9964B] rounded-lg hover:bg-[#DEAB62] disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button
            onClick={() => void handleExportWav()}
            disabled={exporting}
            className="hidden sm:inline-flex px-3 py-1.5 text-xs font-medium text-white bg-[#1F1F24] border border-[#2C2C33] rounded-lg hover:border-[#C9964B]/60 items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {exporting ? 'Rendering...' : 'WAV'}
          </button>
          <button
            onClick={() => setPanelOpen((v) => !v)}
            className="p-1.5 text-[#A1A1AA] hover:text-white border border-[#2C2C33] rounded-lg cursor-pointer"
            aria-label="Toggle Educational Mode panel"
          >
            {panelOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Sub-navigation bar */}
      <div className="bg-[#131316] border-b border-[#2C2C33] px-4 py-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: 'channel-rack', label: 'Channel Rack', keyHint: 'F6', icon: Grid3x3 },
            { id: 'piano-roll', label: 'Piano Roll', keyHint: 'F7', icon: Music },
            { id: 'playlist', label: 'Playlist', keyHint: 'F5', icon: Layers },
            { id: 'mixer', label: 'Mixer & EQ', keyHint: 'F9', icon: Sliders },
            { id: 'browser', label: 'Sample Browser', keyHint: 'F8', icon: BookOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as DawViewTab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  activeTab === tab.id ? 'bg-[#1F1F24] text-[#C9964B]' : 'text-[#A1A1AA] hover:text-white'
                }`}
                title={`${tab.label} (${tab.keyHint})`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                <span className="hidden xl:inline font-mono text-[10px] text-[#7A7A85]">{tab.keyHint}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-xs">
          {statusMessage && <span className="text-[#C9964B]">{statusMessage}</span>}
          <button
            onClick={() => setShowShortcutsModal(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#2C2C33] rounded-md text-[#A1A1AA] hover:text-[#C9964B] hover:border-[#C9964B]/50 cursor-pointer"
            title="FL Studio Shortcuts & 10-Step Workflow"
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Shortcuts &amp; Workflow</span>
          </button>
          <span className="text-[#7A7A85]">
            {env === 'demo' && 'Guest Demo · Local'}
            {env === 'student' && 'Student Account · Cloud'}
            {env === 'developer' && 'Developer Diagnostics'}
          </span>
          {isInstructor && (
            <button
              onClick={() => setEnv((e) => (e === 'developer' ? environment : 'developer'))}
              className="inline-flex items-center gap-1 text-[#A1A1AA] hover:text-[#C9964B] cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5" />
              {env === 'developer' ? 'Close Dev' : 'Dev'}
            </button>
          )}
        </div>
      </div>

      {/* Main Mobile Advisory */}
      <div className="md:hidden px-4 py-2 bg-[#1D1914] border-b border-[#3A3022] text-[11px] text-[#E3C08D]">
        Tip: Full Channel Rack, Piano Roll, and Playlist editing work best on a laptop, desktop, or wide tablet. Swipe horizontally inside grids on mobile.
      </div>

      {/* Workspace + Docked Educational Panel */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <div className="flex-1 p-4 lg:p-6 overflow-x-auto min-w-0">
          {/* CHANNEL RACK */}
          {activeTab === 'channel-rack' && (
            <div className="space-y-3 min-w-[760px]">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                <div className="flex items-center gap-3">
                  <h2 className="font-display text-base font-semibold">Channel Rack &amp; Step Sequencer</h2>
                  <div className="inline-flex bg-[#17171A] border border-[#2C2C33] rounded-md p-0.5 text-[11px]">
                    <button
                      onClick={() => setPatternLength(16)}
                      className={`px-2 py-0.5 rounded cursor-pointer ${patternLength === 16 ? 'bg-[#C9964B] text-[#101012] font-semibold' : 'text-[#A1A1AA]'}`}
                    >
                      16 Steps
                    </button>
                    <button
                      onClick={() => setPatternLength(32)}
                      className={`px-2 py-0.5 rounded cursor-pointer ${patternLength === 32 ? 'bg-[#C9964B] text-[#101012] font-semibold' : 'text-[#A1A1AA]'}`}
                    >
                      32 Steps
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#A1A1AA]">
                    <span>Swing</span>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      value={swing}
                      onChange={(e) => setSwing(Number(e.target.value))}
                      className="studio-slider w-14"
                    />
                    <span className="font-mono tabular-nums w-8">{swing}%</span>
                  </div>
                  <select
                    value={newChannelType}
                    onChange={(e) => setNewChannelType(e.target.value as DawTrackType)}
                    className="px-2 py-1 bg-[#17171A] border border-[#2C2C33] rounded text-xs text-white"
                  >
                    <option value="kick">Kick</option>
                    <option value="snare">Snare</option>
                    <option value="clap">Clap</option>
                    <option value="hat">Closed Hat</option>
                    <option value="openhat">Open Hat</option>
                    <option value="perc">Percussion</option>
                    <option value="bass">Bass Synth</option>
                    <option value="chord">Chord Synth</option>
                    <option value="lead">Lead Synth</option>
                    <option value="sample">Custom Sample</option>
                  </select>
                  <button
                    onClick={() => handleAddChannel()}
                    className="px-2.5 py-1 bg-[#C9964B] text-[#101012] rounded text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
              </div>

              <div className="bg-[#151518] border border-[#2C2C33] rounded-xl p-4 space-y-2.5 overflow-x-auto">
                {tracks.map((track) => {
                  const isMelodic = track.type === 'bass' || track.type === 'chord' || track.type === 'lead';
                  return (
                    <div key={track.id} className="flex items-center gap-3">
                      <div className="w-56 shrink-0 flex items-center gap-1.5">
                        <button
                          onClick={() => handleUpdateTrack(track.id, { muted: !track.muted })}
                          className={`w-6 h-6 text-[10px] font-mono rounded border cursor-pointer ${
                            track.muted ? 'bg-[#331B1B] border-red-500/60 text-red-400' : 'bg-[#1F1F24] border-[#2C2C33] text-[#A1A1AA]'
                          }`}
                          title="Mute"
                        >
                          M
                        </button>
                        <button
                          onClick={() => handleUpdateTrack(track.id, { solo: !track.solo })}
                          className={`w-6 h-6 text-[10px] font-mono rounded border cursor-pointer ${
                            track.solo ? 'bg-[#2A2216] border-[#C9964B] text-[#C9964B]' : 'bg-[#1F1F24] border-[#2C2C33] text-[#A1A1AA]'
                          }`}
                          title="Solo"
                        >
                          S
                        </button>
                        <button
                          onClick={() => {
                            audioEngine.triggerTrackHit(track, track.type === 'bass' ? 45 : track.type === 'chord' ? 57 : 69, 0.85);
                            if (isMelodic) {
                              setSelectedTrackId(track.id);
                              setActiveTab('piano-roll');
                            }
                          }}
                          className="flex-1 text-left px-2.5 py-1.5 bg-[#1F1F24] border border-[#2C2C33] hover:border-[#C9964B]/60 rounded-md text-xs font-medium truncate cursor-pointer"
                          title={isMelodic ? 'Audition & edit in Piano Roll' : 'Audition channel'}
                        >
                          {track.name}
                          {track.customSampleName ? ' *' : ''}
                        </button>
                        <label className="p-1.5 text-[#7A7A85] hover:text-[#C9964B] cursor-pointer" title="Load custom WAV/MP3 sample">
                          <Upload className="w-3.5 h-3.5" />
                          <input
                            type="file"
                            accept="audio/*"
                            className="hidden"
                            onChange={(e) => void handleUploadSample(track.id, e.target.files?.[0])}
                          />
                        </label>
                        {tracks.length > 1 && (
                          <button
                            onClick={() => handleRemoveChannel(track.id)}
                            className="p-1 text-[#5A5A65] hover:text-red-400 cursor-pointer"
                            title="Delete channel"
                            aria-label={`Remove ${track.name}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      <div className={`flex-1 grid gap-1 ${patternLength === 32 ? 'min-w-[920px] grid-cols-16 sm:grid-cols-32' : 'grid-cols-16'}`}>
                        {Array.from({ length: patternLength }, (_, idx) => {
                          const active = Boolean(track.steps[idx]);
                          const isBeatStart = idx % 4 === 0;
                          const isCurrent = isPlaying && currentStep === idx;
                          return (
                            <button
                              key={idx}
                              onClick={() => handleToggleStep(track.id, idx)}
                              aria-label={`${track.name} step ${idx + 1}`}
                              className={`h-8 rounded border transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#C9964B] border-[#DEAB62]'
                                  : isBeatStart
                                  ? 'bg-[#222229] border-[#383842] hover:border-[#C9964B]/60'
                                  : 'bg-[#17171B] border-[#26262C] hover:border-[#C9964B]/40'
                              } ${isCurrent ? 'ring-2 ring-white' : ''}`}
                            />
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* PIANO ROLL */}
          {activeTab === 'piano-roll' && (
            <div className="space-y-4 min-w-[760px]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-base font-semibold mr-2">Piano Roll</h2>
                  {melodicTracks.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => {
                        setSelectedTrackId(t.id);
                        setSelectedNoteId(null);
                      }}
                      className={`px-3 py-1 text-xs font-medium rounded-md border cursor-pointer ${
                        selectedTrackId === t.id
                          ? 'bg-[#2A2216] border-[#C9964B] text-[#C9964B]'
                          : 'bg-[#17171A] border-[#2C2C33] text-[#A1A1AA]'
                      }`}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <label className="text-[#7A7A85]">Scale:</label>
                  <select
                    value={selectedScale}
                    onChange={(e) => setSelectedScale(e.target.value)}
                    className="px-2 py-1 bg-[#17171A] border border-[#2C2C33] rounded text-xs"
                  >
                    <option value="all">Chromatic (All)</option>
                    <option value="amin">A Minor</option>
                    <option value="cmaj">C Major</option>
                    <option value="dmin">D Minor</option>
                    <option value="fmin">F Minor</option>
                    <option value="gmin">G Minor</option>
                  </select>
                  <div className="hidden md:flex items-center gap-1">
                    <span className="text-[#7A7A85] mr-0.5">Stamp:</span>
                    {[
                      { label: 'Maj', intervals: [0, 4, 7] },
                      { label: 'Min', intervals: [0, 3, 7] },
                      { label: 'm7', intervals: [0, 3, 7, 10] },
                    ].map((chord) => (
                      <button
                        key={chord.label}
                        onClick={() => {
                          const root = selectedNote ? selectedNote.pitch : 57; // A3 default
                          const stepPos = selectedNote ? selectedNote.step : 0;
                          const stamped: PianoRollNote[] = chord.intervals.map((semis) => ({
                            id: makeSafeId('note'),
                            trackId: selectedTrackId,
                            pitch: Math.min(76, root + semis),
                            step: stepPos,
                            length: 4,
                            velocity: 0.78,
                          }));
                          setNotes((prev) => [
                            ...prev.filter(
                              (n) => !(n.trackId === selectedTrackId && n.step === stepPos && chord.intervals.some((s) => Math.min(76, root + s) === n.pitch))
                            ),
                            ...stamped,
                          ]);
                          flashStatus(`Stamped ${midiLabel(root)} ${chord.label} chord on Step ${stepPos + 1}.`);
                        }}
                        className="px-2 py-1 text-[#E4E4E7] bg-[#1F1F24] hover:text-[#C9964B] border border-[#2C2C33] rounded cursor-pointer"
                        title={`Stamp ${chord.label} chord at selected note or A3 Step 1`}
                      >
                        +{chord.label}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => {
                      setNotes((prev) => prev.filter((n) => n.trackId !== selectedTrackId));
                      setSelectedNoteId(null);
                    }}
                    className="px-2.5 py-1 text-[#A1A1AA] hover:text-red-400 border border-[#2C2C33] rounded cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {/* Selected Note Editor Bar */}
              {selectedNote && (
                <div className="bg-[#17171A] border border-[#C9964B]/50 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs">
                  <span className="font-mono text-[#C9964B]">
                    Note {midiLabel(selectedNote.pitch)} · Step {selectedNote.step + 1} · Len {selectedNote.length}
                  </span>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => updateSelectedNote({ step: Math.max(0, selectedNote.step - 1) })}
                        className="p-1 bg-[#1F1F24] border border-[#2C2C33] rounded cursor-pointer"
                        title="Move left"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => updateSelectedNote({ step: Math.min(15, selectedNote.step + 1) })}
                        className="p-1 bg-[#1F1F24] border border-[#2C2C33] rounded cursor-pointer"
                        title="Move right"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <label className="flex items-center gap-1.5">
                      <span className="text-[#7A7A85]">Len</span>
                      <input
                        type="range"
                        min={1}
                        max={8}
                        value={selectedNote.length}
                        onChange={(e) => updateSelectedNote({ length: Number(e.target.value) })}
                        className="studio-slider w-16"
                      />
                    </label>
                    <label className="flex items-center gap-1.5">
                      <span className="text-[#7A7A85]">Vel</span>
                      <input
                        type="range"
                        min={20}
                        max={100}
                        value={Math.round(selectedNote.velocity * 100)}
                        onChange={(e) => updateSelectedNote({ velocity: Number(e.target.value) / 100 })}
                        className="studio-slider w-16"
                      />
                      <span className="font-mono tabular-nums">{Math.round(selectedNote.velocity * 100)}%</span>
                    </label>
                    <button
                      onClick={() => {
                        setNotes((prev) => prev.filter((n) => n.id !== selectedNote.id));
                        setSelectedNoteId(null);
                      }}
                      className="text-red-400 hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-[#151518] border border-[#2C2C33] rounded-xl overflow-hidden">
                {pianoRange.map((midi) => {
                  const label = midiLabel(midi);
                  const isBlackKey = label.includes('#');
                  const inScale = SCALES[selectedScale]?.includes(midi % 12) ?? true;
                  return (
                    <div key={midi} className="flex border-b border-[#202026] last:border-b-0">
                      <button
                        onClick={() => {
                          const t = tracks.find((tr) => tr.id === selectedTrackId);
                          if (t) audioEngine.triggerTrackHit(t, midi, 0.85, 0.4);
                        }}
                        className={`w-16 shrink-0 px-2.5 py-2 text-left font-mono text-[11px] border-r border-[#2C2C33] cursor-pointer ${
                          isBlackKey
                            ? 'bg-[#0E0E10] text-[#7A7A85]'
                            : inScale
                            ? 'bg-[#1D1B17] text-[#E6C591]'
                            : 'bg-[#17171A] text-[#A1A1AA]'
                        }`}
                      >
                        {label}
                      </button>
                      <div className="flex-1 grid grid-cols-16">
                        {Array.from({ length: 16 }, (_, stepIdx) => {
                          const noteHere = notes.find(
                            (n) => n.trackId === selectedTrackId && n.pitch === midi && n.step === stepIdx
                          );
                          const isCurrent = isPlaying && currentStep === stepIdx;
                          return (
                            <button
                              key={stepIdx}
                              onClick={() => handleToggleNote(midi, stepIdx)}
                              aria-label={`${label} step ${stepIdx + 1}`}
                              className={`h-8 border-r border-[#1F1F25] last:border-r-0 transition-colors cursor-pointer ${
                                noteHere
                                  ? noteHere.id === selectedNoteId
                                    ? 'bg-[#E5B869] ring-1 ring-inset ring-white'
                                    : 'bg-[#C9964B] hover:bg-[#DEAB62]'
                                  : inScale
                                  ? stepIdx % 4 === 0
                                    ? 'bg-[#1E1C18] hover:bg-[#2A2620]'
                                    : 'bg-[#181715] hover:bg-[#25221D]'
                                  : 'bg-[#111114] hover:bg-[#1B1B20]'
                              } ${isCurrent ? 'ring-1 ring-inset ring-white/80' : ''}`}
                            />
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* PLAYLIST / ARRANGEMENT */}
          {activeTab === 'playlist' && (
            <div className="space-y-4 min-w-[700px]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold">Playlist &amp; 8-Bar Arrangement</h2>
                  <p className="text-xs text-[#7A7A85]">Click bars to place or select clips, click bar headers to jump playhead, then use Song playback.</p>
                </div>
                <button
                  onClick={() => setPlayScope('song')}
                  className="px-3 py-1.5 text-xs font-medium text-[#C9964B] border border-[#C9964B]/50 rounded-md cursor-pointer"
                >
                  Switch to Song Playback
                </button>
              </div>

              {selectedClip && (
                <div className="bg-[#17171A] border border-[#C9964B]/50 rounded-lg px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="font-mono text-[#C9964B]">
                    Clip: {selectedClip.label} · Bars {selectedClip.barStart + 1}–{selectedClip.barStart + selectedClip.barLength}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button onClick={() => handleModifyClip('left')} className="px-2 py-1 bg-[#1F1F24] border border-[#2C2C33] rounded cursor-pointer">Move ←</button>
                    <button onClick={() => handleModifyClip('right')} className="px-2 py-1 bg-[#1F1F24] border border-[#2C2C33] rounded cursor-pointer">Move →</button>
                    <button onClick={() => handleModifyClip('shorter')} className="px-2 py-1 bg-[#1F1F24] border border-[#2C2C33] rounded cursor-pointer">- Length</button>
                    <button onClick={() => handleModifyClip('longer')} className="px-2 py-1 bg-[#1F1F24] border border-[#2C2C33] rounded cursor-pointer">+ Length</button>
                    <button onClick={() => handleModifyClip('duplicate')} className="px-2 py-1 bg-[#1F1F24] border border-[#2C2C33] rounded inline-flex items-center gap-1 cursor-pointer">
                      <Copy className="w-3 h-3" /> Dup
                    </button>
                    <button onClick={() => handleModifyClip('delete')} className="px-2 py-1 text-red-400 border border-[#2C2C33] rounded cursor-pointer">Delete</button>
                  </div>
                </div>
              )}

              <div className="bg-[#151518] border border-[#2C2C33] rounded-xl p-4">
                <div className="flex items-center mb-2 pl-40">
                  <div className="flex-1 grid grid-cols-8 gap-1.5">
                    {Array.from({ length: 8 }, (_, b) => (
                      <button
                        key={b}
                        onClick={() => {
                          playheadRef.current = { step: 0, bar: b };
                          setCurrentBar(b);
                          setCurrentStep(0);
                        }}
                        className={`text-center font-mono text-[11px] py-1 rounded cursor-pointer ${
                          currentBar === b ? 'bg-[#C9964B] text-[#101012] font-semibold' : 'text-[#7A7A85] hover:bg-[#1F1F24]'
                        }`}
                        title={`Jump playhead to Bar ${b + 1}`}
                      >
                        Bar {b + 1}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  {tracks.map((track) => (
                    <div key={track.id} className="flex items-center gap-3">
                      <div className="w-36 shrink-0 text-xs font-medium text-[#E4E4E7] truncate">{track.name}</div>
                      <div className="flex-1 grid grid-cols-8 gap-1.5">
                        {Array.from({ length: 8 }, (_, barIdx) => {
                          const hit = playlist.find(
                            (blk) => blk.trackId === track.id && barIdx >= blk.barStart && barIdx < blk.barStart + blk.barLength
                          );
                          const isSel = hit && hit.id === selectedClipId;
                          return (
                            <button
                              key={barIdx}
                              onClick={() => handlePlaylistCellClick(track.id, barIdx)}
                              aria-label={`${track.name} bar ${barIdx + 1}`}
                              className={`h-9 rounded border text-[10px] font-medium transition-colors cursor-pointer ${
                                hit
                                  ? isSel
                                    ? 'bg-[#C9964B] border-white text-[#101012] font-semibold'
                                    : 'bg-[#2B2318] border-[#C9964B]/80 text-[#E5C287]'
                                  : 'bg-[#1A1A1F] border-[#26262D] hover:border-[#45454F]'
                              }`}
                            >
                              {hit ? (barIdx === hit.barStart ? 'CLIP' : '—') : ''}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* MIXER & 3-BAND EQ */}
          {activeTab === 'mixer' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold">Mixer, 3-Band EQ &amp; Effects</h2>
                <p className="text-xs text-[#7A7A85]">Every fader, panner, EQ band (Low 220Hz · Mid 1.2kHz · High 4.2kHz), reverb, and delay processes live audio.</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
                {tracks.map((track) => (
                  <div key={track.id} className="bg-[#151518] border border-[#2C2C33] rounded-xl p-3.5 space-y-2.5 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold truncate">{track.name}</p>
                      <div className="flex gap-1">
                        <button
                          onClick={() => handleUpdateTrack(track.id, { muted: !track.muted })}
                          className={`px-1.5 py-0.5 rounded font-mono text-[10px] border cursor-pointer ${track.muted ? 'border-red-500 text-red-400' : 'border-[#2C2C33] text-[#7A7A85]'}`}
                        >M</button>
                        <button
                          onClick={() => handleUpdateTrack(track.id, { solo: !track.solo })}
                          className={`px-1.5 py-0.5 rounded font-mono text-[10px] border cursor-pointer ${track.solo ? 'border-[#C9964B] text-[#C9964B]' : 'border-[#2C2C33] text-[#7A7A85]'}`}
                        >S</button>
                      </div>
                    </div>

                    <label className="block">
                      <span className="flex justify-between text-[#A1A1AA] mb-0.5"><span>Volume</span><span className="font-mono tabular-nums">{Math.round(track.volume * 100)}%</span></span>
                      <input type="range" min={0} max={100} value={Math.round(track.volume * 100)} onChange={(e) => handleUpdateTrack(track.id, { volume: Number(e.target.value) / 100 })} className="studio-slider w-full" />
                    </label>
                    <label className="block">
                      <span className="flex justify-between text-[#7A7A85] mb-0.5"><span>Pan</span><span className="font-mono tabular-nums">{Math.round(track.pan * 100)}</span></span>
                      <input type="range" min={-100} max={100} value={Math.round(track.pan * 100)} onChange={(e) => handleUpdateTrack(track.id, { pan: Number(e.target.value) / 100 })} className="studio-slider w-full" />
                    </label>
                    <div className="pt-2 border-t border-[#26262C] space-y-1.5">
                      <label className="block">
                        <span className="flex justify-between text-[#7A7A85]"><span>EQ Low</span><span className="font-mono tabular-nums">{track.eqLow ?? 0} dB</span></span>
                        <input type="range" min={-12} max={12} value={track.eqLow ?? 0} onChange={(e) => handleUpdateTrack(track.id, { eqLow: Number(e.target.value) })} className="studio-slider w-full" />
                      </label>
                      <label className="block">
                        <span className="flex justify-between text-[#7A7A85]"><span>EQ Mid</span><span className="font-mono tabular-nums">{track.eqMid ?? 0} dB</span></span>
                        <input type="range" min={-12} max={12} value={track.eqMid ?? 0} onChange={(e) => handleUpdateTrack(track.id, { eqMid: Number(e.target.value) })} className="studio-slider w-full" />
                      </label>
                      <label className="block">
                        <span className="flex justify-between text-[#7A7A85]"><span>EQ High</span><span className="font-mono tabular-nums">{track.eqHigh ?? 0} dB</span></span>
                        <input type="range" min={-12} max={12} value={track.eqHigh ?? 0} onChange={(e) => handleUpdateTrack(track.id, { eqHigh: Number(e.target.value) })} className="studio-slider w-full" />
                      </label>
                    </div>
                    <div className="pt-2 border-t border-[#26262C] grid grid-cols-2 gap-2">
                      <label className="block">
                        <span className="text-[#7A7A85] block">Rev {Math.round(track.reverb * 100)}%</span>
                        <input type="range" min={0} max={100} value={Math.round(track.reverb * 100)} onChange={(e) => handleUpdateTrack(track.id, { reverb: Number(e.target.value) / 100 })} className="studio-slider w-full" />
                      </label>
                      <label className="block">
                        <span className="text-[#7A7A85] block">Dly {Math.round(track.delay * 100)}%</span>
                        <input type="range" min={0} max={100} value={Math.round(track.delay * 100)} onChange={(e) => handleUpdateTrack(track.id, { delay: Number(e.target.value) / 100 })} className="studio-slider w-full" />
                      </label>
                    </div>
                  </div>
                ))}

                {/* Master Bus */}
                <div className="bg-[#1B1813] border border-[#C9964B]/50 rounded-xl p-3.5 flex flex-col justify-between gap-3 text-[11px]">
                  <div className="flex items-center gap-1.5">
                    <Volume2 className="w-4 h-4 text-[#C9964B]" />
                    <p className="text-xs font-semibold text-[#C9964B]">Master Bus</p>
                  </div>
                  <label className="block">
                    <span className="flex justify-between text-[#E4E4E7] mb-1"><span>Output</span><span className="font-mono tabular-nums">{Math.round(masterVolume * 100)}%</span></span>
                    <input type="range" min={0} max={100} value={Math.round(masterVolume * 100)} onChange={(e) => setMasterVolume(Number(e.target.value) / 100)} className="studio-slider w-full" />
                  </label>
                  <p className="text-[10px] text-[#A1A1AA] leading-snug">
                    Bus dynamics compressor active. Export renders stereo 16-bit 44.1 kHz WAV (.flp and MP3 export are not supported in browser).
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SAMPLE & PRESET BROWSER */}
          {activeTab === 'browser' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-[#151518] border border-[#2C2C33] rounded-xl p-5 space-y-4">
                <div>
                  <h2 className="font-display text-base font-semibold">Starter Presets</h2>
                  <p className="text-xs text-[#7A7A85]">Original synthesized presets—no copyrighted third-party libraries.</p>
                </div>
                <div className="space-y-2">
                  {[
                    { key: 'afrohouse_drums', name: 'M02 — Afro House Drum Foundation', meta: '120 BPM · 18% Swing' },
                    { key: 'midi_melody', name: 'A Minor MIDI Melody Lab', meta: '118 BPM · 12% Swing' },
                    { key: 'full_arrangement', name: 'Full 8-Bar Groove & Keys', meta: '120 BPM · 16% Swing' },
                    { key: 'blank', name: 'Blank Template', meta: '120 BPM · Clean Grid' },
                  ].map((p) => (
                    <button
                      key={p.key}
                      onClick={() => handleLoadPreset(p.key as 'afrohouse_drums' | 'midi_melody' | 'full_arrangement' | 'blank')}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 bg-[#1F1F24] border border-[#2C2C33] hover:border-[#C9964B] rounded-lg text-left cursor-pointer"
                    >
                      <span className="text-xs font-medium">{p.name}</span>
                      <span className="text-[11px] text-[#7A7A85] font-mono">{p.meta}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#151518] border border-[#2C2C33] rounded-xl p-5 space-y-4">
                <div>
                  <h2 className="font-display text-base font-semibold">Sound Library &amp; Custom Samples</h2>
                  <p className="text-xs text-[#7A7A85]">Click to preview voices or upload your own WAV/MP3 sample to any channel.</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {tracks.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => audioEngine.triggerTrackHit(t, t.type === 'bass' ? 45 : t.type === 'chord' ? 57 : 69, 0.88, 0.35)}
                      className="px-3 py-2 bg-[#1F1F24] border border-[#2C2C33] hover:border-[#C9964B] rounded-lg text-xs text-left flex items-center justify-between cursor-pointer"
                    >
                      <span className="truncate">{t.name}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#C9964B] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Developer Diagnostics */}
          {env === 'developer' && isInstructor && (
            <div className="mt-6 bg-[#151518] border border-[#C9964B]/50 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-[#C9964B]">Developer Diagnostics</h3>
                <button
                  onClick={() => {
                    if (tracks[0]) audioEngine.triggerTrackHit(tracks[0], undefined, 0.9);
                    logDev('Diagnostic kick triggered.');
                  }}
                  className="px-3 py-1 bg-[#2A2216] border border-[#C9964B]/60 text-[#C9964B] rounded text-xs cursor-pointer"
                >
                  Test Tone
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-[#1F1F24] p-3 rounded-lg">
                  <p className="text-[#7A7A85]">AudioContext</p>
                  <p className="font-mono">{audioEngine.getState()}</p>
                </div>
                <div className="bg-[#1F1F24] p-3 rounded-lg">
                  <p className="text-[#7A7A85]">Sample Rate</p>
                  <p className="font-mono tabular-nums">{audioEngine.getSampleRate()} Hz</p>
                </div>
                <div className="bg-[#1F1F24] p-3 rounded-lg">
                  <p className="text-[#7A7A85]">Custom Samples</p>
                  <p className="font-mono tabular-nums">{audioEngine.getLoadedSampleCount()}</p>
                </div>
                <div className="bg-[#1F1F24] p-3 rounded-lg">
                  <p className="text-[#7A7A85]">Last Error</p>
                  <p className="font-mono truncate">{audioEngine.lastError || 'None'}</p>
                </div>
              </div>
              <div className="bg-[#101012] border border-[#2C2C33] rounded-lg p-3 font-mono text-[11px] text-[#A1A1AA] max-h-28 overflow-y-auto space-y-1">
                {devLogs.map((l, i) => <p key={i}>{l}</p>)}
              </div>
            </div>
          )}
        </div>

        {/* Educational Mode Docked Panel */}
        {panelOpen && displayedAssignment && (
          <aside className="w-full lg:w-80 xl:w-96 bg-[#17171A] border-t lg:border-t-0 lg:border-l border-[#2C2C33] p-5 overflow-y-auto space-y-5 shrink-0">
            <div>
              <p className="text-[11px] font-semibold text-[#C9964B] mb-1">
                {displayedAssignment.moduleCode || 'Educational Mode'}
              </p>
              <h2 className="font-display text-lg font-semibold leading-snug mb-1.5">
                {displayedAssignment.title}
              </h2>
              <p className="text-[11px] text-[#A1A1AA] mb-2">
                {displayedAssignment.genre && `${displayedAssignment.genre} · `}
                {displayedAssignment.durationLabel && `${displayedAssignment.durationLabel} · `}
                {displayedAssignment.passingScore ? `Pass mark ${displayedAssignment.passingScore}%` : ''}
              </p>
              <p className="text-xs text-[#D4D4D8] leading-relaxed">{displayedAssignment.objective}</p>
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px]">
              <div className="inline-flex bg-[#101012] border border-[#2C2C33] rounded-md p-0.5">
                {(['beginner', 'advanced'] as LearningLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setLearningLevel(lvl)}
                    className={`px-2 py-1 rounded capitalize cursor-pointer ${learningLevel === lvl ? 'bg-[#1F1F24] text-[#C9964B]' : 'text-[#7A7A85]'}`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
              <div className="inline-flex bg-[#101012] border border-[#2C2C33] rounded-md p-0.5">
                {(['guided', 'practice', 'assessment'] as LearningMode[]).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setLearningMode(mode)}
                    className={`px-2 py-1 rounded capitalize cursor-pointer ${learningMode === mode ? 'bg-[#C9964B] text-[#101012] font-semibold' : 'text-[#A1A1AA]'}`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Verified Step Progress */}
            <div className="bg-[#121215] border border-[#2C2C33] rounded-lg p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white">Live Requirement Check</span>
                <span className="font-mono text-[#C9964B] tabular-nums">{completedChecksCount}/{eduChecks.length}</span>
              </div>
              <div className="h-1.5 bg-[#26262C] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#C9964B] transition-all"
                  style={{ width: `${Math.round((completedChecksCount / eduChecks.length) * 100)}%` }}
                />
              </div>
              <ul className="space-y-1.5 pt-1">
                {eduChecks.map((check) => (
                  <li key={check.id} className="flex items-start gap-2 text-xs">
                    {check.done ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                    ) : (
                      <Circle className="w-3.5 h-3.5 text-[#52525B] mt-0.5 shrink-0" />
                    )}
                    <span className={check.done ? 'text-[#A1A1AA] line-through' : 'text-[#E4E4E7]'}>{check.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            {learningMode === 'guided' && learningLevel === 'beginner' && (
              <div className="bg-[#1F1B15] border border-[#423624] rounded-lg p-3.5 space-y-1.5">
                <h3 className="text-xs font-semibold text-[#C9964B]">Guided Hints</h3>
                {displayedAssignment.hints.map((h, i) => (
                  <p key={i} className="text-xs text-[#D4C7B0] leading-relaxed">— {h}</p>
                ))}
              </div>
            )}

            {learningMode === 'assessment' && (
              <p className="text-xs text-[#A1A1AA] bg-[#121215] border border-[#2C2C33] rounded-lg p-3">
                Assessment Mode hides hints so you can complete the exercise independently.
              </p>
            )}

            {displayedAssignment.steps.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-white">Step-by-Step Task</p>
                <ol className="space-y-1.5 text-xs text-[#D4D4D8] list-decimal list-inside leading-relaxed">
                  {displayedAssignment.steps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
            )}

            {displayedAssignment.checklist.length > 0 && (
              <div className="bg-[#121215] border border-[#2C2C33] rounded-lg p-3 space-y-1.5">
                <p className="text-xs font-semibold text-white">Required Outcome</p>
                <ul className="space-y-1 text-xs text-[#A1A1AA] leading-relaxed">
                  {displayedAssignment.checklist.map((item, i) => (
                    <li key={i}>— {item}</li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <p className="text-xs font-semibold text-white mb-1">Theory Reference</p>
              <p className="text-xs text-[#A1A1AA] mb-2">{displayedAssignment.theoryReference}</p>
              {onOpenTheoryLesson && (
                <button
                  onClick={onOpenTheoryLesson}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C9964B] hover:underline cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Open Linked Theory Lesson
                </button>
              )}
            </div>

            {env === 'student' && user && (
              <div className="pt-4 border-t border-[#2C2C33] space-y-3">
                <textarea
                  rows={3}
                  value={submissionNote}
                  onChange={(e) => setSubmissionNote(e.target.value)}
                  maxLength={2000}
                  placeholder={displayedAssignment.submissionPrompt}
                  className="w-full px-3 py-2 bg-[#101012] border border-[#2C2C33] rounded-lg text-xs text-white placeholder-[#7A7A85] resize-none focus:border-[#C9964B]"
                />
                <button
                  onClick={() => void handleSubmitAssignment()}
                  disabled={submitting}
                  className="w-full py-2.5 bg-[#C9964B] text-[#101012] text-xs font-semibold rounded-lg hover:bg-[#DEAB62] disabled:opacity-60 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting ? 'Submitting...' : 'Submit Assignment'}
                </button>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Load Saved Projects Modal */}
      {showLoadModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#17171A] border border-[#2C2C33] rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">
                {env === 'demo' ? 'Saved Demo Projects (Local)' : 'Saved Student Projects'}
              </h3>
              <button onClick={() => setShowLoadModal(false)} className="text-xs text-[#A1A1AA] hover:text-white cursor-pointer">
                Close
              </button>
            </div>

            {env === 'demo' ? (
              guestProjects.length === 0 ? (
                <p className="text-sm text-[#A1A1AA]">No demo projects saved locally yet.</p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {guestProjects.map((gp) => (
                    <div key={gp.id} className="flex items-center justify-between gap-2 bg-[#101012] border border-[#2C2C33] rounded-lg px-3.5 py-2.5">
                      <button onClick={() => handleLoadProject(gp)} className="flex-1 text-left cursor-pointer">
                        <p className="text-sm font-medium text-white">{gp.title}</p>
                        <p className="text-[11px] text-[#7A7A85] font-mono">{gp.bpm} BPM · Swing {gp.swing}%</p>
                      </button>
                      <button onClick={() => handleDeleteGuest(gp.id)} className="p-1.5 text-[#7A7A85] hover:text-red-400 cursor-pointer" aria-label="Delete project">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )
            ) : studentProjects.length === 0 ? (
              <p className="text-sm text-[#A1A1AA]">No saved cloud projects yet.</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {studentProjects.map((sp) => (
                  <div key={sp.id} className="flex items-center justify-between gap-2 bg-[#101012] border border-[#2C2C33] rounded-lg px-3.5 py-2.5">
                    <button
                      onClick={() => handleLoadProject({ id: sp.id, title: sp.title, bpm: sp.bpm, swing: sp.swing, payload: sp.patternPayload })}
                      className="flex-1 text-left cursor-pointer"
                    >
                      <p className="text-sm font-medium text-white">{sp.title}</p>
                      <p className="text-[11px] text-[#7A7A85] font-mono">{sp.bpm} BPM · Swing {sp.swing}%</p>
                    </button>
                    <button onClick={() => void handleDeleteStudent(sp.id)} className="p-1.5 text-[#7A7A85] hover:text-red-400 cursor-pointer" aria-label="Delete project">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Shortcuts & 10-Step Workflow Modal */}
      {showShortcutsModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#17171A] border border-[#2C2C33] rounded-xl max-w-2xl w-full p-6 space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-white">
                  FL Studio Shortcuts &amp; 10-Step Workflow
                </h3>
                <p className="text-xs text-[#A1A1AA]">
                  Active inside this browser simulator and aligned with official Windows &amp; Mac FL Studio keys.
                </p>
              </div>
              <button
                onClick={() => setShowShortcutsModal(false)}
                className="text-xs text-[#A1A1AA] hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {[
                { key: 'Space', desc: 'Start / Stop Playback' },
                { key: 'F5', desc: 'Open Playlist (Arrangement)' },
                { key: 'F6', desc: 'Open Channel Rack / Step Sequencer' },
                { key: 'F7', desc: 'Open Piano Roll' },
                { key: 'F8', desc: 'Open Sample Browser' },
                { key: 'F9', desc: 'Open Mixer & EQ' },
                { key: 'L', desc: 'Toggle Pattern / Song Mode' },
                { key: 'Ctrl/Cmd + M', desc: 'Toggle Metronome Click' },
                { key: 'Ctrl/Cmd + S', desc: 'Save Project' },
                { key: 'Ctrl/Cmd + R', desc: 'Export Stereo WAV' },
              ].map((s) => (
                <div
                  key={s.key}
                  className="flex items-center justify-between gap-2 bg-[#101012] border border-[#2C2C33] rounded-lg px-3 py-2"
                >
                  <span className="text-[#D4D4D8]">{s.desc}</span>
                  <kbd className="font-mono text-[11px] text-[#C9964B] bg-[#1F1F24] border border-[#35353C] px-1.5 py-0.5 rounded shrink-0">
                    {s.key}
                  </kbd>
                </div>
              ))}
            </div>

            <div className="bg-[#121215] border border-[#2C2C33] rounded-lg p-4 space-y-2">
              <p className="text-xs font-semibold text-[#C9964B]">
                The 10-Step Beginner Workflow (Lukulu Curriculum)
              </p>
              <p className="text-xs text-[#D4D4D8] leading-relaxed">
                1. New Project → 2. Set Tempo → 3. Choose Sounds (Browser) → 4. Create Drums (Channel Rack) →
                5. Create Melody / Chords (Piano Roll) → 6. Arrange in Playlist → 7. Route to Mixer →
                8. Add Effects &amp; Mix → 9. Save Project → 10. Export Final Song (WAV)
              </p>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href="/assets/aistudio/FL_Studio_Beginner_Workflow_8cbde61c.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#C9964B] text-[#101012] text-xs font-semibold rounded-lg hover:bg-[#DEAB62]"
              >
                <Download className="w-3.5 h-3.5" />
                Open 10-Step Workflow PDF
              </a>
              <a
                href="/assets/aistudio/fl_studio_shortcuts_98ac8404.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#35353C] text-xs font-medium text-white rounded-lg hover:border-[#C9964B]/60"
              >
                <Download className="w-3.5 h-3.5 text-[#C9964B]" />
                Open Full Shortcuts PDF
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
