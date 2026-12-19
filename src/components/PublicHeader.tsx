import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppRoute } from '../types/academy';

interface PublicHeaderProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

const NAV_LINKS: { label: string; route: AppRoute }[] = [
  { label: 'About', route: 'about' },
  { label: 'Courses', route: 'courses' },
  { label: 'How It Works', route: 'how-it-works' },
  { label: 'DAW Studio', route: 'daw-demo' },
  { label: 'Contact', route: 'contact' },
];

export function PublicHeader({ activeRoute, onNavigate }: PublicHeaderProps) {
  const { user, isInstructor } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (route: AppRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0B0B0C]/92 backdrop-blur-md border-b border-[#27272C]">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text wordmark */}
        <button
          onClick={() => go('home')}
          className="font-display text-lg font-semibold tracking-wide text-[#F4F4F5] hover:text-[#E2B362] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          LUKULU ACADEMY
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {NAV_LINKS.map((item) => {
            const active = activeRoute === item.route;
            return (
              <button
                key={item.route}
                onClick={() => go(item.route)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 pb-0.5 cursor-pointer border-b ${
                  active
                    ? 'text-[#F4F4F5] border-[#D4A14A]'
                    : 'text-[#A1A1AA] border-transparent hover:text-[#F4F4F5]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center shrink-0">
          {user ? (
            <button
              onClick={() => go(isInstructor ? 'admin' : 'portal')}
              className="px-4 py-2 text-sm font-semibold bg-[#D4A14A] text-[#0B0B0C] rounded-lg hover:bg-[#E2B362] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Portal
            </button>
          ) : (
            <button
              onClick={() => go('login')}
              className="px-4 py-2 text-sm font-semibold bg-[#D4A14A] text-[#0B0B0C] rounded-lg hover:bg-[#E2B362] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Student Login
            </button>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="md:hidden p-2 text-[#F4F4F5] hover:text-[#D4A14A] transition-colors cursor-pointer"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#121214] border-t border-[#27272C] px-6 py-4 space-y-1">
          {NAV_LINKS.map((item) => (
            <button
              key={item.route}
              onClick={() => go(item.route)}
              className={`block w-full text-left py-2.5 text-sm font-medium border-b border-[#27272C]/60 last:border-b-0 cursor-pointer ${
                activeRoute === item.route ? 'text-[#D4A14A]' : 'text-[#F4F4F5]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-3 flex flex-col gap-2">
            <button
              onClick={() => go(user ? (isInstructor ? 'admin' : 'portal') : 'login')}
              className="w-full py-2.5 text-sm font-semibold bg-[#D4A14A] text-[#0B0B0C] rounded-lg cursor-pointer"
            >
              {user ? 'Open Portal' : 'Student Login'}
            </button>
            {!user && (
              <button
                onClick={() => go('apply')}
                className="w-full py-2.5 text-sm font-medium border border-[#35353C] text-[#F4F4F5] rounded-lg cursor-pointer"
              >
                Apply for Admission
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
