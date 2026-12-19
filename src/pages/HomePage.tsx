import { ArrowRight, BookOpen, Download, Layers, Sliders, TrendingUp, Volume2 } from 'lucide-react';
import { PricingTiersSection } from '../components/PricingTiersSection';
import { StudioImage } from '../components/StudioImage';
import { ACADEMY_IMAGES } from '../data/curriculum';
import type { AppRoute, PricingTier } from '../types/academy';

interface HomePageProps {
  onNavigate: (route: AppRoute) => void;
  onSelectTier: (tierId: PricingTier['id']) => void;
}

const FL_TOPICS = [
  'DAW fundamentals and FL Studio workflow',
  'Rhythm and drum programming',
  'MIDI and Piano Roll composition',
  'Chords, melodies and music theory',
  'Arrangement and song structure',
  'Mixing, EQ, effects and production techniques',
  'Exporting completed music',
];

const BUSINESS_TOPICS = [
  'Music industry fundamentals & artist development',
  'Copyright, master rights and ownership',
  'Publishing, songwriting and split sheets',
  'Music distribution and streaming platforms',
  'Royalties and neighbouring rights',
  'Music marketing, releases and planning',
  'Independent music-business management',
];

const STUDENT_RECEIVES = [
  {
    icon: BookOpen,
    title: 'Structured Theory Notes',
    body: 'Written lessons, clear objectives, key definitions, and revision notes organised module by module.',
  },
  {
    icon: Download,
    title: 'Downloadable Guides & Checklists',
    body: 'Practical split sheet guides, 4-week release checklists, tempo references, and EQ starting points.',
  },
  {
    icon: Volume2,
    title: 'Playable Audio Concept Previews',
    body: 'Hear rhythm and groove references directly inside FL Studio lessons via Web Audio synthesis.',
  },
  {
    icon: Sliders,
    title: 'Interactive DAW Learning Editor',
    body: 'Channel Rack, 16/32-step Sequencer, Piano Roll, 8-bar Playlist, 3-band EQ Mixer, and WAV export.',
  },
  {
    icon: Layers,
    title: 'M01–M08 Studio & Business Labs',
    body: 'Hands-on DAW briefs with live diagnostic checks plus interactive Split Sheet, Release Plan, and SA CMO Royalty simulators.',
  },
  {
    icon: TrendingUp,
    title: 'Assignments, Classroom & Progress',
    body: 'Quizzes, cloud project saves, optional Google Classroom sync, instructor feedback, and completion records.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Study Theory',
    body: 'Open your enrolled course inside the dedicated Student Hub, read structured notes, download study guides, and review key terms.',
  },
  {
    step: '02',
    title: 'Check Understanding',
    body: 'Complete module knowledge checks and short written responses to unlock linked practical studio exercises.',
  },
  {
    step: '03',
    title: 'Build in the Editor',
    body: 'Launch the browser-based Lukulu DAW Simulator with its collapsible instructions panel and live requirement checklist.',
  },
  {
    step: '04',
    title: 'Save, Submit & Track',
    body: 'Save projects to your account, submit completed assignments, and receive instructor feedback with tracked progress.',
  },
];

const WHY_LUKULU = [
  {
    title: 'Creative craft and business together',
    body: 'Learn both how to produce solid records and how copyright, publishing, royalties, and releases actually work.',
  },
  {
    title: 'Built for learning on the go',
    body: 'Read theory notes, download checklists, complete quizzes, and track progress from Android phones, tablets, or laptops.',
  },
  {
    title: 'Practical tools included in the browser',
    body: 'No extra software purchase is required to start practising drum grooves, MIDI chords, arrangement, and basic mixing.',
  },
  {
    title: 'Grounded in Lukulu Recordings',
    body: 'An independent education division designed around straightforward, practical artist and producer workflows.',
  },
];

export function HomePage({ onNavigate, onSelectTier }: HomePageProps) {
  return (
    <div className="bg-[#FAF7F2] text-[#1A1917]">
      {/* 1 & 2. Hero */}
      <section className="max-w-7xl mx-auto px-6 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch border-b border-[#E4DCD0]">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-xs font-semibold tracking-wide text-[#8E632D] mb-4">
            Lukulu Recordings · Lukulu Academy
          </p>
          <h1 className="font-display font-semibold tracking-tight text-[#1A1917] leading-[1.09] mb-5 text-[clamp(2.15rem,4vw,3.35rem)]">
            Learn Music Production. Understand the Music Business. Build Your Future in Music.
          </h1>
          <p className="text-base lg:text-lg text-[#57524A] leading-relaxed mb-8 max-w-2xl">
            Structured online music education built around real written materials, downloadable
            resources, practical exercises, and an interactive browser-based learning studio —
            accessible wherever you study.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={() => onNavigate('courses')}
              className="px-6 py-3 bg-[#8E632D] text-white text-sm font-semibold rounded-lg hover:bg-[#765022] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Explore Courses
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate('apply')}
              className="px-6 py-3 bg-white border border-[#CFC4B4] text-[#1A1917] text-sm font-semibold rounded-lg hover:border-[#8E632D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Apply Now
            </button>
            <button
              onClick={() => onNavigate('login')}
              className="px-4 py-3 text-sm font-medium text-[#57524A] hover:text-[#1A1917] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Student Login
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-xl overflow-hidden border border-[#E4DCD0] bg-white h-full min-h-[280px] lg:min-h-[380px]">
            <StudioImage
              src={ACADEMY_IMAGES.heroStudio}
              alt="Lukulu Academy studio workstation with synthesizers, monitors, and warm acoustic lighting"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 3. Two Main Course Pathways */}
      <section className="max-w-7xl mx-auto px-6 py-16 lg:py-20 border-b border-[#E4DCD0]">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-semibold text-[#8E632D] mb-2">Two Core Pathways</p>
          <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#1A1917]">
            Choose your learning path — or combine both
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          <article className="bg-white border border-[#E4DCD0] rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[16/10] w-full overflow-hidden bg-[#F3EDE2]">
              <StudioImage
                src={ACADEMY_IMAGES.flProduction}
                alt="Music production workstation with drum pads, headphones, and audio interface"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-8 flex flex-col flex-1">
              <p className="text-xs text-[#7A7368] mb-2">Pathway 1 · Practical Production</p>
              <h3 className="font-display text-2xl font-semibold text-[#1A1917] mb-3">
                FL Studio Music Production
              </h3>
              <p className="text-sm text-[#57524A] leading-relaxed mb-5">
                Build tracks step by step using FL Studio workflow concepts, hands-on rhythm and
                melody exercises, and guided arrangement inside the Lukulu DAW Simulator.
              </p>
              <ul className="space-y-2 text-sm text-[#1A1917] mb-8 flex-1">
                {FL_TOPICS.map((topic) => (
                  <li key={topic} className="flex items-start gap-2.5">
                    <span className="text-[#8E632D] mt-0.5 shrink-0" aria-hidden="true">—</span>
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center gap-5 pt-2 border-t border-[#E4DCD0]">
                <button
                  onClick={() => onNavigate('courses')}
                  className="text-sm font-semibold text-[#8E632D] hover:text-[#765022] inline-flex items-center gap-1.5 cursor-pointer pt-3"
                >
                  View Syllabus
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onNavigate('daw-demo')}
                  className="text-sm font-medium text-[#57524A] hover:text-[#1A1917] cursor-pointer pt-3"
                >
                  Try DAW Simulator
                </button>
                <button
                  onClick={() => onSelectTier('fl-studio-production')}
                  className="text-sm font-medium text-[#57524A] hover:text-[#1A1917] cursor-pointer pt-3"
                >
                  Apply for Track
                </button>
              </div>
            </div>
          </article>

          <article className="bg-white border border-[#E4DCD0] rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[16/10] w-full overflow-hidden bg-[#F3EDE2]">
              <StudioImage
                src={ACADEMY_IMAGES.musicBusiness}
                alt="Vinyl record, brass pen, and publishing dossier on dark slate desk representing music business"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-8 flex flex-col flex-1">
              <p className="text-xs text-[#7A7368] mb-2">Pathway 2 · Industry &amp; Career</p>
              <h3 className="font-display text-2xl font-semibold text-[#1A1917] mb-3">
                Music Business
              </h3>
              <p className="text-sm text-[#57524A] leading-relaxed mb-5">
                Understand how rights, royalties, distribution, marketing, and release planning work
                so you can manage an independent music career professionally.
              </p>
              <ul className="space-y-2 text-sm text-[#1A1917] mb-8 flex-1">
                {BUSINESS_TOPICS.map((topic) => (
                  <li key={topic} className="flex items-start gap-2.5">
                    <span className="text-[#8E632D] mt-0.5 shrink-0" aria-hidden="true">—</span>
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center gap-5 pt-2 border-t border-[#E4DCD0]">
                <button
                  onClick={() => onNavigate('courses')}
                  className="text-sm font-semibold text-[#8E632D] hover:text-[#765022] inline-flex items-center gap-1.5 cursor-pointer pt-3"
                >
                  View Syllabus
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onSelectTier('music-business')}
                  className="text-sm font-medium text-[#57524A] hover:text-[#1A1917] cursor-pointer pt-3"
                >
                  Apply for Track
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* 4. What Students Receive */}
      <section className="bg-[#F3EDE2] border-b border-[#E4DCD0]">
        <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
          <div className="mb-10 max-w-2xl">
            <p className="text-xs font-semibold text-[#8E632D] mb-2">Tangible Learning Value</p>
            <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#1A1917] mb-3">
              Real learning materials and practical studio tools
            </h2>
            <p className="text-sm lg:text-base text-[#57524A] leading-relaxed">
              Students do not just watch passive clips. Every module pairs structured notes and
              downloadable guides with assessments and hands-on practice.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {STUDENT_RECEIVES.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="bg-white border border-[#E4DCD0] rounded-xl p-6 space-y-2.5">
                  <Icon className="w-5 h-5 text-[#8E632D]" />
                  <h3 className="font-display text-lg font-semibold text-[#1A1917]">{item.title}</h3>
                  <p className="text-sm text-[#57524A] leading-relaxed">{item.body}</p>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-[#7A7368] mt-6">
            Note: Video lessons are planned for future cohorts and are clearly marked inside the Student Hub. All written modules, knowledge checks, downloadable guides, and browser DAW exercises are available today.
          </p>
        </div>
      </section>

      {/* 5. How Learning Works */}
      <section className="max-w-7xl mx-auto px-6 py-16 lg:py-20 border-b border-[#E4DCD0]">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-semibold text-[#8E632D] mb-2">How Learning Works</p>
          <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#1A1917]">
            From lesson notes to finished practical work
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {WORKFLOW_STEPS.map((w) => (
            <div key={w.step} className="bg-white border border-[#E4DCD0] rounded-xl p-6 space-y-2">
              <p className="font-mono text-sm font-semibold text-[#8E632D]">{w.step}</p>
              <h3 className="font-display text-lg font-semibold text-[#1A1917]">{w.title}</h3>
              <p className="text-sm text-[#57524A] leading-relaxed">{w.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Practical Music-Production Experience Preview */}
      <section className="max-w-7xl mx-auto px-6 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-2 gap-10 items-stretch border-b border-[#E4DCD0]">
        <div className="rounded-xl overflow-hidden border border-[#E4DCD0] min-h-[260px]">
          <StudioImage
            src={ACADEMY_IMAGES.practicalLab}
            alt="Compact music production studio setup with monitors, mixer, and microphone"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="flex flex-col justify-center">
          <p className="text-xs font-semibold text-[#8E632D] mb-2">Interactive Practice Environment</p>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-[#1A1917] mb-3">
            Practise beats, melodies &amp; mixes directly in the browser
          </h2>
          <p className="text-sm lg:text-base text-[#57524A] leading-relaxed mb-4">
            The Lukulu DAW Simulator provides a working Channel Rack, 16/32-step Sequencer, Piano
            Roll, 8-bar Playlist, 3-band EQ Mixer, custom WAV/MP3 loader, stereo WAV export, and a
            collapsible instructions panel with live requirement checks.
          </p>
          <p className="text-xs text-[#7A7368] mb-6">
            Inspired by FL Studio workflow concepts. Independent educational tool — not official FL Studio software.
          </p>
          <div className="flex flex-wrap gap-4">
            <button
              onClick={() => onNavigate('daw-demo')}
              className="px-6 py-3 bg-[#1A1917] text-white text-sm font-semibold rounded-lg hover:bg-[#32302C] transition-colors cursor-pointer whitespace-nowrap"
            >
              Launch DAW Simulator
            </button>
            <button
              onClick={() => onNavigate('how-it-works')}
              className="px-6 py-3 border border-[#CFC4B4] text-[#1A1917] text-sm font-medium rounded-lg hover:border-[#8E632D] transition-colors cursor-pointer whitespace-nowrap"
            >
              How It Works
            </button>
          </div>
        </div>
      </section>

      {/* 7. Why Learn With Lukulu Academy */}
      <section className="max-w-7xl mx-auto px-6 py-16 lg:py-20 border-b border-[#E4DCD0]">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-semibold text-[#8E632D] mb-2">Why Lukulu Academy</p>
          <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#1A1917]">
            Built for independent producers and artists
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {WHY_LUKULU.map((item) => (
            <div key={item.title} className="bg-white border border-[#E4DCD0] rounded-xl p-6 space-y-2">
              <h3 className="font-display text-lg font-semibold text-[#1A1917]">{item.title}</h3>
              <p className="text-sm text-[#57524A] leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Smart 3-Tier Pricing */}
      <section className="bg-[#F3EDE2] border-b border-[#E4DCD0]">
        <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
          <PricingTiersSection onSelectTier={onSelectTier} />
        </div>
      </section>
    </div>
  );
}
