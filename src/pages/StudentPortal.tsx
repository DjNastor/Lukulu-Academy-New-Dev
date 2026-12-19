import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Download,
  FileText,
  FolderOpen,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Music,
  Play,
  Plus,
  Settings,
  ShieldCheck,
  Sliders,
  Trash2,
  TrendingUp,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { MusicBusinessLabs } from '../components/business/MusicBusinessLabs';
import { GoogleClassroomPanel } from '../components/classroom/GoogleClassroomPanel';
import { LukuluDawStudio } from '../components/daw/LukuluDawStudio';
import { LukuluBrandMark } from '../components/LukuluBrandMark';
import { StudioImage } from '../components/StudioImage';
import { useAuth } from '../context/AuthContext';
import {
  ACADEMY_IMAGES,
  createDawPreset,
  FLAGSHIP_PROGRAMME,
  getAllAssignments,
  getAllLessons,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_COURSES,
  LEARNING_RESOURCES,
} from '../data/curriculum';
import { audioEngine } from '../lib/audioEngine';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../lib/firebase';
import type {
  ActivityLogRecord,
  AppRoute,
  AssessmentAttempt,
  CertificateRecord,
  DawProjectRecord,
  LessonDefinition,
  LessonProgressRecord,
  PortalSection,
  PracticalAssignment,
  PracticalSubmission,
} from '../types/academy';

interface StudentPortalProps {
  onNavigate: (route: AppRoute) => void;
}

type NavGroup = 'Learning' | 'Studio & Records' | 'Library & Account';

const PORTAL_NAV: { id: PortalSection; label: string; group: NavGroup; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', group: 'Learning', icon: LayoutDashboard },
  { id: 'courses', label: 'My Courses', group: 'Learning', icon: BookOpen },
  { id: 'theory', label: 'Theory Mode', group: 'Learning', icon: Music },
  { id: 'practical', label: 'Practical Mode', group: 'Learning', icon: Sliders },
  { id: 'daw', label: 'DAW Simulator', group: 'Studio & Records', icon: Play },
  { id: 'classroom', label: 'Google Classroom', group: 'Studio & Records', icon: GraduationCap },
  { id: 'assignments', label: 'My Assignments', group: 'Studio & Records', icon: ClipboardList },
  { id: 'projects', label: 'My Projects', group: 'Studio & Records', icon: FolderOpen },
  { id: 'progress', label: 'My Progress', group: 'Studio & Records', icon: TrendingUp },
  { id: 'resources', label: 'Learning Resources', group: 'Library & Account', icon: FileText },
  { id: 'announcements', label: 'Announcements', group: 'Library & Account', icon: Bell },
  { id: 'certificates', label: 'Certificates', group: 'Library & Account', icon: Award },
  { id: 'support', label: 'Support', group: 'Library & Account', icon: HelpCircle },
  { id: 'settings', label: 'Profile & Settings', group: 'Library & Account', icon: Settings },
];

const NAV_GROUPS: NavGroup[] = ['Learning', 'Studio & Records', 'Library & Account'];

export function StudentPortal({ onNavigate }: StudentPortalProps) {
  const {
    user,
    profile,
    isInstructor,
    isApprovedStudent,
    signOutUser,
    updateLocalProfileFields,
  } = useAuth();

  const [section, setSection] = useState<PortalSection>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const allLessons = useMemo(() => getAllLessons(), []);
  const allAssignments = useMemo(() => getAllAssignments(), []);

  const [selectedLessonId, setSelectedLessonId] = useState<string>(allLessons[0]?.id || '');
  const [selectedAssignment, setSelectedAssignment] = useState<PracticalAssignment | null>(null);
  const [selectedProject, setSelectedProject] = useState<DawProjectRecord | null>(null);

  const [completedLessonIds, setCompletedLessonIds] = useState<Set<string>>(new Set());
  const [attempts, setAttempts] = useState<AssessmentAttempt[]>([]);
  const [submissions, setSubmissions] = useState<PracticalSubmission[]>([]);
  const [projects, setProjects] = useState<DawProjectRecord[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [projectStatusMsg, setProjectStatusMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [resourceFilter, setResourceFilter] = useState<'All' | 'Production' | 'Music Business' | 'Templates'>('All');

  // Theory quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [writtenAnswer, setWrittenAnswer] = useState('');
  const [quizSubmitting, setQuizSubmitting] = useState(false);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);
  const [quizBreakdown, setQuizBreakdown] = useState<Record<string, { correct: boolean; explanation: string }> | null>(
    null
  );

  // Support form state
  const [supportSubject, setSupportSubject] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportSubmitting, setSupportSubmitting] = useState(false);
  const [supportStatus, setSupportStatus] = useState<string | null>(null);
  const [supportError, setSupportError] = useState<string | null>(null);

  // Settings state
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editBio, setEditBio] = useState('');
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setEditName(profile.displayName || '');
      setEditPhone(profile.phone || '');
      setEditBio(profile.bio || '');
    }
  }, [profile]);

  const loadStudentData = useCallback(async () => {
    if (!user) return;
    setLoadingData(true);
    try {
      const [progSnap, attSnap, subSnap, projSnap, certSnap, logSnap] = await Promise.all([
        getDocs(query(collection(db, 'progress', user.uid, 'lessons'), limit(100))),
        getDocs(query(collection(db, 'attempts'), where('userId', '==', user.uid), limit(100))),
        getDocs(query(collection(db, 'submissions'), where('userId', '==', user.uid), limit(100))),
        getDocs(query(collection(db, 'dawProjects'), where('userId', '==', user.uid), limit(25))),
        getDocs(query(collection(db, 'certificates'), where('userId', '==', user.uid), limit(20))),
        getDocs(query(collection(db, 'activityLogs'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'), limit(15))).catch(
          async () =>
            getDocs(query(collection(db, 'activityLogs'), where('userId', '==', user.uid), limit(15)))
        ),
      ]);

      const done = new Set<string>();
      progSnap.docs.forEach((d) => {
        const data = d.data() as LessonProgressRecord;
        if (data.completed) done.add(data.lessonId);
      });
      setCompletedLessonIds(done);
      setAttempts(attSnap.docs.map((d) => d.data() as AssessmentAttempt));
      setSubmissions(subSnap.docs.map((d) => d.data() as PracticalSubmission));
      setProjects(projSnap.docs.map((d) => d.data() as DawProjectRecord));
      setCertificates(certSnap.docs.map((d) => d.data() as CertificateRecord));
      setActivityLogs(logSnap.docs.map((d) => ({ id: d.id, ...(d.data() as ActivityLogRecord) })));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `progress/${user.uid}/lessons`);
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    void loadStudentData();
  }, [loadStudentData]);

  const activeLesson: (LessonDefinition & { courseTitle: string; moduleTitle: string }) | undefined =
    allLessons.find((l) => l.id === selectedLessonId) || allLessons[0];

  const theoryPassedForModule = useCallback(
    (moduleId: string) => attempts.some((a) => a.moduleId === moduleId && a.passed),
    [attempts]
  );

  const theoryPercent = Math.round((completedLessonIds.size / Math.max(1, allLessons.length)) * 100);
  const passedPracticals = new Set(submissions.filter((s) => s.status === 'passed').map((s) => s.assignmentId)).size;
  const submittedPracticals = new Set(submissions.map((s) => s.assignmentId)).size;
  const practicalPercent = Math.round(
    (Math.max(passedPracticals, submittedPracticals * 0.5) / Math.max(1, allAssignments.length)) * 100
  );
  const overallPercent = Math.round(theoryPercent * 0.65 + practicalPercent * 0.35);

  const nextLesson = allLessons.find((l) => !completedLessonIds.has(l.id)) || allLessons[0];
  const filteredResources =
    resourceFilter === 'All'
      ? LEARNING_RESOURCES
      : LEARNING_RESOURCES.filter((r) => r.category === resourceFilter);

  const handleMarkLessonComplete = async (lesson: LessonDefinition) => {
    if (!user || !isApprovedStudent) return;
    const path = `progress/${user.uid}/lessons/${lesson.id}`;
    try {
      await setDoc(doc(db, 'progress', user.uid, 'lessons', lesson.id), {
        userId: user.uid,
        courseId: lesson.courseId,
        moduleId: lesson.moduleId,
        lessonId: lesson.id,
        completed: true,
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'activityLogs', makeSafeId('log')), {
        userId: user.uid,
        type: 'lesson_completed',
        title: `Completed lesson: ${lesson.title}`,
        detail: lesson.courseId,
        createdAt: serverTimestamp(),
      });
      setCompletedLessonIds((prev) => {
        const next = new Set(prev);
        next.add(lesson.id);
        return next;
      });
      setQuizFeedback('Lesson marked complete in your progress record.');
      void loadStudentData();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleSubmitQuiz = async (lesson: LessonDefinition) => {
    if (!user || !isApprovedStudent) return;
    setQuizSubmitting(true);
    setQuizFeedback(null);
    setQuizBreakdown(null);

    let correct = 0;
    let maxScore = Math.max(1, lesson.quiz.length);
    let pct = 0;
    let passed = false;
    const nextBreakdown: Record<string, { correct: boolean; explanation: string }> = {};

    try {
      const apiRes = await fetch('/api/assessments/grade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonId: lesson.id, answers: quizAnswers }),
      });
      if (apiRes.ok) {
        const graded = (await apiRes.json()) as {
          score: number;
          maxScore: number;
          percent: number;
          passed: boolean;
          breakdown?: { questionId: string; correct: boolean; explanation: string }[];
        };
        correct = graded.score;
        maxScore = graded.maxScore;
        pct = graded.percent;
        passed = graded.passed;
        (graded.breakdown || []).forEach((b) => {
          nextBreakdown[b.questionId] = { correct: b.correct, explanation: b.explanation };
        });
      } else {
        throw new Error('Server grading unavailable');
      }
    } catch {
      lesson.quiz.forEach((q) => {
        const isRight = quizAnswers[q.id] === q.correctIndex;
        if (isRight) correct += 1;
        nextBreakdown[q.id] = { correct: isRight, explanation: q.explanation };
      });
      pct = Math.round((correct / maxScore) * 100);
      passed = pct >= 70;
    }
    setQuizBreakdown(nextBreakdown);

    const id = makeSafeId('att');
    const path = `attempts/${id}`;

    try {
      await setDoc(doc(db, 'attempts', id), {
        id,
        userId: user.uid,
        studentName: (profile?.displayName || user.displayName || 'Student').slice(0, 120),
        courseId: lesson.courseId,
        moduleId: lesson.moduleId,
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        score: correct,
        maxScore,
        passed,
        writtenAnswer: writtenAnswer.trim().slice(0, 2000),
        status: 'pending_review',
        feedback: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'activityLogs', makeSafeId('log')), {
        userId: user.uid,
        type: 'assessment_attempt',
        title: `Quiz attempt: ${lesson.title}`,
        detail: `Score ${correct}/${maxScore} (${pct}%)`,
        createdAt: serverTimestamp(),
      });

      if (passed) {
        await handleMarkLessonComplete(lesson);
        setQuizFeedback(`Verified score: ${correct}/${maxScore} (${pct}%). Recorded for instructor review.`);
      } else {
        setQuizFeedback(`Scored ${correct}/${maxScore} (${pct}%). Review the notes and try again to reach 70%.`);
      }
      setWrittenAnswer('');
      void loadStudentData();
    } catch (err) {
      setQuizFeedback('Could not save your assessment attempt right now.');
      handleFirestoreError(err, OperationType.CREATE, path);
    } finally {
      setQuizSubmitting(false);
    }
  };

  const handleOpenProjectInDaw = (project: DawProjectRecord) => {
    const linked = project.assignmentId
      ? allAssignments.find((a) => a.id === project.assignmentId) || null
      : null;
    setSelectedAssignment(linked);
    setSelectedProject(project);
    setSection('daw');
  };

  const handleDeleteProject = async (projectId: string) => {
    setProjectStatusMsg(null);
    try {
      await deleteDoc(doc(db, 'dawProjects', projectId));
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      setConfirmDeleteId(null);
      setProjectStatusMsg('Project deleted from your cloud workspace.');
    } catch (err) {
      setProjectStatusMsg('Could not delete project right now.');
      handleFirestoreError(err, OperationType.DELETE, `dawProjects/${projectId}`);
    }
  };

  const handleSubmitSupport = async (e: FormEvent) => {
    e.preventDefault();
    setSupportError(null);
    setSupportStatus(null);
    const trimmedSubject = supportSubject.trim();
    const trimmedMessage = supportMessage.trim();
    if (trimmedSubject.length < 2) {
      setSupportError('Please enter a short subject (at least 2 characters).');
      return;
    }
    if (trimmedMessage.length < 10) {
      setSupportError('Please share at least 10 characters describing how we can help.');
      return;
    }

    setSupportSubmitting(true);
    try {
      await addDoc(collection(db, 'contactMessages'), {
        name: (profile?.displayName || user?.displayName || 'Student').slice(0, 120),
        email: (user?.email || profile?.email || '').slice(0, 200),
        subject: trimmedSubject.slice(0, 180),
        message: trimmedMessage.slice(0, 2000),
        status: 'new',
        createdAt: serverTimestamp(),
      });
      setSupportSubject('');
      setSupportMessage('');
      setSupportStatus('Your support request has been sent to the Lukulu Academy team.');
    } catch (err) {
      setSupportError('Could not send your message right now. Please try again.');
      handleFirestoreError(err, OperationType.CREATE, 'contactMessages');
    } finally {
      setSupportSubmitting(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSettingsMsg(null);
    await updateLocalProfileFields({
      displayName: editName,
      phone: editPhone,
      bio: editBio,
    });
    setSettingsMsg('Profile updated.');
  };

  const downloadTextFile = (fileName: string, content: string) => {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadLessonSheet = (lesson: LessonDefinition & { courseTitle: string; moduleTitle: string }) => {
    const md = [
      `# ${lesson.title}`,
      `${lesson.courseTitle} — ${lesson.moduleTitle} (${lesson.durationLabel})`,
      '',
      lesson.intro,
      '',
      '## Learning Objectives',
      ...lesson.objectives.map((o) => `- ${o}`),
      '',
      '## Lesson Notes',
      ...lesson.notes.map((n) => `${n}\n`),
      '## Key Terms',
      ...lesson.keyTerms.map((k) => `- **${k.term}:** ${k.definition}`),
      '',
      '## Revision Points',
      ...lesson.revisionPoints.map((r) => `- ${r}`),
    ].join('\n');
    const safeName = `${lesson.id}-study-sheet.md`;
    downloadTextFile(safeName, md);
  };

  const handlePlayLessonPreview = (lesson: LessonDefinition) => {
    const ctx = audioEngine.ensureContext();
    const preset = createDawPreset(lesson.linkedAssignmentId === 'assign-midi-melody' ? 'midi_melody' : 'afrohouse_drums');
    const stepDur = 60 / preset.bpm / 4;
    const start = ctx.currentTime + 0.04;
    for (let s = 0; s < 16; s += 1) {
      const t = start + s * stepDur;
      preset.payload.tracks.forEach((track) => {
        if (track.type === 'bass' || track.type === 'chord' || track.type === 'lead') {
          preset.payload.notes
            .filter((n) => n.trackId === track.id && n.step === s)
            .forEach((n) => audioEngine.scheduleStepAt(t, track, n.pitch, n.velocity * 0.8, n.length * stepDur));
        } else if (track.steps[s]) {
          audioEngine.scheduleStepAt(t, track, undefined, 0.72, stepDur * 1.4);
        }
      });
    }
  };

  if (section === 'daw') {
    return (
      <LukuluDawStudio
        environment={isApprovedStudent ? 'student' : 'demo'}
        activeAssignment={selectedAssignment}
        initialProject={selectedProject}
        onExit={() => {
          setSelectedProject(null);
          setSection('projects');
          void loadStudentData();
        }}
        onOpenTheoryLesson={() => {
          if (selectedAssignment) {
            const linked = allLessons.find((l) => l.linkedAssignmentId === selectedAssignment.id);
            if (linked) setSelectedLessonId(linked.id);
          }
          setSelectedProject(null);
          setSection('theory');
        }}
        onSubmitted={() => {
          void loadStudentData();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1A1917] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col surface-sidebar-warm border-r border-[#E4DCD0] sticky top-0 h-screen">
        <div className="h-16 px-4 flex items-center border-b border-[#E4DCD0]">
          <button
            onClick={() => onNavigate('home')}
            className="group inline-flex items-center cursor-pointer"
          >
            <LukuluBrandMark
              size="sm"
              labelClassName="text-sm text-[#1A1917] group-hover:text-[#8E632D] transition-colors"
            />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-4 overflow-y-auto workspace-scroll">
          {NAV_GROUPS.map((groupName) => (
            <div key={groupName} className="space-y-0.5">
              <p className="px-3.5 pb-1 text-[11px] font-semibold text-[#7A7368] tracking-wide">
                {groupName}
              </p>
              {PORTAL_NAV.filter((item) => item.group === groupName).map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      if (item.id === 'daw') {
                        setSelectedProject(null);
                        setSelectedAssignment(allAssignments[0] || null);
                      }
                      setSection(item.id);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FFFFFF] text-[#8E632D] border border-[#E4DCD0] shadow-xs'
                        : 'text-[#57524A] hover:text-[#1A1917] hover:bg-[#FFFFFF]/65'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-[#E4DCD0] space-y-1">
          {isInstructor && (
            <button
              onClick={() => onNavigate('admin')}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[#8E632D] hover:bg-[#FFFFFF] rounded-lg cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              Admin Dashboard
            </button>
          )}
          <button
            onClick={() => {
              void signOutUser();
              onNavigate('home');
            }}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[#57524A] hover:text-[#1A1917] hover:bg-[#FFFFFF]/70 rounded-lg cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#1A1917]/40 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-64 max-w-[82vw] surface-sidebar-warm border-r border-[#E4DCD0] flex flex-col h-full">
            <div className="h-16 px-4 flex items-center justify-between border-b border-[#E4DCD0]">
              <LukuluBrandMark size="sm" label="Student Hub" labelClassName="text-sm text-[#1A1917]" />
              <button onClick={() => setSidebarOpen(false)} className="p-1 text-[#57524A]" aria-label="Close menu">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-4 overflow-y-auto workspace-scroll">
              {NAV_GROUPS.map((groupName) => (
                <div key={groupName} className="space-y-0.5">
                  <p className="px-3.5 pb-1 text-[11px] font-semibold text-[#7A7368] tracking-wide">
                    {groupName}
                  </p>
                  {PORTAL_NAV.filter((item) => item.group === groupName).map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          if (item.id === 'daw') {
                            setSelectedProject(null);
                            setSelectedAssignment(allAssignments[0] || null);
                          }
                          setSection(item.id);
                          setSidebarOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-lg text-sm font-medium ${
                          section === item.id
                            ? 'bg-[#FFFFFF] text-[#8E632D] border border-[#E4DCD0] shadow-xs'
                            : 'text-[#57524A]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
            <div className="p-3 border-t border-[#E4DCD0] space-y-1">
              {isInstructor && (
                <button
                  onClick={() => onNavigate('admin')}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#8E632D]"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Admin Dashboard
                </button>
              )}
              <button
                onClick={() => {
                  void signOutUser();
                  onNavigate('home');
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#57524A]"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-6 bg-[#FFFFFF]/90 backdrop-blur-xs border-b border-[#E4DCD0] flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 text-[#1A1917]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-lg font-semibold truncate text-[#1A1917]">
              {PORTAL_NAV.find((n) => n.id === section)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#57524A] shrink-0">
            <span className="hidden sm:inline truncate max-w-[180px]">{profile?.displayName || user?.email}</span>
            <span className="text-[#8E632D] font-medium">
              {statusLabel(isInstructor, profile?.enrolmentStatus)}
            </span>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-8">
          {/* Enrolment gate notice */}
          {!isApprovedStudent && (
            <div className="bg-[#FFFFFF] border border-[#B08448]/50 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div>
                <h2 className="font-display text-base font-semibold text-[#1A1917] mb-1">
                  {profile?.enrolmentStatus === 'pending'
                    ? 'Your enrolment application is under review'
                    : 'Complete enrolment to unlock full course materials'}
                </h2>
                <p className="text-xs text-[#57524A] leading-relaxed">
                  {profile?.enrolmentStatus === 'pending'
                    ? 'An administrator will review your application shortly. Meanwhile you can explore the DAW Simulator Guest Demo.'
                    : `Choose FL Studio Production (R6,500), Music Business (R5,500), or the Combined Master Programme (${FLAGSHIP_PROGRAMME.duration} · ${FLAGSHIP_PROGRAMME.price}, save R2,000) to unlock full theory lessons, PDF guides, and cloud submissions.`}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  onClick={() => onNavigate('apply')}
                  className="px-4 py-2 bg-[#1A1917] text-[#FAF7F2] hover:bg-[#8E632D] text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  {profile?.enrolmentStatus === 'pending' ? 'View Status' : 'Apply Now'}
                </button>
              </div>
            </div>
          )}

          {/* DASHBOARD */}
          {section === 'dashboard' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="surface-stat-tile card-tactile border border-[#E4DCD0] rounded-xl p-5">
                  <p className="text-xs text-[#57524A] mb-1">Overall Progress</p>
                  <p className="font-mono text-3xl font-semibold text-[#1A1917] tabular-nums">{overallPercent}%</p>
                  <div className="mt-3 h-1.5 bg-[#F3EDE2] rounded-full overflow-hidden">
                    <div className="h-full bg-[#8E632D]" style={{ width: `${overallPercent}%` }} />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSection('theory')}
                  className="surface-stat-tile card-tactile border border-[#E4DCD0] hover:border-[#CFC4B4] rounded-xl p-5 text-left cursor-pointer"
                >
                  <p className="text-xs text-[#57524A] mb-1">Theory Lessons</p>
                  <p className="font-mono text-3xl font-semibold text-[#1A1917] tabular-nums">
                    {completedLessonIds.size}/{allLessons.length}
                  </p>
                  <p className="text-xs text-[#8E632D] font-medium mt-2">Open Theory Mode →</p>
                </button>
                <button
                  type="button"
                  onClick={() => setSection('assignments')}
                  className="surface-stat-tile card-tactile border border-[#E4DCD0] hover:border-[#CFC4B4] rounded-xl p-5 text-left cursor-pointer"
                >
                  <p className="text-xs text-[#57524A] mb-1">Assignments</p>
                  <p className="font-mono text-3xl font-semibold text-[#1A1917] tabular-nums">
                    {submittedPracticals}/{allAssignments.length}
                  </p>
                  <p className="text-xs text-[#8E632D] font-medium mt-2">View Assignments →</p>
                </button>
                <button
                  type="button"
                  onClick={() => setSection('projects')}
                  className="surface-stat-tile card-tactile border border-[#E4DCD0] hover:border-[#CFC4B4] rounded-xl p-5 text-left cursor-pointer"
                >
                  <p className="text-xs text-[#57524A] mb-1">Saved DAW Projects</p>
                  <p className="font-mono text-3xl font-semibold text-[#1A1917] tabular-nums">{projects.length}</p>
                  <p className="text-xs text-[#8E632D] font-medium mt-2">Open My Projects →</p>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 surface-acoustic-banner surface-grain border border-[#E4DCD0] rounded-2xl p-6 lg:p-7 flex flex-col justify-between gap-5 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
                    <div className="space-y-3 min-w-0">
                      <p className="text-xs font-semibold text-[#8E632D]">Continue Learning</p>
                      <h2 className="font-display text-2xl font-semibold text-[#1A1917]">
                        {nextLesson ? nextLesson.title : 'All lessons completed'}
                      </h2>
                      <p className="text-sm text-[#57524A] leading-relaxed">{nextLesson?.intro}</p>
                    </div>
                    <div className="hidden sm:block w-44 shrink-0 rounded-xl overflow-hidden border border-[#E4DCD0] bg-[#141311] p-1 shadow-xs">
                      <div className="aspect-[3/2] rounded-lg overflow-hidden">
                        <StudioImage
                          src={ACADEMY_IMAGES.afrohouseArt}
                          alt="Lukulu Recordings Afrohouse producer welcome illustration"
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <button
                      onClick={() => {
                        if (nextLesson) setSelectedLessonId(nextLesson.id);
                        setSection('theory');
                      }}
                      className="px-5 py-2.5 btn-bronze-gradient text-[#FAF7F2] text-sm font-semibold rounded-lg cursor-pointer"
                    >
                      Open Next Lesson
                    </button>
                    <button
                      onClick={() => {
                        setSelectedProject(null);
                        setSelectedAssignment(allAssignments[0] || null);
                        setSection('daw');
                      }}
                      className="px-5 py-2.5 bg-[#FFFFFF]/80 border border-[#CFC4B4] text-[#1A1917] hover:border-[#8E632D] text-sm font-medium rounded-lg transition-colors cursor-pointer"
                    >
                      Launch DAW Simulator
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5 surface-paper-card border border-[#E4DCD0] rounded-2xl p-6 shadow-xs">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-display text-base font-semibold text-[#1A1917]">Recent Activity</h2>
                    <button
                      onClick={() => setSection('announcements')}
                      className="text-xs text-[#8E632D] hover:underline cursor-pointer"
                    >
                      Announcements
                    </button>
                  </div>
                  {loadingData ? (
                    <p className="text-sm text-[#57524A]">Loading records...</p>
                  ) : activityLogs.length === 0 ? (
                    <p className="text-sm text-[#57524A]">
                      No recorded activity yet. Complete a theory lesson or submit a practical DAW exercise to start tracking.
                    </p>
                  ) : (
                    <ul className="space-y-3 text-sm">
                      {activityLogs.slice(0, 6).map((log, i) => (
                        <li key={log.id || i} className="pt-3 first:pt-0 border-t first:border-t-0 border-[#E4DCD0]">
                          <p className="text-[#1A1917] text-xs font-medium">{log.title}</p>
                          {log.detail && <p className="text-[11px] text-[#787166] mt-0.5">{log.detail}</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* MY COURSES */}
          {section === 'courses' && (
            <div className="space-y-6">
              <div className="surface-warm-band surface-grain border border-[#E4DCD0] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#8E632D] mb-0.5">Combined Flagship Programme</p>
                  <h2 className="font-display text-xl font-semibold text-[#1A1917]">{FLAGSHIP_PROGRAMME.title}</h2>
                </div>
                <p className="text-xs text-[#57524A] whitespace-nowrap shrink-0">
                  {FLAGSHIP_PROGRAMME.duration} · {FLAGSHIP_PROGRAMME.format}
                </p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {INITIAL_COURSES.map((course) => {
                  const courseLessons = allLessons.filter((l) => l.courseId === course.id);
                  const doneCount = courseLessons.filter((l) => completedLessonIds.has(l.id)).length;
                  const pct = Math.round((doneCount / Math.max(1, courseLessons.length)) * 100);
                  const artSrc =
                    course.id === 'fl-studio-production'
                      ? ACADEMY_IMAGES.afrohouseArt
                      : ACADEMY_IMAGES.musicRightsArt;
                  return (
                    <div key={course.id} className="surface-paper-card card-tactile border border-[#E4DCD0] rounded-2xl overflow-hidden flex flex-col">
                      <div
                        className={`aspect-[16/7] border-b border-[#E4DCD0] overflow-hidden ${
                          course.id === 'fl-studio-production' ? 'bg-[#141311]' : 'bg-[#FAF7F2]'
                        }`}
                      >
                        <StudioImage
                          src={artSrc}
                          alt={`${course.title} illustration`}
                          className={`w-full h-full object-cover ${
                            course.id === 'fl-studio-production' ? 'object-top' : ''
                          }`}
                        />
                      </div>
                      <div className="p-6 space-y-4 flex-1 flex flex-col">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="text-xs text-[#57524A] mb-1">
                              {course.level} · {course.durationLabel}
                            </p>
                            <h2 className="font-display text-2xl font-semibold text-[#1A1917]">{course.title}</h2>
                          </div>
                          <span className="font-mono text-sm font-medium text-[#8E632D] tabular-nums">{pct}%</span>
                        </div>
                        <p className="text-sm text-[#57524A] leading-relaxed flex-1">{course.summary}</p>
                        <div className="h-1.5 bg-[#F3EDE2] rounded-full overflow-hidden">
                          <div className="h-full bg-[#8E632D]" style={{ width: `${pct}%` }} />
                        </div>
                        <div className="flex flex-wrap gap-3 pt-1">
                          <button
                            onClick={() => {
                              if (courseLessons[0]) setSelectedLessonId(courseLessons[0].id);
                              setSection('theory');
                            }}
                            className="px-4 py-2 btn-bronze-gradient text-[#FAF7F2] text-xs font-semibold rounded-lg cursor-pointer"
                          >
                            Open Theory Lessons
                          </button>
                          {course.assignments.length > 0 && (
                            <button
                              onClick={() => setSection('practical')}
                              className="px-4 py-2 border border-[#E4DCD0] text-[#1A1917] text-xs font-medium rounded-lg hover:border-[#8E632D] cursor-pointer"
                            >
                              Practical Labs
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* THEORY MODE */}
          {section === 'theory' && activeLesson && (() => {
            const activeLessonIndex = allLessons.findIndex((l) => l.id === activeLesson.id);
            const prevLesson = activeLessonIndex > 0 ? allLessons[activeLessonIndex - 1] : null;
            const nextInOrder =
              activeLessonIndex >= 0 && activeLessonIndex < allLessons.length - 1
                ? allLessons[activeLessonIndex + 1]
                : null;
            const selectLesson = (lessonId: string) => {
              setSelectedLessonId(lessonId);
              setQuizAnswers({});
              setQuizFeedback(null);
              setQuizBreakdown(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            };

            return (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Mobile quick lesson switcher */}
                <div className="lg:hidden bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-4 space-y-2">
                  <label htmlFor="mobile-lesson-select" className="block text-xs font-semibold text-[#8E632D]">
                    Jump to Lesson ({completedLessonIds.size}/{allLessons.length} completed)
                  </label>
                  <select
                    id="mobile-lesson-select"
                    value={activeLesson.id}
                    onChange={(e) => selectLesson(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                  >
                    {INITIAL_COURSES.map((course) => (
                      <optgroup key={course.id} label={course.title}>
                        {course.modules.flatMap((mod) =>
                          mod.lessons.map((les) => (
                            <option key={les.id} value={les.id}>
                              {completedLessonIds.has(les.id) ? '✓ ' : ''}
                              {les.title}
                            </option>
                          ))
                        )}
                      </optgroup>
                    ))}
                  </select>
                </div>

                {/* Desktop syllabus tree */}
                <div className="hidden lg:block lg:col-span-4 space-y-3 max-h-[75vh] overflow-y-auto workspace-scroll pr-1">
                  {INITIAL_COURSES.map((course) => (
                    <div key={course.id} className="surface-paper-card border border-[#E4DCD0] rounded-xl p-4 space-y-3">
                      <h2 className="font-display text-sm font-semibold text-[#8E632D]">{course.title}</h2>
                      {course.modules.map((mod) => (
                        <div key={mod.id} className="space-y-1">
                          <p className="text-[11px] font-medium text-[#787166]">{mod.title}</p>
                          {mod.lessons.map((les) => {
                            const selected = les.id === activeLesson.id;
                            const done = completedLessonIds.has(les.id);
                            return (
                              <button
                                key={les.id}
                                onClick={() => selectLesson(les.id)}
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                                  selected
                                    ? 'bg-[#F3EDE2] text-[#1A1917] font-semibold'
                                    : 'text-[#57524A] hover:text-[#1A1917] hover:bg-[#FAF7F2]'
                                }`}
                              >
                                <span className="truncate">{les.title}</span>
                                {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>

                <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-6 lg:p-8 space-y-6">
                  {!isApprovedStudent ? (
                    <div className="py-12 text-center space-y-3">
                      <Lock className="w-8 h-8 text-[#8E632D] mx-auto" />
                      <h2 className="font-display text-2xl font-semibold text-[#1A1917]">Lesson Locked</h2>
                      <p className="text-sm text-[#57524A] max-w-md mx-auto">
                        Full theory notes, key definitions, and graded knowledge checks are reserved for
                        approved Lukulu Academy students.
                      </p>
                      <button
                        onClick={() => onNavigate('apply')}
                        className="px-5 py-2.5 bg-[#1A1917] text-[#FAF7F2] hover:bg-[#8E632D] text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                      >
                        Apply for Enrolment
                      </button>
                    </div>
                  ) : (
                    <>
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#787166] mb-1">
                          {activeLesson.courseTitle} · {activeLesson.durationLabel}
                        </p>
                        <h2 className="font-display text-2xl lg:text-3xl font-semibold text-[#1A1917] mb-3">
                          {activeLesson.title}
                        </h2>
                        <p className="text-sm text-[#57524A] leading-relaxed">{activeLesson.intro}</p>
                      </div>
                      <button
                        onClick={() => handleDownloadLessonSheet(activeLesson)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E4DCD0] hover:border-[#8E632D] rounded-lg text-xs font-medium text-[#1A1917] whitespace-nowrap shrink-0 cursor-pointer self-start"
                      >
                        <Download className="w-3.5 h-3.5 text-[#8E632D]" />
                        Download Study Sheet
                      </button>
                    </div>

                    <div className="pt-4 border-t border-[#E4DCD0]">
                      <h3 className="text-sm font-semibold text-[#1A1917] mb-2">Learning Objectives</h3>
                      <ul className="space-y-1.5 text-sm text-[#57524A]">
                        {activeLesson.objectives.map((o, i) => (
                          <li key={i}>— {o}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-4 border-t border-[#E4DCD0] space-y-3">
                      <h3 className="text-sm font-semibold text-[#1A1917]">Lesson Notes</h3>
                      {activeLesson.notes.map((p, i) => (
                        <p key={i} className="text-sm text-[#3F3A34] leading-relaxed">
                          {p}
                        </p>
                      ))}
                    </div>

                    <div className="pt-4 border-t border-[#E4DCD0]">
                      <h3 className="text-sm font-semibold text-[#1A1917] mb-3">Key Terms</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {activeLesson.keyTerms.map((kt) => (
                          <div key={kt.term} className="bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg p-3.5">
                            <p className="text-xs font-semibold text-[#8E632D] mb-1">{kt.term}</p>
                            <p className="text-xs text-[#57524A] leading-relaxed">{kt.definition}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {activeLesson.listeningGuide && (
                      <div className="bg-[#F3EDE2] border border-[#E4DCD0] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <h3 className="text-xs font-semibold text-[#8E632D] mb-1">Listening Exercise</h3>
                          <p className="text-xs text-[#3F3A34] leading-relaxed">{activeLesson.listeningGuide}</p>
                        </div>
                        {activeLesson.courseId === 'fl-studio-production' && (
                          <button
                            onClick={() => handlePlayLessonPreview(activeLesson)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1A1917] text-[#FAF7F2] hover:bg-[#8E632D] rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            Play 1-Bar Preview
                          </button>
                        )}
                      </div>
                    )}

                    <p className="text-[11px] text-[#787166]">
                      Video walkthroughs: Planned for future cohorts (not yet uploaded). Written notes, downloadable study sheets, quizzes, and browser studio previews are active now.
                    </p>

                    {/* Assessment Section */}
                    <div className="pt-6 border-t border-[#E4DCD0] space-y-5">
                      <h3 className="font-display text-xl font-semibold text-[#1A1917]">Knowledge Check</h3>
                      {activeLesson.quiz.map((q, idx) => {
                        const result = quizBreakdown?.[q.id];
                        return (
                          <div key={q.id} className="bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg p-4 space-y-3">
                            <p className="text-sm font-medium text-[#1A1917]">
                              {idx + 1}. {q.prompt}
                            </p>
                            <div className="space-y-2">
                              {q.options.map((opt, optIdx) => {
                                const picked = quizAnswers[q.id] === optIdx;
                                return (
                                  <label
                                    key={optIdx}
                                    className={`flex items-center gap-2.5 px-3 py-2 rounded-md border text-xs cursor-pointer transition-colors ${
                                      picked
                                        ? 'bg-[#F5ECE0] border-[#8E632D] text-[#1A1917] font-medium'
                                        : 'bg-[#FFFFFF] border-[#E4DCD0] text-[#57524A] hover:border-[#B08448]'
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name={q.id}
                                      checked={picked}
                                      onChange={() => {
                                        setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                                        setQuizBreakdown(null);
                                      }}
                                      className="accent-[#8E632D]"
                                    />
                                    <span>{opt}</span>
                                  </label>
                                );
                              })}
                            </div>
                            {result && (
                              <div
                                className={`flex items-start gap-2 rounded-md px-3 py-2 text-xs border ${
                                  result.correct
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                    : 'bg-red-50 border-red-200 text-red-900'
                                }`}
                              >
                                {result.correct ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                                ) : (
                                  <XCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                                )}
                                <div>
                                  <span className="font-semibold">
                                    {result.correct ? 'Correct: ' : 'Review: '}
                                  </span>
                                  <span>{result.explanation}</span>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {activeLesson.writtenPrompt && (
                        <div>
                          <label className="block text-xs font-semibold text-[#1A1917] mb-1.5">
                            Short Written Response (Instructor Review)
                          </label>
                          <p className="text-xs text-[#57524A] mb-2">{activeLesson.writtenPrompt}</p>
                          <textarea
                            rows={3}
                            value={writtenAnswer}
                            onChange={(e) => setWrittenAnswer(e.target.value)}
                            maxLength={2000}
                            className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-sm text-[#1A1917] resize-none focus:outline-none focus:border-[#8E632D]"
                          />
                        </div>
                      )}

                      {quizFeedback && <p className="text-xs font-medium text-[#8E632D]">{quizFeedback}</p>}

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          onClick={() => void handleSubmitQuiz(activeLesson)}
                          disabled={quizSubmitting}
                          className="px-5 py-2.5 bg-[#1A1917] text-[#FAF7F2] hover:bg-[#8E632D] text-xs font-semibold rounded-lg disabled:opacity-60 transition-colors cursor-pointer"
                        >
                          {quizSubmitting ? 'Grading...' : 'Submit Assessment'}
                        </button>
                        {!completedLessonIds.has(activeLesson.id) && (
                          <button
                            onClick={() => void handleMarkLessonComplete(activeLesson)}
                            className="px-5 py-2.5 border border-[#E4DCD0] text-[#1A1917] text-xs font-medium rounded-lg hover:border-[#8E632D] cursor-pointer"
                          >
                            Mark Lesson Complete
                          </button>
                        )}
                        {activeLesson.linkedAssignmentId && (
                          <button
                            onClick={() => {
                              const found = allAssignments.find((a) => a.id === activeLesson.linkedAssignmentId);
                              if (found) {
                                setSelectedProject(null);
                                setSelectedAssignment(found);
                                setSection('daw');
                              }
                            }}
                            className="text-xs font-medium text-[#8E632D] hover:underline cursor-pointer"
                          >
                            Open Linked Practical Lab
                          </button>
                        )}
                      </div>

                      <div className="pt-4 border-t border-[#E4DCD0] flex items-center justify-between gap-3">
                        <button
                          type="button"
                          disabled={!prevLesson}
                          onClick={() => prevLesson && selectLesson(prevLesson.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E4DCD0] rounded-lg text-xs font-medium text-[#1A1917] hover:border-[#8E632D] disabled:opacity-40 cursor-pointer disabled:cursor-default"
                        >
                          <ChevronLeft className="w-4 h-4" />
                          Previous Lesson
                        </button>
                        <button
                          type="button"
                          disabled={!nextInOrder}
                          onClick={() => nextInOrder && selectLesson(nextInOrder.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs font-semibold text-[#1A1917] hover:border-[#8E632D] disabled:opacity-40 cursor-pointer disabled:cursor-default"
                        >
                          Next Lesson
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
            );
          })()}

          {/* PRACTICAL MODE */}
          {section === 'practical' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#1A1917] mb-1">Practical Studio Exercises</h2>
                <p className="text-sm text-[#57524A]">
                  Apply theory directly inside the browser-based Lukulu DAW Simulator. Locked exercises unlock automatically once their required theory quiz is passed.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {allAssignments.map((assign) => {
                  const locked = assign.requiresTheoryPass && !theoryPassedForModule(assign.moduleId) && !isInstructor;
                  const sub = submissions.find((s) => s.assignmentId === assign.id);
                  return (
                    <div
                      key={assign.id}
                      className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-6 flex flex-col"
                    >
                      <p className="text-xs text-[#787166] mb-2">
                        {assign.moduleCode ? `${assign.moduleCode} · ` : ''}
                        {assign.genre ? `${assign.genre} · ` : ''}
                        {assign.defaultBpm} BPM
                      </p>
                      <h3 className="font-display text-lg font-semibold text-[#1A1917] mb-2">{assign.title}</h3>
                      <p className="text-xs text-[#57524A] leading-relaxed mb-3 flex-1">{assign.objective}</p>
                      <p className="text-[11px] text-[#787166] mb-1">
                        {assign.durationLabel ? `Duration: ${assign.durationLabel}` : assign.theoryReference}
                        {assign.passingScore ? ` · Pass score: ${assign.passingScore}%` : ''}
                      </p>
                      <p className="text-[11px] text-[#8E632D] font-medium mb-4 capitalize">
                        Status: {sub ? sub.status.replace('_', ' ') : 'Not submitted'}
                      </p>
                      {locked ? (
                        <div className="inline-flex items-center gap-2 text-xs text-[#57524A]">
                          <Lock className="w-3.5 h-3.5 text-[#8E632D]" />
                          Pass Module Theory Quiz to unlock
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setSelectedProject(null);
                            setSelectedAssignment(assign);
                            setSection('daw');
                          }}
                          className="w-full py-2.5 bg-[#1A1917] text-[#FAF7F2] hover:bg-[#8E632D] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                        >
                          Launch in DAW Simulator
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <MusicBusinessLabs />
            </div>
          )}

          {/* MY ASSIGNMENTS */}
          {section === 'assignments' && (
            <div className="space-y-8">
              <div className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold text-[#1A1917]">Active Practical Briefs</h2>
                <div className="divide-y divide-[#E4DCD0]">
                  {allAssignments.map((assign) => {
                    const sub = submissions.find((s) => s.assignmentId === assign.id);
                    return (
                      <div key={assign.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-[#1A1917]">
                            {assign.moduleCode ? `${assign.moduleCode} — ` : ''}
                            {assign.title}
                          </p>
                          <p className="text-xs text-[#57524A]">
                            {[
                              assign.genre,
                              assign.durationLabel,
                              assign.passingScore ? `${assign.passingScore}% pass score` : null,
                              `${assign.defaultBpm} BPM`,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs font-medium capitalize text-[#8E632D]">
                            {sub ? sub.status.replace('_', ' ') : 'Open'}
                          </span>
                          <button
                            onClick={() => {
                              setSelectedProject(null);
                              setSelectedAssignment(assign);
                              setSection('daw');
                            }}
                            className="px-3.5 py-1.5 border border-[#E4DCD0] hover:border-[#8E632D] rounded-lg text-xs font-medium text-[#1A1917] cursor-pointer"
                          >
                            Open Lab
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-6">
                <h2 className="font-display text-lg font-semibold text-[#1A1917] mb-4">Submitted Practical Work</h2>
                {submissions.length === 0 ? (
                  <p className="text-sm text-[#57524A]">
                    You have not submitted any practical DAW assignments yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#E4DCD0]">
                    {submissions.map((sub) => (
                      <div key={sub.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-[#1A1917]">{sub.assignmentTitle}</p>
                          <span className="text-xs capitalize font-medium text-[#8E632D] inline-flex items-center gap-1">
                            {sub.status === 'passed' ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                            ) : (
                              <Clock className="w-3.5 h-3.5" />
                            )}
                            {sub.status.replace('_', ' ')}
                          </span>
                        </div>
                        {sub.projectTitle && <p className="text-xs text-[#787166]">Project: {sub.projectTitle}</p>}
                        {sub.notes && <p className="text-xs text-[#57524A]">{sub.notes}</p>}
                        {sub.feedback && (
                          <div className="mt-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg p-3 text-xs text-[#1A1917]">
                            Instructor feedback: {sub.feedback}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-6">
                <h2 className="font-display text-lg font-semibold text-[#1A1917] mb-4">Theory Assessment Attempts</h2>
                {attempts.length === 0 ? (
                  <p className="text-sm text-[#57524A]">No quiz attempts recorded yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-[#787166] border-b border-[#E4DCD0]">
                        <tr>
                          <th className="py-2 pr-4 font-medium">Lesson</th>
                          <th className="py-2 pr-4 font-medium">Score</th>
                          <th className="py-2 pr-4 font-medium">Outcome</th>
                          <th className="py-2 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E4DCD0]">
                        {attempts.map((a) => (
                          <tr key={a.id}>
                            <td className="py-3 pr-4 text-xs text-[#1A1917]">{a.lessonTitle || a.lessonId}</td>
                            <td className="py-3 pr-4 font-mono text-xs tabular-nums">
                              {a.score}/{a.maxScore}
                            </td>
                            <td className="py-3 pr-4 text-xs">{a.passed ? 'Passed' : 'Retry'}</td>
                            <td className="py-3 text-xs text-[#57524A] capitalize">{a.status.replace('_', ' ')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MY PROJECTS */}
          {section === 'projects' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#1A1917]">My DAW Projects</h2>
                  <p className="text-sm text-[#57524A]">
                    Cloud-saved pattern, Piano Roll, Playlist, and Mixer sessions linked to your student account.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setSelectedProject(null);
                    setSelectedAssignment(null);
                    setSection('daw');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1A1917] text-[#FAF7F2] hover:bg-[#8E632D] text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  New Studio Session
                </button>
              </div>

              <div className="bg-[#F3EDE2] border border-[#E4DCD0] rounded-xl p-4 text-xs text-[#57524A]">
                Note: Cloud saves store all channels, step patterns, Piano Roll notes, Playlist clips, and mixer/EQ settings. Custom uploaded audio sample files remain in browser memory for the current session only and are not stored in the cloud.
              </div>

              {projectStatusMsg && <p className="text-xs font-medium text-[#8E632D]">{projectStatusMsg}</p>}

              {projects.length === 0 ? (
                <div className="surface-paper-card border border-[#E4DCD0] rounded-2xl p-8 lg:p-10 text-center space-y-4">
                  <div className="max-w-xs mx-auto rounded-xl overflow-hidden border border-[#E4DCD0] bg-[#FAF7F2] p-1.5">
                    <div className="aspect-[16/9] rounded-lg overflow-hidden">
                      <StudioImage
                        src={ACADEMY_IMAGES.learningHubArt}
                        alt="Lukulu DAW project workspace illustration"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#1A1917]">No saved cloud projects yet</h3>
                  <p className="text-sm text-[#57524A] max-w-md mx-auto">
                    Open the Lukulu DAW Simulator, build a groove or arrangement, and click Save to keep it here.
                  </p>
                  <button
                    onClick={() => {
                      setSelectedProject(null);
                      setSelectedAssignment(null);
                      setSection('daw');
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 btn-bronze-gradient text-[#FAF7F2] text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Launch DAW Simulator
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {projects.map((proj) => (
                    <div key={proj.id} className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-5 flex flex-col gap-3">
                      <div>
                        <h3 className="font-display text-base font-semibold text-[#1A1917] truncate">
                          {proj.title}
                        </h3>
                        <p className="font-mono text-xs text-[#787166] mt-1 tabular-nums">
                          {proj.bpm} BPM · Swing {proj.swing}% · {proj.patternPayload?.tracks?.length || 0} channels
                        </p>
                        <p className="text-[11px] text-[#787166] mt-0.5">
                          {proj.patternPayload?.notes?.length || 0} MIDI notes ·{' '}
                          {proj.patternPayload?.playlist?.length || 0} arrangement clips
                        </p>
                      </div>
                      <div className="flex items-center gap-2 pt-2 mt-auto border-t border-[#E4DCD0]">
                        <button
                          onClick={() => handleOpenProjectInDaw(proj)}
                          className="flex-1 py-2 bg-[#1A1917] text-[#FAF7F2] hover:bg-[#8E632D] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                        >
                          Open in DAW
                        </button>
                        {confirmDeleteId === proj.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => void handleDeleteProject(proj.id)}
                              className="px-2.5 py-2 bg-red-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-2 border border-[#E4DCD0] text-xs text-[#57524A] rounded-lg cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirmDeleteId(proj.id)}
                            className="p-2 border border-[#E4DCD0] text-[#57524A] hover:text-red-700 hover:border-red-300 rounded-lg cursor-pointer"
                            aria-label={`Delete ${proj.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* GOOGLE CLASSROOM */}
          {section === 'classroom' && <GoogleClassroomPanel mode="student" />}

          {/* MY PROGRESS */}
          {section === 'progress' && (
            <div className="space-y-6">
              {INITIAL_COURSES.map((course) => (
                <div key={course.id} className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-6 space-y-5">
                  <h2 className="font-display text-xl font-semibold text-[#1A1917]">{course.title}</h2>
                  <div className="space-y-4">
                    {course.modules.map((mod) => {
                      const done = mod.lessons.filter((l) => completedLessonIds.has(l.id)).length;
                      const pct = Math.round((done / Math.max(1, mod.lessons.length)) * 100);
                      return (
                        <div key={mod.id} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[#1A1917]">{mod.title}</span>
                            <span className="font-mono text-[#57524A] tabular-nums">
                              {done}/{mod.lessons.length} · {pct}%
                            </span>
                          </div>
                          <div className="h-1.5 bg-[#F3EDE2] rounded-full overflow-hidden">
                            <div className="h-full bg-[#8E632D]" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* LEARNING RESOURCES */}
          {section === 'resources' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#1A1917]">Learning Resources</h2>
                  <p className="text-sm text-[#57524A]">
                    Practical reference sheets and studio habits supporting your coursework.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(['All', 'Production', 'Music Business', 'Templates'] as const).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setResourceFilter(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer border transition-colors ${
                        resourceFilter === cat
                          ? 'bg-[#1A1917] text-[#FAF7F2] border-[#1A1917]'
                          : 'bg-[#FFFFFF] text-[#57524A] border-[#E4DCD0] hover:border-[#8E632D]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredResources.map((res) => (
                  <div key={res.id} className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-6 flex flex-col gap-3">
                    <div className="flex items-center justify-between text-xs text-[#8E632D] font-medium">
                      <span>{res.category}</span>
                      <span className="text-[#787166]">{res.format}</span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#1A1917]">{res.title}</h3>
                    <p className="text-sm text-[#57524A] leading-relaxed flex-1">{res.description}</p>
                    {res.pdfUrl ? (
                      <div className="flex flex-wrap items-center gap-2.5">
                        <a
                          href={res.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1A1917] text-[#FAF7F2] hover:bg-[#8E632D] rounded-lg text-xs font-semibold transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Open PDF
                        </a>
                        <a
                          href={res.pdfUrl}
                          download={res.fileName}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E4DCD0] hover:border-[#8E632D] rounded-lg text-xs font-medium text-[#1A1917]"
                        >
                          <Download className="w-3.5 h-3.5 text-[#8E632D]" />
                          Download PDF
                        </a>
                      </div>
                    ) : (
                      <button
                        onClick={() => downloadTextFile(res.fileName, res.content)}
                        className="inline-flex items-center gap-1.5 self-start px-3.5 py-2 border border-[#E4DCD0] hover:border-[#8E632D] rounded-lg text-xs font-medium text-[#1A1917] cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-[#8E632D]" />
                        Download Guide
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ANNOUNCEMENTS */}
          {section === 'announcements' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#1A1917]">Announcements</h2>
                <p className="text-sm text-[#57524A]">Cohort updates and academy study guidance.</p>
              </div>
              {INITIAL_ANNOUNCEMENTS.map((ann) => (
                <div key={ann.id} className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-6 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-[#1A1917]">{ann.title}</h3>
                    <span className="text-xs font-medium text-[#8E632D] shrink-0">{ann.date}</span>
                  </div>
                  <p className="text-sm text-[#57524A] leading-relaxed">{ann.body}</p>
                </div>
              ))}
            </div>
          )}

          {/* CERTIFICATES */}
          {section === 'certificates' && (
            <div className="surface-paper-card border border-[#E4DCD0] rounded-2xl p-6 lg:p-7 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#1A1917]">Issued Certificates</h2>
                  <p className="text-xs text-[#57524A] mt-0.5 tabular-nums">
                    Readiness: {completedLessonIds.size}/{allLessons.length} lessons completed · {passedPracticals}/{allAssignments.length} studio labs passed
                  </p>
                </div>
              </div>
              {certificates.length === 0 ? (
                <div className="surface-warm-band surface-grain border border-[#E4DCD0] rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center gap-6">
                  <LukuluBrandMark size="lg" showWordmark={false} />
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#8E632D]">Certificate Readiness</p>
                    <h3 className="font-display text-xl font-semibold text-[#1A1917]">
                      No certificates issued yet
                    </h3>
                    <p className="text-sm text-[#57524A] leading-relaxed">
                      Complete your course theory assessments and practical submissions to qualify for verified Lukulu Academy certification.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {certificates.map((cert) => (
                    <div key={cert.id} className="surface-certificate surface-grain border border-[#B08448]/70 rounded-2xl p-6 space-y-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1.5">
                          <p className="text-xs font-semibold text-[#8E632D]">Lukulu Academy · Lukulu Recordings</p>
                          <h3 className="font-display text-2xl font-semibold text-[#1A1917]">{cert.courseTitle}</h3>
                          <p className="text-sm text-[#3F3A34]">Awarded to {cert.studentName}</p>
                        </div>
                        <LukuluBrandMark size="lg" showWordmark={false} />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E4DCD0]">
                        <p className="font-mono text-xs text-[#787166]">Code: {cert.certificateCode}</p>
                        <button
                          type="button"
                          onClick={() =>
                            downloadTextFile(
                              `${cert.certificateCode.toLowerCase()}-certificate.md`,
                              [
                                '# Lukulu Academy — Certificate of Completion',
                                'Parent Brand: Lukulu Recordings',
                                '',
                                `**Awarded To:** ${cert.studentName}`,
                                `**Programme / Course:** ${cert.courseTitle}`,
                                `**Verification Code:** ${cert.certificateCode}`,
                              ].join('\n')
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFFFF]/80 border border-[#CFC4B4] hover:border-[#8E632D] rounded-lg text-xs font-medium text-[#1A1917] cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-[#8E632D]" />
                          Download Record
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SUPPORT */}
          {section === 'support' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleSubmitSupport}
                className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-6 space-y-4"
              >
                <h2 className="font-display text-xl font-semibold text-[#1A1917]">Contact Academy Support</h2>
                <p className="text-sm text-[#57524A]">
                  Need help with a lesson, assignment feedback, or your enrolment status? Send a note directly to the Lukulu Academy team.
                </p>
                <div>
                  <label className="block text-xs font-medium text-[#57524A] mb-1">Subject</label>
                  <input
                    type="text"
                    required
                    maxLength={180}
                    value={supportSubject}
                    onChange={(e) => setSupportSubject(e.target.value)}
                    placeholder="e.g. Question about M02 Afro House assignment"
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-sm text-[#1A1917] focus:outline-none focus:border-[#8E632D]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#57524A] mb-1">Message</label>
                  <textarea
                    rows={5}
                    required
                    maxLength={2000}
                    value={supportMessage}
                    onChange={(e) => setSupportMessage(e.target.value)}
                    placeholder="Describe your question or technical issue..."
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-sm text-[#1A1917] resize-none focus:outline-none focus:border-[#8E632D]"
                  />
                </div>
                {supportError && <p className="text-xs font-medium text-red-700">{supportError}</p>}
                {supportStatus && <p className="text-xs font-medium text-emerald-700">{supportStatus}</p>}
                <button
                  type="submit"
                  disabled={supportSubmitting}
                  className="px-5 py-2.5 bg-[#1A1917] text-[#FAF7F2] hover:bg-[#8E632D] text-xs font-semibold rounded-lg disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {supportSubmitting ? 'Sending...' : 'Send Support Request'}
                </button>
              </form>

              <div className="lg:col-span-5 bg-[#F3EDE2] border border-[#E4DCD0] rounded-xl p-6 space-y-4">
                <h3 className="font-display text-base font-semibold text-[#1A1917]">Workspace Guidance</h3>
                <div className="space-y-3 text-xs text-[#57524A] leading-relaxed">
                  <p>
                    <strong className="text-[#1A1917]">Best screen size for DAW labs:</strong> For smooth Step Sequencer, Piano Roll, and Playlist editing, use a desktop computer, laptop, or landscape tablet.
                  </p>
                  <p>
                    <strong className="text-[#1A1917]">Audio output:</strong> The browser DAW simulator uses Web Audio synthesis. If you hear no sound, click Play once to unlock browser audio and check your device volume or mute switch.
                  </p>
                  <p>
                    <strong className="text-[#1A1917]">Exports:</strong> You can export stereo WAV files directly from the simulator. Proprietary `.flp` and MP3 exports are not supported in browser mode.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {section === 'settings' && (
            <form
              onSubmit={handleSaveSettings}
              className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-6 max-w-xl space-y-4"
            >
              <h2 className="font-display text-lg font-semibold text-[#1A1917]">Profile & Account Settings</h2>
              <div>
                <label className="block text-xs font-medium text-[#57524A] mb-1">Display Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  maxLength={120}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-sm text-[#1A1917] focus:outline-none focus:border-[#8E632D]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57524A] mb-1">Email (Google Account)</label>
                <input
                  type="text"
                  value={user?.email || ''}
                  disabled
                  className="w-full px-3.5 py-2.5 bg-[#F3EDE2] border border-[#E4DCD0] rounded-lg text-sm text-[#787166]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57524A] mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  maxLength={40}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-sm text-[#1A1917] focus:outline-none focus:border-[#8E632D]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57524A] mb-1">Short Producer / Artist Bio</label>
                <textarea
                  rows={3}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  maxLength={600}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-sm text-[#1A1917] resize-none focus:outline-none focus:border-[#8E632D]"
                />
              </div>
              {settingsMsg && <p className="text-xs font-medium text-[#8E632D]">{settingsMsg}</p>}
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#1A1917] text-[#FAF7F2] hover:bg-[#8E632D] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Save Changes
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}

function statusLabel(isInstructor: boolean, status?: string) {
  if (isInstructor) return 'Instructor / Admin';
  if (status === 'approved') return 'Enrolled Student';
  if (status === 'pending') return 'Application Pending';
  return 'Applicant';
}
