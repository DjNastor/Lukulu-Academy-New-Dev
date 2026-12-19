import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Music,
  Play,
  Settings,
  ShieldCheck,
  Sliders,
  TrendingUp,
  X,
} from 'lucide-react';
import { collection, doc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { LukuluDawStudio } from '../components/daw/LukuluDawStudio';
import { useAuth } from '../context/AuthContext';
import { getAllAssignments, getAllLessons, INITIAL_COURSES } from '../data/curriculum';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../lib/firebase';
import type {
  ActivityLogRecord,
  AppRoute,
  AssessmentAttempt,
  CertificateRecord,
  LessonDefinition,
  LessonProgressRecord,
  PortalSection,
  PracticalAssignment,
  PracticalSubmission,
} from '../types/academy';

interface StudentPortalProps {
  onNavigate: (route: AppRoute) => void;
}

const PORTAL_NAV: { id: PortalSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'courses', label: 'My Courses', icon: BookOpen },
  { id: 'theory', label: 'Theory Mode', icon: Music },
  { id: 'practical', label: 'Practical Mode', icon: Sliders },
  { id: 'daw', label: 'Lukulu DAW Studio', icon: Play },
  { id: 'assignments', label: 'Assignments', icon: ClipboardList },
  { id: 'progress', label: 'My Progress', icon: TrendingUp },
  { id: 'certificates', label: 'Certificates', icon: Award },
  { id: 'settings', label: 'Profile & Settings', icon: Settings },
];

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

  const [completedLessonIds, setCompletedLessonIds] = useState<Set<string>>(new Set());
  const [attempts, setAttempts] = useState<AssessmentAttempt[]>([]);
  const [submissions, setSubmissions] = useState<PracticalSubmission[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Theory quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [writtenAnswer, setWrittenAnswer] = useState('');
  const [quizSubmitting, setQuizSubmitting] = useState(false);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);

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
      const [progSnap, attSnap, subSnap, certSnap, logSnap] = await Promise.all([
        getDocs(query(collection(db, 'progress', user.uid, 'lessons'), limit(100))),
        getDocs(query(collection(db, 'attempts'), where('userId', '==', user.uid), limit(100))),
        getDocs(query(collection(db, 'submissions'), where('userId', '==', user.uid), limit(100))),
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
    (moduleId: string) =>
      attempts.some((a) => a.moduleId === moduleId && a.passed),
    [attempts]
  );

  const theoryPercent = Math.round((completedLessonIds.size / Math.max(1, allLessons.length)) * 100);
  const passedPracticals = new Set(submissions.filter((s) => s.status === 'passed').map((s) => s.assignmentId)).size;
  const submittedPracticals = new Set(submissions.map((s) => s.assignmentId)).size;
  const practicalPercent = Math.round((Math.max(passedPracticals, submittedPracticals * 0.5) / Math.max(1, allAssignments.length)) * 100);
  const overallPercent = Math.round(theoryPercent * 0.65 + practicalPercent * 0.35);

  const nextLesson = allLessons.find((l) => !completedLessonIds.has(l.id)) || allLessons[0];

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

    let correct = 0;
    lesson.quiz.forEach((q) => {
      if (quizAnswers[q.id] === q.correctIndex) correct += 1;
    });
    const maxScore = Math.max(1, lesson.quiz.length);
    const pct = Math.round((correct / maxScore) * 100);
    const passed = pct >= 70;
    const hasWritten = writtenAnswer.trim().length > 0;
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
        status: hasWritten ? 'pending_review' : 'graded',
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
        setQuizFeedback(`Passed with ${correct}/${maxScore} (${pct}%). Lesson recorded as complete.`);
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

  if (section === 'daw') {
    return (
      <LukuluDawStudio
        environment={isApprovedStudent ? 'student' : 'demo'}
        activeAssignment={selectedAssignment}
        onExit={() => setSection('practical')}
        onSubmitted={() => {
          void loadStudentData();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-[#F4F4F5] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-[#121214] border-r border-[#27272C] sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center border-b border-[#27272C]">
          <button
            onClick={() => onNavigate('home')}
            className="font-display text-sm font-semibold tracking-wide text-[#F4F4F5] hover:text-[#D4A14A] transition-colors cursor-pointer"
          >
            LUKULU ACADEMY
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {PORTAL_NAV.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1E1E22] text-[#D4A14A]'
                    : 'text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-[#17171A]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#27272C] space-y-1">
          {isInstructor && (
            <button
              onClick={() => onNavigate('admin')}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[#D4A14A] hover:bg-[#1E1E22] rounded-lg cursor-pointer"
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
            className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-[#17171A] rounded-lg cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-64 max-w-[82vw] bg-[#121214] border-r border-[#27272C] flex flex-col h-full">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#27272C]">
              <span className="font-display text-sm font-semibold">Student Portal</span>
              <button onClick={() => setSidebarOpen(false)} className="p-1 text-[#A1A1AA]" aria-label="Close menu">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {PORTAL_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setSection(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium ${
                      section === item.id ? 'bg-[#1E1E22] text-[#D4A14A]' : 'text-[#A1A1AA]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-[#27272C] space-y-1">
              {isInstructor && (
                <button
                  onClick={() => onNavigate('admin')}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#D4A14A]"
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
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#A1A1AA]"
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
        <header className="h-16 px-6 bg-[#0F0F11] border-b border-[#27272C] flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 text-[#F4F4F5]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-lg font-semibold truncate">
              {PORTAL_NAV.find((n) => n.id === section)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#A1A1AA] shrink-0">
            <span className="hidden sm:inline truncate max-w-[180px]">{profile?.displayName || user?.email}</span>
            <span className="text-[#D4A14A]">
              {isAdminLabel(isInstructor, profile?.enrolmentStatus)}
            </span>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-8">
          {/* Enrolment gate notice if student not yet approved */}
          {!isApprovedStudent && (
            <div className="bg-[#17171A] border border-[#D4A14A]/40 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F4F4F5] mb-1">
                  {profile?.enrolmentStatus === 'pending'
                    ? 'Your enrolment application is under review'
                    : 'Complete enrolment to unlock full course materials'}
                </h2>
                <p className="text-xs text-[#A1A1AA] leading-relaxed">
                  {profile?.enrolmentStatus === 'pending'
                    ? 'An administrator will review your submission shortly. Meanwhile you can explore the Lukulu DAW Studio Guest Demo.'
                    : 'Only approved students receive access to full theory notes, quizzes, and cloud assignment submissions.'}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  onClick={() => onNavigate('apply')}
                  className="px-4 py-2 bg-[#D4A14A] text-[#0B0B0C] text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                >
                  {profile?.enrolmentStatus === 'pending' ? 'View Status' : 'Apply Now'}
                </button>
              </div>
            </div>
          )}

          {/* DASHBOARD */}
          {section === 'dashboard' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="bg-[#17171A] border border-[#27272C] rounded-xl p-6">
                  <p className="text-xs text-[#A1A1AA] mb-1">Overall Progress</p>
                  <p className="font-mono text-3xl font-semibold text-[#F4F4F5] tabular-nums">{overallPercent}%</p>
                  <div className="mt-3 h-1.5 bg-[#0B0B0C] rounded-full overflow-hidden">
                    <div className="h-full bg-[#D4A14A]" style={{ width: `${overallPercent}%` }} />
                  </div>
                </div>
                <div className="bg-[#17171A] border border-[#27272C] rounded-xl p-6">
                  <p className="text-xs text-[#A1A1AA] mb-1">Theory Progress</p>
                  <p className="font-mono text-3xl font-semibold text-[#F4F4F5] tabular-nums">
                    {completedLessonIds.size}/{allLessons.length}
                  </p>
                  <p className="text-xs text-[#71717A] mt-2">Completed lessons</p>
                </div>
                <div className="bg-[#17171A] border border-[#27272C] rounded-xl p-6">
                  <p className="text-xs text-[#A1A1AA] mb-1">Practical Progress</p>
                  <p className="font-mono text-3xl font-semibold text-[#F4F4F5] tabular-nums">
                    {submittedPracticals}/{allAssignments.length}
                  </p>
                  <p className="text-xs text-[#71717A] mt-2">Submitted studio exercises</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-[#17171A] border border-[#27272C] rounded-xl p-6 space-y-4">
                  <p className="text-xs font-medium text-[#D4A14A]">Continue Learning</p>
                  <h2 className="font-display text-2xl font-semibold">
                    {nextLesson ? nextLesson.title : 'All lessons completed'}
                  </h2>
                  <p className="text-sm text-[#A1A1AA] leading-relaxed">
                    {nextLesson?.intro}
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      onClick={() => {
                        if (nextLesson) setSelectedLessonId(nextLesson.id);
                        setSection('theory');
                      }}
                      className="px-5 py-2.5 bg-[#D4A14A] text-[#0B0B0C] text-sm font-semibold rounded-lg cursor-pointer"
                    >
                      Open Next Lesson
                    </button>
                    <button
                      onClick={() => {
                        setSelectedAssignment(allAssignments[0] || null);
                        setSection('daw');
                      }}
                      className="px-5 py-2.5 border border-[#35353C] text-[#F4F4F5] text-sm font-medium rounded-lg hover:border-[#D4A14A]/60 cursor-pointer"
                    >
                      Open Lukulu DAW Studio
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-[#17171A] border border-[#27272C] rounded-xl p-6">
                  <h2 className="font-display text-base font-semibold mb-4">Recent Activity</h2>
                  {loadingData ? (
                    <p className="text-sm text-[#A1A1AA]">Loading records...</p>
                  ) : activityLogs.length === 0 ? (
                    <p className="text-sm text-[#A1A1AA]">
                      No recorded activity yet. Complete a theory lesson or submit a DAW exercise to start tracking.
                    </p>
                  ) : (
                    <ul className="space-y-3 text-sm">
                      {activityLogs.slice(0, 6).map((log, i) => (
                        <li key={log.id || i} className="pt-3 first:pt-0 border-t first:border-t-0 border-[#27272C]">
                          <p className="text-[#F4F4F5] text-xs font-medium">{log.title}</p>
                          {log.detail && <p className="text-[11px] text-[#71717A] mt-0.5">{log.detail}</p>}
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
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {INITIAL_COURSES.map((course) => {
                const courseLessons = allLessons.filter((l) => l.courseId === course.id);
                const doneCount = courseLessons.filter((l) => completedLessonIds.has(l.id)).length;
                const pct = Math.round((doneCount / Math.max(1, courseLessons.length)) * 100);
                return (
                  <div key={course.id} className="bg-[#17171A] border border-[#27272C] rounded-xl p-6 space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#A1A1AA] mb-1">{course.level} · {course.durationLabel}</p>
                        <h2 className="font-display text-2xl font-semibold">{course.title}</h2>
                      </div>
                      <span className="font-mono text-sm text-[#D4A14A] tabular-nums">{pct}%</span>
                    </div>
                    <p className="text-sm text-[#A1A1AA] leading-relaxed">{course.summary}</p>
                    <div className="h-1.5 bg-[#0B0B0C] rounded-full overflow-hidden">
                      <div className="h-full bg-[#D4A14A]" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex flex-wrap gap-3 pt-2">
                      <button
                        onClick={() => {
                          if (courseLessons[0]) setSelectedLessonId(courseLessons[0].id);
                          setSection('theory');
                        }}
                        className="px-4 py-2 bg-[#D4A14A] text-[#0B0B0C] text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Open Theory Lessons
                      </button>
                      {course.assignments.length > 0 && (
                        <button
                          onClick={() => setSection('practical')}
                          className="px-4 py-2 border border-[#35353C] text-xs font-medium rounded-lg hover:border-[#D4A14A]/60 cursor-pointer"
                        >
                          Practical Labs
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* THEORY MODE */}
          {section === 'theory' && activeLesson && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 space-y-3 max-h-[75vh] overflow-y-auto pr-1">
                {INITIAL_COURSES.map((course) => (
                  <div key={course.id} className="bg-[#121214] border border-[#27272C] rounded-xl p-4 space-y-3">
                    <h2 className="font-display text-sm font-semibold text-[#D4A14A]">{course.title}</h2>
                    {course.modules.map((mod) => (
                      <div key={mod.id} className="space-y-1">
                        <p className="text-[11px] font-medium text-[#A1A1AA]">{mod.title}</p>
                        {mod.lessons.map((les) => {
                          const selected = les.id === activeLesson.id;
                          const done = completedLessonIds.has(les.id);
                          return (
                            <button
                              key={les.id}
                              onClick={() => {
                                setSelectedLessonId(les.id);
                                setQuizAnswers({});
                                setQuizFeedback(null);
                              }}
                              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-[#1E1E22] text-[#F4F4F5] font-medium'
                                  : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
                              }`}
                            >
                              <span className="truncate">{les.title}</span>
                              {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              <div className="lg:col-span-8 bg-[#17171A] border border-[#27272C] rounded-xl p-6 lg:p-8 space-y-6">
                {!isApprovedStudent ? (
                  <div className="py-12 text-center space-y-3">
                    <Lock className="w-8 h-8 text-[#D4A14A] mx-auto" />
                    <h2 className="font-display text-2xl font-semibold">Lesson Locked</h2>
                    <p className="text-sm text-[#A1A1AA] max-w-md mx-auto">
                      Full theory notes, key definitions, and graded knowledge checks are reserved for
                      approved Lukulu Academy students.
                    </p>
                    <button
                      onClick={() => onNavigate('apply')}
                      className="px-5 py-2.5 bg-[#D4A14A] text-[#0B0B0C] text-sm font-semibold rounded-lg cursor-pointer"
                    >
                      Apply for Enrolment
                    </button>
                  </div>
                ) : (
                  <>
                    <div>
                      <p className="text-xs text-[#A1A1AA] mb-1">
                        {activeLesson.courseTitle} · {activeLesson.durationLabel}
                      </p>
                      <h2 className="font-display text-2xl lg:text-3xl font-semibold mb-3">
                        {activeLesson.title}
                      </h2>
                      <p className="text-sm text-[#D4D4D8] leading-relaxed">{activeLesson.intro}</p>
                    </div>

                    <div className="pt-4 border-t border-[#27272C]">
                      <h3 className="text-sm font-semibold mb-2">Learning Objectives</h3>
                      <ul className="space-y-1.5 text-sm text-[#A1A1AA]">
                        {activeLesson.objectives.map((o, i) => (
                          <li key={i}>— {o}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-4 border-t border-[#27272C] space-y-3">
                      <h3 className="text-sm font-semibold">Lesson Notes</h3>
                      {activeLesson.notes.map((p, i) => (
                        <p key={i} className="text-sm text-[#D4D4D8] leading-relaxed">
                          {p}
                        </p>
                      ))}
                    </div>

                    <div className="pt-4 border-t border-[#27272C]">
                      <h3 className="text-sm font-semibold mb-3">Key Terms</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {activeLesson.keyTerms.map((kt) => (
                          <div key={kt.term} className="bg-[#121214] border border-[#27272C] rounded-lg p-3.5">
                            <p className="text-xs font-semibold text-[#D4A14A] mb-1">{kt.term}</p>
                            <p className="text-xs text-[#A1A1AA] leading-relaxed">{kt.definition}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {activeLesson.listeningGuide && (
                      <div className="bg-[#121214] border border-[#27272C] rounded-lg p-4">
                        <h3 className="text-xs font-semibold text-[#D4A14A] mb-1">Listening Exercise</h3>
                        <p className="text-xs text-[#D4D4D8] leading-relaxed">{activeLesson.listeningGuide}</p>
                      </div>
                    )}

                    {/* Assessment Section */}
                    <div className="pt-6 border-t border-[#27272C] space-y-5">
                      <h3 className="font-display text-xl font-semibold">Knowledge Check</h3>
                      {activeLesson.quiz.map((q, idx) => (
                        <div key={q.id} className="bg-[#121214] border border-[#27272C] rounded-lg p-4 space-y-3">
                          <p className="text-sm font-medium text-[#F4F4F5]">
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
                                      ? 'bg-[#231D14] border-[#D4A14A] text-[#F4F4F5]'
                                      : 'bg-[#17171A] border-[#27272C] text-[#D4D4D8] hover:border-[#35353C]'
                                  }`}
                                >
                                  <input
                                    type="radio"
                                    name={q.id}
                                    checked={picked}
                                    onChange={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                                    className="accent-[#D4A14A]"
                                  />
                                  <span>{opt}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      ))}

                      {activeLesson.writtenPrompt && (
                        <div>
                          <label className="block text-xs font-semibold text-[#F4F4F5] mb-1.5">
                            Short Written Response (Instructor Review)
                          </label>
                          <p className="text-xs text-[#A1A1AA] mb-2">{activeLesson.writtenPrompt}</p>
                          <textarea
                            rows={3}
                            value={writtenAnswer}
                            onChange={(e) => setWrittenAnswer(e.target.value)}
                            maxLength={2000}
                            className="w-full px-3.5 py-2.5 bg-[#0B0B0C] border border-[#27272C] rounded-lg text-sm text-[#F4F4F5] resize-none focus:border-[#D4A14A]"
                          />
                        </div>
                      )}

                      {quizFeedback && (
                        <p className="text-xs text-[#D4A14A]">{quizFeedback}</p>
                      )}

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          onClick={() => void handleSubmitQuiz(activeLesson)}
                          disabled={quizSubmitting}
                          className="px-5 py-2.5 bg-[#D4A14A] text-[#0B0B0C] text-xs font-semibold rounded-lg hover:bg-[#E2B362] disabled:opacity-60 cursor-pointer"
                        >
                          {quizSubmitting ? 'Grading...' : 'Submit Assessment'}
                        </button>
                        {!completedLessonIds.has(activeLesson.id) && (
                          <button
                            onClick={() => void handleMarkLessonComplete(activeLesson)}
                            className="px-5 py-2.5 border border-[#35353C] text-xs font-medium rounded-lg hover:border-[#D4A14A]/60 cursor-pointer"
                          >
                            Mark Lesson Complete
                          </button>
                        )}
                        {activeLesson.linkedAssignmentId && (
                          <button
                            onClick={() => {
                              const found = allAssignments.find((a) => a.id === activeLesson.linkedAssignmentId);
                              if (found) {
                                setSelectedAssignment(found);
                                setSection('daw');
                              }
                            }}
                            className="text-xs font-medium text-[#D4A14A] hover:underline cursor-pointer"
                          >
                            Open Linked Practical Lab
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* PRACTICAL MODE */}
          {section === 'practical' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-semibold mb-1">Practical Studio Exercises</h2>
                <p className="text-sm text-[#A1A1AA]">
                  Apply theory directly inside Lukulu DAW Studio. Locked exercises unlock automatically once their required theory quiz is passed.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {allAssignments.map((assign) => {
                  const locked = assign.requiresTheoryPass && !theoryPassedForModule(assign.moduleId) && !isInstructor;
                  const sub = submissions.find((s) => s.assignmentId === assign.id);
                  return (
                    <div key={assign.id} className="bg-[#17171A] border border-[#27272C] rounded-xl p-6 flex flex-col">
                      <p className="text-xs text-[#A1A1AA] mb-2">
                        {assign.defaultBpm} BPM
                        <span className="mx-2" aria-hidden="true">·</span>
                        {sub ? sub.status.replace('_', ' ') : 'Not submitted'}
                      </p>
                      <h3 className="font-display text-lg font-semibold mb-2">{assign.title}</h3>
                      <p className="text-xs text-[#A1A1AA] leading-relaxed mb-4 flex-1">{assign.objective}</p>
                      <p className="text-[11px] text-[#71717A] mb-5">{assign.theoryReference}</p>
                      {locked ? (
                        <div className="inline-flex items-center gap-2 text-xs text-[#A1A1AA]">
                          <Lock className="w-3.5 h-3.5 text-[#D4A14A]" />
                          Pass Module Theory Quiz to unlock
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setSelectedAssignment(assign);
                            setSection('daw');
                          }}
                          className="w-full py-2.5 bg-[#D4A14A] text-[#0B0B0C] text-xs font-semibold rounded-lg hover:bg-[#E2B362] cursor-pointer"
                        >
                          Launch in Lukulu DAW Studio
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ASSIGNMENTS & SUBMISSIONS */}
          {section === 'assignments' && (
            <div className="space-y-8">
              <div className="bg-[#17171A] border border-[#27272C] rounded-xl p-6">
                <h2 className="font-display text-lg font-semibold mb-4">Practical Submissions</h2>
                {submissions.length === 0 ? (
                  <p className="text-sm text-[#A1A1AA]">
                    You have not submitted any practical DAW assignments yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#27272C]">
                    {submissions.map((sub) => (
                      <div key={sub.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-semibold">{sub.assignmentTitle}</p>
                          <span className="text-xs capitalize text-[#D4A14A] inline-flex items-center gap-1">
                            {sub.status === 'passed' ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Clock className="w-3.5 h-3.5" />}
                            {sub.status.replace('_', ' ')}
                          </span>
                        </div>
                        {sub.projectTitle && <p className="text-xs text-[#71717A]">Project: {sub.projectTitle}</p>}
                        {sub.notes && <p className="text-xs text-[#A1A1AA]">{sub.notes}</p>}
                        {sub.feedback && (
                          <div className="mt-2 bg-[#121214] border border-[#27272C] rounded-lg p-3 text-xs text-[#D4D4D8]">
                            Instructor feedback: {sub.feedback}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-[#17171A] border border-[#27272C] rounded-xl p-6">
                <h2 className="font-display text-lg font-semibold mb-4">Theory Assessment Attempts</h2>
                {attempts.length === 0 ? (
                  <p className="text-sm text-[#A1A1AA]">No quiz attempts recorded yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-[#71717A] border-b border-[#27272C]">
                        <tr>
                          <th className="py-2 pr-4 font-medium">Lesson</th>
                          <th className="py-2 pr-4 font-medium">Score</th>
                          <th className="py-2 pr-4 font-medium">Outcome</th>
                          <th className="py-2 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#27272C]">
                        {attempts.map((a) => (
                          <tr key={a.id}>
                            <td className="py-3 pr-4 text-xs text-[#F4F4F5]">{a.lessonTitle || a.lessonId}</td>
                            <td className="py-3 pr-4 font-mono text-xs tabular-nums">{a.score}/{a.maxScore}</td>
                            <td className="py-3 pr-4 text-xs">{a.passed ? 'Passed' : 'Retry'}</td>
                            <td className="py-3 text-xs text-[#A1A1AA] capitalize">{a.status.replace('_', ' ')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MY PROGRESS */}
          {section === 'progress' && (
            <div className="space-y-6">
              {INITIAL_COURSES.map((course) => (
                <div key={course.id} className="bg-[#17171A] border border-[#27272C] rounded-xl p-6 space-y-5">
                  <h2 className="font-display text-xl font-semibold">{course.title}</h2>
                  <div className="space-y-4">
                    {course.modules.map((mod) => {
                      const done = mod.lessons.filter((l) => completedLessonIds.has(l.id)).length;
                      const pct = Math.round((done / Math.max(1, mod.lessons.length)) * 100);
                      return (
                        <div key={mod.id} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[#D4D4D8]">{mod.title}</span>
                            <span className="font-mono text-[#A1A1AA] tabular-nums">{done}/{mod.lessons.length} · {pct}%</span>
                          </div>
                          <div className="h-1.5 bg-[#0B0B0C] rounded-full overflow-hidden">
                            <div className="h-full bg-[#D4A14A]" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* CERTIFICATES */}
          {section === 'certificates' && (
            <div className="bg-[#17171A] border border-[#27272C] rounded-xl p-6">
              <h2 className="font-display text-lg font-semibold mb-4">Issued Certificates</h2>
              {certificates.length === 0 ? (
                <p className="text-sm text-[#A1A1AA]">
                  No certificates have been issued yet. Complete your course theory assessments and practical submissions to qualify for administrator certification.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {certificates.map((cert) => (
                    <div key={cert.id} className="bg-[#121214] border border-[#D4A14A]/50 rounded-xl p-6 space-y-3">
                      <p className="text-xs text-[#D4A14A]">Lukulu Academy · Lukulu Recordings</p>
                      <h3 className="font-display text-2xl font-semibold">{cert.courseTitle}</h3>
                      <p className="text-sm text-[#D4D4D8]">Awarded to {cert.studentName}</p>
                      <p className="font-mono text-xs text-[#71717A]">Code: {cert.certificateCode}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SETTINGS */}
          {section === 'settings' && (
            <form onSubmit={handleSaveSettings} className="bg-[#17171A] border border-[#27272C] rounded-xl p-6 max-w-xl space-y-4">
              <h2 className="font-display text-lg font-semibold">Profile & Account Settings</h2>
              <div>
                <label className="block text-xs text-[#A1A1AA] mb-1">Display Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  maxLength={120}
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0C] border border-[#27272C] rounded-lg text-sm text-[#F4F4F5]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A1A1AA] mb-1">Email (Google Account)</label>
                <input
                  type="text"
                  value={user?.email || ''}
                  disabled
                  className="w-full px-3.5 py-2.5 bg-[#0F0F11] border border-[#27272C] rounded-lg text-sm text-[#71717A]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A1A1AA] mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  maxLength={40}
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0C] border border-[#27272C] rounded-lg text-sm text-[#F4F4F5]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A1A1AA] mb-1">Short Producer / Artist Bio</label>
                <textarea
                  rows={3}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  maxLength={600}
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0C] border border-[#27272C] rounded-lg text-sm text-[#F4F4F5] resize-none"
                />
              </div>
              {settingsMsg && <p className="text-xs text-[#D4A14A]">{settingsMsg}</p>}
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#D4A14A] text-[#0B0B0C] text-xs font-semibold rounded-lg cursor-pointer"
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

function isAdminLabel(isInstructor: boolean, status?: string) {
  if (isInstructor) return 'Instructor / Admin';
  if (status === 'approved') return 'Enrolled Student';
  if (status === 'pending') return 'Application Pending';
  return 'Applicant';
}
