import type { DawPattern, DawPatternPayload, DawTrack, PianoRollNote } from '../types/academy';
import type {
  BridgeAudioExample,
  BridgeCheckResult,
  BridgeInteractionState,
  BridgeValidationReport,
} from '../types/learningBridge';
import { getActiveNotes, getActiveTrackSteps } from '../types/learningBridge.ts';

const AMIN_PITCH_CLASSES = new Set([9, 11, 0, 2, 4, 5, 7]); // A B C D E F G

/** Ensures any v1 single-pattern project loads smoothly into the v2 multi-pattern studio */
export function normalizePayloadToV2(payload: DawPatternPayload): DawPatternPayload {
  const len: 16 | 32 = payload.patternLength === 32 ? 32 : 16;
  const normalizedTracks: DawTrack[] = payload.tracks.map((t) => ({
    ...t,
    resonance: t.resonance ?? 1.4,
    attack: t.attack ?? (t.type === 'chord' ? 0.03 : 0.012),
    decay: t.decay ?? 0.22,
    release: t.release ?? (t.type === 'chord' ? 0.35 : 0.22),
    eqLow: t.eqLow ?? 0,
    eqMid: t.eqMid ?? 0,
    eqHigh: t.eqHigh ?? 0,
    steps: t.steps.length < 32 ? [...t.steps, ...Array(32 - t.steps.length).fill(false)] : t.steps.slice(0, 32),
  }));

  if (payload.patterns && payload.patterns.length > 0) {
    const activeId =
      payload.activePatternId && payload.patterns.some((p) => p.id === payload.activePatternId)
        ? payload.activePatternId
        : payload.patterns[0].id;
    return {
      ...payload,
      schemaVersion: 2,
      tracks: normalizedTracks,
      activePatternId: activeId,
      patternLength: payload.patterns.find((p) => p.id === activeId)?.length ?? len,
    };
  }

  const stepsByTrack: Record<string, boolean[]> = {};
  normalizedTracks.forEach((t) => {
    stepsByTrack[t.id] = [...t.steps];
  });

  const pat1: DawPattern = {
    id: 'pat-1',
    name: 'Pattern 1 — Main',
    length: len,
    stepsByTrack,
    notes: payload.notes ? payload.notes.map((n) => ({ ...n })) : [],
  };
  const emptySteps: Record<string, boolean[]> = {};
  normalizedTracks.forEach((t) => {
    emptySteps[t.id] = Array(32).fill(false);
  });
  const pat2: DawPattern = {
    id: 'pat-2',
    name: 'Pattern 2 — Variation',
    length: len,
    stepsByTrack: Object.fromEntries(Object.entries(stepsByTrack).map(([k, v]) => [k, [...v]])),
    notes: payload.notes ? payload.notes.map((n) => ({ ...n })) : [],
  };
  const pat3: DawPattern = {
    id: 'pat-3',
    name: 'Pattern 3 — Breakdown',
    length: len,
    stepsByTrack: emptySteps,
    notes: [],
  };

  return {
    ...payload,
    schemaVersion: 2,
    tracks: normalizedTracks,
    patterns: [pat1, pat2, pat3],
    activePatternId: 'pat-1',
    patternLength: len,
    playlist: payload.playlist.map((b) => ({ ...b, patternId: b.patternId ?? 'pat-1' })),
  };
}

/** Keeps legacy v1 fields (`track.steps`, `payload.notes`) synced with the active pattern */
export function syncLegacySnapshot(payload: DawPatternPayload): DawPatternPayload {
  const active = payload.patterns?.find((p) => p.id === payload.activePatternId) ?? payload.patterns?.[0];
  if (!active) return payload;
  return {
    ...payload,
    patternLength: active.length,
    notes: active.notes,
    tracks: payload.tracks.map((t) => ({
      ...t,
      steps: active.stepsByTrack[t.id] ?? t.steps,
    })),
  };
}

export function getAssignmentAudioExamples(assignmentId: string): BridgeAudioExample[] {
  switch (assignmentId) {
    case 'assign-workspace-setup':
      return [
        { id: 'kick', label: 'Single Kick', description: 'Hear the low-end pulse anchor.' },
        { id: 'four-on-floor', label: '120 BPM Pulse', description: 'Quarter-note timing reference.' },
      ];
    case 'assign-afrohouse-drums':
      return [
        { id: 'kick', label: 'Kick Drum', description: 'Single punchy low-end kick hit.' },
        { id: 'four-on-floor', label: '4-on-Floor', description: 'Steps 1, 5, 9, and 13.' },
        { id: 'backbeat', label: 'Kick + Clap', description: 'Backbeat anchor on 2 and 4.' },
        { id: 'afro-hats', label: 'Afro Hats', description: 'Closed + off-beat open hats.' },
        { id: 'afro-perc', label: 'Syncopation', description: 'Off-grid percussion bounce.' },
      ];
    case 'assign-midi-melody':
      return [
        { id: 'amin-chord', label: 'A Minor Chord', description: 'A–C–E harmonic home.' },
        { id: 'lead-motif', label: 'Lead Motif', description: 'Call-and-response melody.' },
      ];
    case 'assign-bassline-harmony':
      return [
        { id: 'amin-chord', label: 'A Minor Chord', description: 'Listen to root A underneath.' },
        { id: 'bass-groove', label: 'Sub Bass Line', description: 'Root progression A–C–G.' },
      ];
    case 'assign-sound-design':
      return [
        { id: 'lead-motif', label: 'Pluck Example', description: 'Short filter decay envelope.' },
        { id: 'amin-chord', label: 'Warm Pad', description: 'Longer attack & smooth filter.' },
      ];
    default:
      return [
        { id: 'backbeat', label: 'Drum Anchor', description: 'Kick + clap reference.' },
        { id: 'bass-groove', label: 'Bass Pocket', description: 'Sub foundation groove.' },
        { id: 'amin-chord', label: 'Harmony Ref', description: 'Warm A minor chord.' },
      ];
  }
}

export function getSuggestedWorkspace(assignmentId: string) {
  switch (assignmentId) {
    case 'assign-midi-melody':
    case 'assign-bassline-harmony':
      return 'piano-roll' as const;
    case 'assign-full-arrangement':
      return 'playlist' as const;
    case 'assign-sound-design':
    case 'assign-mix-balance':
    case 'assign-final-master':
      return 'mixer' as const;
    default:
      return 'channel-rack' as const;
  }
}

function buildReport(assignmentId: string, checks: BridgeCheckResult[], passThreshold = 70): BridgeValidationReport {
  const passedCount = checks.filter((c) => c.done).length;
  const totalCount = Math.max(1, checks.length);
  const percent = Math.round((passedCount / totalCount) * 100);
  const passed = percent >= passThreshold;
  const summary = passed
    ? `Passed automated check (${passedCount}/${totalCount} criteria, ${percent}%). Ready for instructor review.`
    : `${passedCount}/${totalCount} criteria met (${percent}%). Target ${passThreshold}% — follow the highlighted feedback to finish.`;
  return { assignmentId, checks, passedCount, totalCount, percent, passed, summary };
}

/**
 * Shared deterministic validator used identically on the client (live Guided Mode diagnostics)
 * and on the server (/api/submissions/validate) so students cannot spoof completion status.
 */
export function validateAssignmentPayload(
  assignmentId: string,
  bpm: number,
  rawPayload: DawPatternPayload,
  interactions: Partial<BridgeInteractionState> = {},
  passingScore = 70
): BridgeValidationReport {
  const payload = syncLegacySnapshot(rawPayload);
  const tracks = payload.tracks ?? [];
  const patternLen = payload.patternLength ?? 16;
  const notes: PianoRollNote[] = getActiveNotes(payload);
  const playlist = payload.playlist ?? [];

  const getAllStepsCount = (types: string[]) =>
    tracks
      .filter((t) => types.includes(t.type))
      .reduce((acc, t) => acc + getActiveTrackSteps(payload, t).slice(0, patternLen).filter(Boolean).length, 0);

  if (assignmentId === 'assign-workspace-setup') {
    const checks: BridgeCheckResult[] = [
      {
        id: 'bpm',
        label: 'Configure tempo between 110 and 130 BPM',
        done: bpm >= 110 && bpm <= 130,
        feedback:
          bpm >= 110 && bpm <= 130
            ? `Tempo set to ${bpm} BPM.`
            : `Tempo is ${bpm} BPM — adjust the BPM slider into 110–130 BPM.`,
        targetControlId: 'transport-bpm',
      },
      {
        id: 'kick-any',
        label: 'Program at least 1 kick hit in the Channel Rack',
        done: getAllStepsCount(['kick']) >= 1,
        feedback:
          getAllStepsCount(['kick']) >= 1
            ? 'Kick pattern active.'
            : 'Click any step on the Kick Drum row to hear your first hit.',
        targetWorkspace: 'channel-rack',
        targetControlId: 'rack-kick',
      },
      {
        id: 'play',
        label: 'Audition your workspace with Play (Space)',
        done: Boolean(interactions.hasPlayed),
        feedback: interactions.hasPlayed ? 'Playback auditioned.' : 'Press Play or Spacebar to hear the engine.',
        targetControlId: 'transport-play',
      },
      {
        id: 'save',
        label: 'Save your starter project',
        done: Boolean(interactions.hasSaved),
        feedback: interactions.hasSaved ? 'Project saved.' : 'Click Save (Ctrl/Cmd+S) to keep your project.',
        targetControlId: 'toolbar-save',
      },
    ];
    return buildReport(assignmentId, checks, passingScore);
  }

  if (assignmentId === 'assign-midi-melody') {
    const leadNotes = notes.filter((n) => {
      const tt = tracks.find((t) => t.id === n.trackId)?.type;
      return tt === 'lead' || tt === 'chord';
    });
    const outOfScale = leadNotes.filter((n) => !AMIN_PITCH_CLASSES.has(n.pitch % 12));
    const hasSpace = leadNotes.length >= 4 && new Set(leadNotes.map((n) => n.step)).size < 14;
    const velocities = leadNotes.map((n) => Math.round(n.velocity * 100));
    const hasVelDynamic = velocities.length >= 2 && Math.max(...velocities) - Math.min(...velocities) >= 10;

    const checks: BridgeCheckResult[] = [
      {
        id: 'note-count',
        label: 'Write at least 5 melody/chord notes in Piano Roll',
        done: leadNotes.length >= 5,
        feedback:
          leadNotes.length >= 5
            ? `${leadNotes.length} notes written.`
            : `Currently ${leadNotes.length} melodic notes — open Piano Roll (F7) and add ${5 - leadNotes.length} more.`,
        targetWorkspace: 'piano-roll',
        targetControlId: 'tab-piano-roll',
      },
      {
        id: 'in-scale',
        label: 'Keep melody inside the A minor scale (white keys)',
        done: leadNotes.length >= 4 && outOfScale.length === 0,
        feedback:
          leadNotes.length < 4
            ? 'Add at least 4 notes to verify scale lock.'
            : outOfScale.length === 0
            ? 'All notes sit cleanly inside A minor.'
            : `${outOfScale.length} note(s) fall outside A minor — stick to highlighted A minor rows.`,
        targetWorkspace: 'piano-roll',
      },
      {
        id: 'breathing',
        label: 'Leave intentional rests for call-and-response phrasing',
        done: hasSpace,
        feedback: hasSpace
          ? 'Good rhythmic breathing space between phrases.'
          : 'Avoid filling every step — leave rests so the motif breathes.',
        targetWorkspace: 'piano-roll',
      },
      {
        id: 'velocity',
        label: 'Vary note velocities by at least 10% for human feel',
        done: hasVelDynamic,
        feedback: hasVelDynamic
          ? 'Velocity dynamics give your phrase expression.'
          : 'Click a note in Piano Roll and move its Vel slider so hits accent differently.',
        targetWorkspace: 'piano-roll',
      },
      {
        id: 'play',
        label: 'Audition melody over drums with Play',
        done: Boolean(interactions.hasPlayed),
        feedback: interactions.hasPlayed ? 'Melody auditioned.' : 'Press Play to hear your melody over the beat.',
        targetControlId: 'transport-play',
      },
      {
        id: 'save',
        label: 'Save your project',
        done: Boolean(interactions.hasSaved),
        feedback: interactions.hasSaved ? 'Project saved.' : 'Save your project before submitting.',
        targetControlId: 'toolbar-save',
      },
    ];
    return buildReport(assignmentId, checks, passingScore);
  }

  if (assignmentId === 'assign-bassline-harmony') {
    const bassNotes = notes.filter((n) => tracks.find((t) => t.id === n.trackId)?.type === 'bass');
    const inScaleBass = bassNotes.filter((n) => AMIN_PITCH_CLASSES.has(n.pitch % 12));
    const hasRootA = bassNotes.some((n) => n.pitch % 12 === 9);
    const hasHarmony = notes.some((n) => tracks.find((t) => t.id === n.trackId)?.type === 'chord');
    const checks: BridgeCheckResult[] = [
      {
        id: 'bass-count',
        label: 'Program at least 4 sub bass notes',
        done: bassNotes.length >= 4,
        feedback:
          bassNotes.length >= 4
            ? `${bassNotes.length} bass notes active.`
            : `Select Sub Bass in Piano Roll and add ${4 - bassNotes.length} more note(s).`,
        targetWorkspace: 'piano-roll',
      },
      {
        id: 'bass-root',
        label: 'Anchor the progression on root note A',
        done: hasRootA && inScaleBass.length === bassNotes.length,
        feedback: hasRootA
          ? inScaleBass.length === bassNotes.length
            ? 'Bass anchors on A and stays in key.'
            : 'Move out-of-key bass notes onto highlighted A minor rows.'
          : 'Place a bass note on A2 (MIDI 45) to ground your A minor harmony.',
        targetWorkspace: 'piano-roll',
      },
      {
        id: 'chord-layer',
        label: 'Layer at least one chord in Warm Keys',
        done: hasHarmony,
        feedback: hasHarmony ? 'Chords complement the bassline.' : 'Use the +Min chord stamp on Warm Keys to pair harmony.',
        targetWorkspace: 'piano-roll',
      },
      {
        id: 'play-save',
        label: 'Play and save your bass & harmony sketch',
        done: Boolean(interactions.hasPlayed && interactions.hasSaved),
        feedback:
          interactions.hasPlayed && interactions.hasSaved
            ? 'Auditioned and saved.'
            : 'Press Play to verify low-end balance, then click Save.',
        targetControlId: 'toolbar-save',
      },
    ];
    return buildReport(assignmentId, checks, passingScore);
  }

  if (assignmentId === 'assign-full-arrangement') {
    const spansEightBars = playlist.some((b) => b.barStart + b.barLength >= 8);
    const barCounts = Array.from({ length: 8 }, (_, bar) =>
      new Set(playlist.filter((b) => bar >= b.barStart && bar < b.barStart + b.barLength).map((b) => b.trackId)).size
    );
    const hasIntroSparse = barCounts[0] <= 4 && barCounts[0] >= 1;
    const hasPeakFull = Math.max(...barCounts.slice(3, 7)) >= Math.max(barCounts[0] + 1, 5);
    const distinctPatterns = new Set(playlist.map((b) => b.patternId || 'pat-1')).size;
    const checks: BridgeCheckResult[] = [
      {
        id: 'bars',
        label: 'Span the arrangement across all 8 bars',
        done: spansEightBars,
        feedback: spansEightBars
          ? 'Arrangement reaches Bar 8.'
          : 'Extend or place clips in the Playlist until they reach Bar 8.',
        targetWorkspace: 'playlist',
      },
      {
        id: 'intro',
        label: 'Start Bar 1 sparse (1–4 layers)',
        done: hasIntroSparse,
        feedback: hasIntroSparse
          ? `Bar 1 starts cleanly with ${barCounts[0]} layer(s).`
          : `Bar 1 currently has ${barCounts[0]} layers — strip it back to 1–4 elements for an intro.`,
        targetWorkspace: 'playlist',
      },
      {
        id: 'peak',
        label: 'Build energy to a fuller peak (Bars 4–7)',
        done: hasPeakFull,
        feedback: hasPeakFull
          ? `Peak section hits ${Math.max(...barCounts.slice(3, 7))} active layers.`
          : 'Bring in Bass, Chords, and Lead during Bars 4–7 so the energy climbs.',
        targetWorkspace: 'playlist',
      },
      {
        id: 'variation',
        label: 'Use at least 2 distinct patterns or dynamic bar gaps',
        done: distinctPatterns >= 2 || barCounts[7] < Math.max(...barCounts.slice(3, 7)),
        feedback:
          distinctPatterns >= 2 || barCounts[7] < Math.max(...barCounts.slice(3, 7))
            ? 'Clear section variation detected.'
            : 'Assign Pattern 2/3 to a clip or pull back a layer on Bar 8 for a turnaround.',
        targetWorkspace: 'playlist',
      },
      {
        id: 'save',
        label: 'Save your 8-bar arrangement',
        done: Boolean(interactions.hasSaved),
        feedback: interactions.hasSaved ? 'Project saved.' : 'Save your arrangement before submitting.',
        targetControlId: 'toolbar-save',
      },
    ];
    return buildReport(assignmentId, checks, passingScore);
  }

  if (assignmentId === 'assign-sound-design') {
    const synthTracks = tracks.filter((t) => t.type === 'bass' || t.type === 'chord' || t.type === 'lead');
    const shaped = synthTracks.some(
      (t) =>
        Math.abs((t.cutoff ?? 0.7) - 0.72) >= 0.08 ||
        (t.resonance ?? 1.4) >= 2.2 ||
        (t.attack ?? 0.012) >= 0.04 ||
        (t.release ?? 0.22) >= 0.4
    );
    const checks: BridgeCheckResult[] = [
      {
        id: 'filter-env',
        label: 'Shape Cutoff, Resonance, Attack, or Release on a synth',
        done: shaped || Boolean(interactions.hasAdjustedSynth),
        feedback:
          shaped || interactions.hasAdjustedSynth
            ? 'Original synth shaping detected.'
            : 'Open Mixer & EQ (F9) and tweak Cutoff, Reso, Attack, or Release on a melodic synth.',
        targetWorkspace: 'mixer',
      },
      {
        id: 'notes-play',
        label: 'Have at least 3 notes playing your shaped sound',
        done: notes.length >= 3,
        feedback: notes.length >= 3 ? `${notes.length} notes trigger your patch.` : 'Add at least 3 notes in Piano Roll.',
        targetWorkspace: 'piano-roll',
      },
      {
        id: 'play-save',
        label: 'Audition and save your custom sound patch',
        done: Boolean(interactions.hasPlayed && interactions.hasSaved),
        feedback:
          interactions.hasPlayed && interactions.hasSaved
            ? 'Auditioned and saved.'
            : 'Press Play to hear your patch, then click Save.',
        targetControlId: 'toolbar-save',
      },
    ];
    return buildReport(assignmentId, checks, passingScore);
  }

  if (assignmentId === 'assign-mix-balance' || assignmentId === 'assign-final-master') {
    const hasEqAdjustment = tracks.some(
      (t) => Math.abs(t.eqLow ?? 0) >= 2 || Math.abs(t.eqMid ?? 0) >= 2 || Math.abs(t.eqHigh ?? 0) >= 2
    );
    const hasPanSpread = tracks.some((t) => Math.abs(t.pan) >= 0.15);
    const hasSendFx = tracks.some((t) => t.reverb >= 0.15 || t.delay >= 0.15);
    const headroomOk = (payload.masterVolume ?? 0.82) <= 0.9;
    const checks: BridgeCheckResult[] = [
      {
        id: 'eq',
        label: 'Apply purposeful 3-band EQ cuts/boosts (±2 dB or more)',
        done: hasEqAdjustment,
        feedback: hasEqAdjustment ? 'EQ sculpting applied.' : 'Open Mixer (F9) and roll off muddy lows on hats/keys.',
        targetWorkspace: 'mixer',
      },
      {
        id: 'pan',
        label: 'Create stereo width with Pan (at least ±15)',
        done: hasPanSpread,
        feedback: hasPanSpread ? 'Stereo spread configured.' : 'Pan hi-hats or percussion slightly left/right.',
        targetWorkspace: 'mixer',
      },
      {
        id: 'fx',
        label: 'Use Reverb or Delay sends for depth',
        done: hasSendFx,
        feedback: hasSendFx ? 'Spatial sends active.' : 'Raise Rev or Dly sends gently on Clap, Keys, or Lead.',
        targetWorkspace: 'mixer',
      },
      {
        id: 'headroom',
        label: 'Keep Master Output at or below 90% headroom',
        done: headroomOk,
        feedback: headroomOk
          ? `Master Output at ${Math.round((payload.masterVolume ?? 0.82) * 100)}% leaves clean headroom.`
          : 'Lower Master Output to ≤ 90% to avoid digital clipping.',
        targetWorkspace: 'mixer',
      },
    ];
    if (assignmentId === 'assign-final-master') {
      checks.push({
        id: 'wav-export',
        label: 'Export a stereo WAV master bounce',
        done: Boolean(interactions.hasExportedWav),
        feedback: interactions.hasExportedWav
          ? 'Stereo WAV rendered with wet EQ, reverb, and delay.'
          : 'Click WAV in the top toolbar (Ctrl/Cmd+R) to render your final bounce.',
        targetControlId: 'toolbar-wav',
      });
    }
    return buildReport(assignmentId, checks, passingScore);
  }

  // Default: M02 — Rhythm & Drums: Afro House Beat (with detailed step-by-step diagnostics)
  const kickTracks = tracks.filter((t) => t.type === 'kick');
  const kickMissingBeats: number[] = [];
  let bestKickMissing = [1, 5, 9, 13];
  kickTracks.forEach((kt) => {
    const st = getActiveTrackSteps(payload, kt);
    const missing = [0, 4, 8, 12].filter((idx) => !st[idx]).map((idx) => idx + 1);
    if (missing.length < bestKickMissing.length) bestKickMissing = missing;
  });
  kickMissingBeats.push(...bestKickMissing);
  const hasFourOnFloor = kickTracks.length > 0 && bestKickMissing.length === 0;

  const backbeatTracks = tracks.filter((t) => t.type === 'clap' || t.type === 'snare');
  const hasBackbeat = backbeatTracks.some((t) => {
    const st = getActiveTrackSteps(payload, t);
    return Boolean(st[4] || st[12]);
  });

  const hatCount = getAllStepsCount(['hat', 'openhat']);
  const percCount = getAllStepsCount(['perc']);
  const coversEightBars = playlist.some((b) => b.barStart + b.barLength >= 8);

  const checks: BridgeCheckResult[] = [
    {
      id: 'bpm',
      label: 'Tempo between 118 and 124 BPM',
      done: bpm >= 118 && bpm <= 124,
      feedback:
        bpm >= 118 && bpm <= 124
          ? `Spot on at ${bpm} BPM — ideal Afro House pulse.`
          : bpm < 118
          ? `Currently ${bpm} BPM (a bit slow). Raise BPM toward 118–124.`
          : `Currently ${bpm} BPM (a bit fast). Lower BPM into 118–124.`,
      targetControlId: 'transport-bpm',
    },
    {
      id: 'kick',
      label: 'Kick programmed on beats 1–4 (steps 1, 5, 9, 13)',
      done: hasFourOnFloor,
      feedback: hasFourOnFloor
        ? 'Solid four-on-the-floor kick anchor.'
        : `Missing kick hit(s) on step(s): ${kickMissingBeats.join(', ')}. Activate those steps in Kick Drum.`,
      targetWorkspace: 'channel-rack',
      targetControlId: 'rack-kick',
    },
    {
      id: 'clap',
      label: 'Clap or snare added on beat 2 or 4 (step 5 or 13)',
      done: hasBackbeat,
      feedback: hasBackbeat
        ? 'Backbeat snap locks the groove.'
        : 'Add a Clap or Snare hit on step 5 (beat 2) and/or step 13 (beat 4).',
      targetWorkspace: 'channel-rack',
      targetControlId: 'rack-clap',
    },
    {
      id: 'hats',
      label: 'Hi-hat pattern active (2+ hits)',
      done: hatCount >= 2,
      feedback:
        hatCount >= 2
          ? `${hatCount} hi-hat hits driving forward momentum.`
          : 'Add at least 2 Closed or Open Hat hits (try off-beat steps 3, 7, 11, 15).',
      targetWorkspace: 'channel-rack',
      targetControlId: 'rack-hat',
    },
    {
      id: 'perc',
      label: 'Syncopated percussion layer added',
      done: percCount >= 1,
      feedback:
        percCount >= 1
          ? `${percCount} percussion hit(s) adding Afro House bounce.`
          : 'Activate off-beat hits on the Afro Perc channel (try steps 4, 7, 10, 14).',
      targetWorkspace: 'channel-rack',
      targetControlId: 'rack-perc',
    },
    {
      id: 'arr',
      label: 'Playlist arrangement spans 8 bars',
      done: coversEightBars,
      feedback: coversEightBars
        ? 'Arrangement spans all 8 bars.'
        : 'Open Playlist (F5) and extend a clip across bars 1 to 8.',
      targetWorkspace: 'playlist',
      targetControlId: 'tab-playlist',
    },
    {
      id: 'play',
      label: 'Auditioned pattern with transport Play',
      done: Boolean(interactions.hasPlayed),
      feedback: interactions.hasPlayed ? 'Groove auditioned.' : 'Press Play (Space) to listen critically to your beat.',
      targetControlId: 'transport-play',
    },
    {
      id: 'save',
      label: 'Project saved',
      done: Boolean(interactions.hasSaved),
      feedback: interactions.hasSaved ? 'Saved safely.' : 'Click Save (Ctrl/Cmd+S) to persist your exercise.',
      targetControlId: 'toolbar-save',
    },
  ];
  return buildReport(assignmentId, checks, passingScore);
}
