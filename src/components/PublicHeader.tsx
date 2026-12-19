import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppRoute } from '../types/academy';
import { LukuluBrandMark } from './LukuluBrandMark';

interface PublicHeaderProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

const NAV_LINKS: { label: string; route: AppRoute }[] = [
  { label: 'Courses', route: 'courses' },
  { label: 'About', route: 'about' },
  { label: 'How It Works', route: 'how-it-works' },
  { label: 'Contact', route: 'contact' },
  { label: 'Student Login', route: 'login' },
];

export function PublicHeader({ activeRoute, onNavigate }: PublicHeaderProps) {
  const { user, isInstructor } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (route: AppRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E4DCD0]">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand lockup */}
        <button
          onClick={() => go('home')}
          className="group inline-flex items-center whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LukuluBrandMark
            size="sm"
            labelClassName="text-base lg:text-lg text-[#1A1917] group-hover:text-[#8E632D] transition-colors"
          />
        </button>

        {/* Zone 2: 5 concise single-line text links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {NAV_LINKS.map((item) => {
            const label =
              item.route === 'login' && user ? 'My Portal' : item.label;
            const target =
              item.route === 'login' && user
                ? isInstructor
                  ? 'admin'
                  : 'portal'
                : item.route;
            const active = activeRoute === target;
            return (
              <button
                key={item.route}
                onClick={() => go(target)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 pb-0.5 cursor-pointer border-b ${
                  active
                    ? 'text-[#1A1917] border-[#8E632D]'
                    : 'text-[#57524A] border-transparent hover:text-[#1A1917]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center shrink-0">
          <button
            onClick={() => go('apply')}
            className="px-4 py-2 text-sm font-semibold bg-[#8E632D] text-white rounded-lg hover:bg-[#765022] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Apply Now
          </button>
        </div>

        {/* Mobile menu trigger */}
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="md:hidden p-2 text-[#1A1917] hover:text-[#8E632D] transition-colors cursor-pointer"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-[#E4DCD0] px-6 py-4 space-y-1">
          <button
            onClick={() => go('home')}
            className={`block w-full text-left py-2.5 text-sm font-medium border-b border-[#E4DCD0]/70 cursor-pointer ${
              activeRoute === 'home' ? 'text-[#8E632D]' : 'text-[#1A1917]'
            }`}
          >
            Home
          </button>
          {NAV_LINKS.map((item) => {
            const label = item.route === 'login' && user ? 'My Portal' : item.label;
            const target = item.route === 'login' && user ? (isInstructor ? 'admin' : 'portal') : item.route;
            return (
              <button
                key={item.route}
                onClick={() => go(target)}
                className={`block w-full text-left py-2.5 text-sm font-medium border-b border-[#E4DCD0]/70 last:border-b-0 cursor-pointer ${
                  activeRoute === target ? 'text-[#8E632D]' : 'text-[#1A1917]'
                }`}
              >
                {label}
              </button>
            );
          })}
          <div className="pt-3">
            <button
              onClick={() => go('apply')}
              className="w-full py-2.5 text-sm font-semibold bg-[#8E632D] text-white rounded-lg cursor-pointer"
            >
              Apply Now
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
