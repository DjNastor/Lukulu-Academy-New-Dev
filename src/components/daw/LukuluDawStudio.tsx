import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronRight,
  Download,
  FolderOpen,
  Grid3x3,
  Layers,
  Music,
  PanelRightClose,
  PanelRightOpen,
  Play,
  RotateCcw,
  Save,
  Send,
  Sliders,
  Square,
  Trash2,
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
type StudioEnv = 'demo' | 'student' | 'developer';

interface LukuluDawStudioProps {
  environment: StudioEnv;
  activeAssignment?: PracticalAssignment | null;
  onExit?: () => void;
  onSubmitted?: () => void;
}

const NOTE_LABELS: Record<number, string> = {
  0: 'C', 1: 'C#', 2: 'D', 3: 'D#', 4: 'E', 5: 'F',
  6: 'F#', 7: 'G', 8: 'G#', 9: 'A', 10: 'A#', 11: 'B',
};

function midiLabel(midi: number): string {
  const octave = Math.floor(midi / 12) - 1;
  return `${NOTE_LABELS[midi % 12]}${octave}`;
}

export function LukuluDawStudio({
  environment,
  activeAssignment,
  onExit,
  onSubmitted,
}: LukuluDawStudioProps) {
  const { user, profile, isInstructor } = useAuth();
  const initialPresetKey = activeAssignment?.presetKey ?? 'full_arrangement';
  const initial = useMemo(() => createDawPreset(initialPresetKey), [initialPresetKey]);

  const [env, setEnv] = useState<StudioEnv>(environment);
  const [projectId, setProjectId] = useState<string>(() => makeSafeId('proj'));
  const [projectTitle, setProjectTitle] = useState<string>(
    activeAssignment ? activeAssignment.title.slice(0, 80) : 'Lukulu Afro Groove Sketch'
  );
  const [bpm, setBpm] = useState<number>(activeAssignment?.defaultBpm ?? initial.bpm);
  const [swing, setSwing] = useState<number>(initial.swing);
  const [tracks, setTracks] = useState<DawTrack[]>(initial.payload.tracks);
  const [notes, setNotes] = useState<PianoRollNote[]>(initial.payload.notes);
  const [playlist, setPlaylist] = useState<PlaylistBlock[]>(initial.payload.playlist);
  const [masterVolume, setMasterVolume] = useState<number>(initial.payload.masterVolume);

  const [activeTab, setActiveTab] = useState<DawViewTab>('channel-rack');
  const [selectedTrackId, setSelectedTrackId] = useState<string>('lead');
  const [playScope, setPlayScope] = useState<'pattern' | 'song'>('pattern');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [currentBar, setCurrentBar] = useState(0);

  const [panelOpen, setPanelOpen] = useState<boolean>(Boolean(activeAssignment) || environment === 'student');
  const [learningMode, setLearningMode] = useState<LearningMode>('guided');
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [submissionNote, setSubmissionNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [guestProjects, setGuestProjects] = useState<SavedGuestProject[]>([]);
  const [studentProjects, setStudentProjects] = useState<DawProjectRecord[]>([]);
  const [devLogs, setDevLogs] = useState<string[]>(['DAW Studio initialized cleanly.']);

  const allAssignments = useMemo(() => getAllAssignments(), []);
  const displayedAssignment = activeAssignment ?? allAssignments[0];

  const stateRef = useRef({ bpm, swing, tracks, notes, playlist, playScope, masterVolume });
  stateRef.current = { bpm, swing, tracks, notes, playlist, playScope, masterVolume };

  const logDev = useCallback((msg: string) => {
    setDevLogs((prev) => [`${new Date().toLocaleTimeString()} — ${msg}`, ...prev.slice(0, 14)]);
  }, []);

  const flashStatus = useCallback((msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage((cur) => (cur === msg ? null : cur)), 3200);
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
    let step = 0;
    let bar = 0;
    let nextNoteTime = ctx.currentTime + 0.04;
    let timerId: number | undefined;

    const tick = () => {
      const s = stateRef.current;
      const stepDuration = 60 / s.bpm / 4;

      while (nextNoteTime < ctx.currentTime + 0.12) {
        const currentStepCopy = step;
        const currentBarCopy = bar;
        const swingOffset = currentStepCopy % 2 === 1 ? (s.swing / 100) * stepDuration * 0.5 : 0;
        const hitTime = nextNoteTime + swingOffset;

        const hasSolo = s.tracks.some((t) => t.solo);
        s.tracks.forEach((track) => {
          if (track.muted || (hasSolo && !track.solo)) return;
          if (s.playScope === 'song') {
            const activeInBar = s.playlist.some(
              (b) => b.trackId === track.id && currentBarCopy >= b.barStart && currentBarCopy < b.barStart + b.barLength
            );
            if (!activeInBar) return;
          }

          const isMelodic = track.type === 'bass' || track.type === 'chord' || track.type === 'lead';
          if (isMelodic) {
            const stepNotes = s.notes.filter((n) => n.trackId === track.id && n.step === currentStepCopy);
            stepNotes.forEach((n) => {
              audioEngine.scheduleStepAt(hitTime, track, n.pitch, n.velocity, n.length * stepDuration);
            });
          } else if (track.steps[currentStepCopy]) {
            audioEngine.scheduleStepAt(hitTime, track, undefined, 0.88, stepDuration * 1.6);
          }
        });

        setCurrentStep(currentStepCopy);
        setCurrentBar(currentBarCopy);

        nextNoteTime += stepDuration;
        step = (step + 1) % 16;
        if (step === 0) {
          bar = (bar + 1) % 8;
        }
      }

      timerId = window.setTimeout(tick, 28);
    };

    tick();
    logDev(`Playback started (${stateRef.current.bpm} BPM, ${stateRef.current.playScope} mode)`);
    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, [isPlaying, logDev]);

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
    const path = 'dawProjects';
    try {
      const q = query(collection(db, path), where('userId', '==', user.uid), limit(25));
      const snap = await getDocs(q);
      setStudentProjects(snap.docs.map((d) => d.data() as DawProjectRecord));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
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
        const nextSteps = [...t.steps];
        nextSteps[stepIndex] = !nextSteps[stepIndex];
        if (nextSteps[stepIndex]) {
          audioEngine.triggerTrackHit(t, t.type === 'bass' ? 45 : t.type === 'chord' ? 57 : 69, 0.8);
        }
        return { ...t, steps: nextSteps };
      })
    );
  };

  const handleUpdateTrack = (trackId: string, patch: Partial<DawTrack>) => {
    setTracks((prev) => prev.map((t) => (t.id === trackId ? { ...t, ...patch } : t)));
  };

  const handleToggleNote = (pitch: number, step: number) => {
    const existingNote = notes.find(
      (n) => n.trackId === selectedTrackId && n.pitch === pitch && n.step === step
    );
    const track = tracks.find((t) => t.id === selectedTrackId);
    if (existingNote) {
      setNotes((prev) => prev.filter((n) => n.id !== existingNote.id));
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
      if (track) audioEngine.triggerTrackHit(track, pitch, 0.82, 0.35);
    }
  };

  const handleTogglePlaylistBar = (trackId: string, barIdx: number) => {
    const existingBlock = playlist.find(
      (b) => b.trackId === trackId && barIdx >= b.barStart && barIdx < b.barStart + b.barLength
    );
    if (existingBlock) {
      // Remove or split block simply by removing that single bar cell
      const next: PlaylistBlock[] = [];
      for (let i = existingBlock.barStart; i < existingBlock.barStart + existingBlock.barLength; i++) {
        if (i !== barIdx) {
          next.push({
            id: makeSafeId('pl'),
            trackId,
            barStart: i,
            barLength: 1,
            label: existingBlock.label,
          });
        }
      }
      setPlaylist((prev) => [...prev.filter((b) => b.id !== existingBlock.id), ...next]);
    } else {
      const track = tracks.find((t) => t.id === trackId);
      setPlaylist((prev) => [
        ...prev,
        {
          id: makeSafeId('pl'),
          trackId,
          barStart: barIdx,
          barLength: 1,
          label: track?.name || trackId,
        },
      ]);
    }
  };

  const handleLoadPreset = (key: 'afrohouse_drums' | 'midi_melody' | 'full_arrangement' | 'blank') => {
    const preset = createDawPreset(key);
    setBpm(preset.bpm);
    setSwing(preset.swing);
    setTracks(preset.payload.tracks);
    setNotes(preset.payload.notes);
    setPlaylist(preset.payload.playlist);
    setMasterVolume(preset.payload.masterVolume);
    logDev(`Loaded preset: ${key}`);
    flashStatus(`Loaded "${key.replace('_', ' ')}" preset.`);
  };

  const buildPayload = (): DawPatternPayload => ({
    tracks,
    notes,
    playlist,
    masterVolume,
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
        logDev(`Saved guest demo project locally: ${cleanTitle}`);
        flashStatus('Saved locally in Guest Demo Mode.');
      } catch {
        flashStatus('Unable to save demo project in browser storage.');
      } finally {
        setSaving(false);
      }
      return;
    }

    const path = `dawProjects/${projectId}`;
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
      if (!existsAlready) {
        record.createdAt = serverTimestamp();
      }

      await setDoc(doc(db, 'dawProjects', projectId), record, { merge: existsAlready });
      await loadStudentList();
      logDev(`Saved student project to Firestore: ${projectId}`);
      flashStatus('Project saved to your student account.');
    } catch (err) {
      flashStatus('Could not save project right now.');
      logDev(`Save error: ${err instanceof Error ? err.message : String(err)}`);
      handleFirestoreError(err, OperationType.WRITE, path);
    } finally {
      setSaving(false);
    }
  };

  const handleLoadProject = (proj: { id: string; title: string; bpm: number; swing: number; payload: DawPatternPayload }) => {
    setIsPlaying(false);
    setProjectId(proj.id);
    setProjectTitle(proj.title);
    setBpm(proj.bpm);
    setSwing(proj.swing);
    setTracks(proj.payload.tracks);
    setNotes(proj.payload.notes);
    setPlaylist(proj.payload.playlist);
    setMasterVolume(proj.payload.masterVolume ?? 0.82);
    setShowLoadModal(false);
    logDev(`Loaded saved project: ${proj.title}`);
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
      logDev(`Deleted project ${id}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `dawProjects/${id}`);
    }
  };

  const handleExportWav = async () => {
    setExporting(true);
    try {
      const blob = await audioEngine.renderLoopToWav(buildPayload(), bpm, swing, 2);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${projectTitle.replace(/[^a-zA-Z0-9_-]/g, '_') || 'lukulu_mix'}.wav`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      logDev(`Exported 2-bar WAV (${(blob.size / 1024).toFixed(0)} KB)`);
      flashStatus('Exported 2-bar stereo WAV file.');
    } catch (err) {
      logDev(`WAV export error: ${err instanceof Error ? err.message : String(err)}`);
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
    const path = `submissions/${subId}`;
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

      const logId = makeSafeId('log');
      await setDoc(doc(db, 'activityLogs', logId), {
        userId: user.uid,
        type: 'assignment_submitted',
        title: `Submitted practical: ${displayedAssignment.title}`,
        detail: `Project: ${projectTitle}`,
        createdAt: serverTimestamp(),
      });

      setSubmissionNote('');
      flashStatus('Assignment submitted for instructor review.');
      logDev(`Submitted assignment ${displayedAssignment.id}`);
      onSubmitted?.();
    } catch (err) {
      flashStatus('Unable to submit assignment right now.');
      handleFirestoreError(err, OperationType.CREATE, path);
    } finally {
      setSubmitting(false);
    }
  };

  const pianoRange = useMemo(() => {
    if (selectedTrackId === 'bass') return Array.from({ length: 13 }, (_, i) => 55 - i);
    if (selectedTrackId === 'chord') return Array.from({ length: 13 }, (_, i) => 67 - i);
    return Array.from({ length: 13 }, (_, i) => 79 - i);
  }, [selectedTrackId]);

  const melodicTracks = tracks.filter((t) => t.type === 'bass' || t.type === 'chord' || t.type === 'lead');

  return (
    <div className="bg-[#0B0B0C] text-[#F4F4F5] min-h-screen flex flex-col">
      {/* Top DAW Toolbar */}
      <div className="bg-[#121214] border-b border-[#27272C] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {onExit && (
            <button
              onClick={() => {
                setIsPlaying(false);
                onExit();
              }}
              className="text-xs font-medium text-[#A1A1AA] hover:text-[#F4F4F5] px-2.5 py-1.5 rounded-md border border-[#27272C] hover:border-[#35353C] cursor-pointer whitespace-nowrap"
            >
              Exit Studio
            </button>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-semibold text-[#D4A14A] whitespace-nowrap">
                Lukulu DAW Studio
              </span>
              <span className="text-[#35353C]" aria-hidden="true">·</span>
              <input
                type="text"
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                maxLength={120}
                aria-label="Project title"
                className="bg-transparent text-sm font-medium text-[#F4F4F5] border-b border-transparent hover:border-[#35353C] focus:border-[#D4A14A] outline-none w-44 sm:w-56 truncate"
              />
            </div>
          </div>
        </div>

        {/* Transport Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center bg-[#0B0B0C] border border-[#27272C] rounded-lg p-0.5">
            <button
              onClick={() => {
                setCurrentStep(0);
                setCurrentBar(0);
              }}
              className="p-2 text-[#A1A1AA] hover:text-[#F4F4F5] cursor-pointer"
              title="Reset playhead"
              aria-label="Reset playhead"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsPlaying((p) => !p)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                isPlaying
                  ? 'bg-[#D4A14A] text-[#0B0B0C]'
                  : 'text-[#F4F4F5] hover:bg-[#1E1E22]'
              }`}
              aria-label={isPlaying ? 'Stop playback' : 'Start playback'}
            >
              {isPlaying ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              {isPlaying ? 'Stop' : 'Play'}
            </button>
          </div>

          <div className="inline-flex items-center gap-1 bg-[#0B0B0C] border border-[#27272C] rounded-lg p-0.5 text-xs">
            <button
              onClick={() => setPlayScope('pattern')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${
                playScope === 'pattern' ? 'bg-[#1E1E22] text-[#D4A14A] font-medium' : 'text-[#A1A1AA]'
              }`}
            >
              Pattern
            </button>
            <button
              onClick={() => setPlayScope('song')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${
                playScope === 'song' ? 'bg-[#1E1E22] text-[#D4A14A] font-medium' : 'text-[#A1A1AA]'
              }`}
            >
              Song
            </button>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 bg-[#0B0B0C] border border-[#27272C] rounded-lg">
            <span className="text-[11px] text-[#71717A]">BPM</span>
            <input
              type="range"
              min={70}
              max={160}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="studio-slider w-16"
              aria-label="Tempo BPM"
            />
            <span className="font-mono text-xs text-[#F4F4F5] tabular-nums w-8 text-right">{bpm}</span>
          </div>

          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-[#0B0B0C] border border-[#27272C] rounded-lg">
            <span className="text-[11px] text-[#71717A]">Swing</span>
            <input
              type="range"
              min={0}
              max={40}
              value={swing}
              onChange={(e) => setSwing(Number(e.target.value))}
              className="studio-slider w-14"
              aria-label="Swing percentage"
            />
            <span className="font-mono text-xs text-[#F4F4F5] tabular-nums w-8 text-right">{swing}%</span>
          </div>

          <div className="hidden xl:flex items-center px-3 py-1.5 bg-[#0B0B0C] border border-[#27272C] rounded-lg font-mono text-xs text-[#A1A1AA] tabular-nums">
            <span>4/4</span>
            <span className="mx-2 text-[#35353C]">·</span>
            <span>B{currentBar + 1}:S{String(currentStep + 1).padStart(2, '0')}</span>
          </div>
        </div>

        {/* Save / Load / Export / Panel */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowLoadModal(true)}
            className="px-3 py-1.5 text-xs font-medium text-[#D4D4D8] bg-[#17171A] border border-[#27272C] rounded-lg hover:border-[#35353C] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            Load
          </button>
          <button
            onClick={() => void handleSaveProject()}
            disabled={saving}
            className="px-3 py-1.5 text-xs font-semibold text-[#0B0B0C] bg-[#D4A14A] rounded-lg hover:bg-[#E2B362] disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button
            onClick={() => void handleExportWav()}
            disabled={exporting}
            className="hidden sm:inline-flex px-3 py-1.5 text-xs font-medium text-[#F4F4F5] bg-[#17171A] border border-[#27272C] rounded-lg hover:border-[#D4A14A]/60 items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {exporting ? 'Exporting...' : 'WAV'}
          </button>
          <button
            onClick={() => setPanelOpen((v) => !v)}
            className="p-1.5 text-[#A1A1AA] hover:text-[#F4F4F5] border border-[#27272C] rounded-lg cursor-pointer"
            title={panelOpen ? 'Hide instructions panel' : 'Show instructions panel'}
            aria-label={panelOpen ? 'Hide instructions panel' : 'Show instructions panel'}
          >
            {panelOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Environment & Workspace Sub-bar */}
      <div className="bg-[#0F0F11] border-b border-[#27272C] px-4 py-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: 'channel-rack', label: 'Channel Rack', icon: Grid3x3 },
            { id: 'piano-roll', label: 'Piano Roll', icon: Music },
            { id: 'playlist', label: 'Playlist', icon: Layers },
            { id: 'mixer', label: 'Mixer', icon: Sliders },
            { id: 'browser', label: 'Browser', icon: BookOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as DawViewTab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#1E1E22] text-[#D4A14A]'
                    : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-xs">
          {statusMessage && <span className="text-[#D4A14A]">{statusMessage}</span>}
          <span className="text-[#71717A]">
            {env === 'demo' && 'Guest Demo · Local Storage Only'}
            {env === 'student' && 'Student Mode · Cloud Account'}
            {env === 'developer' && 'Developer Testing Mode'}
          </span>
          {isInstructor && (
            <button
              onClick={() => setEnv((e) => (e === 'developer' ? environment : 'developer'))}
              className="inline-flex items-center gap-1 text-[#A1A1AA] hover:text-[#D4A14A] cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5" />
              {env === 'developer' ? 'Exit Dev' : 'Dev Info'}
            </button>
          )}
        </div>
      </div>

      {/* Main Studio Canvas + Docked Instructions Panel */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <div className="flex-1 p-4 lg:p-6 overflow-x-auto min-w-0">
          {/* Channel Rack & Step Sequencer */}
          {activeTab === 'channel-rack' && (
            <div className="space-y-3 min-w-[760px]">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h2 className="font-display text-base font-semibold">Channel Rack & Step Sequencer</h2>
                  <p className="text-xs text-[#71717A]">Click steps to trigger drum synthesis or open melodic tracks in the Piano Roll.</p>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-mono text-[#71717A]">
                  <span>Beats 1–4</span>
                  <span aria-hidden="true">·</span>
                  <span>16 Steps</span>
                </div>
              </div>

              <div className="bg-[#121214] border border-[#27272C] rounded-xl p-4 space-y-2.5">
                {tracks.map((track) => {
                  const isMelodic = track.type === 'bass' || track.type === 'chord' || track.type === 'lead';
                  return (
                    <div key={track.id} className="flex items-center gap-3">
                      {/* Channel controls */}
                      <div className="w-48 shrink-0 flex items-center gap-2">
                        <button
                          onClick={() => handleUpdateTrack(track.id, { muted: !track.muted })}
                          className={`w-6 h-6 text-[10px] font-mono rounded border cursor-pointer ${
                            track.muted
                              ? 'bg-[#2A1B1B] border-red-500/50 text-red-400'
                              : 'bg-[#17171A] border-[#27272C] text-[#A1A1AA] hover:text-[#F4F4F5]'
                          }`}
                          title="Mute track"
                        >
                          M
                        </button>
                        <button
                          onClick={() => handleUpdateTrack(track.id, { solo: !track.solo })}
                          className={`w-6 h-6 text-[10px] font-mono rounded border cursor-pointer ${
                            track.solo
                              ? 'bg-[#2A2216] border-[#D4A14A] text-[#D4A14A]'
                              : 'bg-[#17171A] border-[#27272C] text-[#A1A1AA] hover:text-[#F4F4F5]'
                          }`}
                          title="Solo track"
                        >
                          S
                        </button>
                        <button
                          onClick={() => {
                            audioEngine.triggerTrackHit(
                              track,
                              track.type === 'bass' ? 45 : track.type === 'chord' ? 57 : 69,
                              0.85
                            );
                            if (isMelodic) {
                              setSelectedTrackId(track.id);
                              setActiveTab('piano-roll');
                            }
                          }}
                          className="flex-1 text-left px-2.5 py-1.5 bg-[#17171A] border border-[#27272C] hover:border-[#D4A14A]/60 rounded-md text-xs font-medium text-[#F4F4F5] truncate cursor-pointer"
                          title={isMelodic ? 'Audition and open in Piano Roll' : 'Audition sample'}
                        >
                          {track.name}
                        </button>
                      </div>

                      {/* 16-step grid */}
                      <div className="flex-1 grid grid-cols-16 gap-1">
                        {track.steps.map((active, idx) => {
                          const isBeatStart = idx % 4 === 0;
                          const isCurrent = isPlaying && currentStep === idx;
                          return (
                            <button
                              key={idx}
                              onClick={() => handleToggleStep(track.id, idx)}
                              aria-label={`${track.name} step ${idx + 1} ${active ? 'active' : 'inactive'}`}
                              className={`h-9 rounded-md border transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#D4A14A] border-[#E2B362] shadow-sm'
                                  : isBeatStart
                                  ? 'bg-[#1E1E24] border-[#32323A] hover:border-[#D4A14A]/50'
                                  : 'bg-[#17171A] border-[#242429] hover:border-[#D4A14A]/40'
                              } ${isCurrent ? 'ring-2 ring-[#F4F4F5]' : ''}`}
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

          {/* Piano Roll */}
          {activeTab === 'piano-roll' && (
            <div className="space-y-4 min-w-[760px]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold">Piano Roll Editor</h2>
                  <p className="text-xs text-[#71717A]">Click grid cells to place or remove MIDI notes. Switch target instrument below.</p>
                </div>
                <div className="flex items-center gap-1.5">
                  {melodicTracks.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setSelectedTrackId(t.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer ${
                        selectedTrackId === t.id
                          ? 'bg-[#231D14] border-[#D4A14A] text-[#D4A14A]'
                          : 'bg-[#17171A] border-[#27272C] text-[#A1A1AA]'
                      }`}
                    >
                      {t.name}
                    </button>
                  ))}
                  <button
                    onClick={() => setNotes((prev) => prev.filter((n) => n.trackId !== selectedTrackId))}
                    className="px-3 py-1.5 text-xs text-[#A1A1AA] hover:text-red-400 border border-[#27272C] rounded-md cursor-pointer"
                  >
                    Clear Track
                  </button>
                </div>
              </div>

              <div className="bg-[#121214] border border-[#27272C] rounded-xl overflow-hidden">
                {pianoRange.map((midi) => {
                  const label = midiLabel(midi);
                  const isBlackKey = label.includes('#');
                  return (
                    <div key={midi} className="flex border-b border-[#1E1E22] last:border-b-0">
                      <button
                        onClick={() => {
                          const t = tracks.find((tr) => tr.id === selectedTrackId);
                          if (t) audioEngine.triggerTrackHit(t, midi, 0.85, 0.4);
                        }}
                        className={`w-16 shrink-0 px-2.5 py-2 text-left font-mono text-[11px] border-r border-[#27272C] cursor-pointer ${
                          isBlackKey
                            ? 'bg-[#0E0E10] text-[#71717A] hover:text-[#F4F4F5]'
                            : 'bg-[#17171A] text-[#D4D4D8] hover:text-[#D4A14A]'
                        }`}
                      >
                        {label}
                      </button>
                      <div className="flex-1 grid grid-cols-16">
                        {Array.from({ length: 16 }, (_, stepIdx) => {
                          const active = notes.some(
                            (n) => n.trackId === selectedTrackId && n.pitch === midi && n.step === stepIdx
                          );
                          const isCurrent = isPlaying && currentStep === stepIdx;
                          return (
                            <button
                              key={stepIdx}
                              onClick={() => handleToggleNote(midi, stepIdx)}
                              aria-label={`${label} step ${stepIdx + 1}`}
                              className={`h-8 border-r border-[#1C1C21] last:border-r-0 transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#D4A14A] hover:bg-[#E2B362]'
                                  : isBlackKey
                                  ? 'bg-[#101013] hover:bg-[#1E1E22]'
                                  : stepIdx % 4 === 0
                                  ? 'bg-[#18181D] hover:bg-[#232329]'
                                  : 'bg-[#141418] hover:bg-[#1F1F25]'
                              } ${isCurrent ? 'ring-1 ring-inset ring-[#F4F4F5]' : ''}`}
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

          {/* Playlist Arrangement */}
          {activeTab === 'playlist' && (
            <div className="space-y-4 min-w-[700px]">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-semibold">Playlist & 8-Bar Arrangement</h2>
                  <p className="text-xs text-[#71717A]">Toggle track sections per bar. Switch transport to Song mode to hear your arrangement evolve.</p>
                </div>
                <button
                  onClick={() => setPlayScope('song')}
                  className="px-3 py-1.5 text-xs font-medium text-[#D4A14A] border border-[#D4A14A]/50 rounded-md hover:border-[#D4A14A] cursor-pointer"
                >
                  Use Song Playback
                </button>
              </div>

              <div className="bg-[#121214] border border-[#27272C] rounded-xl p-4">
                <div className="flex items-center mb-2 pl-40">
                  <div className="flex-1 grid grid-cols-8 gap-1.5">
                    {Array.from({ length: 8 }, (_, b) => (
                      <div
                        key={b}
                        className={`text-center font-mono text-[11px] py-1 rounded ${
                          isPlaying && playScope === 'song' && currentBar === b
                            ? 'bg-[#D4A14A] text-[#0B0B0C] font-semibold'
                            : 'text-[#71717A]'
                        }`}
                      >
                        Bar {b + 1}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  {tracks.map((track) => (
                    <div key={track.id} className="flex items-center gap-3">
                      <div className="w-36 shrink-0 text-xs font-medium text-[#D4D4D8] truncate">
                        {track.name}
                      </div>
                      <div className="flex-1 grid grid-cols-8 gap-1.5">
                        {Array.from({ length: 8 }, (_, barIdx) => {
                          const active = playlist.some(
                            (blk) => blk.trackId === track.id && barIdx >= blk.barStart && barIdx < blk.barStart + blk.barLength
                          );
                          return (
                            <button
                              key={barIdx}
                              onClick={() => handleTogglePlaylistBar(track.id, barIdx)}
                              aria-label={`${track.name} bar ${barIdx + 1}`}
                              className={`h-9 rounded-md border text-[10px] font-medium transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#2A2216] border-[#D4A14A] text-[#E2B362]'
                                  : 'bg-[#17171A] border-[#242429] text-transparent hover:border-[#35353C]'
                              }`}
                            >
                              {active ? 'ON' : ''}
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

          {/* Mixer & Effects */}
          {activeTab === 'mixer' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold">Mixer & Effects Routing</h2>
                <p className="text-xs text-[#71717A]">Adjust channel gain, stereo panning, low-pass cutoff, reverb send, and delay send live.</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 xl:grid-cols-9 gap-3">
                {tracks.map((track) => (
                  <div
                    key={track.id}
                    className="bg-[#121214] border border-[#27272C] rounded-xl p-3 flex flex-col gap-3"
                  >
                    <p className="text-xs font-semibold text-[#F4F4F5] truncate">{track.name}</p>
                    <div className="space-y-2 text-[11px]">
                      <label className="block">
                        <span className="flex justify-between text-[#71717A] mb-1">
                          <span>Vol</span>
                          <span className="font-mono tabular-nums">{Math.round(track.volume * 100)}%</span>
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(track.volume * 100)}
                          onChange={(e) => handleUpdateTrack(track.id, { volume: Number(e.target.value) / 100 })}
                          className="studio-slider w-full"
                        />
                      </label>
                      <label className="block">
                        <span className="flex justify-between text-[#71717A] mb-1">
                          <span>Pan</span>
                          <span className="font-mono tabular-nums">{Math.round(track.pan * 100)}</span>
                        </span>
                        <input
                          type="range"
                          min={-100}
                          max={100}
                          value={Math.round(track.pan * 100)}
                          onChange={(e) => handleUpdateTrack(track.id, { pan: Number(e.target.value) / 100 })}
                          className="studio-slider w-full"
                        />
                      </label>
                      <label className="block">
                        <span className="flex justify-between text-[#71717A] mb-1">
                          <span>Cutoff</span>
                          <span className="font-mono tabular-nums">{Math.round(track.cutoff * 100)}%</span>
                        </span>
                        <input
                          type="range"
                          min={10}
                          max={100}
                          value={Math.round(track.cutoff * 100)}
                          onChange={(e) => handleUpdateTrack(track.id, { cutoff: Number(e.target.value) / 100 })}
                          className="studio-slider w-full"
                        />
                      </label>
                      <label className="block">
                        <span className="flex justify-between text-[#71717A] mb-1">
                          <span>Reverb</span>
                          <span className="font-mono tabular-nums">{Math.round(track.reverb * 100)}%</span>
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(track.reverb * 100)}
                          onChange={(e) => handleUpdateTrack(track.id, { reverb: Number(e.target.value) / 100 })}
                          className="studio-slider w-full"
                        />
                      </label>
                      <label className="block">
                        <span className="flex justify-between text-[#71717A] mb-1">
                          <span>Delay</span>
                          <span className="font-mono tabular-nums">{Math.round(track.delay * 100)}%</span>
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(track.delay * 100)}
                          onChange={(e) => handleUpdateTrack(track.id, { delay: Number(e.target.value) / 100 })}
                          className="studio-slider w-full"
                        />
                      </label>
                    </div>
                  </div>
                ))}

                {/* Master Channel */}
                <div className="bg-[#17171A] border border-[#D4A14A]/40 rounded-xl p-3 flex flex-col justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-[#D4A14A]" />
                    <p className="text-xs font-semibold text-[#D4A14A]">Master</p>
                  </div>
                  <label className="block text-[11px]">
                    <span className="flex justify-between text-[#A1A1AA] mb-1">
                      <span>Output</span>
                      <span className="font-mono tabular-nums">{Math.round(masterVolume * 100)}%</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(masterVolume * 100)}
                      onChange={(e) => setMasterVolume(Number(e.target.value) / 100)}
                      className="studio-slider w-full"
                    />
                  </label>
                  <p className="text-[10px] text-[#71717A] leading-snug">
                    Stereo bus compressor & true-peak guard active
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Browser / Sample & Preset Library */}
          {activeTab === 'browser' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-[#121214] border border-[#27272C] rounded-xl p-5">
                <h2 className="font-display text-base font-semibold mb-1">Starter Kit Presets</h2>
                <p className="text-xs text-[#71717A] mb-4">Load a structured project template into the Channel Rack and Playlist.</p>
                <div className="space-y-2">
                  {[
                    { key: 'afrohouse_drums', name: 'Afro House Drum Foundation', meta: '120 BPM · 18% Swing' },
                    { key: 'midi_melody', name: 'A Minor MIDI Melody Lab', meta: '118 BPM · 12% Swing' },
                    { key: 'full_arrangement', name: 'Full 8-Bar Groove & Keys', meta: '120 BPM · 16% Swing' },
                    { key: 'blank', name: 'Blank Production Template', meta: '120 BPM · Empty Steps' },
                  ].map((p) => (
                    <button
                      key={p.key}
                      onClick={() => handleLoadPreset(p.key as 'afrohouse_drums' | 'midi_melody' | 'full_arrangement' | 'blank')}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 bg-[#17171A] border border-[#27272C] hover:border-[#D4A14A]/60 rounded-lg text-left cursor-pointer"
                    >
                      <span className="text-xs font-medium text-[#F4F4F5]">{p.name}</span>
                      <span className="text-[11px] text-[#71717A] font-mono">{p.meta}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#121214] border border-[#27272C] rounded-xl p-5">
                <h2 className="font-display text-base font-semibold mb-1">Synthesized Instrument Bank</h2>
                <p className="text-xs text-[#71717A] mb-4">Audition any channel voice directly using Web Audio API synthesis.</p>
                <div className="grid grid-cols-2 gap-2">
                  {tracks.map((t) => (
                    <button
                      key={t.id}
                      onClick={() =>
                        audioEngine.triggerTrackHit(
                          t,
                          t.type === 'bass' ? 45 : t.type === 'chord' ? 57 : 69,
                          0.88,
                          0.35
                        )
                      }
                      className="px-3 py-2.5 bg-[#17171A] border border-[#27272C] hover:border-[#D4A14A] rounded-lg text-xs font-medium text-left flex items-center justify-between cursor-pointer"
                    >
                      <span>{t.name}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#D4A14A]" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Developer Testing Panel when toggled by Instructor/Admin */}
          {env === 'developer' && isInstructor && (
            <div className="mt-6 bg-[#121214] border border-[#D4A14A]/40 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-[#D4A14A]">
                  Developer Testing Console
                </h3>
                <button
                  onClick={() => {
                    const kick = tracks[0];
                    if (kick) audioEngine.triggerTrackHit(kick, undefined, 0.9);
                    logDev('Triggered diagnostic kick pulse.');
                  }}
                  className="px-3 py-1 bg-[#231D14] border border-[#D4A14A]/60 text-[#D4A14A] rounded text-xs cursor-pointer"
                >
                  Trigger Test Tone
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-[#17171A] p-3 rounded-lg border border-[#27272C]">
                  <p className="text-[#71717A] mb-0.5">AudioContext</p>
                  <p className="font-mono text-[#F4F4F5]">{audioEngine.getState()}</p>
                </div>
                <div className="bg-[#17171A] p-3 rounded-lg border border-[#27272C]">
                  <p className="text-[#71717A] mb-0.5">Sample Rate</p>
                  <p className="font-mono text-[#F4F4F5] tabular-nums">{audioEngine.getSampleRate()} Hz</p>
                </div>
                <div className="bg-[#17171A] p-3 rounded-lg border border-[#27272C]">
                  <p className="text-[#71717A] mb-0.5">Notes / Blocks</p>
                  <p className="font-mono text-[#F4F4F5] tabular-nums">{notes.length} / {playlist.length}</p>
                </div>
                <div className="bg-[#17171A] p-3 rounded-lg border border-[#27272C]">
                  <p className="text-[#71717A] mb-0.5">Last Audio Error</p>
                  <p className="font-mono text-[#F4F4F5] truncate">{audioEngine.lastError || 'None'}</p>
                </div>
              </div>
              <div className="bg-[#0B0B0C] border border-[#27272C] rounded-lg p-3 font-mono text-[11px] text-[#A1A1AA] max-h-32 overflow-y-auto space-y-1">
                {devLogs.map((l, i) => (
                  <p key={i}>{l}</p>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Docked Instructions Panel */}
        {panelOpen && displayedAssignment && (
          <aside className="w-full lg:w-80 xl:w-96 bg-[#121214] border-t lg:border-t-0 lg:border-l border-[#27272C] p-5 overflow-y-auto space-y-5 shrink-0">
            <div>
              <p className="text-[11px] font-medium text-[#D4A14A] mb-1">Docked Instructions</p>
              <h2 className="font-display text-lg font-semibold leading-snug mb-2">
                {displayedAssignment.title}
              </h2>
              <p className="text-xs text-[#A1A1AA] leading-relaxed">
                {displayedAssignment.objective}
              </p>
            </div>

            {/* Learning mode switch */}
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#0B0B0C] border border-[#27272C] rounded-lg text-[11px]">
              {(['guided', 'practice', 'assessment'] as LearningMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setLearningMode(mode)}
                  className={`py-1.5 rounded-md font-medium capitalize transition-colors cursor-pointer ${
                    learningMode === mode
                      ? 'bg-[#D4A14A] text-[#0B0B0C] font-semibold'
                      : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            {learningMode !== 'assessment' && (
              <div>
                <h3 className="text-xs font-semibold text-[#F4F4F5] mb-2">Step-by-Step Guide</h3>
                <ol className="space-y-2 text-xs text-[#D4D4D8] leading-relaxed list-decimal list-inside">
                  {displayedAssignment.steps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
            )}

            {learningMode === 'guided' && (
              <div className="bg-[#17171A] border border-[#27272C] rounded-lg p-3.5">
                <h3 className="text-xs font-semibold text-[#D4A14A] mb-1.5">Hints</h3>
                <ul className="space-y-1.5 text-xs text-[#A1A1AA] leading-relaxed">
                  {displayedAssignment.hints.map((h, i) => (
                    <li key={i}>— {h}</li>
                  ))}
                </ul>
              </div>
            )}

            {learningMode === 'assessment' && (
              <div className="bg-[#17171A] border border-[#27272C] rounded-lg p-3.5 text-xs text-[#A1A1AA] leading-relaxed">
                Assessment Mode is active. Step-by-step hints are hidden so you can demonstrate independent workflow control.
              </div>
            )}

            <div>
              <h3 className="text-xs font-semibold text-[#F4F4F5] mb-1">Theory Reference</h3>
              <p className="text-xs text-[#A1A1AA]">{displayedAssignment.theoryReference}</p>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[#F4F4F5] mb-2">Progress Checklist</h3>
              <div className="space-y-2">
                {displayedAssignment.checklist.map((item, idx) => (
                  <label key={idx} className="flex items-start gap-2.5 text-xs text-[#D4D4D8] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(checkedSteps[idx])}
                      onChange={(e) => setCheckedSteps((prev) => ({ ...prev, [idx]: e.target.checked }))}
                      className="mt-0.5 accent-[#D4A14A]"
                    />
                    <span className={checkedSteps[idx] ? 'line-through text-[#71717A]' : ''}>{item}</span>
                  </label>
                ))}
              </div>
            </div>

            {env === 'student' && user && (
              <div className="pt-4 border-t border-[#27272C] space-y-3">
                <label className="block">
                  <span className="text-xs font-semibold text-[#F4F4F5] block mb-1.5">
                    Submission Notes
                  </span>
                  <textarea
                    rows={3}
                    value={submissionNote}
                    onChange={(e) => setSubmissionNote(e.target.value)}
                    maxLength={2000}
                    placeholder={displayedAssignment.submissionPrompt}
                    className="w-full px-3 py-2 bg-[#0B0B0C] border border-[#27272C] rounded-lg text-xs text-[#F4F4F5] placeholder-[#71717A] resize-none focus:border-[#D4A14A]"
                  />
                </label>
                <button
                  onClick={() => void handleSubmitAssignment()}
                  disabled={submitting}
                  className="w-full py-2.5 bg-[#D4A14A] text-[#0B0B0C] text-xs font-semibold rounded-lg hover:bg-[#E2B362] disabled:opacity-60 inline-flex items-center justify-center gap-1.5 cursor-pointer"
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
          <div className="bg-[#17171A] border border-[#27272C] rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">
                {env === 'demo' ? 'Saved Demo Projects (Local)' : 'Saved Student Projects'}
              </h3>
              <button
                onClick={() => setShowLoadModal(false)}
                className="text-xs text-[#A1A1AA] hover:text-[#F4F4F5] cursor-pointer"
              >
                Close
              </button>
            </div>

            {env === 'demo' ? (
              guestProjects.length === 0 ? (
                <p className="text-sm text-[#A1A1AA] py-4">
                  No demo projects saved locally yet. Click Save in the toolbar to keep a snapshot.
                </p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {guestProjects.map((gp) => (
                    <div key={gp.id} className="flex items-center justify-between gap-2 bg-[#121214] border border-[#27272C] rounded-lg px-3.5 py-2.5">
                      <button
                        onClick={() => handleLoadProject(gp)}
                        className="flex-1 text-left cursor-pointer"
                      >
                        <p className="text-sm font-medium text-[#F4F4F5]">{gp.title}</p>
                        <p className="text-[11px] text-[#71717A] font-mono">{gp.bpm} BPM · Swing {gp.swing}%</p>
                      </button>
                      <button
                        onClick={() => handleDeleteGuest(gp.id)}
                        className="p-1.5 text-[#71717A] hover:text-red-400 cursor-pointer"
                        aria-label="Delete project"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )
            ) : studentProjects.length === 0 ? (
              <p className="text-sm text-[#A1A1AA] py-4">
                No cloud projects saved yet. Save your active session to store it in your account.
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {studentProjects.map((sp) => (
                  <div key={sp.id} className="flex items-center justify-between gap-2 bg-[#121214] border border-[#27272C] rounded-lg px-3.5 py-2.5">
                    <button
                      onClick={() =>
                        handleLoadProject({
                          id: sp.id,
                          title: sp.title,
                          bpm: sp.bpm,
                          swing: sp.swing,
                          payload: sp.patternPayload,
                        })
                      }
                      className="flex-1 text-left cursor-pointer"
                    >
                      <p className="text-sm font-medium text-[#F4F4F5]">{sp.title}</p>
                      <p className="text-[11px] text-[#71717A] font-mono">{sp.bpm} BPM · Swing {sp.swing}%</p>
                    </button>
                    <button
                      onClick={() => void handleDeleteStudent(sp.id)}
                      className="p-1.5 text-[#71717A] hover:text-red-400 cursor-pointer"
                      aria-label="Delete project"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
