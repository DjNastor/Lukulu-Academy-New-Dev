import { ArrowRight } from 'lucide-react';
import { StudioImage } from '../components/StudioImage';
import { ACADEMY_IMAGES, FLAGSHIP_PROGRAMME } from '../data/curriculum';
import type { AppRoute } from '../types/academy';

interface HomePageProps {
  onNavigate: (route: AppRoute) => void;
}

const FL_TOPICS = [
  'FL Studio interface and navigation',
  'Rhythm and drum programming',
  'Piano Roll and MIDI composition',
  'Melodies, chords and basslines',
  'Arrangement and song structure',
  'Afro House and modern production styles',
  'Sampling and sound selection',
  'Mixing fundamentals, effects and automation',
  'Exporting finished music',
];

const BUSINESS_TOPICS = [
  'Understanding the music industry',
  'Artist and producer development',
  'Music copyright and ownership',
  'Publishing and royalties',
  'Music distribution and streaming platforms',
  'Record labels and contracts',
  'Music marketing and promotion',
  'Music business administration',
  'Building a sustainable music career',
];

export function HomePage({ onNavigate }: HomePageProps) {
  return (
    <div className="bg-[#FAF7F2] text-[#1A1917]">
      {/* Opening Section — Straight to the Point */}
      <section className="max-w-7xl mx-auto px-6 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch border-b border-[#E4DCD0]">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-xs font-semibold tracking-wide text-[#8E632D] mb-4">
            Lukulu Recordings · Lukulu Academy
          </p>
          <h1 className="font-display font-semibold tracking-tight text-[#1A1917] leading-[1.09] mb-5 text-[clamp(2.15rem,4vw,3.35rem)]">
            Learn Music Production. Understand the Music Business. Build Your Future in Music.
          </h1>
          <p className="text-base lg:text-lg text-[#57524A] leading-relaxed mb-8 max-w-2xl">
            Lukulu Academy provides practical, flexible music education for aspiring producers and
            music entrepreneurs. Learn FL Studio music production and understand the business behind
            building a successful music career.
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

      {/* Two Core Offerings Immediately Below */}
      <section className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-semibold text-[#8E632D] mb-2">Two Core Disciplines</p>
          <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#1A1917]">
            What you learn at Lukulu Academy
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {/* Course 1: FL Studio Music Production */}
          <article className="bg-white border border-[#E4DCD0] rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[16/10] w-full overflow-hidden bg-[#F3EDE2]">
              <StudioImage
                src={ACADEMY_IMAGES.flProduction}
                alt="Music production workstation with drum pads, headphones, and audio interface"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-8 flex flex-col flex-1">
              <p className="text-xs text-[#7A7368] mb-2">Course 1 · Practical Production</p>
              <h3 className="font-display text-2xl font-semibold text-[#1A1917] mb-3">
                FL Studio Music Production
              </h3>
              <p className="text-sm text-[#57524A] leading-relaxed mb-5">
                Learn practical music production using FL Studio workflow concepts, hands-on rhythm
                and melody exercises, and guided arrangement inside the Lukulu DAW Simulator.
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
              </div>
            </div>
          </article>

          {/* Course 2: Music Business */}
          <article className="bg-white border border-[#E4DCD0] rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[16/10] w-full overflow-hidden bg-[#F3EDE2]">
              <StudioImage
                src={ACADEMY_IMAGES.musicBusiness}
                alt="Vinyl record, brass pen, and publishing dossier on dark slate desk representing music business"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-8 flex flex-col flex-1">
              <p className="text-xs text-[#7A7368] mb-2">Course 2 · Industry &amp; Career</p>
              <h3 className="font-display text-2xl font-semibold text-[#1A1917] mb-3">
                Music Business
              </h3>
              <p className="text-sm text-[#57524A] leading-relaxed mb-5">
                Understand how the music industry operates and manage your music career, rights,
                publishing, distribution, contracts, and releases professionally.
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
                  onClick={() => onNavigate('apply')}
                  className="text-sm font-medium text-[#57524A] hover:text-[#1A1917] cursor-pointer pt-3"
                >
                  Apply Now
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* Flagship Combined Programme */}
      <section className="bg-[#F3EDE2] border-y border-[#E4DCD0]">
        <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
          <div className="bg-white border border-[#E4DCD0] rounded-xl p-8 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8">
              <p className="text-xs font-semibold text-[#8E632D] mb-2">Flagship Combined Programme</p>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-[#1A1917] mb-3">
                {FLAGSHIP_PROGRAMME.title}
              </h2>
              <p className="text-sm lg:text-base text-[#57524A] leading-relaxed mb-6 max-w-2xl">
                {FLAGSHIP_PROGRAMME.summary}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-5 border-t border-[#E4DCD0]">
                <div>
                  <p className="text-xs text-[#7A7368] mb-1">Duration</p>
                  <p className="font-display text-lg font-semibold text-[#1A1917]">{FLAGSHIP_PROGRAMME.duration}</p>
                </div>
                <div>
                  <p className="text-xs text-[#7A7368] mb-1">Course Price</p>
                  <p className="font-mono text-lg font-semibold text-[#1A1917] tabular-nums">{FLAGSHIP_PROGRAMME.price}</p>
                </div>
                <div>
                  <p className="text-xs text-[#7A7368] mb-1">Learning Format</p>
                  <p className="font-display text-lg font-semibold text-[#1A1917]">{FLAGSHIP_PROGRAMME.format}</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col gap-3 lg:items-end">
              <button
                onClick={() => onNavigate('apply')}
                className="w-full lg:w-auto px-7 py-3 bg-[#8E632D] text-white text-sm font-semibold rounded-lg hover:bg-[#765022] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                Apply Now
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onNavigate('login')}
                className="w-full lg:w-auto px-7 py-3 bg-[#FAF7F2] border border-[#CFC4B4] text-[#1A1917] text-sm font-medium rounded-lg hover:border-[#8E632D] transition-colors whitespace-nowrap cursor-pointer"
              >
                Student Login
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive DAW Simulator Callout */}
      <section className="max-w-7xl mx-auto px-6 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-2 gap-10 items-stretch">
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
            The Lukulu DAW Simulator gives you a working Channel Rack, 16/32-step Sequencer, Piano
            Roll, 8-bar Playlist, 3-band EQ Mixer, custom sample loader, WAV export, and a guided
            Educational Mode including the M02 Afro House beat exercise.
          </p>
          <p className="text-xs text-[#7A7368] mb-6">
            Inspired by FL Studio workflow concepts. Independent browser learning tool—not official FL Studio software.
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
    </div>
  );
}
