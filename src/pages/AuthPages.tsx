import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Clock, LogIn, ShieldCheck, XCircle } from 'lucide-react';
import { collection, doc, getDocs, limit, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { INITIAL_COURSES } from '../data/curriculum';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../lib/firebase';
import type { AppRoute, EnrolmentApplication } from '../types/academy';

interface NavProps {
  onNavigate: (route: AppRoute) => void;
}

export function LoginPage({ onNavigate }: NavProps) {
  const { user, isInstructor, signInWithGoogle, signingIn, authError } = useAuth();

  const handleLogin = async () => {
    const ok = await signInWithGoogle();
    if (ok) {
      onNavigate(isInstructor ? 'admin' : 'portal');
    }
  };

  return (
    <div className="bg-[#0B0B0C] text-[#F4F4F5] min-h-[calc(100vh-4rem)] flex items-center justify-center px-6 py-16">
      <div className="max-w-md w-full bg-[#17171A] border border-[#27272C] rounded-xl p-8 lg:p-10">
        <p className="text-xs font-medium text-[#D4A14A] mb-2">Lukulu Academy Access</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight mb-3">
          {user ? 'You are signed in' : 'Sign in to your portal'}
        </h1>
        <p className="text-sm text-[#A1A1AA] leading-relaxed mb-8">
          {user
            ? 'Continue to your student learning dashboard or administration workspace.'
            : 'Use your verified Google account to access coursework, saved DAW projects, assessments, and enrolment status.'}
        </p>

        {authError && (
          <p className="text-xs text-red-400 mb-4" role="alert">
            {authError}
          </p>
        )}

        {user ? (
          <div className="space-y-3">
            <button
              onClick={() => onNavigate('portal')}
              className="w-full py-3 bg-[#D4A14A] text-[#0B0B0C] text-sm font-semibold rounded-lg hover:bg-[#E2B362] transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              Open Student Portal
              <ArrowRight className="w-4 h-4" />
            </button>
            {isInstructor && (
              <button
                onClick={() => onNavigate('admin')}
                className="w-full py-3 border border-[#D4A14A]/50 text-[#F4F4F5] text-sm font-medium rounded-lg hover:border-[#D4A14A] transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-[#D4A14A]" />
                Open Admin & Instructor Dashboard
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <button
              onClick={handleLogin}
              disabled={signingIn}
              className="w-full py-3 bg-[#D4A14A] text-[#0B0B0C] text-sm font-semibold rounded-lg hover:bg-[#E2B362] disabled:opacity-60 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              {signingIn ? 'Signing in...' : 'Continue with Google'}
            </button>
            <p className="text-xs text-[#71717A] text-center pt-2">
              New to Lukulu Academy?{' '}
              <button
                onClick={() => onNavigate('apply')}
                className="text-[#D4A14A] hover:underline cursor-pointer"
              >
                Submit an enrolment application
              </button>
            </p>
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-[#27272C] flex items-center justify-between text-xs text-[#71717A]">
          <span>No account yet?</span>
          <button
            onClick={() => onNavigate('daw-demo')}
            className="text-[#A1A1AA] hover:text-[#F4F4F5] transition-colors cursor-pointer"
          >
            Try Guest DAW Demo
          </button>
        </div>
      </div>
    </div>
  );
}

export function ApplyPage({ onNavigate }: NavProps) {
  const { user, profile, authReady, signInWithGoogle, signingIn, markEnrolmentPending } = useAuth();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [courseId, setCourseId] = useState(INITIAL_COURSES[0].id);
  const [experienceLevel, setExperienceLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [goals, setGoals] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [myApplications, setMyApplications] = useState<EnrolmentApplication[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);

  useEffect(() => {
    if (profile?.displayName && !fullName) {
      setFullName(profile.displayName);
    }
    if (profile?.phone && !phone) {
      setPhone(profile.phone);
    }
  }, [profile, fullName, phone]);

  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;
    let active = true;
    setLoadingApps(true);
    const load = async () => {
      const path = 'applications';
      try {
        const q = query(
          collection(db, path),
          where('applicantUid', '==', uid),
          limit(10)
        );
        const snap = await getDocs(q);
        if (!active) return;
        setMyApplications(snap.docs.map((d) => d.data() as EnrolmentApplication));
      } catch (err) {
        if (active) handleFirestoreError(err, OperationType.LIST, path);
      } finally {
        if (active) setLoadingApps(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [authReady, user, submitted]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (goals.trim().length < 10) {
      setError('Please share a short note about your learning goals (at least 10 characters).');
      return;
    }

    const course = INITIAL_COURSES.find((c) => c.id === courseId) ?? INITIAL_COURSES[0];
    const id = makeSafeId('app');
    const path = `applications/${id}`;
    setSubmitting(true);
    try {
      await setDoc(doc(db, 'applications', id), {
        id,
        applicantUid: user.uid,
        fullName: fullName.trim().slice(0, 120),
        email: (user.email || '').slice(0, 200),
        phone: phone.trim().slice(0, 40),
        country: country.trim().slice(0, 80),
        courseId: course.id,
        courseTitle: course.title,
        experienceLevel,
        goals: goals.trim().slice(0, 1200),
        status: 'pending',
        reviewerNotes: '',
        reviewedBy: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await markEnrolmentPending();

      const logId = makeSafeId('log');
      await setDoc(doc(db, 'activityLogs', logId), {
        userId: user.uid,
        type: 'application_submitted',
        title: `Submitted application for ${course.title}`,
        detail: 'Pending administrator review',
        createdAt: serverTimestamp(),
      });

      setSubmitted(true);
      setGoals('');
    } catch (err) {
      setError('Unable to submit your application right now. Please try again.');
      handleFirestoreError(err, OperationType.CREATE, path);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#0B0B0C] text-[#F4F4F5] min-h-screen">
      <section className="max-w-5xl mx-auto px-6 py-16 lg:py-20">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-medium text-[#D4A14A] mb-2">Admissions & Enrolment</p>
          <h1 className="font-display text-4xl font-semibold tracking-tight mb-4">
            Apply to Lukulu Academy
          </h1>
          <p className="text-sm lg:text-base text-[#A1A1AA] leading-relaxed">
            Applications are reviewed individually by our academic team. Once approved, full course
            materials, assessments, and student DAW project storage unlock in your portal.
          </p>
        </div>

        {!user ? (
          <div className="bg-[#17171A] border border-[#27272C] rounded-xl p-8 max-w-xl">
            <h2 className="font-display text-2xl font-semibold mb-2">Step 1: Verify your account</h2>
            <p className="text-sm text-[#A1A1AA] leading-relaxed mb-6">
              Sign in with Google before completing your application so your submission and approval
              status stay linked securely to your student account.
            </p>
            <button
              onClick={() => void signInWithGoogle()}
              disabled={signingIn}
              className="px-6 py-3 bg-[#D4A14A] text-[#0B0B0C] text-sm font-semibold rounded-lg hover:bg-[#E2B362] disabled:opacity-60 transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              {signingIn ? 'Signing in...' : 'Continue with Google to Apply'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7 bg-[#17171A] border border-[#27272C] rounded-xl p-8">
              {submitted ? (
                <div className="py-8 text-center">
                  <CheckCircle2 className="w-10 h-10 text-[#D4A14A] mx-auto mb-3" />
                  <h2 className="font-display text-2xl font-semibold mb-2">Application submitted</h2>
                  <p className="text-sm text-[#A1A1AA] max-w-sm mx-auto mb-6">
                    Your enrolment application is now awaiting administrator review. You can check
                    your live status on this page or inside your student portal.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3">
                    <button
                      onClick={() => onNavigate('portal')}
                      className="px-5 py-2.5 bg-[#D4A14A] text-[#0B0B0C] text-sm font-semibold rounded-lg cursor-pointer"
                    >
                      Go to Student Portal
                    </button>
                    <button
                      onClick={() => setSubmitted(false)}
                      className="px-5 py-2.5 border border-[#35353C] rounded-lg text-sm text-[#F4F4F5] cursor-pointer"
                    >
                      Submit Another
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                  <h2 className="font-display text-xl font-semibold mb-1">Applicant Details</h2>
                  <p className="text-xs text-[#A1A1AA] mb-4">
                    Signed in as <span className="text-[#F4F4F5]">{user.email}</span>
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5" htmlFor="app-name">
                        Full Name
                      </label>
                      <input
                        id="app-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        maxLength={120}
                        className="w-full px-3.5 py-2.5 bg-[#0F0F11] border border-[#27272C] rounded-lg text-sm text-[#F4F4F5] focus:border-[#D4A14A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5" htmlFor="app-phone">
                        Phone Number (optional)
                      </label>
                      <input
                        id="app-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        maxLength={40}
                        placeholder="+27..."
                        className="w-full px-3.5 py-2.5 bg-[#0F0F11] border border-[#27272C] rounded-lg text-sm text-[#F4F4F5] placeholder-[#71717A] focus:border-[#D4A14A]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5" htmlFor="app-country">
                        Country / City
                      </label>
                      <input
                        id="app-country"
                        type="text"
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        maxLength={80}
                        placeholder="South Africa"
                        className="w-full px-3.5 py-2.5 bg-[#0F0F11] border border-[#27272C] rounded-lg text-sm text-[#F4F4F5] placeholder-[#71717A] focus:border-[#D4A14A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5" htmlFor="app-experience">
                        Previous Experience
                      </label>
                      <select
                        id="app-experience"
                        value={experienceLevel}
                        onChange={(e) => setExperienceLevel(e.target.value as 'beginner' | 'intermediate' | 'advanced')}
                        className="w-full px-3.5 py-2.5 bg-[#0F0F11] border border-[#27272C] rounded-lg text-sm text-[#F4F4F5] focus:border-[#D4A14A]"
                      >
                        <option value="beginner">Beginner — starting fresh</option>
                        <option value="intermediate">Intermediate — made some beats or releases</option>
                        <option value="advanced">Advanced — looking to refine workflow & business</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5" htmlFor="app-course">
                      Selected Course Track
                    </label>
                    <select
                      id="app-course"
                      value={courseId}
                      onChange={(e) => setCourseId(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#0F0F11] border border-[#27272C] rounded-lg text-sm text-[#F4F4F5] focus:border-[#D4A14A]"
                    >
                      {INITIAL_COURSES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5" htmlFor="app-goals">
                      What would you like to achieve through Lukulu Academy?
                    </label>
                    <textarea
                      id="app-goals"
                      rows={4}
                      value={goals}
                      onChange={(e) => setGoals(e.target.value)}
                      maxLength={1200}
                      placeholder="Describe your musical background, DAW familiarity, and goals..."
                      className="w-full px-3.5 py-2.5 bg-[#0F0F11] border border-[#27272C] rounded-lg text-sm text-[#F4F4F5] placeholder-[#71717A] focus:border-[#D4A14A] resize-none"
                    />
                  </div>

                  {error && (
                    <p className="text-xs text-red-400" role="alert">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-3 bg-[#D4A14A] text-[#0B0B0C] text-sm font-semibold rounded-lg hover:bg-[#E2B362] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {submitting ? 'Submitting...' : 'Submit Application'}
                  </button>
                </form>
              )}
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="bg-[#17171A] border border-[#27272C] rounded-xl p-6">
                <h2 className="font-display text-lg font-semibold mb-4">Your Applications</h2>
                {loadingApps ? (
                  <p className="text-sm text-[#A1A1AA]">Loading application status...</p>
                ) : myApplications.length === 0 ? (
                  <p className="text-sm text-[#A1A1AA]">
                    You have not submitted an application yet. Complete the form to request access.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {myApplications.map((app) => (
                      <div key={app.id} className="pt-4 first:pt-0 border-t first:border-t-0 border-[#27272C]">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <p className="text-sm font-semibold text-[#F4F4F5]">{app.courseTitle}</p>
                          <span className="inline-flex items-center gap-1 text-xs shrink-0">
                            {app.status === 'approved' && (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                                <span className="text-emerald-400">Approved</span>
                              </>
                            )}
                            {app.status === 'pending' && (
                              <>
                                <Clock className="w-3.5 h-3.5 text-[#D4A14A]" />
                                <span className="text-[#D4A14A]">Pending</span>
                              </>
                            )}
                            {app.status === 'rejected' && (
                              <>
                                <XCircle className="w-3.5 h-3.5 text-red-400" />
                                <span className="text-red-400">Declined</span>
                              </>
                            )}
                          </span>
                        </div>
                        <p className="text-xs text-[#71717A] mb-1">Level: {app.experienceLevel}</p>
                        {app.reviewerNotes && (
                          <p className="text-xs text-[#D4D4D8] mt-2 bg-[#121214] p-2.5 rounded-lg border border-[#27272C]">
                            Reviewer note: {app.reviewerNotes}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-[#121214] border border-[#27272C] rounded-xl p-6 text-sm text-[#A1A1AA] leading-relaxed">
                While awaiting review, you can experiment freely inside the{' '}
                <button
                  onClick={() => onNavigate('daw-demo')}
                  className="text-[#D4A14A] hover:underline cursor-pointer"
                >
                  Lukulu DAW Studio Guest Demo
                </button>{' '}
                with local saving completely separate from student records.
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
