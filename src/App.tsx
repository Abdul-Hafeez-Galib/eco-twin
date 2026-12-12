import { lazy, Suspense, useEffect } from 'react';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useRoute } from './lib/route';
import { flushQueue, refresh } from './lib/data';

// Each tab loads its own code only when opened, so the first screen appears fast on weak signal.
const FarmPage = lazy(() => import('./features/farm/FarmPage'));
const ReportPage = lazy(() => import('./features/reports/ReportPage'));
const CleanupsPage = lazy(() => import('./features/cleanups/CleanupsPage'));
const GuidePage = lazy(() => import('./features/guide/GuidePage'));
const AdminPage = lazy(() => import('./features/admin/AdminPage')); // #/admin, for moderators; not in the menu

function Loading() {
  return (
    <div className="grid min-h-[50vh] place-items-center" aria-busy="true">
      <div className="size-8 animate-spin rounded-full border-[3px] border-brand-soft border-t-brand" />
    </div>
  );
}

export function App() {
  const { tab } = useRoute();

  useEffect(() => {
    void flushQueue().then(refresh);
  }, []);

  // A new tab opens at the top, not at the scroll position of the previous one.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  return (
    <AppShell>
      <ErrorBoundary resetKey={tab}>
        <Suspense fallback={<Loading />}>
          {tab === 'farm' && <FarmPage />}
          {tab === 'report' && <ReportPage />}
          {tab === 'cleanups' && <CleanupsPage />}
          {tab === 'guide' && <GuidePage />}
          {tab === 'admin' && <AdminPage />}
        </Suspense>
      </ErrorBoundary>
    </AppShell>
  );
}
