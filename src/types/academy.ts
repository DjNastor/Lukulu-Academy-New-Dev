export type UserRole = 'student' | 'instructor' | 'admin';
export type EnrolmentStatus = 'none' | 'pending' | 'approved' | 'rejected';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  enrolmentStatus: EnrolmentStatus;
  enrolledCourseIds?: string[];
  photoUrl?: string;
  phone?: string;
  bio?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonDefinition {
  id: string;
  courseId: string;
  moduleId: string;
  title: string;
  order: number;
  durationLabel: string;
  intro: string;
  objectives: string[];
  notes: string[];
  keyTerms: { term: string; definition: string }[];
  listeningGuide?: string;
  revisionPoints: string[];
  writtenPrompt?: string;
  quiz: QuizQuestion[];
  linkedAssignmentId?: string;
}

export interface ModuleDefinition {
  id: string;
  courseId: string;
  title: string;
  order: number;
  summary: string;
  requiresTheoryPass: boolean;
  passingScore: number;
  lessons: LessonDefinition[];
}

export interface PracticalAssignment {
  id: string;
  courseId: string;
  moduleId: string;
  moduleCode?: string;
  genre?: string;
  durationLabel?: string;
  passingScore?: number;
  title: string;
  objective: string;
  instructions: string;
  steps: string[];
  hints: string[];
  theoryReference: string;
  checklist: string[];
  requiresTheoryPass: boolean;
  defaultBpm: number;
  presetKey:
    | 'afrohouse_drums'
    | 'midi_melody'
    | 'full_arrangement'
    | 'blank'
    | 'workspace_setup'
    | 'bassline_harmony'
    | 'sound_design'
    | 'mix_balance'
    | 'final_master';
  submissionPrompt: string;
}

export interface CourseDefinition {
  id: string;
  slug: string;
  title: string;
  category: 'production' | 'business';
  level: string;
  summary: string;
  description: string;
  durationLabel: string;
  imageUrl: string;
  highlights: string[];
  modules: ModuleDefinition[];
  assignments: PracticalAssignment[];
}

export interface EnrolmentApplication {
  id: string;
  applicantUid: string;
  fullName: string;
  email: string;
  phone?: string;
  country?: string;
  courseId: string;
  courseTitle: string;
  experienceLevel: 'beginner' | 'intermediate' | 'advanced';
  goals: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewerNotes?: string;
  reviewedBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LessonProgressRecord {
  userId: string;
  courseId: string;
  moduleId: string;
  lessonId: string;
  completed: boolean;
  updatedAt?: unknown;
}

export interface AssessmentAttempt {
  id: string;
  userId: string;
  studentName?: string;
  courseId: string;
  moduleId: string;
  lessonId: string;
  lessonTitle?: string;
  score: number;
  maxScore: number;
  passed: boolean;
  writtenAnswer?: string;
  status: 'graded' | 'pending_review' | 'reviewed';
  feedback?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PracticalSubmission {
  id: string;
  userId: string;
  studentName: string;
  assignmentId: string;
  assignmentTitle: string;
  courseId: string;
  projectId?: string;
  projectTitle?: string;
  notes?: string;
  status: 'submitted' | 'revision_requested' | 'passed';
  feedback?: string;
  reviewedBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CertificateRecord {
  id: string;
  userId: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  certificateCode: string;
  issuedBy: string;
  issuedAt?: unknown;
}

export interface ActivityLogRecord {
  id?: string;
  userId: string;
  type: string;
  title: string;
  detail?: string;
  createdAt?: unknown;
}

export type DawTrackType =
  | 'kick'
  | 'snare'
  | 'clap'
  | 'hat'
  | 'openhat'
  | 'perc'
  | 'bass'
  | 'chord'
  | 'lead'
  | 'sample';

export interface DawTrack {
  id: string;
  name: string;
  type: DawTrackType;
  volume: number;
  pan: number;
  muted: boolean;
  solo: boolean;
  reverb: number;
  delay: number;
  cutoff: number;
  resonance?: number; // 0.5 to 12 Q
  attack?: number;    // seconds (0.005 to 0.5)
  decay?: number;     // seconds (0.05 to 1.2)
  release?: number;   // seconds (0.04 to 1.2)
  eqLow?: number;     // -12 to +12 dB
  eqMid?: number;     // -12 to +12 dB
  eqHigh?: number;    // -12 to +12 dB
  customSampleName?: string;
  steps: boolean[];
}

export interface PianoRollNote {
  id: string;
  trackId: string;
  pitch: number; // MIDI note number (e.g. 60 = C4)
  step: number; // 0..31
  length: number; // in 16th-note steps (1..8)
  velocity: number; // 0.1..1
}

export interface DawPattern {
  id: string;
  name: string;
  length: 16 | 32;
  stepsByTrack: Record<string, boolean[]>;
  notes: PianoRollNote[];
}

export interface PlaylistBlock {
  id: string;
  trackId: string;
  patternId?: string;
  barStart: number; // 0..7 (8-bar loop)
  barLength: number; // 1..8
  label: string;
}

export interface DawPatternPayload {
  schemaVersion?: 1 | 2;
  tracks: DawTrack[];
  notes: PianoRollNote[];
  playlist: PlaylistBlock[];
  patterns?: DawPattern[];
  activePatternId?: string;
  masterVolume: number;
  patternLength?: 16 | 32;
}

export interface DawProjectRecord {
  id: string;
  userId: string;
  assignmentId?: string;
  title: string;
  bpm: number;
  swing: number;
  patternPayload: DawPatternPayload;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PricingTier {
  id: 'music-business' | 'fl-studio-production' | 'combined-programme';
  name: string;
  subtitle: string;
  price: string;
  duration: string;
  format: string;
  featured?: boolean;
  savingsNote?: string;
  includes: string[];
  ctaLabel: string;
}

export interface LearningResourceItem {
  id: string;
  title: string;
  category: 'Production' | 'Music Business' | 'Templates';
  description: string;
  format: string;
  fileName: string;
  content: string;
  pdfUrl?: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  date: string;
  body: string;
}

export type AppRoute =
  | 'home'
  | 'about'
  | 'courses'
  | 'how-it-works'
  | 'contact'
  | 'login'
  | 'apply'
  | 'daw-demo'
  | 'portal'
  | 'admin';

export type PortalSection =
  | 'dashboard'
  | 'courses'
  | 'theory'
  | 'practical'
  | 'daw'
  | 'classroom'
  | 'assignments'
  | 'projects'
  | 'progress'
  | 'resources'
  | 'announcements'
  | 'certificates'
  | 'support'
  | 'settings';
