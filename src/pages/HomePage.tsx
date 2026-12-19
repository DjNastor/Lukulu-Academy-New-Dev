import { ArrowRight } from 'lucide-react';
import { StudioImage } from '../components/StudioImage';
import { ACADEMY_IMAGES, INITIAL_COURSES } from '../data/curriculum';
import type { AppRoute } from '../types/academy';

interface HomePageProps {
  onNavigate: (route: AppRoute) => void;
}

const LEARNING_STEPS = [
  {
    number: '01.',
    title: 'Structured Theory Modules',
    description:
      'Study concise written lessons, key terminology, audio listening guides, and objective knowledge checks at your own pace from any device.',
  },
  {
    number: '02.',
    title: 'Practical DAW Exercises',
    description:
      'Move directly from theory into hands-on music creation inside the Lukulu DAW Studio using real synthesized instruments and step sequencing.',
  },
  {
    number: '03.',
    title: 'Instructor Feedback & Review',
    description:
      'Submit written assessments and saved studio projects so Lukulu Recordings instructors can review your work and leave actionable guidance.',
  },
  {
    number: '04.',
    title: 'Measured Course Progression',
    description:
      'Every lesson completion, quiz attempt, and practical pass is recorded accurately in your student dashboard through to certification.',
  },
];

const AUDIENCE_LIST = [
  {
    label: 'Aspiring Producers',
    detail: 'Build disciplined DAW habits from your first drum pattern to balanced export.',
  },
  {
    label: 'Independent Artists',
    detail: 'Understand how your music is built, registered, distributed, and monetised.',
  },
  {
    label: 'Songwriters & Beatmakers',
    detail: 'Protect ownership with clean split sheets, publishing workflows, and metadata.',
  },
  {
    label: 'Emerging Label Managers',
    detail: 'Learn rights tracking, release scheduling, and independent catalogue operations.',
  },
];

export function HomePage({ onNavigate }: HomePageProps) {
  return (
    <div className="bg-[#0B0B0C] text-[#F4F4F5]">
      {/* Hero Section */}
      <section className="relative min-h-[580px] lg:min-h-[640px] flex items-end overflow-hidden border-b border-[#27272C]">
        <StudioImage
          src={ACADEMY_IMAGES.heroStudio}
          alt="Lukulu Academy dark studio production room with analog synthesizers and warm amber architectural lighting"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0B0B0C] via-[#0B0B0C]/72 to-[#0B0B0C]/35"
          aria-hidden="true"
        />
        <div className="relative z-10 max-w-7xl mx-auto w-full px-6 py-16 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#D4A14A] tracking-wide mb-3">
              Lukulu Recordings · Online Music Education
            </p>
            <h1 className="font-display font-semibold tracking-tight text-[#F4F4F5] leading-[1.08] mb-5 text-[clamp(2.25rem,4.6vw,3.75rem)]">
              Learn. Create. Produce. Master.
            </h1>
            <p className="text-base lg:text-lg text-[#D4D4D8] leading-relaxed mb-8 max-w-xl">
              Structured online education in FL Studio music production and music business,
              built around guided theory, real practical studio labs, and instructor feedback.
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <button
                onClick={() => onNavigate('apply')}
                className="px-6 py-3 bg-[#D4A14A] text-[#0B0B0C] text-sm font-semibold rounded-lg hover:bg-[#E2B362] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Apply for Enrolment
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onNavigate('daw-demo')}
                className="text-sm font-medium text-[#F4F4F5] border-b border-[#D4A14A]/60 hover:border-[#D4A14A] pb-0.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open DAW Studio Guest Demo
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width 4-column structured facts strip */}
      <section className="border-b border-[#27272C] bg-[#121214]">
        <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-[#27272C]">
          <div className="lg:pr-8">
            <p className="font-mono text-2xl font-semibold text-[#F4F4F5] tabular-nums">2</p>
            <p className="text-sm text-[#A1A1AA] mt-1">Core education tracks</p>
          </div>
          <div className="lg:px-8">
            <p className="font-mono text-2xl font-semibold text-[#F4F4F5] tabular-nums">8</p>
            <p className="text-sm text-[#A1A1AA] mt-1">Structured curriculum modules</p>
          </div>
          <div className="lg:px-8">
            <p className="font-mono text-2xl font-semibold text-[#F4F4F5] tabular-nums">20</p>
            <p className="text-sm text-[#A1A1AA] mt-1">Guided lessons with quizzes</p>
          </div>
          <div className="lg:pl-8">
            <p className="font-mono text-2xl font-semibold text-[#F4F4F5] tabular-nums">100%</p>
            <p className="text-sm text-[#A1A1AA] mt-1">Remote desktop, tablet & mobile</p>
          </div>
        </div>
      </section>

      {/* Core Curriculum Showcase */}
      <section className="max-w-7xl mx-auto px-6 py-20 lg:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-[#D4A14A] mb-2">Curriculum Tracks</p>
            <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#F4F4F5]">
              Two focused disciplines built for real careers
            </h2>
          </div>
          <button
            onClick={() => onNavigate('courses')}
            className="text-sm font-medium text-[#A1A1AA] hover:text-[#F4F4F5] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
          >
            View full curriculum
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {INITIAL_COURSES.map((course) => (
            <article
              key={course.id}
              className="flex flex-col bg-[#17171A] border border-[#27272C] rounded-xl overflow-hidden hover:border-[#35353C] transition-colors"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#121214]">
                <StudioImage
                  src={course.imageUrl}
                  alt={course.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-8 flex flex-col flex-1">
                <p className="text-xs text-[#A1A1AA] mb-2">
                  <span>{course.level}</span>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span>{course.durationLabel}</span>
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#F4F4F5] mb-3">
                  {course.title}
                </h3>
                <p className="text-sm text-[#A1A1AA] leading-relaxed mb-6">
                  {course.summary}
                </p>
                <ul className="space-y-2 text-sm text-[#D4D4D8] mb-8 flex-1">
                  {course.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="text-[#D4A14A] mt-0.5 shrink-0" aria-hidden="true">—</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => onNavigate('courses')}
                  className="self-start text-sm font-semibold text-[#D4A14A] hover:text-[#E2B362] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Explore syllabus
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Who It Is For */}
      <section className="border-y border-[#27272C] bg-[#121214]">
        <div className="max-w-7xl mx-auto px-6 py-20 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-4">
            <p className="text-xs font-medium text-[#D4A14A] mb-2">Who Should Apply</p>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#F4F4F5] mb-4">
              Built for creators ready to work professionally
            </h2>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Whether you are opening a DAW for the first time or structuring an independent label
              catalogue, Lukulu Academy gives you clear, repeatable fundamentals.
            </p>
          </div>
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-8">
            {AUDIENCE_LIST.map((item) => (
              <div key={item.label} className="pt-4 border-t border-[#27272C]">
                <h3 className="font-display text-lg font-semibold text-[#F4F4F5] mb-2">
                  {item.label}
                </h3>
                <p className="text-sm text-[#A1A1AA] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How Learning Works */}
      <section className="max-w-7xl mx-auto px-6 py-20 lg:py-24">
        <div className="max-w-xl mb-14">
          <p className="text-xs font-medium text-[#D4A14A] mb-2">How Remote Learning Works</p>
          <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#F4F4F5]">
            Theory linked directly to studio practice
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
          {LEARNING_STEPS.map((step) => (
            <div key={step.number} className="pt-6 border-t border-[#27272C]">
              <h3 className="font-display text-xl font-semibold text-[#F4F4F5] mb-2">
                <span className="text-[#D4A14A] font-mono mr-2">{step.number}</span>
                {step.title}
              </h3>
              <p className="text-sm text-[#A1A1AA] leading-relaxed max-w-lg">{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Lukulu DAW Studio Split */}
      <section className="border-t border-[#27272C] bg-[#121214]">
        <div className="max-w-7xl mx-auto px-6 py-20 grid grid-cols-1 lg:grid-cols-2 gap-12 items-stretch">
          <div className="overflow-hidden rounded-xl border border-[#27272C] min-h-[280px]">
            <StudioImage
              src={ACADEMY_IMAGES.practicalLab}
              alt="Compact music production desk with condenser mic, monitors, and analog mixer under warm lighting"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-center">
            <p className="text-xs font-medium text-[#D4A14A] mb-2">Practical Training Environment</p>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#F4F4F5] mb-4">
              Practice inside Lukulu DAW Studio
            </h2>
            <p className="text-sm text-[#A1A1AA] leading-relaxed mb-6">
              Our original browser-based production simulator runs directly inside the academy.
              Program drum grooves in the Channel Rack and Step Sequencer, compose melodies in the
              Piano Roll, shape tone inside the Mixer, arrange an 8-bar Playlist, and export real
              WAV audio—with zero extra downloads required.
            </p>
            <p className="text-xs text-[#A1A1AA] mb-8">
              <span>Guided Mode</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>Practice Mode</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>Assessment Mode</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>Local Guest Demo</span>
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={() => onNavigate('daw-demo')}
                className="px-5 py-2.5 bg-[#D4A14A] text-[#0B0B0C] text-sm font-semibold rounded-lg hover:bg-[#E2B362] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Launch Guest DAW Demo
              </button>
              <button
                onClick={() => onNavigate('how-it-works')}
                className="text-sm font-medium text-[#A1A1AA] hover:text-[#F4F4F5] transition-colors cursor-pointer"
              >
                Learn how portals work
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Final Admissions CTA */}
      <section className="max-w-7xl mx-auto px-6 py-20 text-center">
        <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#F4F4F5] mb-4">
          Ready to begin your training with Lukulu Academy?
        </h2>
        <p className="text-sm lg:text-base text-[#A1A1AA] max-w-xl mx-auto mb-8 leading-relaxed">
          Submit an enrolment application for administrator review, or sign in with your existing
          student account to resume your coursework.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <button
            onClick={() => onNavigate('apply')}
            className="px-6 py-3 bg-[#D4A14A] text-[#0B0B0C] text-sm font-semibold rounded-lg hover:bg-[#E2B362] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Submit Application
          </button>
          <button
            onClick={() => onNavigate('login')}
            className="px-6 py-3 border border-[#35353C] text-[#F4F4F5] text-sm font-medium rounded-lg hover:border-[#D4A14A]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Student Login
          </button>
        </div>
      </section>
    </div>
  );
}
