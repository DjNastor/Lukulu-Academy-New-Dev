import type { AppRoute } from '../types/academy';
import { LukuluBrandMark } from './LukuluBrandMark';

interface PublicFooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function PublicFooter({ onNavigate }: PublicFooterProps) {
  return (
    <footer className="border-t border-[#E4DCD0] surface-warm-band">
      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="mb-3 inline-flex items-center cursor-pointer"
          >
            <LukuluBrandMark size="md" labelClassName="text-base text-[#1A1917]" />
          </button>
          <p className="text-sm text-[#57524A] max-w-md leading-relaxed mb-3">
            Practical, flexible music education by Lukulu Recordings — teaching FL Studio music
            production and the music business behind building a sustainable career.
          </p>
          <p className="text-xs text-[#7A7368]">
            A Lukulu Recordings education division · Remote &amp; self-paced
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold text-[#1A1917] mb-3">Academy</p>
          <ul className="space-y-2 text-sm text-[#57524A]">
            <li>
              <button onClick={() => onNavigate('home')} className="hover:text-[#1A1917] transition-colors cursor-pointer">
                Home
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('courses')} className="hover:text-[#1A1917] transition-colors cursor-pointer">
                Courses
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('about')} className="hover:text-[#1A1917] transition-colors cursor-pointer">
                About
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('how-it-works')} className="hover:text-[#1A1917] transition-colors cursor-pointer">
                How It Works
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('daw-demo')} className="hover:text-[#1A1917] transition-colors cursor-pointer">
                Lukulu DAW Simulator
              </button>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold text-[#1A1917] mb-3">Admissions</p>
          <ul className="space-y-2 text-sm text-[#57524A]">
            <li>
              <button onClick={() => onNavigate('apply')} className="hover:text-[#1A1917] transition-colors cursor-pointer">
                Apply Now
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('login')} className="hover:text-[#1A1917] transition-colors cursor-pointer">
                Student Login
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('contact')} className="hover:text-[#1A1917] transition-colors cursor-pointer">
                Contact
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#E4DCD0]">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#7A7368]">
          <span>© {new Date().getFullYear()} Lukulu Academy · Lukulu Recordings</span>
          <span>Browser DAW simulator inspired by FL Studio workflow; not official FL Studio software.</span>
        </div>
      </div>
    </footer>
  );
}
