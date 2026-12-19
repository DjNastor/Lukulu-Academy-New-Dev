import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronRight,
  Download,
  FolderOpen,
  Grid3x3,
  Keyboard,
  Layers,
  Music,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Redo2,
  Repeat,
  RotateCcw,
  Save,
  Sliders,
  Square,
  Undo2,
  Wrench,
} from 'lucide-react';
import { collection, deleteDoc, doc, getDocs, limit, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { createDawPreset, getAllAssignments } from '../../data/curriculum';
import { audioEngine } from '../../lib/audioEngine';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../../lib/firebase';
import {
  getAssignmentAudioExamples,
  getSuggestedWorkspace,
  normalizePayloadToV2,
  syncLegacySnapshot,
  validateAssignmentPayload,
} from '../../lib/learningBridge';
import type {
  DawPattern,
  DawPatternPayload,
  DawProjectRecord,
  DawTrack,
  DawTrackType,
  PianoRollNote,
  PlaylistBlock,
  PracticalAssignment,
} from '../../types/academy';
import type {
  BridgeCheckResult,
  BridgeStudioMode,
  BridgeValidationReport,
  DawWorkspaceView,
  ServerSubmissionValidationResponse,
} from '../../types/learningBridge';
import { ChannelRackView } from './ChannelRackView';
import { midiLabel } from './dawConstants';
import { GuidedTasksPane } from './GuidedTasksPane';
import { LessonTheoryPane } from './LessonTheoryPane';
import { MixerView } from './MixerView';
import { PianoRollView } from './PianoRollView';
import { PlaylistView } from './PlaylistView';
import {
  LoadProjectsModal,
  type ProjectVersionSnapshot,
  type SavedGuestProject,
  ShortcutsModal,
} from './StudioModals';

const GUEST_STORAGE_KEY = 'lukulu_guest_daw_projects_v1';
const AUTOSAVE_DRAFT_KEY = 'lukulu_daw_autosave_v2';
const VERSION_HISTORY_KEY = 'lukulu_daw_versions_v2';

type StudioEnv = 'demo' | 'student' | 'developer';

interface StudioSnapshot {
  bpm: number;
  swing: number;
  payload: DawPatternPayload;
}

interface LukuluDawStudioProps {
  environment: StudioEnv;
  activeAssignment?: PracticalAssignment | null;
  initialProject?: DawProjectRecord | null;
  onExit?: () => void;
  onOpenTheoryLesson?: () => void;
  onSubmitted?: () => void;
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
  const allAssignments = useMemo(() => getAllAssignments(), []);
  const displayedAssignment = activeAssignment ?? allAssignments[1] ?? allAssignments[0];

  const initialPresetKey = displayedAssignment?.presetKey ?? 'afrohouse_drums';
  const presetInit = useMemo(() => createDawPreset(initialPresetKey), [initialPresetKey]);

  const initialPayload = useMemo(
    () => normalizePayloadToV2(initialProject?.patternPayload ?? presetInit.payload),
    [initialProject?.patternPayload, presetInit.payload]
  );

  const [env, setEnv] = useState<StudioEnv>(environment);
  const [projectId, setProjectId] = useState<string>(() => initialProject?.id || makeSafeId('proj'));
  const [projectTitle, setProjectTitle] = useState<string>(
    initialProject?.title || (displayedAssignment ? displayedAssignment.title.slice(0, 80) : 'Lukulu Afro House Session')
  );
  const [bpm, setBpm] = useState<number>(initialProject?.bpm ?? displayedAssignment?.defaultBpm ?? presetInit.bpm);
  const [swing, setSwing] = useState<number>(initialProject?.swing ?? presetInit.swing);
  const [payload, setPayload] = useState<DawPatternPayload>(initialPayload);

  // Undo / Redo stacks (max 25 steps)
  const [undoStack, setUndoStack] = useState<StudioSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<StudioSnapshot[]>([]);

  const [activeTab, setActiveTab] = useState<DawWorkspaceView>(() =>
    getSuggestedWorkspace(displayedAssignment?.id ?? 'assign-afrohouse-drums')
  );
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

  // Interaction evidence for Lukulu Learning Bridge
  const [hasPlayed, setHasPlayed] = useState(false);
  const [hasSaved, setHasSaved] = useState(false);
  const [hasExportedWav, setHasExportedWav] = useState(false);
  const [hasAdjustedTempo, setHasAdjustedTempo] = useState(false);
  const [hasAdjustedMixer, setHasAdjustedMixer] = useState(false);
  const [hasAdjustedSynth, setHasAdjustedSynth] = useState(false);

  // 3-Pane Guided Studio Mode toggles
  const [leftPaneOpen, setLeftPaneOpen] = useState<boolean>(true);
  const [rightPaneOpen, setRightPaneOpen] = useState<boolean>(true);
  const [studioMode, setStudioMode] = useState<BridgeStudioMode>('guided');
  const [highlightedControlId, setHighlightedControlId] = useState<string | null>(null);
  const [serverVerifiedReport, setServerVerifiedReport] = useState<BridgeValidationReport | null>(null);

  const [submissionNote, setSubmissionNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [guestProjects, setGuestProjects] = useState<SavedGuestProject[]>([]);
  const [studentProjects, setStudentProjects] = useState<DawProjectRecord[]>([]);
  const [versionHistory, setVersionHistory] = useState<ProjectVersionSnapshot[]>([]);
  const [devLogs, setDevLogs] = useState<string[]>(['Lukulu Audio Engine v2 ready (FX WAV + AnalyserNode).']);

  const patterns = useMemo(() => payload.patterns ?? [], [payload.patterns]);
  const activePatternId = payload.activePatternId ?? patterns[0]?.id ?? 'pat-1';
  const activePattern = useMemo(
    () => patterns.find((p) => p.id === activePatternId) ?? patterns[0],
    [patterns, activePatternId]
  );
  const patternLength: 16 | 32 = activePattern?.length ?? payload.patternLength ?? 16;

  // Derived active pattern tracks & notes for instant UI binding
  const activeTracks = useMemo(
    () =>
      payload.tracks.map((t) => ({
        ...t,
        steps: activePattern?.stepsByTrack[t.id] ?? t.steps,
      })),
    [payload.tracks, activePattern]
  );
  const activeNotes = useMemo(() => activePattern?.notes ?? payload.notes, [activePattern, payload.notes]);

  const playheadRef = useRef({ step: 0, bar: 0 });
  const visualQueueRef = useRef<{ step: number; bar: number; audioTime: number }[]>([]);
  const stateRef = useRef({
    bpm,
    swing,
    payload,
    playScope,
    metronomeOn,
    loopOn,
  });
  stateRef.current = { bpm, swing, payload, playScope, metronomeOn, loopOn };

  const logDev = useCallback((msg: string) => {
    setDevLogs((prev) => [`${new Date().toLocaleTimeString()} — ${msg}`, ...prev.slice(0, 14)]);
  }, []);

  const flashStatus = useCallback((msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage((cur) => (cur === msg ? null : cur)), 3600);
  }, []);

  const pushUndo = useCallback(() => {
    setUndoStack((prev) => [...prev.slice(-24), { bpm, swing, payload }]);
    setRedoStack([]);
  }, [bpm, swing, payload]);

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setRedoStack((r) => [...r.slice(-24), { bpm, swing, payload }]);
      setBpm(last.bpm);
      setSwing(last.swing);
      setPayload(last.payload);
      flashStatus('Undid last change.');
      return prev.slice(0, -1);
    });
  }, [bpm, swing, payload, flashStatus]);

  const handleRedo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[prev.length - 1];
      setUndoStack((u) => [...u.slice(-24), { bpm, swing, payload }]);
      setBpm(next.bpm);
      setSwing(next.swing);
      setPayload(next.payload);
      flashStatus('Redid change.');
      return prev.slice(0, -1);
    });
  }, [bpm, swing, payload, flashStatus]);

  // Keep master gain & tempo-synced delay updated
  useEffect(() => {
    audioEngine.setMasterVolume(payload.masterVolume);
  }, [payload.masterVolume]);

  useEffect(() => {
    audioEngine.setDelayTempo(bpm);
  }, [bpm]);

  // Load version history on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(VERSION_HISTORY_KEY);
      if (raw) setVersionHistory(JSON.parse(raw) as ProjectVersionSnapshot[]);
    } catch {
      // Safe fallback
    }
  }, []);

  // Debounced autosave draft (protects against accidental tab refresh)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const snapshot = {
          projectId,
          title: projectTitle,
          bpm,
          swing,
          payload: syncLegacySnapshot(payload),
          savedAt: new Date().toISOString(),
        };
        localStorage.setItem(AUTOSAVE_DRAFT_KEY, JSON.stringify(snapshot));
        setAutosaveStatus('Draft autosaved');
      } catch {
        setAutosaveStatus(null);
      }
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [projectId, projectTitle, bpm, swing, payload]);

  const recordVersionSnapshot = useCallback(
    (cleanTitle: string, nextPayload: DawPatternPayload) => {
      const snap: ProjectVersionSnapshot = {
        id: makeSafeId('ver'),
        savedAt: new Date().toISOString(),
        bpm,
        swing,
        title: cleanTitle,
        payload: syncLegacySnapshot(nextPayload),
      };
      setVersionHistory((prev) => {
        const updated = [snap, ...prev].slice(0, 8);
        try {
          localStorage.setItem(VERSION_HISTORY_KEY, JSON.stringify(updated));
        } catch {
          // Ignore storage quota errors
        }
        return updated;
      });
    },
    [bpm, swing]
  );

  // Audio lookahead scheduler + requestAnimationFrame visual playhead sync (eliminates 120ms UI drift)
  useEffect(() => {
    if (!isPlaying) return;
    const ctx = audioEngine.ensureContext();
    let step = playheadRef.current.step;
    let bar = playheadRef.current.bar;
    let nextNoteTime = ctx.currentTime + 0.04;
    let timerId: number | undefined;
    let rafId = 0;
    let stoppedByNoLoop = false;
    visualQueueRef.current = [];

    const tick = () => {
      if (stoppedByNoLoop) return;
      const s = stateRef.current;
      const stepDuration = 60 / s.bpm / 4;
      const curPayload = s.payload;
      const activePat =
        curPayload.patterns?.find((p) => p.id === curPayload.activePatternId) ?? curPayload.patterns?.[0];
      const patLen = activePat?.length ?? curPayload.patternLength ?? 16;

      while (nextNoteTime < ctx.currentTime + 0.12) {
        const localStep = step;
        const localBar = bar;
        const swingOffset = localStep % 2 === 1 ? (s.swing / 100) * stepDuration * 0.5 : 0;
        const hitTime = nextNoteTime + swingOffset;

        if (s.metronomeOn && localStep % 4 === 0) {
          audioEngine.triggerMetronome(localStep % 16 === 0, hitTime);
        }

        const hasSolo = curPayload.tracks.some((t) => t.solo);
        curPayload.tracks.forEach((track) => {
          if (track.muted || (hasSolo && !track.solo)) return;

          let sourcePat: DawPattern | undefined = activePat;
          if (s.playScope === 'song') {
            const clip = curPayload.playlist.find(
              (b) => b.trackId === track.id && localBar >= b.barStart && localBar < b.barStart + b.barLength
            );
            if (!clip) return;
            if (clip.patternId && curPayload.patterns) {
              sourcePat = curPayload.patterns.find((p) => p.id === clip.patternId) ?? activePat;
            }
          }

          const effectiveLen = sourcePat?.length ?? patLen;
          const stepIdx = s.playScope === 'song' ? (localBar * 16 + localStep) % effectiveLen : localStep;
          const steps = sourcePat ? sourcePat.stepsByTrack[track.id] ?? track.steps : track.steps;
          const notesPool = sourcePat ? sourcePat.notes : curPayload.notes;
          const isMelodic = track.type === 'bass' || track.type === 'chord' || track.type === 'lead';

          if (isMelodic) {
            const stepNotes = notesPool.filter((n) => n.trackId === track.id && n.step === stepIdx);
            stepNotes.forEach((n) => {
              audioEngine.scheduleStepAt(hitTime, track, n.pitch, n.velocity, n.length * stepDuration);
            });
          } else if (steps[stepIdx]) {
            audioEngine.scheduleStepAt(hitTime, track, undefined, 0.88, stepDuration * 1.6);
          }
        });

        playheadRef.current = { step: localStep, bar: localBar };
        visualQueueRef.current.push({ step: localStep, bar: localBar, audioTime: hitTime });

        nextNoteTime += stepDuration;
        const nextStep = (step + 1) % (s.playScope === 'song' ? 16 : patLen);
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

      timerId = window.setTimeout(tick, 26);
    };

    const drawPlayhead = () => {
      const now = audioEngine.getCurrentTime();
      let latest: { step: number; bar: number } | null = null;
      while (visualQueueRef.current.length > 0 && visualQueueRef.current[0].audioTime <= now + 0.01) {
        latest = visualQueueRef.current.shift() ?? null;
      }
      if (latest) {
        setCurrentStep(latest.step);
        setCurrentBar(latest.bar);
      }
      rafId = window.requestAnimationFrame(drawPlayhead);
    };

    tick();
    rafId = window.requestAnimationFrame(drawPlayhead);
    setHasPlayed(true);
    logDev(`Playback started (${stateRef.current.bpm} BPM, ${stateRef.current.playScope})`);
    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
      window.cancelAnimationFrame(rafId);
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
    visualQueueRef.current = [];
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

  // Pattern mutators
  const mutateActivePattern = (updater: (pat: DawPattern) => DawPattern, recordUndo = true) => {
    if (recordUndo) pushUndo();
    setPayload((prev) => {
      const pats = prev.patterns ?? [];
      const targetId = prev.activePatternId ?? pats[0]?.id;
      const nextPats = pats.map((p) => (p.id === targetId ? updater(p) : p));
      return syncLegacySnapshot({ ...prev, patterns: nextPats });
    });
  };

  const handleSelectPattern = (id: string) => {
    setPayload((prev) => syncLegacySnapshot({ ...prev, activePatternId: id }));
    setSelectedNoteId(null);
  };

  const handleDuplicatePattern = () => {
    if (!activePattern || patterns.length >= 6) return;
    pushUndo();
    const newId = `pat-${patterns.length + 1}-${Math.random().toString(36).slice(2, 5)}`;
    const copy: DawPattern = {
      id: newId,
      name: `Pattern ${patterns.length + 1} (Copy)`,
      length: activePattern.length,
      stepsByTrack: Object.fromEntries(
        Object.entries(activePattern.stepsByTrack).map(([k, v]) => [k, [...v]])
      ),
      notes: activePattern.notes.map((n) => ({ ...n, id: makeSafeId('n') })),
    };
    setPayload((prev) =>
      syncLegacySnapshot({
        ...prev,
        patterns: [...(prev.patterns ?? []), copy],
        activePatternId: newId,
      })
    );
    flashStatus(`Duplicated to Pattern ${patterns.length + 1}.`);
  };

  const handleAddPattern = () => {
    if (patterns.length >= 6) return;
    pushUndo();
    const newId = `pat-${patterns.length + 1}-${Math.random().toString(36).slice(2, 5)}`;
    const emptySteps: Record<string, boolean[]> = {};
    payload.tracks.forEach((t) => {
      emptySteps[t.id] = Array(32).fill(false);
    });
    const blank: DawPattern = {
      id: newId,
      name: `Pattern ${patterns.length + 1}`,
      length: patternLength,
      stepsByTrack: emptySteps,
      notes: [],
    };
    setPayload((prev) =>
      syncLegacySnapshot({
        ...prev,
        patterns: [...(prev.patterns ?? []), blank],
        activePatternId: newId,
      })
    );
    flashStatus(`Created blank Pattern ${patterns.length + 1}.`);
  };

  const handleToggleStep = (trackId: string, stepIndex: number) => {
    const track = activeTracks.find((t) => t.id === trackId);
    mutateActivePattern((pat) => {
      const cur = pat.stepsByTrack[trackId] ?? Array(32).fill(false);
      const next = cur.length < 32 ? [...cur, ...Array(32 - cur.length).fill(false)] : [...cur];
      next[stepIndex] = !next[stepIndex];
      if (next[stepIndex] && track) {
        audioEngine.triggerTrackHit(track, track.type === 'bass' ? 45 : track.type === 'chord' ? 57 : 69, 0.8);
      }
      return { ...pat, stepsByTrack: { ...pat.stepsByTrack, [trackId]: next } };
    });
  };

  const handleUpdateTrack = (trackId: string, patch: Partial<DawTrack>) => {
    if ('volume' in patch || 'pan' in patch || 'eqLow' in patch || 'eqMid' in patch || 'eqHigh' in patch) {
      setHasAdjustedMixer(true);
    }
    setPayload((prev) => ({
      ...prev,
      tracks: prev.tracks.map((t) => (t.id === trackId ? { ...t, ...patch } : t)),
    }));
  };

  const handleAddChannel = () => {
    pushUndo();
    const type = newChannelType;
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
      name: `${labelMap[type]} ${payload.tracks.filter((t) => t.type === type).length + 1}`,
      type,
      volume: 0.72,
      pan: 0,
      muted: false,
      solo: false,
      reverb: 0.1,
      delay: 0.05,
      cutoff: 0.85,
      resonance: 1.4,
      attack: type === 'chord' ? 0.03 : 0.012,
      decay: 0.22,
      release: type === 'chord' ? 0.35 : 0.22,
      eqLow: 0,
      eqMid: 0,
      eqHigh: 0,
      steps: Array(32).fill(false),
    };
    setPayload((prev) => ({
      ...prev,
      tracks: [...prev.tracks, newTrack],
      patterns: (prev.patterns ?? []).map((p) => ({
        ...p,
        stepsByTrack: { ...p.stepsByTrack, [id]: Array(32).fill(false) },
      })),
    }));
    logDev(`Added channel: ${newTrack.name}`);
    flashStatus(`Added "${newTrack.name}" channel.`);
  };

  const handleRemoveChannel = (trackId: string) => {
    if (payload.tracks.length <= 1) return;
    pushUndo();
    setPayload((prev) =>
      syncLegacySnapshot({
        ...prev,
        tracks: prev.tracks.filter((t) => t.id !== trackId),
        playlist: prev.playlist.filter((p) => p.trackId !== trackId),
        patterns: (prev.patterns ?? []).map((p) => {
          const rest = { ...p.stepsByTrack };
          delete rest[trackId];
          return { ...p, stepsByTrack: rest, notes: p.notes.filter((n) => n.trackId !== trackId) };
        }),
      })
    );
  };

  const handleUploadSample = async (trackId: string, file?: File) => {
    if (!file) return;
    try {
      const info = await audioEngine.loadCustomSample(trackId, file);
      handleUpdateTrack(trackId, {
        customSampleName: info.name,
        name: file.name.replace(/\.[^/.]+$/, '').slice(0, 22),
      });
      logDev(`Loaded custom sample: ${info.name} (${info.duration.toFixed(2)}s)`);
      flashStatus(`Loaded sample "${info.name}" (session memory).`);
    } catch {
      flashStatus('Could not decode this audio file. Try a standard WAV or MP3.');
    }
  };

  const handleToggleNote = (pitch: number, step: number) => {
    const track = activeTracks.find((t) => t.id === selectedTrackId);
    const existingNote = activeNotes.find(
      (n) => n.trackId === selectedTrackId && n.pitch === pitch && n.step === step
    );
    if (existingNote) {
      if (selectedNoteId === existingNote.id) {
        mutateActivePattern((pat) => ({
          ...pat,
          notes: pat.notes.filter((n) => n.id !== existingNote.id),
        }));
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
        length: track?.type === 'chord' ? 4 : 2,
        velocity: 0.82,
      };
      mutateActivePattern((pat) => ({ ...pat, notes: [...pat.notes, newNote] }));
      setSelectedNoteId(newNote.id);
      if (track) audioEngine.triggerTrackHit(track, pitch, 0.82, 0.35);
    }
  };

  const handlePlaylistCellClick = (trackId: string, barIdx: number) => {
    const hit = payload.playlist.find(
      (b) => b.trackId === trackId && barIdx >= b.barStart && barIdx < b.barStart + b.barLength
    );
    if (hit) {
      setSelectedClipId(hit.id);
      return;
    }
    pushUndo();
    const track = payload.tracks.find((t) => t.id === trackId);
    const newBlock: PlaylistBlock = {
      id: makeSafeId('pl'),
      trackId,
      patternId: activePatternId,
      barStart: barIdx,
      barLength: 1,
      label: track?.name || trackId,
    };
    setPayload((prev) => ({ ...prev, playlist: [...prev.playlist, newBlock] }));
    setSelectedClipId(newBlock.id);
  };

  const handleModifyClip = (action: 'left' | 'right' | 'shorter' | 'longer' | 'duplicate' | 'delete') => {
    const clip = payload.playlist.find((b) => b.id === selectedClipId);
    if (!clip) return;
    pushUndo();
    if (action === 'delete') {
      setPayload((prev) => ({ ...prev, playlist: prev.playlist.filter((b) => b.id !== clip.id) }));
      setSelectedClipId(null);
      return;
    }
    if (action === 'duplicate') {
      const nextStart = Math.min(7, clip.barStart + clip.barLength);
      const copy: PlaylistBlock = {
        ...clip,
        id: makeSafeId('pl'),
        barStart: nextStart,
        barLength: Math.min(clip.barLength, 8 - nextStart),
      };
      setPayload((prev) => ({ ...prev, playlist: [...prev.playlist, copy] }));
      setSelectedClipId(copy.id);
      return;
    }
    setPayload((prev) => ({
      ...prev,
      playlist: prev.playlist.map((b) => {
        if (b.id !== clip.id) return b;
        if (action === 'left') return { ...b, barStart: Math.max(0, b.barStart - 1) };
        if (action === 'right') return { ...b, barStart: Math.min(8 - b.barLength, b.barStart + 1) };
        if (action === 'shorter') return { ...b, barLength: Math.max(1, b.barLength - 1) };
        return { ...b, barLength: Math.min(8 - b.barStart, b.barLength + 1) };
      }),
    }));
  };

  const handleLoadPreset = (key: PracticalAssignment['presetKey']) => {
    pushUndo();
    const preset = createDawPreset(key);
    setBpm(preset.bpm);
    setSwing(preset.swing);
    setPayload(normalizePayloadToV2(preset.payload));
    logDev(`Loaded preset: ${key}`);
    flashStatus(`Loaded "${key.replace(/_/g, ' ')}" preset.`);
  };

  const handleSaveProject = async () => {
    setSaving(true);
    const cleanTitle = projectTitle.trim().slice(0, 120) || 'Untitled Project';
    const synced = syncLegacySnapshot(payload);
    recordVersionSnapshot(cleanTitle, synced);

    if (env === 'demo' || !user) {
      try {
        const listRaw = localStorage.getItem(GUEST_STORAGE_KEY);
        const list: SavedGuestProject[] = listRaw ? JSON.parse(listRaw) : [];
        const item: SavedGuestProject = {
          id: projectId,
          title: cleanTitle,
          bpm,
          swing,
          payload: synced,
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
        assignmentId: displayedAssignment?.id || '',
        title: cleanTitle,
        bpm: Math.round(bpm),
        swing: Math.round(swing),
        patternPayload: synced,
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

  const handleLoadProject = (proj: {
    id: string;
    title: string;
    bpm: number;
    swing: number;
    payload: DawPatternPayload;
  }) => {
    handleStop();
    pushUndo();
    setProjectId(proj.id);
    setProjectTitle(proj.title);
    setBpm(proj.bpm);
    setSwing(proj.swing);
    setPayload(normalizePayloadToV2(proj.payload));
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
      const blob = await audioEngine.renderToWav(syncLegacySnapshot(payload), bpm, swing, playScope);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${projectTitle.replace(/[^a-zA-Z0-9_-]/g, '_') || 'lukulu_mix'}_${playScope}.wav`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setHasExportedWav(true);
      logDev(`Exported wet ${playScope} WAV (${(blob.size / 1024).toFixed(0)} KB)`);
      flashStatus(`Exported wet stereo WAV (${playScope === 'song' ? '8-bar song' : `${patternLength}-step pattern`}).`);
    } catch (err) {
      logDev(`Export error: ${err instanceof Error ? err.message : String(err)}`);
      flashStatus('Unable to export audio in this browser.');
    } finally {
      setExporting(false);
    }
  };

  const interactions = useMemo(
    () => ({
      hasPlayed,
      hasSaved,
      hasExportedWav,
      hasAdjustedTempo,
      hasAdjustedMixer,
      hasAdjustedSynth,
    }),
    [hasPlayed, hasSaved, hasExportedWav, hasAdjustedTempo, hasAdjustedMixer, hasAdjustedSynth]
  );

  // Live dynamic validator driven by Lukulu Learning Bridge
  const liveReport = useMemo(
    () =>
      validateAssignmentPayload(
        displayedAssignment?.id ?? 'assign-afrohouse-drums',
        bpm,
        payload,
        interactions,
        displayedAssignment?.passingScore ?? 70
      ),
    [displayedAssignment, bpm, payload, interactions]
  );

  const audioExamples = useMemo(
    () => getAssignmentAudioExamples(displayedAssignment?.id ?? 'assign-afrohouse-drums'),
    [displayedAssignment]
  );

  const handleFocusTask = (check: BridgeCheckResult) => {
    if (check.targetWorkspace) setActiveTab(check.targetWorkspace);
    if (check.targetControlId) {
      setHighlightedControlId(check.targetControlId);
      setTimeout(() => setHighlightedControlId((cur) => (cur === check.targetControlId ? null : cur)), 3000);
    }
  };

  const handleSubmitAssignment = async () => {
    if (!user || !displayedAssignment) {
      flashStatus('Sign in to your student account to submit practical assignments.');
      return;
    }
    setSubmitting(true);
    const subId = makeSafeId('sub');
    const synced = syncLegacySnapshot(payload);
    try {
      await handleSaveProject();

      // Request authoritative server-side pattern validation
      let verifiedReport: BridgeValidationReport = liveReport;
      try {
        const res = await fetch('/api/submissions/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            assignmentId: displayedAssignment.id,
            bpm: Math.round(bpm),
            patternPayload: synced,
            interactions: { ...interactions, hasSaved: true },
            passingScore: displayedAssignment.passingScore ?? 70,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as ServerSubmissionValidationResponse;
          verifiedReport = data.report;
          setServerVerifiedReport(data.report);
          logDev(`Server check verified (${data.report.percent}% · digest ${data.receiptDigest.slice(0, 8)})`);
        }
      } catch {
        // Fallback when running static preview without API server
        logDev('API validation route unavailable — submitted for manual instructor review.');
      }

      const combinedNotes = [
        submissionNote.trim(),
        `[Auto-check summary: ${verifiedReport.passedCount}/${verifiedReport.totalCount} criteria (${verifiedReport.percent}%)]`,
      ]
        .filter(Boolean)
        .join('\n\n')
        .slice(0, 2000);

      await setDoc(doc(db, 'submissions', subId), {
        id: subId,
        userId: user.uid,
        studentName: (profile?.displayName || user.displayName || 'Student').slice(0, 120),
        assignmentId: displayedAssignment.id,
        assignmentTitle: displayedAssignment.title,
        courseId: displayedAssignment.courseId,
        projectId,
        projectTitle: projectTitle.trim().slice(0, 120) || 'Untitled Project',
        notes: combinedNotes,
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
        detail: `Project: ${projectTitle} (${verifiedReport.percent}% check)`,
        createdAt: serverTimestamp(),
      });
      setSubmissionNote('');
      flashStatus('Assignment validated and submitted for instructor review.');
      onSubmitted?.();
    } catch (err) {
      flashStatus('Unable to submit assignment right now.');
      handleFirestoreError(err, OperationType.CREATE, `submissions/${subId}`);
    } finally {
      setSubmitting(false);
    }
  };

  // Keyboard shortcuts
  const shortcutHandlersRef = useRef({
    togglePlay: () => (isPlaying ? handleStop() : handlePlay()),
    save: () => void handleSaveProject(),
    exportWav: () => void handleExportWav(),
    undo: () => handleUndo(),
    redo: () => handleRedo(),
  });
  shortcutHandlersRef.current = {
    togglePlay: () => (isPlaying ? handleStop() : handlePlay()),
    save: () => void handleSaveProject(),
    exportWav: () => void handleExportWav(),
    undo: () => handleUndo(),
    redo: () => handleRedo(),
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
      } else if (mod && e.shiftKey && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        shortcutHandlersRef.current.redo();
      } else if (mod && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        shortcutHandlersRef.current.undo();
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

  const showTheoryPane = leftPaneOpen && studioMode !== 'free' && Boolean(displayedAssignment);
  const showTasksPane = rightPaneOpen && Boolean(displayedAssignment);

  return (
    <div className="daw-scope bg-[#101012] text-[#F4F4F5] min-h-screen flex flex-col">
      {/* Main DAW Toolbar */}
      <div className="bg-[#17171A] border-b border-[#2C2C33] px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {onExit && (
            <button
              type="button"
              onClick={() => {
                handleStop();
                onExit();
              }}
              className="text-xs font-medium text-[#B0B0BA] hover:text-white px-2.5 py-1.5 rounded-md border border-[#2C2C33] hover:border-[#45454F] cursor-pointer whitespace-nowrap"
            >
              Exit Studio
            </button>
          )}
          <button
            type="button"
            onClick={() => setLeftPaneOpen((v) => !v)}
            className="p-1.5 text-[#A1A1AA] hover:text-white border border-[#2C2C33] rounded-lg cursor-pointer"
            title="Toggle Theory & Audio Examples pane"
            aria-label="Toggle Theory pane"
          >
            {leftPaneOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-display text-sm font-semibold text-[#C9964B] whitespace-nowrap">
              Lukulu Studio
            </span>
            <span className="text-[#3C3C45] hidden sm:inline" aria-hidden="true">·</span>
            <input
              type="text"
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              maxLength={120}
              aria-label="Project title"
              className="hidden sm:block bg-transparent text-sm font-medium text-white border-b border-transparent hover:border-[#3C3C45] focus:border-[#C9964B] outline-none w-36 md:w-48 truncate"
            />
          </div>
        </div>

        {/* Transport Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            data-control-id="transport-play"
            className={`inline-flex items-center bg-[#101012] border border-[#2C2C33] rounded-lg p-0.5 ${
              highlightedControlId === 'transport-play' ? 'ring-2 ring-[#C9964B]' : ''
            }`}
          >
            <button
              type="button"
              onClick={handleStop}
              className="p-2 text-[#B0B0BA] hover:text-white cursor-pointer"
              title="Stop & rewind"
              aria-label="Stop and rewind"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>
            <button
              type="button"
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
              type="button"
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
            type="button"
            onClick={() => setMetronomeOn((v) => !v)}
            className={`px-2.5 py-1.5 text-xs rounded-lg border cursor-pointer ${
              metronomeOn
                ? 'bg-[#2A2216] border-[#C9964B] text-[#C9964B]'
                : 'bg-[#101012] border-[#2C2C33] text-[#A1A1AA] hover:text-white'
            }`}
            title="Toggle metronome click (Ctrl/Cmd+M)"
          >
            Click
          </button>

          <button
            type="button"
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
              type="button"
              onClick={() => setPlayScope('pattern')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${
                playScope === 'pattern' ? 'bg-[#1F1F24] text-[#C9964B]' : 'text-[#A1A1AA]'
              }`}
            >
              Pat
            </button>
            <button
              type="button"
              onClick={() => setPlayScope('song')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${
                playScope === 'song' ? 'bg-[#1F1F24] text-[#C9964B]' : 'text-[#A1A1AA]'
              }`}
            >
              Song
            </button>
          </div>

          <div
            data-control-id="transport-bpm"
            className={`flex items-center gap-2 px-3 py-1.5 bg-[#101012] border border-[#2C2C33] rounded-lg ${
              highlightedControlId === 'transport-bpm' ? 'ring-2 ring-[#C9964B]' : ''
            }`}
          >
            <span className="text-[11px] text-[#7A7A85]">BPM</span>
            <input
              type="range"
              min={70}
              max={160}
              value={bpm}
              onChange={(e) => {
                setBpm(Number(e.target.value));
                setHasAdjustedTempo(true);
              }}
              className="studio-slider w-16"
              aria-label="Tempo BPM"
            />
            <span className="font-mono text-xs text-white tabular-nums w-7 text-right">{bpm}</span>
          </div>

          <div className="hidden 2xl:flex items-center px-3 py-1.5 bg-[#101012] border border-[#2C2C33] rounded-lg font-mono text-xs text-[#A1A1AA] tabular-nums">
            <span>4/4</span>
            <span className="mx-2 text-[#3C3C45]">·</span>
            <span>B{currentBar + 1}:S{String(currentStep + 1).padStart(2, '0')}</span>
          </div>
        </div>

        {/* Undo/Redo + Save / Load / Export */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="p-1.5 text-[#A1A1AA] hover:text-white disabled:opacity-35 border border-[#2C2C33] rounded-lg cursor-pointer"
            title="Undo (Ctrl/Cmd+Z)"
            aria-label="Undo"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            className="p-1.5 text-[#A1A1AA] hover:text-white disabled:opacity-35 border border-[#2C2C33] rounded-lg cursor-pointer"
            title="Redo (Ctrl/Cmd+Shift+Z)"
            aria-label="Redo"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setShowLoadModal(true)}
            className="px-2.5 py-1.5 text-xs font-medium text-[#E4E4E7] bg-[#1F1F24] border border-[#2C2C33] rounded-lg hover:border-[#45454F] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Load</span>
          </button>
          <button
            type="button"
            data-control-id="toolbar-save"
            onClick={() => void handleSaveProject()}
            disabled={saving}
            className={`px-3 py-1.5 text-xs font-semibold text-[#101012] bg-[#C9964B] rounded-lg hover:bg-[#DEAB62] disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer ${
              highlightedControlId === 'toolbar-save' ? 'ring-2 ring-white' : ''
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button
            type="button"
            data-control-id="toolbar-wav"
            onClick={() => void handleExportWav()}
            disabled={exporting}
            className={`hidden sm:inline-flex px-2.5 py-1.5 text-xs font-medium text-white bg-[#1F1F24] border border-[#2C2C33] rounded-lg hover:border-[#C9964B]/60 items-center gap-1.5 cursor-pointer ${
              highlightedControlId === 'toolbar-wav' ? 'ring-2 ring-[#C9964B]' : ''
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            {exporting ? 'Rendering...' : 'WAV'}
          </button>
          <button
            type="button"
            onClick={() => setRightPaneOpen((v) => !v)}
            className="p-1.5 text-[#A1A1AA] hover:text-white border border-[#2C2C33] rounded-lg cursor-pointer"
            title="Toggle Guided Tasks pane"
            aria-label="Toggle Guided Tasks pane"
          >
            {rightPaneOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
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
            { id: 'mixer', label: 'Mixer & Synth', keyHint: 'F9', icon: Sliders },
            { id: 'browser', label: 'Presets', keyHint: 'F8', icon: BookOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            const isSpot = highlightedControlId === `tab-${tab.id}`;
            return (
              <button
                key={tab.id}
                type="button"
                data-control-id={`tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id as DawWorkspaceView)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  activeTab === tab.id ? 'bg-[#1F1F24] text-[#C9964B]' : 'text-[#A1A1AA] hover:text-white'
                } ${isSpot ? 'ring-2 ring-[#C9964B]' : ''}`}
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
          {statusMessage ? (
            <span className="text-[#C9964B]">{statusMessage}</span>
          ) : (
            autosaveStatus && <span className="text-[#7A7A85] hidden md:inline">{autosaveStatus}</span>
          )}
          <button
            type="button"
            onClick={() => setShowShortcutsModal(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#2C2C33] rounded-md text-[#A1A1AA] hover:text-[#C9964B] hover:border-[#C9964B]/50 cursor-pointer"
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Shortcuts</span>
          </button>
          <span className="text-[#7A7A85] hidden lg:inline">
            {env === 'demo' && 'Guest · Local'}
            {env === 'student' && 'Student · Cloud'}
            {env === 'developer' && 'Dev Diagnostics'}
          </span>
          {isInstructor && (
            <button
              type="button"
              onClick={() => setEnv((e) => (e === 'developer' ? environment : 'developer'))}
              className="inline-flex items-center gap-1 text-[#A1A1AA] hover:text-[#C9964B] cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5" />
              {env === 'developer' ? 'Close Dev' : 'Dev'}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Advisory */}
      <div className="md:hidden px-4 py-2 bg-[#1D1914] border-b border-[#3A3022] text-[11px] text-[#E3C08D]">
        Best experienced on laptop, desktop, or wide tablet. Swipe horizontally inside studio grids on phones.
      </div>

      {/* 3-Pane Guided Studio Layout: Left Theory · Center DAW · Right Guided Tasks */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {showTheoryPane && displayedAssignment && (
          <LessonTheoryPane
            assignment={displayedAssignment}
            bpm={bpm}
            audioExamples={audioExamples}
            onOpenTheoryLesson={onOpenTheoryLesson}
          />
        )}

        <div className="flex-1 p-4 lg:p-5 overflow-x-auto min-w-0">
          {activeTab === 'channel-rack' && (
            <ChannelRackView
              tracks={activeTracks}
              patterns={patterns}
              activePatternId={activePatternId}
              onSelectPattern={handleSelectPattern}
              onDuplicatePattern={handleDuplicatePattern}
              onAddPattern={handleAddPattern}
              patternLength={patternLength}
              onChangePatternLength={(len) => mutateActivePattern((pat) => ({ ...pat, length: len }))}
              swing={swing}
              onChangeSwing={setSwing}
              newChannelType={newChannelType}
              onChangeNewChannelType={setNewChannelType}
              onAddChannel={handleAddChannel}
              onRemoveChannel={handleRemoveChannel}
              onUpdateTrack={handleUpdateTrack}
              onToggleStep={handleToggleStep}
              onUploadSample={(id, f) => void handleUploadSample(id, f)}
              onOpenMelodicTrack={(trackId) => {
                setSelectedTrackId(trackId);
                setActiveTab('piano-roll');
              }}
              isPlaying={isPlaying}
              currentStep={currentStep}
              highlightedControlId={highlightedControlId}
            />
          )}

          {activeTab === 'piano-roll' && (
            <PianoRollView
              tracks={activeTracks}
              notes={activeNotes}
              selectedTrackId={selectedTrackId}
              onSelectTrack={setSelectedTrackId}
              selectedNoteId={selectedNoteId}
              onSelectNote={setSelectedNoteId}
              selectedScale={selectedScale}
              onChangeScale={setSelectedScale}
              onToggleNote={handleToggleNote}
              onUpdateSelectedNote={(patch) => {
                if (!selectedNoteId) return;
                mutateActivePattern((pat) => ({
                  ...pat,
                  notes: pat.notes.map((n) => (n.id === selectedNoteId ? { ...n, ...patch } : n)),
                }));
              }}
              onDeleteSelectedNote={() => {
                if (!selectedNoteId) return;
                mutateActivePattern((pat) => ({
                  ...pat,
                  notes: pat.notes.filter((n) => n.id !== selectedNoteId),
                }));
                setSelectedNoteId(null);
              }}
              onStampChord={(chordLabel, notesToAdd, root, stepPos) => {
                mutateActivePattern((pat) => ({
                  ...pat,
                  notes: [
                    ...pat.notes.filter(
                      (n) =>
                        !notesToAdd.some(
                          (added) =>
                            n.trackId === added.trackId && n.step === added.step && n.pitch === added.pitch
                        )
                    ),
                    ...notesToAdd,
                  ],
                }));
                flashStatus(`Stamped ${midiLabel(root)} ${chordLabel} chord on Step ${stepPos + 1}.`);
              }}
              onClearTrackNotes={() => {
                mutateActivePattern((pat) => ({
                  ...pat,
                  notes: pat.notes.filter((n) => n.trackId !== selectedTrackId),
                }));
                setSelectedNoteId(null);
              }}
              isPlaying={isPlaying}
              currentStep={currentStep}
            />
          )}

          {activeTab === 'playlist' && (
            <PlaylistView
              tracks={activeTracks}
              patterns={patterns}
              playlist={payload.playlist}
              selectedClipId={selectedClipId}
              currentBar={currentBar}
              onJumpToBar={(bar) => {
                playheadRef.current = { step: 0, bar };
                setCurrentBar(bar);
                setCurrentStep(0);
              }}
              onCellClick={handlePlaylistCellClick}
              onModifyClip={handleModifyClip}
              onAssignClipPattern={(clipId, patId) => {
                pushUndo();
                setPayload((prev) => ({
                  ...prev,
                  playlist: prev.playlist.map((b) => (b.id === clipId ? { ...b, patternId: patId } : b)),
                }));
              }}
              onSwitchToSong={() => setPlayScope('song')}
            />
          )}

          {activeTab === 'mixer' && (
            <MixerView
              tracks={activeTracks}
              masterVolume={payload.masterVolume}
              isPlaying={isPlaying}
              onUpdateTrack={handleUpdateTrack}
              onChangeMasterVolume={(vol) =>
                setPayload((prev) => ({ ...prev, masterVolume: vol }))
              }
              onSynthTweak={() => setHasAdjustedSynth(true)}
            />
          )}

          {activeTab === 'browser' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-[#151518] border border-[#2C2C33] rounded-xl p-5 space-y-4">
                <div>
                  <h2 className="font-display text-base font-semibold">Module Presets (M01–M08)</h2>
                  <p className="text-xs text-[#7A7A85]">Original synthesized presets—no copyrighted third-party packs.</p>
                </div>
                <div className="space-y-2">
                  {[
                    { key: 'workspace_setup', name: 'M01 — Starter Workspace', meta: '112 BPM · Clean' },
                    { key: 'afrohouse_drums', name: 'M02 — Afro House Drums', meta: '120 BPM · 18% Swing' },
                    { key: 'midi_melody', name: 'M03 — A Minor Melody Lab', meta: '118 BPM · 12% Swing' },
                    { key: 'bassline_harmony', name: 'M04 — Bassline & Harmony', meta: '120 BPM · 14% Swing' },
                    { key: 'full_arrangement', name: 'M05 — 8-Bar Arrangement', meta: '120 BPM · Full' },
                    { key: 'sound_design', name: 'M06 — Synth Shaping Patch', meta: '120 BPM · ADSR' },
                    { key: 'mix_balance', name: 'M07 — Unmixed Session', meta: '120 BPM · Flat EQ' },
                    { key: 'final_master', name: 'M08 — Pre-Export Bounce', meta: '120 BPM · 88% Out' },
                  ].map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => handleLoadPreset(p.key as PracticalAssignment['presetKey'])}
                      className="w-full flex items-center justify-between px-3.5 py-2 bg-[#1F1F24] border border-[#2C2C33] hover:border-[#C9964B] rounded-lg text-left cursor-pointer"
                    >
                      <span className="text-xs font-medium">{p.name}</span>
                      <span className="text-[11px] text-[#7A7A85] font-mono">{p.meta}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#151518] border border-[#2C2C33] rounded-xl p-5 space-y-4">
                <div>
                  <h2 className="font-display text-base font-semibold">Voice Library &amp; Preview</h2>
                  <p className="text-xs text-[#7A7A85]">Click any channel to trigger live Web Audio synthesis.</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {activeTracks.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        audioEngine.triggerTrackHit(
                          t,
                          t.type === 'bass' ? 45 : t.type === 'chord' ? 57 : 69,
                          0.88,
                          0.35
                        )
                      }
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

          {env === 'developer' && isInstructor && (
            <div className="mt-6 bg-[#151518] border border-[#C9964B]/50 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-[#C9964B]">Developer Diagnostics</h3>
                <button
                  type="button"
                  onClick={() => {
                    if (activeTracks[0]) audioEngine.triggerTrackHit(activeTracks[0], undefined, 0.9);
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
                  <p className="text-[#7A7A85]">Patterns</p>
                  <p className="font-mono tabular-nums">{patterns.length}</p>
                </div>
                <div className="bg-[#1F1F24] p-3 rounded-lg">
                  <p className="text-[#7A7A85]">Last Error</p>
                  <p className="font-mono truncate">{audioEngine.lastError || 'None'}</p>
                </div>
              </div>
              <div className="bg-[#101012] border border-[#2C2C33] rounded-lg p-3 font-mono text-[11px] text-[#A1A1AA] max-h-28 overflow-y-auto space-y-1">
                {devLogs.map((l, i) => (
                  <p key={i}>{l}</p>
                ))}
              </div>
            </div>
          )}
        </div>

        {showTasksPane && displayedAssignment && (
          <GuidedTasksPane
            assignment={displayedAssignment}
            studioMode={studioMode}
            onChangeMode={setStudioMode}
            report={liveReport}
            serverVerifiedReport={serverVerifiedReport}
            onFocusTask={handleFocusTask}
            env={env}
            isSignedIn={Boolean(user)}
            submissionNote={submissionNote}
            onSubmissionNoteChange={setSubmissionNote}
            submitting={submitting}
            onSubmitAssignment={() => void handleSubmitAssignment()}
          />
        )}
      </div>

      {showLoadModal && (
        <LoadProjectsModal
          env={env}
          guestProjects={guestProjects}
          studentProjects={studentProjects}
          versionHistory={versionHistory}
          onClose={() => setShowLoadModal(false)}
          onLoadProject={handleLoadProject}
          onDeleteGuest={handleDeleteGuest}
          onDeleteStudent={(id) => void handleDeleteStudent(id)}
          onRestoreVersion={(snap) =>
            handleLoadProject({
              id: projectId,
              title: snap.title,
              bpm: snap.bpm,
              swing: snap.swing,
              payload: snap.payload,
            })
          }
        />
      )}

      {showShortcutsModal && <ShortcutsModal onClose={() => setShowShortcutsModal(false)} />}
    </div>
  );
}
