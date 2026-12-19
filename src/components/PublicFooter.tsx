import type { AppRoute } from '../types/academy';

interface PublicFooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function PublicFooter({ onNavigate }: PublicFooterProps) {
  return (
    <footer className="border-t border-[#27272C] bg-[#0B0B0C]">
      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2">
          <p className="font-display text-base font-semibold tracking-wide text-[#F4F4F5] mb-2">
            LUKULU ACADEMY
          </p>
          <p className="text-sm text-[#A1A1AA] max-w-md leading-relaxed mb-3">
            Learn. Create. Produce. Master. Professional online music-production and music-business
            education operating under Lukulu Recordings.
          </p>
          <p className="text-xs text-[#71717A]">
            Remote learning · Structured theory · Practical DAW labs
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold text-[#F4F4F5] mb-3">Academy</p>
          <ul className="space-y-2 text-sm text-[#A1A1AA]">
            <li>
              <button onClick={() => onNavigate('about')} className="hover:text-[#F4F4F5] transition-colors cursor-pointer">
                About
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('courses')} className="hover:text-[#F4F4F5] transition-colors cursor-pointer">
                Courses
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('how-it-works')} className="hover:text-[#F4F4F5] transition-colors cursor-pointer">
                How Learning Works
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('daw-demo')} className="hover:text-[#F4F4F5] transition-colors cursor-pointer">
                Lukulu DAW Studio Demo
              </button>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold text-[#F4F4F5] mb-3">Admissions</p>
          <ul className="space-y-2 text-sm text-[#A1A1AA]">
            <li>
              <button onClick={() => onNavigate('apply')} className="hover:text-[#F4F4F5] transition-colors cursor-pointer">
                Apply for Enrolment
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('login')} className="hover:text-[#F4F4F5] transition-colors cursor-pointer">
                Student Login
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('contact')} className="hover:text-[#F4F4F5] transition-colors cursor-pointer">
                Contact Office
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#27272C]/70">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#71717A]">
          <span>© {new Date().getFullYear()} Lukulu Academy · A Lukulu Recordings Institution</span>
          <span>No pricing is published online — admissions are reviewed individually.</span>
        </div>
      </div>
    </footer>
  );
}
