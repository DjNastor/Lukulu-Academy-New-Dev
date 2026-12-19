import { useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { StudioImage } from '../components/StudioImage';
import { ACADEMY_IMAGES, FLAGSHIP_PROGRAMME, INITIAL_COURSES } from '../data/curriculum';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../lib/firebase';
import type { AppRoute } from '../types/academy';

interface NavProps {
  onNavigate: (route: AppRoute) => void;
}

export function AboutPage({ onNavigate }: NavProps) {
  return (
    <div className="bg-[#FAF7F2] text-[#1A1917] min-h-screen">
      <section className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold text-[#8E632D] mb-2">About Lukulu Academy</p>
          <h1 className="font-display text-4xl lg:text-5xl font-semibold tracking-tight mb-4">
            A serious music education division of Lukulu Recordings
          </h1>
          <p className="text-base text-[#57524A] leading-relaxed">
            Lukulu Academy teaches practical FL Studio music production alongside music business
            fundamentals so aspiring producers and independent artists can create finished records
            and manage their careers professionally.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-stretch mb-16">
          <div className="rounded-xl overflow-hidden border border-[#E4DCD0] min-h-[280px]">
            <StudioImage
              src={ACADEMY_IMAGES.heroStudio}
              alt="Lukulu Recordings production desk"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="bg-white border border-[#E4DCD0] rounded-xl p-8 flex flex-col justify-center space-y-6">
            <div>
              <h2 className="font-display text-2xl font-semibold mb-2">Creative craft meets business discipline</h2>
              <p className="text-sm text-[#57524A] leading-relaxed">
                Music careers rely on two pillars: releasing strong, well-produced music and
                understanding ownership, publishing, distribution, contracts, and royalties. We
                teach both clearly without filler.
              </p>
            </div>
            <div className="pt-4 border-t border-[#E4DCD0]">
              <h3 className="font-display text-lg font-semibold mb-2">Hands-on remote learning</h3>
              <p className="text-sm text-[#57524A] leading-relaxed">
                Study at your own pace from anywhere, practise directly inside the Lukulu DAW
                Simulator, submit real assignments, and track your verified progress over 3 months.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-4">
          <button
            onClick={() => onNavigate('apply')}
            className="px-6 py-3 bg-[#8E632D] text-white text-sm font-semibold rounded-lg hover:bg-[#765022] inline-flex items-center gap-2 cursor-pointer"
          >
            Apply Now
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigate('courses')}
            className="px-6 py-3 bg-white border border-[#CFC4B4] text-[#1A1917] text-sm font-medium rounded-lg hover:border-[#8E632D] cursor-pointer"
          >
            Explore Courses
          </button>
        </div>
      </section>
    </div>
  );
}

export function CoursesPage({ onNavigate }: NavProps) {
  const [filter, setFilter] = useState<'all' | 'production' | 'business'>('all');
  const visibleCourses = INITIAL_COURSES.filter((c) => filter === 'all' || c.category === filter);

  return (
    <div className="bg-[#FAF7F2] text-[#1A1917] min-h-screen">
      <section className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#8E632D] mb-2">Courses</p>
            <h1 className="font-display text-4xl lg:text-5xl font-semibold tracking-tight mb-3">
              FL Studio Production &amp; Music Business
            </h1>
            <p className="text-sm lg:text-base text-[#57524A] leading-relaxed">
              Review the full syllabus across both core disciplines. Combined flagship enrolment is
              3 months, remote and self-paced, at {FLAGSHIP_PROGRAMME.price}.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-[#F3EDE2] border border-[#E4DCD0] rounded-lg self-start shrink-0">
            {[
              { id: 'all', label: 'All Courses' },
              { id: 'production', label: 'FL Studio' },
              { id: 'business', label: 'Music Business' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id as 'all' | 'production' | 'business')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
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

        {/* Flagship summary strip */}
        <div className="bg-white border border-[#E4DCD0] rounded-xl p-6 mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-semibold text-[#8E632D] mb-1">Combined Programme</p>
            <h2 className="font-display text-xl font-semibold">{FLAGSHIP_PROGRAMME.title}</h2>
            <p className="text-xs text-[#57524A] mt-1">
              {FLAGSHIP_PROGRAMME.duration} · {FLAGSHIP_PROGRAMME.price} · {FLAGSHIP_PROGRAMME.format}
            </p>
          </div>
          <button
            onClick={() => onNavigate('apply')}
            className="px-5 py-2.5 bg-[#8E632D] text-white text-sm font-semibold rounded-lg hover:bg-[#765022] whitespace-nowrap cursor-pointer self-start md:self-auto"
          >
            Apply Now
          </button>
        </div>

        <div className="space-y-10">
          {visibleCourses.map((course) => (
            <article key={course.id} className="bg-white border border-[#E4DCD0] rounded-xl overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-5 bg-[#F3EDE2] min-h-[220px]">
                  <StudioImage src={course.imageUrl} alt={course.title} className="w-full h-full object-cover" />
                </div>
                <div className="lg:col-span-7 p-8 flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-[#7A7368] mb-2">
                      {course.level} · {course.durationLabel}
                    </p>
                    <h2 className="font-display text-3xl font-semibold mb-3">{course.title}</h2>
                    <p className="text-sm text-[#57524A] leading-relaxed mb-6">{course.description}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      onClick={() => onNavigate('apply')}
                      className="px-5 py-2.5 bg-[#8E632D] text-white text-sm font-semibold rounded-lg hover:bg-[#765022] inline-flex items-center gap-2 cursor-pointer"
                    >
                      Apply Now
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    {course.category === 'production' && (
                      <button
                        onClick={() => onNavigate('daw-demo')}
                        className="text-sm font-medium text-[#57524A] hover:text-[#1A1917] cursor-pointer"
                      >
                        Try Lukulu DAW Simulator
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="border-t border-[#E4DCD0] px-8 py-8 grid grid-cols-1 md:grid-cols-2 gap-8 bg-[#FAF7F2]/60">
                {course.modules.map((mod) => (
                  <div key={mod.id} className="pt-4 border-t border-[#E4DCD0]">
                    <h3 className="font-display text-base font-semibold text-[#1A1917] mb-1">{mod.title}</h3>
                    <p className="text-xs text-[#57524A] mb-3 leading-relaxed">{mod.summary}</p>
                    <ul className="space-y-1.5 text-xs text-[#1A1917]">
                      {mod.lessons.map((les) => (
                        <li key={les.id} className="flex items-center justify-between gap-4">
                          <span>{les.title}</span>
                          <span className="text-[#7A7368] whitespace-nowrap shrink-0 tabular-nums">{les.durationLabel}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </article>
          ))}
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
      body: 'Sign in with Google and submit your enrolment application selecting the combined programme or your primary focus track.',
    },
    {
      num: '02.',
      title: 'Enrolment Approval',
      body: 'An academy administrator reviews your application and activates your Student Hub access.',
    },
    {
      num: '03.',
      title: 'Study Theory & Practise in the DAW Simulator',
      body: 'Learn FL Studio production concepts and music business modules at your own pace. Complete hands-on tasks such as M02 — Rhythm & Drums (Afro House, 2 weeks, 8-bar beat, 70% pass mark).',
    },
    {
      num: '04.',
      title: 'Submit Projects & Track Progress',
      body: 'Save your simulator projects to your account, submit assignments, receive instructor feedback, and track verified completion progress.',
    },
  ];

  return (
    <div className="bg-[#FAF7F2] text-[#1A1917] min-h-screen">
      <section className="max-w-5xl mx-auto px-6 py-16 lg:py-20">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold text-[#8E632D] mb-2">How It Works</p>
          <h1 className="font-display text-4xl lg:text-5xl font-semibold tracking-tight mb-4">
            Remote, self-paced, and built around real work
          </h1>
          <p className="text-base text-[#57524A] leading-relaxed">
            Lessons, progress tracking, and business study work smoothly on mobile phones. For the
            fullest DAW simulator workspace, we recommend a desktop computer, laptop, or tablet.
          </p>
        </div>

        <div className="bg-white border border-[#E4DCD0] rounded-xl divide-y divide-[#E4DCD0]">
          {steps.map((s) => (
            <div key={s.num} className="p-6 lg:p-8 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4">
                <p className="font-mono text-sm text-[#8E632D] mb-1">{s.num}</p>
                <h2 className="font-display text-xl font-semibold">{s.title}</h2>
              </div>
              <p className="md:col-span-8 text-sm text-[#57524A] leading-relaxed self-center">{s.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-4">
          <button
            onClick={() => onNavigate('apply')}
            className="px-6 py-3 bg-[#8E632D] text-white text-sm font-semibold rounded-lg hover:bg-[#765022] cursor-pointer"
          >
            Apply Now
          </button>
          <button
            onClick={() => onNavigate('daw-demo')}
            className="px-6 py-3 bg-white border border-[#CFC4B4] text-[#1A1917] text-sm font-medium rounded-lg hover:border-[#8E632D] cursor-pointer"
          >
            Open DAW Simulator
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
    <div className="bg-[#FAF7F2] text-[#1A1917] min-h-screen">
      <section className="max-w-5xl mx-auto px-6 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5">
          <p className="text-xs font-semibold text-[#8E632D] mb-2">Contact</p>
          <h1 className="font-display text-4xl font-semibold tracking-tight mb-4">
            Speak with Lukulu Academy
          </h1>
          <p className="text-sm text-[#57524A] leading-relaxed mb-8">
            Questions about the 3-month combined programme, FL Studio learning, or Music Business
            modules? Send an inquiry directly to our team.
          </p>
          <div className="space-y-4 text-sm border-t border-[#E4DCD0] pt-6">
            <div>
              <p className="text-xs text-[#7A7368] mb-0.5">Parent Brand</p>
              <p className="text-[#1A1917] font-medium">Lukulu Recordings</p>
            </div>
            <div>
              <p className="text-xs text-[#7A7368] mb-0.5">Combined Programme</p>
              <p className="text-[#1A1917]">{FLAGSHIP_PROGRAMME.duration} · {FLAGSHIP_PROGRAMME.price}</p>
            </div>
            <div>
              <p className="text-xs text-[#7A7368] mb-0.5">Format</p>
              <p className="text-[#1A1917]">{FLAGSHIP_PROGRAMME.format}</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E4DCD0] rounded-xl p-8">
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
