import { useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { StudioImage } from '../components/StudioImage';
import { ACADEMY_IMAGES, INITIAL_COURSES } from '../data/curriculum';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../lib/firebase';
import type { AppRoute } from '../types/academy';

interface NavProps {
  onNavigate: (route: AppRoute) => void;
}

export function AboutPage({ onNavigate }: NavProps) {
  return (
    <div className="bg-[#0B0B0C] text-[#F4F4F5] min-h-screen">
      <section className="max-w-7xl mx-auto px-6 py-16 lg:py-24">
        <div className="max-w-2xl mb-14">
          <p className="text-xs font-medium text-[#D4A14A] mb-2">About Lukulu Academy</p>
          <h1 className="font-display text-4xl lg:text-5xl font-semibold tracking-tight mb-5">
            Practical music education grounded in real label work
          </h1>
          <p className="text-base text-[#A1A1AA] leading-relaxed">
            Lukulu Academy is the online education division of Lukulu Recordings. Our mission is
            to make disciplined music-production and music-business training accessible through
            structured lessons, interactive studio tools, and accountable progress tracking.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-stretch mb-20">
          <div className="rounded-xl overflow-hidden border border-[#27272C] min-h-[280px]">
            <StudioImage
              src={ACADEMY_IMAGES.heroStudio}
              alt="Lukulu Recordings acoustic production studio"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="bg-[#17171A] border border-[#27272C] rounded-xl p-8 flex flex-col justify-center space-y-6">
            <div>
              <h2 className="font-display text-2xl font-semibold mb-2">Simple outside, powerful inside</h2>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                Public pages stay focused and clear while every enrolled student unlocks a private
                learning workspace uniting written theory, knowledge checks, practical DAW briefs,
                project storage, and direct instructor feedback.
              </p>
            </div>
            <div className="pt-4 border-t border-[#27272C]">
              <h3 className="font-display text-lg font-semibold mb-2">Why production and business belong together</h3>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                Knowing how to mix a track solves only half the journey. Understanding copyright,
                split sheets, collecting societies, distribution timelines, and royalty reconciliation
                ensures your music remains properly owned and sustainably released.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-10 border-t border-[#27272C]">
          <div>
            <h3 className="font-display text-lg font-semibold mb-2">01. Accessible Standards</h3>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Clear explanations without jargon walls, designed for desktop, tablet, and Android study.
            </p>
          </div>
          <div>
            <h3 className="font-display text-lg font-semibold mb-2">02. Real Creation</h3>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Students actively programme beats, write MIDI phrases, arrange songs, and submit projects.
            </p>
          </div>
          <div>
            <h3 className="font-display text-lg font-semibold mb-2">03. Verified Progress</h3>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Lessons are never marked complete just for opening a page—genuine assessments track mastery.
            </p>
          </div>
        </div>

        <div className="mt-16 flex flex-wrap gap-4">
          <button
            onClick={() => onNavigate('apply')}
            className="px-6 py-3 bg-[#D4A14A] text-[#0B0B0C] text-sm font-semibold rounded-lg hover:bg-[#E2B362] transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            Apply for Enrolment
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigate('courses')}
            className="px-6 py-3 border border-[#35353C] text-[#F4F4F5] text-sm font-medium rounded-lg hover:border-[#D4A14A]/60 transition-colors cursor-pointer"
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
    <div className="bg-[#0B0B0C] text-[#F4F4F5] min-h-screen">
      <section className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#D4A14A] mb-2">Course Catalogue</p>
            <h1 className="font-display text-4xl lg:text-5xl font-semibold tracking-tight mb-4">
              Structured curricula built for mastery
            </h1>
            <p className="text-sm lg:text-base text-[#A1A1AA] leading-relaxed">
              Review module outlines below. Full lesson notes, quizzes, practical assignments, and
              saved DAW studio exercises are available inside the student portal after approval.
            </p>
          </div>

          {/* Interactive filter segmented buttons */}
          <div className="inline-flex items-center gap-1 p-1 bg-[#17171A] border border-[#27272C] rounded-lg self-start shrink-0">
            {[
              { id: 'all', label: 'All Tracks' },
              { id: 'production', label: 'Production' },
              { id: 'business', label: 'Music Business' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id as 'all' | 'production' | 'business')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filter === tab.id
                    ? 'bg-[#D4A14A] text-[#0B0B0C] font-semibold'
                    : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-12">
          {visibleCourses.map((course) => (
            <article
              key={course.id}
              className="bg-[#17171A] border border-[#27272C] rounded-xl overflow-hidden"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-5 bg-[#121214] min-h-[240px]">
                  <StudioImage
                    src={course.imageUrl}
                    alt={course.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="lg:col-span-7 p-8 lg:p-10 flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-[#A1A1AA] mb-2">
                      <span>{course.level}</span>
                      <span className="mx-2" aria-hidden="true">·</span>
                      <span>{course.durationLabel}</span>
                    </p>
                    <h2 className="font-display text-3xl font-semibold mb-3">{course.title}</h2>
                    <p className="text-sm text-[#A1A1AA] leading-relaxed mb-6">{course.description}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      onClick={() => onNavigate('apply')}
                      className="px-5 py-2.5 bg-[#D4A14A] text-[#0B0B0C] text-sm font-semibold rounded-lg hover:bg-[#E2B362] transition-colors inline-flex items-center gap-2 cursor-pointer"
                    >
                      Apply for This Track
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    {course.category === 'production' && (
                      <button
                        onClick={() => onNavigate('daw-demo')}
                        className="text-sm font-medium text-[#A1A1AA] hover:text-[#F4F4F5] transition-colors cursor-pointer"
                      >
                        Try Lukulu DAW Demo
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="border-t border-[#27272C] px-8 lg:px-10 py-8 grid grid-cols-1 md:grid-cols-2 gap-8 bg-[#121214]/50">
                {course.modules.map((mod) => (
                  <div key={mod.id} className="pt-4 border-t border-[#27272C]">
                    <h3 className="font-display text-base font-semibold text-[#F4F4F5] mb-1">
                      {mod.title}
                    </h3>
                    <p className="text-xs text-[#A1A1AA] mb-3 leading-relaxed">{mod.summary}</p>
                    <ul className="space-y-1.5 text-xs text-[#D4D4D8]">
                      {mod.lessons.map((les) => (
                        <li key={les.id} className="flex items-center justify-between gap-4">
                          <span>{les.title}</span>
                          <span className="text-[#71717A] whitespace-nowrap shrink-0 tabular-nums">
                            {les.durationLabel}
                          </span>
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
  const stages = [
    {
      num: '01.',
      title: 'Apply & Create Your Account',
      body: 'Sign in securely with Google and submit your enrolment application selecting FL Studio Music Production, Music Business, or both. Include your background and learning goals.',
    },
    {
      num: '02.',
      title: 'Administrator Review & Approval',
      body: 'Lukulu Academy reviews each application individually inside the admissions dashboard. Once approved, your student portal automatically unlocks full course materials and progress tracking.',
    },
    {
      num: '03.',
      title: 'Learn in Theory Mode',
      body: 'Work through structured notes, key terms, listening guides, and knowledge checks. Objective questions are auto-graded immediately, and written answers go to instructors for feedback.',
    },
    {
      num: '04.',
      title: 'Create in Practical Mode & Lukulu DAW Studio',
      body: 'Every production module connects to an interactive studio assignment. Switch between Guided Mode (instructions and hints), Practice Mode, or Assessment Mode as you save projects to your account.',
    },
    {
      num: '05.',
      title: 'Submit, Receive Feedback & Earn Certificates',
      body: 'Submit your saved DAW projects or written responses. Instructors review submissions, mark revisions or passes, and issue verified Lukulu Academy certificates upon completion.',
    },
  ];

  return (
    <div className="bg-[#0B0B0C] text-[#F4F4F5] min-h-screen">
      <section className="max-w-5xl mx-auto px-6 py-16 lg:py-24">
        <div className="max-w-2xl mb-14">
          <p className="text-xs font-medium text-[#D4A14A] mb-2">How Learning Works</p>
          <h1 className="font-display text-4xl lg:text-5xl font-semibold tracking-tight mb-4">
            A clear path from application to mastery
          </h1>
          <p className="text-base text-[#A1A1AA] leading-relaxed">
            Every part of Lukulu Academy works across desktop, tablet, and Android devices so you
            can study theory on the move and run full studio sessions on larger screens.
          </p>
        </div>

        <div className="divide-y divide-[#27272C] border-y border-[#27272C]">
          {stages.map((stage) => (
            <div key={stage.num} className="py-8 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8">
              <div className="md:col-span-4">
                <p className="font-mono text-sm text-[#D4A14A] mb-1">{stage.num}</p>
                <h2 className="font-display text-xl font-semibold">{stage.title}</h2>
              </div>
              <p className="md:col-span-8 text-sm text-[#A1A1AA] leading-relaxed self-center">
                {stage.body}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#17171A] border border-[#27272C] rounded-xl p-6">
            <h3 className="font-display text-lg font-semibold mb-2">Desktop & Tablet Studio</h3>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Full Channel Rack, Step Sequencer, Piano Roll, Playlist arrangement grid, Mixer faders,
              WAV export, and docked instructions panel.
            </p>
          </div>
          <div className="bg-[#17171A] border border-[#27272C] rounded-xl p-6">
            <h3 className="font-display text-lg font-semibold mb-2">Android & Mobile Companion</h3>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Seamless access to theory lessons, revision notes, knowledge checks, assignment
              instructions, progress charts, and instructor feedback from your phone.
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap gap-4">
          <button
            onClick={() => onNavigate('apply')}
            className="px-6 py-3 bg-[#D4A14A] text-[#0B0B0C] text-sm font-semibold rounded-lg hover:bg-[#E2B362] transition-colors cursor-pointer"
          >
            Start Application
          </button>
          <button
            onClick={() => onNavigate('daw-demo')}
            className="px-6 py-3 border border-[#35353C] text-[#F4F4F5] text-sm font-medium rounded-lg hover:border-[#D4A14A]/60 transition-colors cursor-pointer"
          >
            Try Guest DAW Demo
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
    const path = `contactMessages/${id}`;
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
      handleFirestoreError(err, OperationType.CREATE, path);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#0B0B0C] text-[#F4F4F5] min-h-screen">
      <section className="max-w-5xl mx-auto px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5">
          <p className="text-xs font-medium text-[#D4A14A] mb-2">Contact Office</p>
          <h1 className="font-display text-4xl font-semibold tracking-tight mb-4">
            Speak with Lukulu Academy
          </h1>
          <p className="text-sm text-[#A1A1AA] leading-relaxed mb-8">
            Questions about admissions, course readiness, institutional partnerships, or technical
            support? Send a message directly to our academy team.
          </p>
          <div className="space-y-4 text-sm border-t border-[#27272C] pt-6">
            <div>
              <p className="text-xs text-[#71717A] mb-0.5">Parent Label</p>
              <p className="text-[#F4F4F5]">Lukulu Recordings</p>
            </div>
            <div>
              <p className="text-xs text-[#71717A] mb-0.5">Study Format</p>
              <p className="text-[#F4F4F5]">Remote Online · Desktop, Tablet & Android</p>
            </div>
            <div>
              <p className="text-xs text-[#71717A] mb-0.5">Admissions Policy</p>
              <p className="text-[#F4F4F5]">Individual review upon application submission</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#17171A] border border-[#27272C] rounded-xl p-8">
          {sent ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="w-10 h-10 text-[#D4A14A] mx-auto mb-3" />
              <h2 className="font-display text-2xl font-semibold mb-2">Message received</h2>
              <p className="text-sm text-[#A1A1AA] max-w-sm mx-auto mb-6">
                Thank you for reaching out. An academy administrator can now review your inquiry.
              </p>
              <button
                onClick={() => setSent(false)}
                className="px-5 py-2.5 border border-[#35353C] rounded-lg text-sm font-medium hover:border-[#D4A14A]/60 transition-colors cursor-pointer"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5" htmlFor="contact-name">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={120}
                    placeholder="Thabo Mokoena"
                    className="w-full px-3.5 py-2.5 bg-[#0F0F11] border border-[#27272C] rounded-lg text-sm text-[#F4F4F5] placeholder-[#71717A] focus:border-[#D4A14A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5" htmlFor="contact-email">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    maxLength={200}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 bg-[#0F0F11] border border-[#27272C] rounded-lg text-sm text-[#F4F4F5] placeholder-[#71717A] focus:border-[#D4A14A]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5" htmlFor="contact-subject">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  maxLength={180}
                  placeholder="Course readiness or admissions question"
                  className="w-full px-3.5 py-2.5 bg-[#0F0F11] border border-[#27272C] rounded-lg text-sm text-[#F4F4F5] placeholder-[#71717A] focus:border-[#D4A14A]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5" htmlFor="contact-message">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={2000}
                  placeholder="How can our team assist you?"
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
                className="px-6 py-2.5 bg-[#D4A14A] text-[#0B0B0C] text-sm font-semibold rounded-lg hover:bg-[#E2B362] disabled:opacity-60 transition-colors cursor-pointer"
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
