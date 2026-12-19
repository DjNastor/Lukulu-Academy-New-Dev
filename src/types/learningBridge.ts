import type { DawPatternPayload, DawTrack, DawTrackType, PianoRollNote } from './academy';

export type BridgeStudioMode = 'guided' | 'practice' | 'free' | 'assessment';

export type DawWorkspaceView = 'channel-rack' | 'piano-roll' | 'playlist' | 'mixer' | 'browser';

export type DemoExampleId =
  | 'kick'
  | 'four-on-floor'
  | 'backbeat'
  | 'afro-hats'
  | 'afro-perc'
  | 'bass-groove'
  | 'amin-chord'
  | 'lead-motif';

export interface BridgeAudioExample {
  id: DemoExampleId;
  label: string;
  description: string;
}

export interface BridgeCheckResult {
  id: string;
  label: string;
  done: boolean;
  /** Plain-language diagnostic telling the student specifically what is right or missing */
  feedback: string;
  targetWorkspace?: DawWorkspaceView;
  targetControlId?: string;
}

export interface BridgeValidationReport {
  assignmentId: string;
  checks: BridgeCheckResult[];
  passedCount: number;
  totalCount: number;
  percent: number;
  passed: boolean;
  summary: string;
}

export interface BridgeLaunchSpec {
  version: '1.0';
  courseId: string;
  moduleCode: string;
  lessonId?: string;
  assignmentId: string;
  mode: BridgeStudioMode;
  workspace: DawWorkspaceView;
  defaultBpm: number;
  passingScore: number;
  audioExamples: BridgeAudioExample[];
  activeTargetControlId?: string;
  objective: string;
  steps: string[];
  hints: string[];
  theoryReference: string;
}

export interface BridgeInteractionState {
  hasPlayed: boolean;
  hasSaved: boolean;
  hasExportedWav: boolean;
  hasAdjustedTempo: boolean;
  hasAdjustedMixer: boolean;
  hasAdjustedSynth: boolean;
}

export interface BridgeEvidencePayload {
  version: '1.0';
  projectId: string;
  assignmentId: string;
  bpm: number;
  swing: number;
  patternPayload: DawPatternPayload;
  interactions: BridgeInteractionState;
  clientCheckPreview?: BridgeValidationReport;
}

export interface ServerQuizGradeResponse {
  lessonId: string;
  score: number;
  maxScore: number;
  percent: number;
  passed: boolean;
  breakdown: { questionId: string; correct: boolean; explanation: string }[];
  receiptDigest: string;
  verifiedAt: string;
}

export interface ServerSubmissionValidationResponse {
  report: BridgeValidationReport;
  receiptDigest: string;
  verifiedAt: string;
}

export function getActiveTrackSteps(payload: DawPatternPayload, track: DawTrack): boolean[] {
  if (payload.patterns && payload.patterns.length > 0) {
    const active =
      payload.patterns.find((p) => p.id === payload.activePatternId) ?? payload.patterns[0];
    return active.stepsByTrack[track.id] ?? track.steps;
  }
  return track.steps;
}

export function getActiveNotes(payload: DawPatternPayload): PianoRollNote[] {
  if (payload.patterns && payload.patterns.length > 0) {
    const active =
      payload.patterns.find((p) => p.id === payload.activePatternId) ?? payload.patterns[0];
    return active.notes;
  }
  return payload.notes;
}

export function getTrackTypeById(payload: DawPatternPayload, trackId: string): DawTrackType | undefined {
  return payload.tracks.find((t) => t.id === trackId)?.type;
}
