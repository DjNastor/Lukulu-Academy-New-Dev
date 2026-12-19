import { useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, ChevronDown } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { PricingTiersSection } from '../components/PricingTiersSection';
import { StudioImage } from '../components/StudioImage';
import { ACADEMY_IMAGES, FLAGSHIP_PROGRAMME, INITIAL_COURSES } from '../data/curriculum';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../lib/firebase';
import type { AppRoute, PricingTier } from '../types/academy';

interface NavProps {
  onNavigate: (route: AppRoute) => void;
}

interface CoursesPageProps extends NavProps {
  onSelectTier: (tierId: PricingTier['id']) => void;
}

export function AboutPage({ onNavigate }: NavProps) {
  return (
    <div className="surface-hero surface-grain text-[#1A1917] min-h-screen">
      <section className="max-w-6xl mx-auto px-6 py-16 lg:py-20">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold text-[#8E632D] mb-2">About</p>
          <h1 className="font-display text-4xl lg:text-5xl font-semibold tracking-tight mb-4 text-gradient-bronze">
            Music craft and business, taught clearly
          </h1>
          <p className="text-base text-[#57524A] leading-relaxed">
            Lukulu Academy is the education division of Lukulu Recordings — built to help aspiring
            producers and independent artists finish better records and protect what they create.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch mb-12">
          <div className="rounded-2xl overflow-hidden border border-[#E4DCD0] bg-white min-h-[260px]">
            <StudioImage
              src={ACADEMY_IMAGES.heroStudio}
              alt="Lukulu Recordings production desk"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="surface-paper-card border border-[#E4DCD0] rounded-2xl p-8 flex flex-col justify-center space-y-6">
            <div>
              <h2 className="font-display text-2xl font-semibold mb-2">Two pillars, zero filler</h2>
              <p className="text-sm text-[#57524A] leading-relaxed">
                Strong releases depend on both sound quality and clear rights management. Every
                lesson focuses on skills you can apply immediately.
              </p>
            </div>
            <div className="pt-5 border-t border-[#EAE2D6]">
              <h3 className="font-display text-lg font-semibold mb-1.5">Remote and practical</h3>
              <p className="text-sm text-[#57524A] leading-relaxed">
                Study at your own pace on phone or laptop, practice inside the Lukulu DAW Studio,
                and track verified progress toward completion.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => onNavigate('apply')}
            className="px-6 py-3 btn-bronze-gradient text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 cursor-pointer"
          >
            Apply Now
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigate('courses')}
            className="px-6 py-3 bg-white border border-[#D4C8B8] text-[#1A1917] text-sm font-medium rounded-xl hover:border-[#8E632D] cursor-pointer"
          >
            Explore Courses
          </button>
        </div>
      </section>
    </div>
  );
}

export function CoursesPage({ onNavigate, onSelectTier }: CoursesPageProps) {
  const [filter, setFilter] = useState<'all' | 'production' | 'business'>('all');
  const [openModules, setOpenModules] = useState<Record<string, boolean>>({});
  const visibleCourses = INITIAL_COURSES.filter((c) => filter === 'all' || c.category === filter);

  const toggleModule = (modId: string) => {
    setOpenModules((prev) => ({ ...prev, [modId]: !prev[modId] }));
  };

  return (
    <div className="surface-grid-subtle text-[#1A1917] min-h-screen">
      <section className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-xl">
            <p className="text-xs font-semibold text-[#8E632D] mb-2">Courses &amp; Syllabus</p>
            <h1 className="font-display text-4xl lg:text-5xl font-semibold tracking-tight mb-3 text-gradient-bronze">
              FL Studio &amp; Music Business
            </h1>
            <p className="text-sm lg:text-base text-[#57524A] leading-relaxed">
              Expand any module below to inspect lessons, or combine both tracks for{' '}
              <span className="font-medium text-[#1A1917]">{FLAGSHIP_PROGRAMME.price}</span> and save R2,000.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-[#F3EDE2] border border-[#E4DCD0] rounded-xl self-start shrink-0">
            {[
              { id: 'all', label: 'All Tracks' },
              { id: 'production', label: 'FL Studio' },
              { id: 'business', label: 'Music Business' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id as 'all' | 'production' | 'business')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  filter === tab.id
                    ? 'bg-white text-[#1A1917] shadow-xs font-semibold'
                    : 'text-[#57524A] hover:text-[#1A1917]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-8 mb-16">
          {visibleCourses.map((course) => (
            <article key={course.id} className="surface-paper-card border border-[#E4DCD0] rounded-2xl overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div
                  className={`lg:col-span-5 min-h-[210px] ${
                    course.category === 'production' ? 'bg-[#141311]' : 'bg-[#F3EDE2]'
                  }`}
                >
                  <StudioImage
                    src={course.category === 'business' ? ACADEMY_IMAGES.musicRightsArt : course.imageUrl}
                    alt={course.title}
                    className={`w-full h-full object-cover ${
                      course.category === 'production' ? 'object-top' : ''
                    }`}
                  />
                </div>
                <div className="lg:col-span-7 p-7 lg:p-8 flex flex-col justify-between gap-6">
                  <div>
                    <p className="text-xs text-[#7A7368] mb-2 tabular-nums">
                      {course.level} · {course.durationLabel} · {course.modules.length} modules
                    </p>
                    <h2 className="font-display text-3xl font-semibold mb-2">{course.title}</h2>
                    <p className="text-sm text-[#57524A] leading-relaxed">{course.summary}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      onClick={() =>
                        onSelectTier(
                          course.category === 'production' ? 'fl-studio-production' : 'music-business'
                        )
                      }
                      className="px-5 py-2.5 btn-bronze-gradient text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 cursor-pointer"
                    >
                      Apply for Track
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    {course.category === 'production' && (
                      <button
                        onClick={() => onNavigate('daw-demo')}
                        className="text-sm font-medium text-[#57524A] hover:text-[#1A1917] cursor-pointer"
                      >
                        Try DAW Studio
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Clean collapsible module list */}
              <div className="border-t border-[#E4DCD0] divide-y divide-[#EDE6DA] bg-[#FAF7F2]/65">
                {course.modules.map((mod, idx) => {
                  const isOpen = openModules[mod.id] ?? idx === 0;
                  return (
                    <div key={mod.id}>
                      <button
                        type="button"
                        onClick={() => toggleModule(mod.id)}
                        aria-expanded={isOpen}
                        className="w-full px-7 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#F5EFE4]/60 transition-colors cursor-pointer"
                      >
                        <div>
                          <h3 className="font-display text-sm lg:text-base font-semibold text-[#1A1917]">
                            {mod.title}
                          </h3>
                          <p className="text-xs text-[#7A7368] mt-0.5 tabular-nums">
                            {mod.lessons.length} lesson{mod.lessons.length === 1 ? '' : 's'} · {mod.summary}
                          </p>
                        </div>
                        <ChevronDown
                          className={`w-4 h-4 text-[#8E632D] shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <ul className="px-7 pb-5 pt-1 space-y-2 text-xs text-[#1A1917]">
                          {mod.lessons.map((les) => (
                            <li
                              key={les.id}
                              className="flex items-center justify-between gap-4 py-1 border-b border-[#EAE2D6]/60 last:border-b-0"
                            >
                              <span>{les.title}</span>
                              <span className="text-[#7A7368] whitespace-nowrap shrink-0 tabular-nums">
                                {les.durationLabel}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </article>
          ))}
        </div>

        <div className="pt-4 border-t border-[#E4DCD0]">
          <PricingTiersSection onSelectTier={onSelectTier} />
        </div>
      </section>
    </div>
  );
}

export function HowItWorksPage({ onNavigate }: NavProps) {
  const steps = [
    {
      num: '01.',
      title: 'Apply Online',
      body: 'Sign in with Google and select your preferred track or the combined programme.',
    },
    {
      num: '02.',
      title: 'Account Approval',
      body: 'An administrator reviews your application and unlocks your Student Hub.',
    },
    {
      num: '03.',
      title: 'Study & Build in the Studio',
      body: 'Read concise lessons and complete M01–M08 browser DAW labs plus Business simulators at your own pace.',
    },
    {
      num: '04.',
      title: 'Submit & Track Progress',
      body: 'Save projects, submit assignments for feedback, and earn your completion record.',
    },
  ];

  return (
    <div className="surface-hero surface-grain text-[#1A1917] min-h-screen">
      <section className="max-w-5xl mx-auto px-6 py-16 lg:py-20">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold text-[#8E632D] mb-2">How It Works</p>
          <h1 className="font-display text-4xl lg:text-5xl font-semibold tracking-tight mb-4 text-gradient-bronze">
            Remote, self-paced, built around doing
          </h1>
          <p className="text-base text-[#57524A] leading-relaxed">
            Study anywhere on your phone, and open the full browser DAW workspace on a laptop,
            desktop, or tablet.
          </p>
        </div>

        <div className="rounded-2xl overflow-hidden border border-[#E4DCD0] bg-[#FAF7F2] mb-10">
          <StudioImage
            src={ACADEMY_IMAGES.dawWorkflowArt}
            alt="Editorial illustration showing step sequencer, harmonic waveform, and mixer faders"
            className="w-full h-auto object-cover"
          />
        </div>

        <div className="surface-paper-card border border-[#E4DCD0] rounded-2xl divide-y divide-[#EDE6DA]">
          {steps.map((s) => (
            <div key={s.num} className="p-6 lg:p-7 grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-5">
                <p className="font-mono text-xs font-semibold text-[#8E632D] mb-1 tabular-nums">{s.num}</p>
                <h2 className="font-display text-lg font-semibold">{s.title}</h2>
              </div>
              <p className="md:col-span-7 text-sm text-[#57524A] leading-relaxed self-center">{s.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <button
            onClick={() => onNavigate('apply')}
            className="px-6 py-3 btn-bronze-gradient text-white text-sm font-semibold rounded-xl cursor-pointer"
          >
            Apply Now
          </button>
          <button
            onClick={() => onNavigate('daw-demo')}
            className="px-6 py-3 bg-white border border-[#D4C8B8] text-[#1A1917] text-sm font-medium rounded-xl hover:border-[#8E632D] cursor-pointer"
          >
            Open DAW Studio
          </button>
        </div>
      </section>
    </div>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.includes('@') || !email.includes('.')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (subject.trim().length < 2) {
      setError('Please add a brief subject.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please include at least 10 characters in your message.');
      return;
    }

    setSubmitting(true);
    const id = makeSafeId('msg');
    try {
      await setDoc(doc(db, 'contactMessages', id), {
        name: name.trim().slice(0, 120),
        email: email.trim().slice(0, 200),
        subject: subject.trim().slice(0, 180),
        message: message.trim().slice(0, 2000),
        status: 'new',
        createdAt: serverTimestamp(),
      });
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError('Unable to send your message right now. Please try again later.');
      handleFirestoreError(err, OperationType.CREATE, `contactMessages/${id}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="surface-hero surface-grain text-[#1A1917] min-h-screen">
      <section className="max-w-5xl mx-auto px-6 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5">
          <p className="text-xs font-semibold text-[#8E632D] mb-2">Contact</p>
          <h1 className="font-display text-4xl font-semibold tracking-tight mb-4 text-gradient-bronze">
            Speak with Lukulu Academy
          </h1>
          <p className="text-sm text-[#57524A] leading-relaxed mb-8">
            Questions about courses, the DAW studio, or admissions? Send us a note directly.
          </p>
          <div className="space-y-4 text-sm border-t border-[#E4DCD0] pt-6">
            <div>
              <p className="text-xs text-[#7A7368] mb-0.5">Parent Brand</p>
              <p className="text-[#1A1917] font-medium">Lukulu Recordings</p>
            </div>
            <div>
              <p className="text-xs text-[#7A7368] mb-0.5">Tracks</p>
              <p className="text-[#1A1917]">FL Studio Production · R6,500</p>
              <p className="text-[#1A1917]">Music Business · R5,500</p>
              <p className="text-[#8E632D] font-medium">Combined Master · {FLAGSHIP_PROGRAMME.price} (Save R2,000)</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 surface-paper-card border border-[#E4DCD0] rounded-2xl p-8">
          {sent ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="w-10 h-10 text-[#8E632D] mx-auto mb-3" />
              <h2 className="font-display text-2xl font-semibold mb-2">Message received</h2>
              <p className="text-sm text-[#57524A] max-w-sm mx-auto mb-6">
                Thank you for contacting Lukulu Academy. Our team will respond as soon as possible.
              </p>
              <button
                onClick={() => setSent(false)}
                className="px-5 py-2.5 border border-[#CFC4B4] rounded-lg text-sm font-medium hover:border-[#8E632D] cursor-pointer"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#1A1917] mb-1.5" htmlFor="contact-name">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={120}
                    placeholder="Your name"
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-sm text-[#1A1917] placeholder-[#7A7368] focus:border-[#8E632D]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1A1917] mb-1.5" htmlFor="contact-email">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    maxLength={200}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-sm text-[#1A1917] placeholder-[#7A7368] focus:border-[#8E632D]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1A1917] mb-1.5" htmlFor="contact-subject">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  maxLength={180}
                  placeholder="Enrolment or course inquiry"
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-sm text-[#1A1917] placeholder-[#7A7368] focus:border-[#8E632D]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1A1917] mb-1.5" htmlFor="contact-message">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={2000}
                  placeholder="How can we help?"
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-sm text-[#1A1917] placeholder-[#7A7368] focus:border-[#8E632D] resize-none"
                />
              </div>
              {error && <p className="text-xs text-red-700" role="alert">{error}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 bg-[#8E632D] text-white text-sm font-semibold rounded-lg hover:bg-[#765022] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
