import { useCallback, useEffect, useState } from 'react';
import { LukuluDawStudio } from './components/daw/LukuluDawStudio';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicFooter } from './components/PublicFooter';
import { PublicHeader } from './components/PublicHeader';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AdminDashboard } from './pages/AdminDashboard';
import { ApplyPage, LoginPage } from './pages/AuthPages';
import { HomePage } from './pages/HomePage';
import { AboutPage, ContactPage, CoursesPage, HowItWorksPage } from './pages/PublicInfoPages';
import { StudentPortal } from './pages/StudentPortal';
import type { AppRoute, PricingTier } from './types/academy';

function AcademyShell() {
  const { user, authReady } = useAuth();
  const [route, setRoute] = useState<AppRoute>('home');
  const [selectedApplyTier, setSelectedApplyTier] = useState<PricingTier['id']>('combined-programme');

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectTier = useCallback((tierId: PricingTier['id']) => {
    setSelectedApplyTier(tierId);
    setRoute('apply');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (authReady && !user && (route === 'portal' || route === 'admin')) {
      setRoute('login');
    }
  }, [authReady, user, route]);

  if (!authReady && (route === 'portal' || route === 'admin')) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] text-[#57524A] flex items-center justify-center text-sm">
        Loading Lukulu Academy...
      </div>
    );
  }

  if (route === 'daw-demo') {
    return (
      <LukuluDawStudio
        environment="demo"
        onExit={() => navigate('home')}
      />
    );
  }

  if (route === 'portal' && user) {
    return <StudentPortal onNavigate={navigate} />;
  }

  if (route === 'admin' && user) {
    return <AdminDashboard onNavigate={navigate} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1A1917]">
      <PublicHeader activeRoute={route} onNavigate={navigate} />
      <main className="flex-1">
        {route === 'home' && <HomePage onNavigate={navigate} onSelectTier={handleSelectTier} />}
        {route === 'about' && <AboutPage onNavigate={navigate} />}
        {route === 'courses' && <CoursesPage onNavigate={navigate} onSelectTier={handleSelectTier} />}
        {route === 'how-it-works' && <HowItWorksPage onNavigate={navigate} />}
        {route === 'contact' && <ContactPage />}
        {route === 'login' && <LoginPage onNavigate={navigate} />}
        {route === 'apply' && <ApplyPage onNavigate={navigate} initialCourseId={selectedApplyTier} />}
      </main>
      <PublicFooter onNavigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AcademyShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
