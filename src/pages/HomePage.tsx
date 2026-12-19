import { ArrowRight, BookOpen, GraduationCap, Layers, Sliders } from 'lucide-react';
import { PricingTiersSection } from '../components/PricingTiersSection';
import { StudioImage } from '../components/StudioImage';
import { ACADEMY_IMAGES } from '../data/curriculum';
import type { AppRoute, PricingTier } from '../types/academy';

interface HomePageProps {
  onNavigate: (route: AppRoute) => void;
  onSelectTier: (tierId: PricingTier['id']) => void;
}

const FL_HIGHLIGHTS = [
  'Beatmaking, drums & Piano Roll',
  'Chords, melodies & arrangement',
  'Mixing, EQ & WAV export',
];

const BUSINESS_HIGHLIGHTS = [
  'Copyright & master ownership',
  'Split sheets & SA CMOs (SAMRO / CAPASSO)',
  'Distribution & release planning',
];

const PILLARS = [
  {
    icon: BookOpen,
    title: 'Notes & PDF Guides',
    body: '17 concise lessons plus official FL Studio workflow and shortcut guides.',
  },
  {
    icon: Sliders,
    title: 'M01–M08 Studio Labs',
    body: 'Build real grooves, melodies, and mixes right in the browser DAW.',
  },
  {
    icon: Layers,
    title: 'Business Simulators',
    body: 'Practice split sheets, 4-week rollouts, and South African royalty splits.',
  },
  {
    icon: GraduationCap,
    title: 'Feedback & Classroom',
    body: 'Quizzes, cloud saves, optional Google Classroom sync, and certificates.',
  },
];

const STEPS = [
  { num: '01', title: 'Read & listen', body: 'Open concise notes with playable audio previews.' },
  { num: '02', title: 'Pass the check', body: 'Quick quizzes unlock each practical studio lab.' },
  { num: '03', title: 'Build in the DAW', body: 'Follow live checklists in the browser studio.' },
  { num: '04', title: 'Submit & grow', body: 'Save projects, get feedback, and track progress.' },
];

export function HomePage({ onNavigate, onSelectTier }: HomePageProps) {
  return (
    <div className="bg-[#FAF7F2] text-[#1A1917]">
      {/* 1. Hero — focused, airy, textured */}
      <section className="surface-hero surface-grain border-b border-[#E4DCD0]">
        <div className="max-w-7xl mx-auto px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-semibold tracking-wide text-[#8E632D]">
              Lukulu Recordings · Online Music Academy
            </p>
            <h1 className="font-display font-semibold tracking-tight leading-[1.06] text-[clamp(2.4rem,4.4vw,3.75rem)] text-gradient-bronze">
              Learn to Produce. Own Your Sound.
            </h1>
            <p className="text-base lg:text-lg text-[#57524A] leading-relaxed max-w-lg">
              Practical FL Studio production and music business education — combining guided
              lessons, real PDF guides, and a live browser DAW studio.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                onClick={() => onNavigate('courses')}
                className="px-6 py-3 btn-bronze-gradient text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore Courses
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onNavigate('daw-demo')}
                className="px-5 py-3 bg-white/85 border border-[#D4C8B8] text-[#1A1917] text-sm font-medium rounded-xl hover:border-[#8E632D] hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Try DAW Studio
              </button>
            </div>
            <p className="text-xs text-[#7A7368] pt-1 tabular-nums">
              2 pathways · 17 lessons · Remote &amp; self-paced
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden border border-[#DFD5C5] bg-[#141311] shadow-[0_24px_55px_-28px_rgba(26,25,23,0.32)] aspect-[3/2]">
              <StudioImage
                src={ACADEMY_IMAGES.afrohouseArt}
                alt="Lukulu Recordings Afrohouse producer painting golden brushstroke in front of studio DAW monitors"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Two Core Pathways — visual, concise, easy to compare */}
      <section className="surface-grid-subtle border-b border-[#E4DCD0]">
        <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="max-w-xl">
              <p className="text-xs font-semibold text-[#8E632D] mb-2">Two Core Pathways</p>
              <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#1A1917]">
                Choose one track — or combine both
              </h2>
            </div>
            <button
              onClick={() => onNavigate('courses')}
              className="text-sm font-semibold text-[#8E632D] hover:text-[#765022] inline-flex items-center gap-1.5 self-start md:self-auto cursor-pointer whitespace-nowrap"
            >
              Full syllabus
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-7 items-stretch">
            {/* Production Card */}
            <article className="surface-paper-card border border-[#E4DCD0] rounded-2xl overflow-hidden flex flex-col card-tactile">
              <div className="aspect-[16/9] w-full overflow-hidden bg-[#141311] relative">
                <StudioImage
                  src={ACADEMY_IMAGES.afrohouseArt}
                  alt="Lukulu Recordings Afrohouse music production and FL Studio illustration"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="p-7 flex flex-col flex-1">
                <p className="text-xs text-[#7A7368] mb-1.5 tabular-nums">8 weeks · 10 lessons · 8 studio labs</p>
                <h3 className="font-display text-2xl font-semibold text-[#1A1917] mb-2">
                  FL Studio Music Production
                </h3>
                <p className="text-sm text-[#57524A] leading-relaxed mb-5">
                  Go from a blank project to a balanced, export-ready track using guided browser labs.
                </p>
                <ul className="space-y-2 text-sm text-[#1A1917] mb-7 flex-1">
                  {FL_HIGHLIGHTS.map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <span className="text-[#8E632D]" aria-hidden="true">—</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap items-center gap-5 pt-4 border-t border-[#ECE4D8]">
                  <button
                    onClick={() => onSelectTier('fl-studio-production')}
                    className="text-sm font-semibold text-[#8E632D] hover:text-[#765022] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    Apply · R6,500
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onNavigate('daw-demo')}
                    className="text-sm font-medium text-[#57524A] hover:text-[#1A1917] cursor-pointer"
                  >
                    Try Simulator
                  </button>
                </div>
              </div>
            </article>

            {/* Business Card — featuring new editorial graphic illustration */}
            <article className="surface-paper-card border border-[#E4DCD0] rounded-2xl overflow-hidden flex flex-col card-tactile">
              <div className="aspect-[16/9] w-full overflow-hidden bg-[#F3EDE2] relative">
                <StudioImage
                  src={ACADEMY_IMAGES.musicRightsArt}
                  alt="Editorial illustration of a vinyl record, cream sleeve, and bronze royalty segments"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-7 flex flex-col flex-1">
                <p className="text-xs text-[#7A7368] mb-1.5 tabular-nums">6 weeks · 7 lessons · 3 simulators</p>
                <h3 className="font-display text-2xl font-semibold text-[#1A1917] mb-2">
                  Music Business
                </h3>
                <p className="text-sm text-[#57524A] leading-relaxed mb-5">
                  Master ownership, royalties, and release rollouts so your music earns properly.
                </p>
                <ul className="space-y-2 text-sm text-[#1A1917] mb-7 flex-1">
                  {BUSINESS_HIGHLIGHTS.map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <span className="text-[#8E632D]" aria-hidden="true">—</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap items-center gap-5 pt-4 border-t border-[#ECE4D8]">
                  <button
                    onClick={() => onSelectTier('music-business')}
                    className="text-sm font-semibold text-[#8E632D] hover:text-[#765022] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    Apply · R5,500
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onNavigate('courses')}
                    className="text-sm font-medium text-[#57524A] hover:text-[#1A1917] cursor-pointer"
                  >
                    View Syllabus
                  </button>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 3. Studio Workflow — illustrated visual + 4 simple steps */}
      <section className="bg-[#FFFFFF] border-b border-[#E4DCD0]">
        <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-[#E4DCD0] bg-[#141311]">
              <StudioImage
                src={ACADEMY_IMAGES.afrohouseArt}
                alt="Lukulu Recordings studio illustration showing DAW arrangement, mixer, and creative workflow"
                className="w-full h-auto object-cover"
              />
            </div>
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold text-[#8E632D]">Browser Studio</p>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-[#1A1917]">
                Practice without buying extra software
              </h2>
              <p className="text-sm lg:text-base text-[#57524A] leading-relaxed">
                Open the Lukulu DAW Studio in any modern browser — complete with a step sequencer,
                Piano Roll, 3-band EQ Mixer, WAV export, and live lab checks.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  onClick={() => onNavigate('daw-demo')}
                  className="px-5 py-2.5 bg-[#1A1917] text-white text-sm font-semibold rounded-xl hover:bg-[#32302C] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Open Studio Demo
                </button>
                <button
                  onClick={() => onNavigate('how-it-works')}
                  className="px-5 py-2.5 border border-[#D4C8B8] text-[#1A1917] text-sm font-medium rounded-xl hover:border-[#8E632D] transition-colors cursor-pointer whitespace-nowrap"
                >
                  How It Works
                </button>
              </div>
              <p className="text-[11px] text-[#7A7368]">
                Inspired by FL Studio workflow. Independent educational tool.
              </p>
            </div>
          </div>

          <div className="hairline-fade" />

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((s) => (
              <div key={s.num} className="space-y-1.5">
                <p className="font-mono text-xs font-semibold text-[#8E632D] tabular-nums">{s.num}.</p>
                <h3 className="font-display text-base font-semibold text-[#1A1917]">{s.title}</h3>
                <p className="text-xs lg:text-sm text-[#57524A] leading-relaxed">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. What's Included — 4 clean pillars */}
      <section className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
        <div className="max-w-xl mb-10">
          <p className="text-xs font-semibold text-[#8E632D] mb-2">Included in Every Track</p>
          <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#1A1917]">
            Built for phone and laptop study
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="surface-paper-card border border-[#E4DCD0] rounded-2xl p-6 space-y-3 card-tactile"
              >
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#F5ECE0] to-[#EDE1CF] border border-[#E4DCD0] flex items-center justify-center">
                  <Icon className="w-4 h-4 text-[#8E632D]" />
                </div>
                <h3 className="font-display text-base font-semibold text-[#1A1917]">{item.title}</h3>
                <p className="text-xs lg:text-sm text-[#57524A] leading-relaxed">{item.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Pricing Tiers — textured warm band */}
      <section className="surface-warm-band surface-grain border-t border-[#E4DCD0]">
        <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
          <PricingTiersSection onSelectTier={onSelectTier} />
        </div>
      </section>
    </div>
  );
}
