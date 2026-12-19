import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  LogOut,
  Mail,
  Settings,
  ShieldCheck,
  Users,
  Wrench,
  XCircle,
} from 'lucide-react';
import { collection, doc, getDocs, limit, query, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { LukuluDawStudio } from '../components/daw/LukuluDawStudio';
import { useAuth } from '../context/AuthContext';
import { INITIAL_COURSES } from '../data/curriculum';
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

type AdminTab = 'overview' | 'applications' | 'students' | 'submissions' | 'certificates' | 'pricing' | 'messages' | 'daw-dev';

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

  // Private tuition config (admin only, never public)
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
      <div className="min-h-screen bg-[#0B0B0C] text-[#F4F4F5] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#17171A] border border-[#27272C] rounded-xl p-8 text-center">
          <Lock className="w-8 h-8 text-[#D4A14A] mx-auto mb-3" />
          <h1 className="font-display text-2xl font-semibold mb-2">Restricted Area</h1>
          <p className="text-sm text-[#A1A1AA] mb-6">
            The administration and instructor workspace is only accessible to authorised Lukulu Academy staff.
          </p>
          <button
            onClick={() => onNavigate('portal')}
            className="px-5 py-2.5 bg-[#D4A14A] text-[#0B0B0C] text-sm font-semibold rounded-lg cursor-pointer"
          >
            Return to Student Portal
          </button>
        </div>
      </div>
    );
  }

  if (tab === 'daw-dev') {
    return (
      <LukuluDawStudio
        environment="developer"
        onExit={() => setTab('overview')}
      />
    );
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
      setNotice('Private tuition configuration saved (hidden from public site).');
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
    { id: 'certificates', label: 'Certificates', icon: Award },
    ...(isAdmin
      ? [
          { id: 'pricing' as AdminTab, label: 'Private Tuition Config', icon: Settings },
          { id: 'messages' as AdminTab, label: `Messages (${messages.filter((m) => m.status === 'new').length})`, icon: Mail },
        ]
      : []),
    { id: 'daw-dev', label: 'DAW Dev Console', icon: Wrench },
  ];

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-[#F4F4F5] flex">
      <aside className="hidden md:flex w-64 shrink-0 flex-col bg-[#121214] border-r border-[#27272C] sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center border-b border-[#27272C]">
          <button
            onClick={() => onNavigate('home')}
            className="font-display text-sm font-semibold tracking-wide text-[#D4A14A] cursor-pointer"
          >
            LUKULU ADMIN
          </button>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  tab === item.id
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
          <button
            onClick={() => onNavigate('portal')}
            className="w-full text-left px-3 py-2 text-xs text-[#A1A1AA] hover:text-[#F4F4F5] cursor-pointer"
          >
            Student Portal View
          </button>
          <button
            onClick={() => {
              void signOutUser();
              onNavigate('home');
            }}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#A1A1AA] hover:text-[#F4F4F5] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-6 bg-[#0F0F11] border-b border-[#27272C] flex items-center justify-between gap-4">
          <h1 className="font-display text-lg font-semibold">Instructor & Administration Portal</h1>
          <div className="flex items-center gap-3 text-xs text-[#A1A1AA]">
            {notice && <span className="text-[#D4A14A]">{notice}</span>}
            <span>{isAdmin ? 'Administrator' : 'Instructor'}</span>
          </div>
        </header>

        {/* Mobile tab row */}
        <div className="md:hidden flex overflow-x-auto gap-1 p-2 bg-[#121214] border-b border-[#27272C]">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 text-xs rounded whitespace-nowrap ${
                tab === item.id ? 'bg-[#1E1E22] text-[#D4A14A]' : 'text-[#A1A1AA]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <main className="p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-8">
          {loading ? (
            <p className="text-sm text-[#A1A1AA]">Loading academy records...</p>
          ) : (
            <>
              {tab === 'overview' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  <div className="bg-[#17171A] border border-[#27272C] rounded-xl p-6">
                    <p className="text-xs text-[#A1A1AA]">Pending Applications</p>
                    <p className="font-mono text-3xl font-semibold text-[#D4A14A] mt-1 tabular-nums">{pendingAppsCount}</p>
                  </div>
                  <div className="bg-[#17171A] border border-[#27272C] rounded-xl p-6">
                    <p className="text-xs text-[#A1A1AA]">Registered Accounts</p>
                    <p className="font-mono text-3xl font-semibold mt-1 tabular-nums">{students.length}</p>
                  </div>
                  <div className="bg-[#17171A] border border-[#27272C] rounded-xl p-6">
                    <p className="text-xs text-[#A1A1AA]">Submissions Awaiting Review</p>
                    <p className="font-mono text-3xl font-semibold mt-1 tabular-nums">{openSubsCount + pendingWrittenCount}</p>
                  </div>
                  <div className="bg-[#17171A] border border-[#27272C] rounded-xl p-6">
                    <p className="text-xs text-[#A1A1AA]">Certificates Issued</p>
                    <p className="font-mono text-3xl font-semibold mt-1 tabular-nums">{certificates.length}</p>
                  </div>
                </div>
              )}

              {tab === 'applications' && (
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-semibold">Enrolment Applications</h2>
                  {applications.length === 0 ? (
                    <p className="text-sm text-[#A1A1AA]">No applications received yet.</p>
                  ) : (
                    applications.map((app) => (
                      <div key={app.id} className="bg-[#17171A] border border-[#27272C] rounded-xl p-6 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="text-base font-semibold">{app.fullName}</h3>
                            <p className="text-xs text-[#A1A1AA]">{app.email} · {app.courseTitle} · {app.experienceLevel}</p>
                          </div>
                          <span className="text-xs capitalize text-[#D4A14A]">{app.status}</span>
                        </div>
                        <p className="text-sm text-[#D4D4D8]">{app.goals}</p>
                        <input
                          type="text"
                          value={reviewNotes[app.id] ?? app.reviewerNotes ?? ''}
                          onChange={(e) => setReviewNotes((prev) => ({ ...prev, [app.id]: e.target.value }))}
                          placeholder="Reviewer note (visible to applicant)"
                          className="w-full px-3.5 py-2 bg-[#0B0B0C] border border-[#27272C] rounded-lg text-xs text-[#F4F4F5]"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => void handleReviewApplication(app, 'approved')}
                            className="px-4 py-2 bg-[#D4A14A] text-[#0B0B0C] text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Approve & Enrol
                          </button>
                          <button
                            onClick={() => void handleReviewApplication(app, 'rejected')}
                            className="px-4 py-2 border border-[#35353C] text-xs text-red-400 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Decline
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'students' && (
                <div className="bg-[#17171A] border border-[#27272C] rounded-xl p-6 overflow-x-auto">
                  <h2 className="font-display text-lg font-semibold mb-4">Student Roster</h2>
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-[#71717A] border-b border-[#27272C]">
                      <tr>
                        <th className="py-2 pr-4 font-medium">Name</th>
                        <th className="py-2 pr-4 font-medium">Email</th>
                        <th className="py-2 font-medium">Enrolment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#27272C]">
                      {students.map((s) => (
                        <tr key={s.uid}>
                          <td className="py-3 pr-4 text-xs text-[#F4F4F5]">{s.displayName}</td>
                          <td className="py-3 pr-4 text-xs text-[#A1A1AA]">{s.email}</td>
                          <td className="py-3 text-xs text-[#D4A14A] capitalize">{s.enrolmentStatus}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {tab === 'submissions' && (
                <div className="space-y-6">
                  <div className="space-y-4">
                    <h2 className="font-display text-xl font-semibold">Practical DAW Submissions</h2>
                    {submissions.length === 0 ? (
                      <p className="text-sm text-[#A1A1AA]">No practical submissions yet.</p>
                    ) : (
                      submissions.map((sub) => (
                        <div key={sub.id} className="bg-[#17171A] border border-[#27272C] rounded-xl p-5 space-y-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-semibold">{sub.assignmentTitle}</p>
                              <p className="text-xs text-[#A1A1AA]">{sub.studentName} · Project: {sub.projectTitle || 'None'}</p>
                            </div>
                            <span className="text-xs text-[#D4A14A] capitalize">{sub.status.replace('_', ' ')}</span>
                          </div>
                          {sub.notes && <p className="text-xs text-[#D4D4D8]">{sub.notes}</p>}
                          <textarea
                            rows={2}
                            value={subFeedback[sub.id] ?? sub.feedback ?? ''}
                            onChange={(e) => setSubFeedback((prev) => ({ ...prev, [sub.id]: e.target.value }))}
                            placeholder="Write actionable studio feedback..."
                            className="w-full px-3 py-2 bg-[#0B0B0C] border border-[#27272C] rounded-lg text-xs text-[#F4F4F5] resize-none"
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => void handleReviewSubmission(sub, 'passed')}
                              className="px-4 py-1.5 bg-[#D4A14A] text-[#0B0B0C] text-xs font-semibold rounded-lg cursor-pointer"
                            >
                              Mark Passed
                            </button>
                            <button
                              onClick={() => void handleReviewSubmission(sub, 'revision_requested')}
                              className="px-4 py-1.5 border border-[#35353C] text-xs rounded-lg cursor-pointer"
                            >
                              Request Revision
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="space-y-4">
                    <h2 className="font-display text-xl font-semibold">Written Assessment Responses</h2>
                    {attempts.filter((a) => a.writtenAnswer).length === 0 ? (
                      <p className="text-sm text-[#A1A1AA]">No written responses awaiting review.</p>
                    ) : (
                      attempts
                        .filter((a) => a.writtenAnswer)
                        .map((att) => (
                          <div key={att.id} className="bg-[#17171A] border border-[#27272C] rounded-xl p-5 space-y-3">
                            <p className="text-sm font-semibold">{att.lessonTitle || att.lessonId}</p>
                            <p className="text-xs text-[#A1A1AA]">{att.studentName || att.userId}</p>
                            <p className="text-xs text-[#D4D4D8] bg-[#121214] p-3 rounded-lg border border-[#27272C]">
                              {att.writtenAnswer}
                            </p>
                            <input
                              type="text"
                              value={subFeedback[att.id] ?? att.feedback ?? ''}
                              onChange={(e) => setSubFeedback((prev) => ({ ...prev, [att.id]: e.target.value }))}
                              placeholder="Instructor feedback..."
                              className="w-full px-3 py-2 bg-[#0B0B0C] border border-[#27272C] rounded-lg text-xs"
                            />
                            <button
                              onClick={() => void handleReviewAttempt(att)}
                              className="px-4 py-1.5 bg-[#D4A14A] text-[#0B0B0C] text-xs font-semibold rounded-lg cursor-pointer"
                            >
                              Save Review
                            </button>
                          </div>
                        ))
                    )}
                  </div>
                </div>
              )}

              {tab === 'certificates' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {isAdmin && (
                    <form onSubmit={handleIssueCertificate} className="lg:col-span-5 bg-[#17171A] border border-[#27272C] rounded-xl p-6 space-y-4">
                      <h2 className="font-display text-lg font-semibold">Issue New Certificate</h2>
                      <div>
                        <label className="block text-xs text-[#A1A1AA] mb-1">Student</label>
                        <select
                          value={certStudentUid}
                          onChange={(e) => setCertStudentUid(e.target.value)}
                          className="w-full px-3 py-2 bg-[#0B0B0C] border border-[#27272C] rounded-lg text-xs"
                        >
                          <option value="">Select student...</option>
                          {students.map((s) => (
                            <option key={s.uid} value={s.uid}>{s.displayName} ({s.email})</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-[#A1A1AA] mb-1">Course</label>
                        <select
                          value={certCourseId}
                          onChange={(e) => setCertCourseId(e.target.value)}
                          className="w-full px-3 py-2 bg-[#0B0B0C] border border-[#27272C] rounded-lg text-xs"
                        >
                          {INITIAL_COURSES.map((c) => (
                            <option key={c.id} value={c.id}>{c.title}</option>
                          ))}
                        </select>
                      </div>
                      <button
                        type="submit"
                        disabled={!certStudentUid}
                        className="w-full py-2.5 bg-[#D4A14A] text-[#0B0B0C] text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
                      >
                        Issue Certificate
                      </button>
                    </form>
                  )}

                  <div className={`${isAdmin ? 'lg:col-span-7' : 'lg:col-span-12'} bg-[#17171A] border border-[#27272C] rounded-xl p-6`}>
                    <h2 className="font-display text-lg font-semibold mb-4">Issued Certificates</h2>
                    {certificates.length === 0 ? (
                      <p className="text-sm text-[#A1A1AA]">No certificates issued yet.</p>
                    ) : (
                      <div className="space-y-3">
                        {certificates.map((c) => (
                          <div key={c.id} className="bg-[#121214] border border-[#27272C] rounded-lg p-4 flex items-center justify-between">
                            <div>
                              <p className="text-sm font-semibold">{c.studentName}</p>
                              <p className="text-xs text-[#A1A1AA]">{c.courseTitle}</p>
                            </div>
                            <span className="font-mono text-xs text-[#D4A14A]">{c.certificateCode}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {tab === 'pricing' && isAdmin && (
                <form onSubmit={handleSavePrivatePricing} className="bg-[#17171A] border border-[#27272C] rounded-xl p-6 max-w-xl space-y-4">
                  <h2 className="font-display text-lg font-semibold">Private Tuition Configuration</h2>
                  <p className="text-xs text-[#A1A1AA] leading-relaxed">
                    Stored in an administrator-only Firestore subcollection for future internal planning. Never rendered on the public website or visible to students.
                  </p>
                  <div>
                    <label className="block text-xs text-[#A1A1AA] mb-1">Course</label>
                    <select
                      value={privateCourseId}
                      onChange={(e) => setPrivateCourseId(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0B0B0C] border border-[#27272C] rounded-lg text-xs"
                    >
                      {INITIAL_COURSES.map((c) => (
                        <option key={c.id} value={c.id}>{c.title}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#A1A1AA] mb-1">Internal Amount</label>
                      <input
                        type="number"
                        min="0"
                        value={privateAmount}
                        onChange={(e) => setPrivateAmount(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0B0B0C] border border-[#27272C] rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#A1A1AA] mb-1">Currency</label>
                      <input
                        type="text"
                        maxLength={10}
                        value={privateCurrency}
                        onChange={(e) => setPrivateCurrency(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0B0B0C] border border-[#27272C] rounded-lg text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#A1A1AA] mb-1">Internal Notes</label>
                    <textarea
                      rows={3}
                      value={privateNotes}
                      onChange={(e) => setPrivateNotes(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0B0B0C] border border-[#27272C] rounded-lg text-xs resize-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-[#D4A14A] text-[#0B0B0C] text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Save Private Config
                  </button>
                </form>
              )}

              {tab === 'messages' && isAdmin && (
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-semibold">Contact Inquiries</h2>
                  {messages.length === 0 ? (
                    <p className="text-sm text-[#A1A1AA]">No contact messages received yet.</p>
                  ) : (
                    messages.map((m) => (
                      <div key={m.id} className="bg-[#17171A] border border-[#27272C] rounded-xl p-5 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold">{m.subject}</p>
                            <p className="text-xs text-[#A1A1AA]">{m.name} · {m.email}</p>
                          </div>
                          <span className="text-xs capitalize text-[#D4A14A]">{m.status}</span>
                        </div>
                        <p className="text-sm text-[#D4D4D8]">{m.message}</p>
                        {m.status === 'new' && (
                          <button
                            onClick={() => void handleResolveMessage(m.id)}
                            className="px-3.5 py-1.5 border border-[#35353C] rounded-lg text-xs hover:border-[#D4A14A]/60 cursor-pointer"
                          >
                            Mark Resolved
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
