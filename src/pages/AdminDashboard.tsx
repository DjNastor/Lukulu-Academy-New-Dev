import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Lock,
  LogOut,
  Mail,
  Search,
  Settings,
  ShieldCheck,
  Users,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { collection, doc, getDocs, limit, query, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { GoogleClassroomPanel } from '../components/classroom/GoogleClassroomPanel';
import { LukuluDawStudio } from '../components/daw/LukuluDawStudio';
import { LukuluBrandMark } from '../components/LukuluBrandMark';
import { StudioImage } from '../components/StudioImage';
import { useAuth } from '../context/AuthContext';
import { ACADEMY_IMAGES, INITIAL_COURSES } from '../data/curriculum';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../lib/firebase';
import type {
  AppRoute,
  AssessmentAttempt,
  CertificateRecord,
  EnrolmentApplication,
  PracticalSubmission,
  UserProfile,
} from '../types/academy';

interface ContactMsg {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'resolved';
}

type AdminTab =
  | 'overview'
  | 'applications'
  | 'students'
  | 'submissions'
  | 'classroom'
  | 'certificates'
  | 'pricing'
  | 'messages'
  | 'daw-dev';

export function AdminDashboard({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  const { user, isAdmin, isInstructor, signOutUser } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [applications, setApplications] = useState<EnrolmentApplication[]>([]);
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [submissions, setSubmissions] = useState<PracticalSubmission[]>([]);
  const [attempts, setAttempts] = useState<AssessmentAttempt[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [messages, setMessages] = useState<ContactMsg[]>([]);
  const [loading, setLoading] = useState(true);

  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [subFeedback, setSubFeedback] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [appFilter, setAppFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentStatusFilter, setStudentStatusFilter] = useState<'all' | 'approved' | 'pending' | 'none'>('all');
  const [subStatusFilter, setSubStatusFilter] = useState<'all' | 'submitted' | 'passed' | 'revision_requested'>('all');

  // Private tuition config (admin only)
  const [privateCourseId, setPrivateCourseId] = useState(INITIAL_COURSES[0].id);
  const [privateAmount, setPrivateAmount] = useState('');
  const [privateCurrency, setPrivateCurrency] = useState('ZAR');
  const [privateNotes, setPrivateNotes] = useState('');

  // Issue certificate state
  const [certStudentUid, setCertStudentUid] = useState('');
  const [certCourseId, setCertCourseId] = useState(INITIAL_COURSES[0].id);

  const loadAll = useCallback(async () => {
    if (!user || !isInstructor) return;
    setLoading(true);
    try {
      const [appSnap, userSnap, subSnap, attSnap, certSnap] = await Promise.all([
        getDocs(query(collection(db, 'applications'), limit(50))),
        getDocs(query(collection(db, 'users'), limit(100))),
        getDocs(query(collection(db, 'submissions'), limit(50))),
        getDocs(query(collection(db, 'attempts'), limit(50))),
        getDocs(query(collection(db, 'certificates'), limit(50))),
      ]);
      setApplications(appSnap.docs.map((d) => d.data() as EnrolmentApplication));
      setStudents(userSnap.docs.map((d) => d.data() as UserProfile));
      setSubmissions(subSnap.docs.map((d) => d.data() as PracticalSubmission));
      setAttempts(attSnap.docs.map((d) => d.data() as AssessmentAttempt));
      setCertificates(certSnap.docs.map((d) => d.data() as CertificateRecord));

      if (isAdmin) {
        const msgSnap = await getDocs(query(collection(db, 'contactMessages'), limit(50)));
        setMessages(msgSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactMsg, 'id'>) })));
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin-dashboard');
    } finally {
      setLoading(false);
    }
  }, [user, isInstructor, isAdmin]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  if (!user || !isInstructor) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] text-[#1A1917] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-8 text-center">
          <Lock className="w-8 h-8 text-[#8E632D] mx-auto mb-3" />
          <h1 className="font-display text-2xl font-semibold mb-2">Restricted Area</h1>
          <p className="text-sm text-[#57524A] mb-6">
            The administration and instructor workspace is only accessible to authorised Lukulu Academy staff.
          </p>
          <button
            onClick={() => onNavigate('portal')}
            className="px-5 py-2.5 bg-[#1A1917] text-[#FAF7F2] hover:bg-[#8E632D] text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Return to Student Hub
          </button>
        </div>
      </div>
    );
  }

  if (tab === 'daw-dev') {
    return <LukuluDawStudio environment="developer" onExit={() => setTab('overview')} />;
  }

  const handleReviewApplication = async (app: EnrolmentApplication, status: 'approved' | 'rejected') => {
    const path = `applications/${app.id}`;
    try {
      await updateDoc(doc(db, 'applications', app.id), {
        status,
        reviewerNotes: (reviewNotes[app.id] || '').trim().slice(0, 1000),
        reviewedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      if (isAdmin) {
        await updateDoc(doc(db, 'users', app.applicantUid), {
          enrolmentStatus: status,
          updatedAt: serverTimestamp(),
        });
      }
      setNotice(`Application ${status} for ${app.fullName}.`);
      void loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleReviewSubmission = async (sub: PracticalSubmission, status: 'passed' | 'revision_requested') => {
    const path = `submissions/${sub.id}`;
    try {
      await updateDoc(doc(db, 'submissions', sub.id), {
        status,
        feedback: (subFeedback[sub.id] || '').trim().slice(0, 1500),
        reviewedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      setNotice(`Updated submission for ${sub.studentName} to ${status.replace('_', ' ')}.`);
      void loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleReviewAttempt = async (att: AssessmentAttempt) => {
    const path = `attempts/${att.id}`;
    try {
      await updateDoc(doc(db, 'attempts', att.id), {
        status: 'reviewed',
        feedback: (subFeedback[att.id] || '').trim().slice(0, 1200),
        updatedAt: serverTimestamp(),
      });
      setNotice('Saved feedback for written assessment.');
      void loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleIssueCertificate = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    const student = students.find((s) => s.uid === certStudentUid);
    const course = INITIAL_COURSES.find((c) => c.id === certCourseId);
    if (!student || !course) return;

    const id = makeSafeId('cert');
    const code = `LKL-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    try {
      await setDoc(doc(db, 'certificates', id), {
        id,
        userId: student.uid,
        studentName: student.displayName,
        courseId: course.id,
        courseTitle: course.title,
        certificateCode: code,
        issuedBy: user.uid,
        issuedAt: serverTimestamp(),
      });
      setNotice(`Certificate ${code} issued to ${student.displayName}.`);
      void loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `certificates/${id}`);
    }
  };

  const handleSavePrivatePricing = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    const numeric = Number(privateAmount);
    const path = `courses/${privateCourseId}/privateConfig/pricing`;
    try {
      await setDoc(doc(db, 'courses', privateCourseId, 'privateConfig', 'pricing'), {
        courseId: privateCourseId,
        internalTuitionAmount: Number.isFinite(numeric) && numeric >= 0 ? numeric : 0,
        currency: privateCurrency.trim().slice(0, 10) || 'ZAR',
        billingNotes: privateNotes.trim().slice(0, 1000),
        updatedAt: serverTimestamp(),
      });
      setNotice('Private tuition configuration saved.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleResolveMessage = async (msgId: string) => {
    try {
      await updateDoc(doc(db, 'contactMessages', msgId), { status: 'resolved' });
      setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, status: 'resolved' } : m)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `contactMessages/${msgId}`);
    }
  };

  const pendingAppsCount = applications.filter((a) => a.status === 'pending').length;
  const openSubsCount = submissions.filter((s) => s.status === 'submitted').length;
  const pendingWrittenCount = attempts.filter((a) => a.status === 'pending_review').length;

  const navItems: { id: AdminTab; label: string; icon: typeof ShieldCheck }[] = [
    { id: 'overview', label: 'Overview', icon: ShieldCheck },
    { id: 'applications', label: `Applications (${pendingAppsCount})`, icon: ClipboardCheck },
    { id: 'students', label: 'Students', icon: Users },
    { id: 'submissions', label: `Reviews (${openSubsCount + pendingWrittenCount})`, icon: CheckCircle2 },
    { id: 'classroom', label: 'Google Classroom', icon: GraduationCap },
    { id: 'certificates', label: 'Certificates', icon: Award },
    ...(isAdmin
      ? [
          { id: 'pricing' as AdminTab, label: 'Private Tuition Config', icon: Settings },
          {
            id: 'messages' as AdminTab,
            label: `Messages (${messages.filter((m) => m.status === 'new').length})`,
            icon: Mail,
          },
        ]
      : []),
    { id: 'daw-dev', label: 'DAW Dev Console', icon: Wrench },
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1A1917] flex">
      <aside className="hidden md:flex w-64 shrink-0 flex-col surface-sidebar-warm border-r border-[#E4DCD0] sticky top-0 h-screen">
        <div className="h-16 px-4 flex items-center border-b border-[#E4DCD0]">
          <button
            onClick={() => onNavigate('home')}
            className="inline-flex items-center cursor-pointer"
          >
            <LukuluBrandMark size="sm" label="LUKULU ADMIN" labelClassName="text-sm text-[#8E632D]" />
          </button>
        </div>
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto workspace-scroll">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  tab === item.id
                    ? 'bg-[#FFFFFF] text-[#8E632D] border border-[#E4DCD0] shadow-xs'
                    : 'text-[#57524A] hover:text-[#1A1917] hover:bg-[#FFFFFF]/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t border-[#E4DCD0] space-y-1">
          <button
            onClick={() => onNavigate('portal')}
            className="w-full text-left px-3 py-2 text-xs text-[#57524A] hover:text-[#1A1917] cursor-pointer"
          >
            Student Hub View
          </button>
          <button
            onClick={() => {
              void signOutUser();
              onNavigate('home');
            }}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#57524A] hover:text-[#1A1917] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-6 bg-[#FFFFFF]/90 backdrop-blur-xs border-b border-[#E4DCD0] flex items-center justify-between gap-4">
          <h1 className="font-display text-lg font-semibold text-[#1A1917]">
            Instructor & Administration Portal
          </h1>
          <div className="flex items-center gap-3 text-xs text-[#57524A]">
            <span>{isAdmin ? 'Administrator' : 'Instructor'}</span>
          </div>
        </header>

        {/* Mobile tab row */}
        <div className="md:hidden flex overflow-x-auto gap-1 p-2 bg-[#F3EDE2] border-b border-[#E4DCD0]">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 text-xs rounded whitespace-nowrap ${
                tab === item.id ? 'bg-[#FFFFFF] text-[#8E632D] font-medium border border-[#E4DCD0]' : 'text-[#57524A]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <main className="p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-8">
          {notice && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#F5ECE0] border border-[#B08448]/40 rounded-xl text-xs text-[#1A1917]">
              <span className="font-medium text-[#8E632D]">{notice}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-[#57524A] hover:text-[#1A1917] cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          {loading ? (
            <p className="text-sm text-[#57524A]">Loading academy records...</p>
          ) : (
            <>
              {tab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    <button
                      type="button"
                      onClick={() => setTab('applications')}
                      className="surface-stat-tile card-tactile border border-[#E4DCD0] hover:border-[#CFC4B4] rounded-xl p-6 text-left cursor-pointer"
                    >
                      <p className="text-xs text-[#57524A]">Pending Applications</p>
                      <p className="font-mono text-3xl font-semibold text-[#8E632D] mt-1 tabular-nums">
                        {pendingAppsCount}
                      </p>
                      <p className="text-xs text-[#8E632D] font-medium mt-2">Review queue →</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('students')}
                      className="surface-stat-tile card-tactile border border-[#E4DCD0] hover:border-[#CFC4B4] rounded-xl p-6 text-left cursor-pointer"
                    >
                      <p className="text-xs text-[#57524A]">Registered Accounts</p>
                      <p className="font-mono text-3xl font-semibold text-[#1A1917] mt-1 tabular-nums">
                        {students.length}
                      </p>
                      <p className="text-xs text-[#8E632D] font-medium mt-2">Open roster →</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('submissions')}
                      className="surface-stat-tile card-tactile border border-[#E4DCD0] hover:border-[#CFC4B4] rounded-xl p-6 text-left cursor-pointer"
                    >
                      <p className="text-xs text-[#57524A]">Awaiting Review</p>
                      <p className="font-mono text-3xl font-semibold text-[#1A1917] mt-1 tabular-nums">
                        {openSubsCount + pendingWrittenCount}
                      </p>
                      <p className="text-xs text-[#8E632D] font-medium mt-2">Grade submissions →</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('certificates')}
                      className="surface-stat-tile card-tactile border border-[#E4DCD0] hover:border-[#CFC4B4] rounded-xl p-6 text-left cursor-pointer"
                    >
                      <p className="text-xs text-[#57524A]">Certificates Issued</p>
                      <p className="font-mono text-3xl font-semibold text-[#1A1917] mt-1 tabular-nums">
                        {certificates.length}
                      </p>
                      <p className="text-xs text-[#8E632D] font-medium mt-2">Issue &amp; verify →</p>
                    </button>
                  </div>

                  <div className="surface-acoustic-banner surface-grain border border-[#E4DCD0] rounded-2xl p-6 lg:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                    <div className="lg:col-span-8 space-y-3">
                      <p className="text-xs font-semibold text-[#8E632D]">Instructor Workspace</p>
                      <h2 className="font-display text-2xl font-semibold text-[#1A1917]">
                        Manage cohorts, Classroom sync, and DAW studio labs
                      </h2>
                      <p className="text-sm text-[#57524A] leading-relaxed max-w-xl">
                        Jump straight to Google Classroom coursework sync or launch the Developer DAW Console to test audio assignments.
                      </p>
                      <div className="flex flex-wrap gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => setTab('classroom')}
                          className="px-4 py-2 btn-bronze-gradient text-[#FAF7F2] text-xs font-semibold rounded-lg cursor-pointer"
                        >
                          Open Google Classroom
                        </button>
                        <button
                          type="button"
                          onClick={() => setTab('daw-dev')}
                          className="px-4 py-2 bg-[#FFFFFF]/85 border border-[#CFC4B4] hover:border-[#8E632D] text-[#1A1917] text-xs font-medium rounded-lg cursor-pointer"
                        >
                          Launch DAW Dev Console
                        </button>
                      </div>
                    </div>
                    <div className="hidden lg:block lg:col-span-4 rounded-xl overflow-hidden border border-[#E4DCD0] surface-paper-card p-1.5 shadow-xs">
                      <div className="aspect-[16/9] rounded-lg overflow-hidden">
                        <StudioImage
                          src={ACADEMY_IMAGES.acousticStudioArt}
                          alt="Lukulu Academy studio monitors and soundwaves illustration"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {tab === 'applications' && (() => {
                const visibleApps = applications.filter(
                  (a) => appFilter === 'all' || a.status === appFilter
                );
                return (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="font-display text-xl font-semibold text-[#1A1917]">Enrolment Applications</h2>
                      <div className="inline-flex bg-[#F3EDE2] border border-[#E4DCD0] rounded-lg p-1 text-xs">
                        {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
                          <button
                            key={status}
                            type="button"
                            onClick={() => setAppFilter(status)}
                            className={`px-3 py-1 rounded-md capitalize cursor-pointer transition-colors ${
                              appFilter === status
                                ? 'bg-[#FFFFFF] text-[#1A1917] font-semibold shadow-xs'
                                : 'text-[#57524A] hover:text-[#1A1917]'
                            }`}
                          >
                            {status}
                          </button>
                        ))}
                      </div>
                    </div>
                    {visibleApps.length === 0 ? (
                      <p className="text-sm text-[#57524A]">
                        {applications.length === 0 ? 'No applications received yet.' : `No ${appFilter} applications found.`}
                      </p>
                    ) : (
                      visibleApps.map((app) => (
                        <div key={app.id} className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-6 space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <h3 className="text-base font-semibold text-[#1A1917]">{app.fullName}</h3>
                              <p className="text-xs text-[#57524A]">
                                {app.email} · {app.courseTitle} · {app.experienceLevel}
                              </p>
                            </div>
                            <span className="text-xs capitalize font-medium text-[#8E632D]">{app.status}</span>
                          </div>
                          <p className="text-sm text-[#3F3A34]">{app.goals}</p>
                          <input
                            type="text"
                            value={reviewNotes[app.id] ?? app.reviewerNotes ?? ''}
                            onChange={(e) => setReviewNotes((prev) => ({ ...prev, [app.id]: e.target.value }))}
                            placeholder="Reviewer note (visible to applicant)"
                            className="w-full px-3.5 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                          />
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => void handleReviewApplication(app, 'approved')}
                              className="px-4 py-2 bg-[#1A1917] text-[#FAF7F2] hover:bg-[#8E632D] text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Approve & Enrol
                            </button>
                            <button
                              onClick={() => void handleReviewApplication(app, 'rejected')}
                              className="px-4 py-2 border border-[#E4DCD0] text-xs text-red-700 hover:border-red-300 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Decline
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                );
              })()}

              {tab === 'students' && (() => {
                const q = studentSearch.trim().toLowerCase();
                const visibleStudents = students.filter((s) => {
                  const statusOk = studentStatusFilter === 'all' || s.enrolmentStatus === studentStatusFilter;
                  const textOk =
                    !q ||
                    s.displayName.toLowerCase().includes(q) ||
                    s.email.toLowerCase().includes(q);
                  return statusOk && textOk;
                });
                return (
                  <div className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="font-display text-lg font-semibold text-[#1A1917]">
                        Student Roster ({visibleStudents.length})
                      </h2>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-[#787166] absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="search"
                            value={studentSearch}
                            onChange={(e) => setStudentSearch(e.target.value)}
                            placeholder="Search name or email..."
                            className="pl-8 pr-3 py-1.5 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917] w-52"
                          />
                        </div>
                        <select
                          value={studentStatusFilter}
                          onChange={(e) =>
                            setStudentStatusFilter(e.target.value as 'all' | 'approved' | 'pending' | 'none')
                          }
                          className="px-3 py-1.5 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                        >
                          <option value="all">All statuses</option>
                          <option value="approved">Approved</option>
                          <option value="pending">Pending</option>
                          <option value="none">Not enrolled</option>
                        </select>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="text-xs text-[#787166] border-b border-[#E4DCD0]">
                          <tr>
                            <th className="py-2 pr-4 font-medium">Name</th>
                            <th className="py-2 pr-4 font-medium">Email</th>
                            <th className="py-2 pr-4 font-medium">Phone</th>
                            <th className="py-2 font-medium">Enrolment</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E4DCD0]">
                          {visibleStudents.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="py-6 text-xs text-[#57524A] text-center">
                                No matching accounts found.
                              </td>
                            </tr>
                          ) : (
                            visibleStudents.map((s) => (
                              <tr key={s.uid}>
                                <td className="py-3 pr-4 text-xs font-medium text-[#1A1917]">{s.displayName}</td>
                                <td className="py-3 pr-4 text-xs text-[#57524A]">{s.email}</td>
                                <td className="py-3 pr-4 text-xs text-[#787166] font-mono tabular-nums">
                                  {s.phone || '—'}
                                </td>
                                <td className="py-3 text-xs text-[#8E632D] font-medium capitalize">
                                  {s.enrolmentStatus}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}

              {tab === 'submissions' && (() => {
                const visibleSubs = submissions.filter(
                  (s) => subStatusFilter === 'all' || s.status === subStatusFilter
                );
                return (
                <div className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="font-display text-xl font-semibold text-[#1A1917]">Practical DAW Submissions</h2>
                      <div className="inline-flex bg-[#F3EDE2] border border-[#E4DCD0] rounded-lg p-1 text-xs">
                        {(
                          [
                            { id: 'all', label: 'All' },
                            { id: 'submitted', label: 'Awaiting Review' },
                            { id: 'passed', label: 'Passed' },
                            { id: 'revision_requested', label: 'Revision' },
                          ] as const
                        ).map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setSubStatusFilter(f.id)}
                            className={`px-3 py-1 rounded-md cursor-pointer transition-colors ${
                              subStatusFilter === f.id
                                ? 'bg-[#FFFFFF] text-[#1A1917] font-semibold shadow-xs'
                                : 'text-[#57524A] hover:text-[#1A1917]'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    {visibleSubs.length === 0 ? (
                      <p className="text-sm text-[#57524A]">
                        {submissions.length === 0 ? 'No practical submissions yet.' : 'No submissions match this filter.'}
                      </p>
                    ) : (
                      visibleSubs.map((sub) => (
                        <div key={sub.id} className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-5 space-y-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-semibold text-[#1A1917]">{sub.assignmentTitle}</p>
                              <p className="text-xs text-[#57524A]">
                                {sub.studentName} · Project: {sub.projectTitle || 'None'}
                              </p>
                            </div>
                            <span className="text-xs font-medium text-[#8E632D] capitalize">
                              {sub.status.replace('_', ' ')}
                            </span>
                          </div>
                          {sub.notes && <p className="text-xs text-[#3F3A34]">{sub.notes}</p>}
                          <textarea
                            rows={2}
                            value={subFeedback[sub.id] ?? sub.feedback ?? ''}
                            onChange={(e) => setSubFeedback((prev) => ({ ...prev, [sub.id]: e.target.value }))}
                            placeholder="Write actionable studio feedback..."
                            className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917] resize-none"
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => void handleReviewSubmission(sub, 'passed')}
                              className="px-4 py-1.5 bg-[#1A1917] text-[#FAF7F2] hover:bg-[#8E632D] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                            >
                              Mark Passed
                            </button>
                            <button
                              onClick={() => void handleReviewSubmission(sub, 'revision_requested')}
                              className="px-4 py-1.5 border border-[#E4DCD0] text-xs text-[#1A1917] hover:border-[#8E632D] rounded-lg cursor-pointer"
                            >
                              Request Revision
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="space-y-4">
                    <h2 className="font-display text-xl font-semibold text-[#1A1917]">Written Assessment Responses</h2>
                    {attempts.filter((a) => a.writtenAnswer).length === 0 ? (
                      <p className="text-sm text-[#57524A]">No written responses awaiting review.</p>
                    ) : (
                      attempts
                        .filter((a) => a.writtenAnswer)
                        .map((att) => (
                          <div key={att.id} className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-5 space-y-3">
                            <p className="text-sm font-semibold text-[#1A1917]">{att.lessonTitle || att.lessonId}</p>
                            <p className="text-xs text-[#57524A]">{att.studentName || att.userId}</p>
                            <p className="text-xs text-[#3F3A34] bg-[#FAF7F2] p-3 rounded-lg border border-[#E4DCD0]">
                              {att.writtenAnswer}
                            </p>
                            <input
                              type="text"
                              value={subFeedback[att.id] ?? att.feedback ?? ''}
                              onChange={(e) => setSubFeedback((prev) => ({ ...prev, [att.id]: e.target.value }))}
                              placeholder="Instructor feedback..."
                              className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                            />
                            <button
                              onClick={() => void handleReviewAttempt(att)}
                              className="px-4 py-1.5 bg-[#1A1917] text-[#FAF7F2] hover:bg-[#8E632D] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                            >
                              Save Review
                            </button>
                          </div>
                        ))
                    )}
                  </div>
                </div>
                );
              })()}

              {tab === 'certificates' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {isAdmin && (
                    <form
                      onSubmit={handleIssueCertificate}
                      className="lg:col-span-5 surface-paper-card border border-[#E4DCD0] rounded-2xl p-6 space-y-4"
                    >
                      <h2 className="font-display text-lg font-semibold text-[#1A1917]">Issue New Certificate</h2>
                      <div>
                        <label className="block text-xs text-[#57524A] mb-1">Student</label>
                        <select
                          value={certStudentUid}
                          onChange={(e) => setCertStudentUid(e.target.value)}
                          className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                        >
                          <option value="">Select student...</option>
                          {students.map((s) => (
                            <option key={s.uid} value={s.uid}>
                              {s.displayName} ({s.email})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-[#57524A] mb-1">Course</label>
                        <select
                          value={certCourseId}
                          onChange={(e) => setCertCourseId(e.target.value)}
                          className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                        >
                          {INITIAL_COURSES.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.title}
                            </option>
                          ))}
                        </select>
                      </div>
                      <button
                        type="submit"
                        disabled={!certStudentUid}
                        className="w-full py-2.5 btn-bronze-gradient text-[#FAF7F2] text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
                      >
                        Issue Certificate
                      </button>
                    </form>
                  )}

                  <div
                    className={`${isAdmin ? 'lg:col-span-7' : 'lg:col-span-12'} surface-paper-card border border-[#E4DCD0] rounded-2xl p-6`}
                  >
                    <h2 className="font-display text-lg font-semibold text-[#1A1917] mb-4">Issued Certificates</h2>
                    {certificates.length === 0 ? (
                      <div className="surface-warm-band surface-grain border border-[#E4DCD0] rounded-xl p-5 flex items-center gap-4">
                        <LukuluBrandMark size="md" showWordmark={false} />
                        <p className="text-sm text-[#57524A]">No certificates issued yet.</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {certificates.map((c) => (
                          <div
                            key={c.id}
                            className="surface-certificate surface-grain border border-[#B08448]/60 rounded-xl p-4 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <LukuluBrandMark size="md" showWordmark={false} />
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[#1A1917] truncate">{c.studentName}</p>
                                <p className="text-xs text-[#57524A] truncate">{c.courseTitle}</p>
                              </div>
                            </div>
                            <span className="font-mono text-xs text-[#8E632D] shrink-0">{c.certificateCode}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {tab === 'pricing' && isAdmin && (
                <form
                  onSubmit={handleSavePrivatePricing}
                  className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-6 max-w-xl space-y-4"
                >
                  <h2 className="font-display text-lg font-semibold text-[#1A1917]">Private Tuition Configuration</h2>
                  <p className="text-xs text-[#57524A] leading-relaxed">
                    Optional internal tuition overrides and billing notes stored privately for administrators. Separate from the published flagship programme rate.
                  </p>
                  <div>
                    <label className="block text-xs text-[#57524A] mb-1">Course</label>
                    <select
                      value={privateCourseId}
                      onChange={(e) => setPrivateCourseId(e.target.value)}
                      className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                    >
                      {INITIAL_COURSES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#57524A] mb-1">Internal Amount</label>
                      <input
                        type="number"
                        min="0"
                        value={privateAmount}
                        onChange={(e) => setPrivateAmount(e.target.value)}
                        className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#57524A] mb-1">Currency</label>
                      <input
                        type="text"
                        maxLength={10}
                        value={privateCurrency}
                        onChange={(e) => setPrivateCurrency(e.target.value)}
                        className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#57524A] mb-1">Internal Notes</label>
                    <textarea
                      rows={3}
                      value={privateNotes}
                      onChange={(e) => setPrivateNotes(e.target.value)}
                      className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917] resize-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-[#1A1917] text-[#FAF7F2] hover:bg-[#8E632D] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    Save Private Config
                  </button>
                </form>
              )}

              {tab === 'messages' && isAdmin && (
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-semibold text-[#1A1917]">Contact & Support Inquiries</h2>
                  {messages.length === 0 ? (
                    <p className="text-sm text-[#57524A]">No messages received yet.</p>
                  ) : (
                    messages.map((m) => (
                      <div key={m.id} className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-5 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-[#1A1917]">{m.subject}</p>
                            <p className="text-xs text-[#57524A]">
                              {m.name} · {m.email}
                            </p>
                          </div>
                          <span className="text-xs capitalize font-medium text-[#8E632D]">{m.status}</span>
                        </div>
                        <p className="text-sm text-[#3F3A34]">{m.message}</p>
                        {m.status === 'new' && (
                          <button
                            onClick={() => void handleResolveMessage(m.id)}
                            className="px-3.5 py-1.5 border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917] hover:border-[#8E632D] cursor-pointer"
                          >
                            Mark Resolved
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
              {tab === 'classroom' && <GoogleClassroomPanel mode="instructor" />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
