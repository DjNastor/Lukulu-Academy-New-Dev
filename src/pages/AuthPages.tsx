import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Clock, LogIn, ShieldCheck, XCircle } from 'lucide-react';
import { collection, doc, getDocs, limit, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { LukuluBrandMark } from '../components/LukuluBrandMark';
import { StudioImage } from '../components/StudioImage';
import { useAuth } from '../context/AuthContext';
import { ACADEMY_IMAGES, FLAGSHIP_PROGRAMME, INITIAL_COURSES, PRICING_TIERS } from '../data/curriculum';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../lib/firebase';
import type { AppRoute, EnrolmentApplication, PricingTier } from '../types/academy';

interface NavProps {
  onNavigate: (route: AppRoute) => void;
}

interface ApplyPageProps extends NavProps {
  initialCourseId?: PricingTier['id'];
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
    <div className="surface-hero surface-grain text-[#1A1917] min-h-[calc(100vh-4rem)] flex items-center justify-center px-6 py-12 lg:py-16">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left: Afrohouse producer artwork */}
        <div className="hidden lg:block lg:col-span-6 space-y-5">
          <div className="rounded-2xl overflow-hidden border border-[#E4DCD0] bg-[#141311] p-2 shadow-xs">
            <div className="aspect-[3/2] rounded-xl overflow-hidden">
              <StudioImage
                src={ACADEMY_IMAGES.afrohouseArt}
                alt="Lukulu Recordings Afrohouse producer painting golden brushstroke in studio"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>
          <div className="space-y-2 px-1">
            <p className="text-xs font-semibold text-[#8E632D]">Inside Your Workspace</p>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#1A1917]">
              Theory, practical DAW labs, and studio projects in one hub.
            </h2>
            <p className="text-xs text-[#57524A] leading-relaxed">
              Guided Lessons · Browser DAW Simulator · Cloud Project Saves · Google Classroom Sync
            </p>
          </div>
        </div>

        {/* Right: Focused Sign-In Card */}
        <div className="lg:col-span-6 surface-paper-card border border-[#E4DCD0] rounded-2xl p-8 lg:p-10 shadow-xs max-w-md w-full mx-auto">
          <div className="mb-4">
            <LukuluBrandMark size="md" labelClassName="text-sm text-[#1A1917]" />
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight mb-3">
            {user ? 'You are signed in' : 'Student Login'}
          </h1>
          <p className="text-sm text-[#57524A] leading-relaxed mb-8">
            {user
              ? 'Open your Student Hub to continue lessons, launch the DAW simulator, or manage submissions.'
              : 'Sign in with your Google account to access your courses, saved DAW projects, assignments, and progress.'}
          </p>

          {authError && <p className="text-xs text-red-700 mb-4" role="alert">{authError}</p>}

          {user ? (
            <div className="space-y-3">
              <button
                onClick={() => onNavigate('portal')}
                className="w-full py-3 btn-bronze-gradient text-white text-sm font-semibold rounded-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                Open Student Hub
                <ArrowRight className="w-4 h-4" />
              </button>
              {isInstructor && (
                <button
                  onClick={() => onNavigate('admin')}
                  className="w-full py-3 bg-[#FAF7F2] border border-[#CFC4B4] text-[#1A1917] text-sm font-medium rounded-lg hover:border-[#8E632D] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-[#8E632D]" />
                  Admin &amp; Instructor Dashboard
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <button
                onClick={handleLogin}
                disabled={signingIn}
                className="w-full py-3 btn-bronze-gradient text-white text-sm font-semibold rounded-lg disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                {signingIn ? 'Signing in...' : 'Continue with Google'}
              </button>
              <p className="text-xs text-[#7A7368] text-center pt-2">
                Not enrolled yet?{' '}
                <button onClick={() => onNavigate('apply')} className="text-[#8E632D] font-medium hover:underline cursor-pointer">
                  Apply Now
                </button>
              </p>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-[#E4DCD0] flex items-center justify-between text-xs text-[#7A7368]">
            <span>Preview the tools first?</span>
            <button onClick={() => onNavigate('daw-demo')} className="text-[#1A1917] font-medium hover:text-[#8E632D] cursor-pointer">
              Try DAW Simulator
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ApplyPage({ onNavigate, initialCourseId = 'combined-programme' }: ApplyPageProps) {
  const { user, profile, authReady, signInWithGoogle, signingIn, markEnrolmentPending } = useAuth();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [courseId, setCourseId] = useState<string>(initialCourseId);
  const [experienceLevel, setExperienceLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [goals, setGoals] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [myApplications, setMyApplications] = useState<EnrolmentApplication[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);

  useEffect(() => {
    setCourseId(initialCourseId);
  }, [initialCourseId]);

  useEffect(() => {
    if (profile?.displayName && !fullName) setFullName(profile.displayName);
    if (profile?.phone && !phone) setPhone(profile.phone);
  }, [profile, fullName, phone]);

  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    setLoadingApps(true);
    const load = async () => {
      try {
        const q = query(collection(db, 'applications'), where('applicantUid', '==', user.uid), limit(10));
        const snap = await getDocs(q);
        if (active) setMyApplications(snap.docs.map((d) => d.data() as EnrolmentApplication));
      } catch (err) {
        if (active) handleFirestoreError(err, OperationType.LIST, 'applications');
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
      setError('Please describe your learning goals (at least 10 characters).');
      return;
    }

    const courseTitle =
      courseId === 'combined-programme'
        ? FLAGSHIP_PROGRAMME.title
        : INITIAL_COURSES.find((c) => c.id === courseId)?.title || FLAGSHIP_PROGRAMME.title;

    const id = makeSafeId('app');
    setSubmitting(true);
    try {
      await setDoc(doc(db, 'applications', id), {
        id,
        applicantUid: user.uid,
        fullName: fullName.trim().slice(0, 120),
        email: (user.email || '').slice(0, 200),
        phone: phone.trim().slice(0, 40),
        country: country.trim().slice(0, 80),
        courseId,
        courseTitle,
        experienceLevel,
        goals: goals.trim().slice(0, 1200),
        status: 'pending',
        reviewerNotes: '',
        reviewedBy: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await markEnrolmentPending();
      await setDoc(doc(db, 'activityLogs', makeSafeId('log')), {
        userId: user.uid,
        type: 'application_submitted',
        title: `Submitted application: ${courseTitle}`,
        detail: 'Pending administrator review',
        createdAt: serverTimestamp(),
      });
      setSubmitted(true);
      setGoals('');
    } catch (err) {
      setError('Unable to submit your application right now. Please try again.');
      handleFirestoreError(err, OperationType.CREATE, `applications/${id}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FAF7F2] text-[#1A1917] min-h-screen">
      {/* Warm textured editorial banner */}
      <section className="surface-acoustic-banner surface-grain border-b border-[#E4DCD0]">
        <div className="max-w-5xl mx-auto px-6 py-12 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <div className="mb-3">
              <LukuluBrandMark
                size="sm"
                label="LUKULU ACADEMY · ENROLMENT"
                labelClassName="text-xs text-[#8E632D]"
              />
            </div>
            <h1 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight mb-3">
              Apply to Lukulu Academy
            </h1>
            <p className="text-sm lg:text-base text-[#57524A] leading-relaxed max-w-xl">
              Choose an individual focus track or save R2,000 with the 3-month Combined Master Programme
              ({FLAGSHIP_PROGRAMME.price}). No payment is charged on submission.
            </p>
          </div>
          <div className="hidden lg:block lg:col-span-5">
            <div className="rounded-xl overflow-hidden border border-[#E4DCD0] bg-[#141311] p-1.5 shadow-xs">
              <div className="aspect-[3/2] rounded-lg overflow-hidden">
                <StudioImage
                  src={ACADEMY_IMAGES.afrohouseArt}
                  alt="Lukulu Recordings Afrohouse producer studio illustration"
                  className="w-full h-full object-cover object-top"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 py-12 lg:py-16">
        {!user ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 surface-paper-card border border-[#E4DCD0] rounded-2xl p-8 shadow-xs">
              <h2 className="font-display text-2xl font-semibold mb-2">Sign in to apply</h2>
              <p className="text-sm text-[#57524A] leading-relaxed mb-6">
                Verify your account with Google so your application status and course access remain
                linked securely to you.
              </p>
              <button
                onClick={() => void signInWithGoogle()}
                disabled={signingIn}
                className="px-6 py-3 btn-bronze-gradient text-white text-sm font-semibold rounded-lg disabled:opacity-60 inline-flex items-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                {signingIn ? 'Signing in...' : 'Continue with Google'}
              </button>
            </div>
            <div className="lg:col-span-5 surface-warm-band surface-grain border border-[#E4DCD0] rounded-2xl p-7 space-y-3">
              <p className="text-xs font-semibold text-[#8E632D]">Before You Enrol</p>
              <p className="font-display text-lg font-semibold text-[#1A1917]">
                Explore the browser DAW Simulator first
              </p>
              <p className="text-xs text-[#57524A] leading-relaxed">
                Test the Channel Rack, Piano Roll, and Mixer directly in your browser with no account required.
              </p>
              <button
                onClick={() => onNavigate('daw-demo')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8E632D] hover:underline cursor-pointer pt-1"
              >
                Open DAW Simulator Guest Demo
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
            <div className="lg:col-span-7 surface-paper-card border border-[#E4DCD0] rounded-2xl p-7 lg:p-8 shadow-xs">
              {submitted ? (
                <div className="py-8 text-center">
                  <CheckCircle2 className="w-10 h-10 text-[#8E632D] mx-auto mb-3" />
                  <h2 className="font-display text-2xl font-semibold mb-2">Application submitted</h2>
                  <p className="text-sm text-[#57524A] max-w-sm mx-auto mb-6">
                    An administrator will review your application shortly. You can track live status
                    inside your Student Hub.
                  </p>
                  <button
                    onClick={() => onNavigate('portal')}
                    className="px-5 py-2.5 btn-bronze-gradient text-white text-sm font-semibold rounded-lg cursor-pointer"
                  >
                    Open Student Hub
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                  <div>
                    <h2 className="font-display text-xl font-semibold">Applicant Details</h2>
                    <p className="text-xs text-[#7A7368] mt-0.5">Signed in as {user.email}</p>
                  </div>

                  {/* Interactive 3-Tier Programme Selection */}
                  <div>
                    <span className="block text-xs font-medium text-[#1A1917] mb-2">
                      Select Programme Tier
                    </span>
                    <div className="space-y-2.5" role="radiogroup" aria-label="Programme Selection">
                      {PRICING_TIERS.map((tier) => {
                        const selected = courseId === tier.id;
                        return (
                          <button
                            key={tier.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => setCourseId(tier.id)}
                            className={`w-full text-left rounded-xl p-4 border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#F5ECE0]/70 border-[#8E632D] shadow-xs'
                                : 'bg-[#FAF7F2] border-[#E4DCD0] hover:border-[#CFC4B4]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[#1A1917]">{tier.name}</p>
                                <p className="text-xs text-[#57524A] mt-0.5">
                                  {tier.subtitle} · {tier.duration}
                                  {tier.featured ? ' · Save R2,000' : ''}
                                </p>
                              </div>
                              <span className="font-mono text-sm font-semibold text-[#8E632D] tabular-nums shrink-0">
                                {tier.price}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium mb-1.5" htmlFor="app-name">Full Name</label>
                      <input
                        id="app-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        maxLength={120}
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-sm focus:border-[#8E632D]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1.5" htmlFor="app-phone">Phone (optional)</label>
                      <input
                        id="app-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        maxLength={40}
                        placeholder="+27..."
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-sm focus:border-[#8E632D]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium mb-1.5" htmlFor="app-country">Country / City</label>
                      <input
                        id="app-country"
                        type="text"
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        maxLength={80}
                        placeholder="South Africa"
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-sm focus:border-[#8E632D]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1.5" htmlFor="app-experience">Experience Level</label>
                      <select
                        id="app-experience"
                        value={experienceLevel}
                        onChange={(e) => setExperienceLevel(e.target.value as 'beginner' | 'intermediate' | 'advanced')}
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-sm focus:border-[#8E632D]"
                      >
                        <option value="beginner">Beginner</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="advanced">Advanced</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1.5" htmlFor="app-goals">
                      What would you like to achieve?
                    </label>
                    <textarea
                      id="app-goals"
                      rows={4}
                      value={goals}
                      onChange={(e) => setGoals(e.target.value)}
                      maxLength={1200}
                      placeholder="Share your music goals and experience..."
                      className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-sm resize-none focus:border-[#8E632D]"
                    />
                  </div>

                  {error && <p className="text-xs text-red-700" role="alert">{error}</p>}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-3 btn-bronze-gradient text-white text-sm font-semibold rounded-lg disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? 'Submitting...' : 'Submit Application'}
                  </button>
                </form>
              )}
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="surface-paper-card border border-[#E4DCD0] rounded-2xl p-6 shadow-xs">
                <h2 className="font-display text-lg font-semibold mb-4">Your Applications</h2>
                {loadingApps ? (
                  <p className="text-sm text-[#57524A]">Loading...</p>
                ) : myApplications.length === 0 ? (
                  <p className="text-sm text-[#57524A]">No applications submitted yet.</p>
                ) : (
                  <div className="divide-y divide-[#E4DCD0]">
                    {myApplications.map((app) => (
                      <div key={app.id} className="py-4 first:pt-0 last:pb-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <p className="text-sm font-semibold">{app.courseTitle}</p>
                          <span className="inline-flex items-center gap-1 text-xs shrink-0">
                            {app.status === 'approved' && <><CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" /><span className="text-emerald-700">Approved</span></>}
                            {app.status === 'pending' && <><Clock className="w-3.5 h-3.5 text-[#8E632D]" /><span className="text-[#8E632D]">Pending</span></>}
                            {app.status === 'rejected' && <><XCircle className="w-3.5 h-3.5 text-red-700" /><span className="text-red-700">Declined</span></>}
                          </span>
                        </div>
                        <p className="text-xs text-[#7A7368]">Level: {app.experienceLevel}</p>
                        {app.reviewerNotes && (
                          <p className="text-xs text-[#1A1917] mt-2 bg-[#FAF7F2] p-2.5 rounded-lg border border-[#E4DCD0]">
                            Note: {app.reviewerNotes}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="surface-warm-band surface-grain border border-[#E4DCD0] rounded-2xl p-6 text-sm text-[#57524A]">
                <p className="font-display text-base font-semibold text-[#1A1917] mb-1">
                  Explore while waiting
                </p>
                <p className="text-xs text-[#57524A] leading-relaxed mb-3">
                  Try building a drum groove and Piano Roll chord progression inside the browser simulator right now.
                </p>
                <button onClick={() => onNavigate('daw-demo')} className="text-xs text-[#8E632D] font-semibold hover:underline cursor-pointer">
                  Open DAW Simulator Guest Demo →
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
