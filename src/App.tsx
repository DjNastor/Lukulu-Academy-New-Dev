import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicFooter } from './components/PublicFooter';
import { PublicHeader } from './components/PublicHeader';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ApplyPage, LoginPage } from './pages/AuthPages';
import { HomePage } from './pages/HomePage';
import { AboutPage, ContactPage, CoursesPage, HowItWorksPage } from './pages/PublicInfoPages';
import type { AppRoute, PricingTier } from './types/academy';

const LukuluDawStudio = lazy(() =>
  import('./components/daw/LukuluDawStudio').then((m) => ({ default: m.LukuluDawStudio }))
);
const StudentPortal = lazy(() =>
  import('./pages/StudentPortal').then((m) => ({ default: m.StudentPortal }))
);
const AdminDashboard = lazy(() =>
  import('./pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);

const VALID_ROUTES: AppRoute[] = [
  'home',
  'about',
  'courses',
  'how-it-works',
  'contact',
  'login',
  'apply',
  'daw-demo',
  'portal',
  'admin',
];

function routeFromHash(): AppRoute {
  if (typeof window === 'undefined') return 'home';
  const raw = window.location.hash.replace(/^#\/?/, '').trim() as AppRoute;
  return VALID_ROUTES.includes(raw) ? raw : 'home';
}

function WorkspaceLoadingFallback() {
  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#57524A] flex items-center justify-center text-sm">
      Loading Lukulu Academy...
    </div>
  );
}

function AcademyShell() {
  const { user, authReady } = useAuth();
  const [route, setRoute] = useState<AppRoute>(() => routeFromHash());
  const [selectedApplyTier, setSelectedApplyTier] = useState<PricingTier['id']>('combined-programme');

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    if (typeof window !== 'undefined') {
      const targetHash = `#${next}`;
      if (window.location.hash !== targetHash) {
        window.history.pushState(null, '', targetHash);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectTier = useCallback(
    (tierId: PricingTier['id']) => {
      setSelectedApplyTier(tierId);
      navigate('apply');
    },
    [navigate]
  );

  useEffect(() => {
    const onHashChange = () => {
      setRoute(routeFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (authReady && !user && (route === 'portal' || route === 'admin')) {
      navigate('login');
    }
  }, [authReady, user, route, navigate]);

  if (!authReady && (route === 'portal' || route === 'admin')) {
    return <WorkspaceLoadingFallback />;
  }

  if (route === 'daw-demo') {
    return (
      <Suspense fallback={<WorkspaceLoadingFallback />}>
        <LukuluDawStudio
          environment="demo"
          onExit={() => navigate('home')}
        />
      </Suspense>
    );
  }

  if (route === 'portal' && user) {
    return (
      <Suspense fallback={<WorkspaceLoadingFallback />}>
        <StudentPortal onNavigate={navigate} />
      </Suspense>
    );
  }

  if (route === 'admin' && user) {
    return (
      <Suspense fallback={<WorkspaceLoadingFallback />}>
        <AdminDashboard onNavigate={navigate} />
      </Suspense>
    );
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
