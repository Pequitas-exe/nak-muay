import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useAlertsSummary } from '@/hooks/useAlertsSummary';
import { MobileBottomNav } from './MobileBottomNav';
import { OfflineBanner } from './OfflineBanner';
import { PwaInstallBanner } from './PwaInstallBanner';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export function AppLayout() {
  const alerts = useAlertsSummary();
  const location = useLocation();

  return (
    <div className="min-h-screen bg-bg text-text-primary overflow-x-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-primary-red focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Saltar al contenido principal
      </a>

      <Sidebar urgentAlertsCount={alerts.totalUrgentCount} />

      <div className="lg:pl-64 flex min-h-screen flex-col">
        <TopBar alerts={alerts} />

        <main
          id="main-content"
          className="flex-1 px-4 py-6 sm:px-6 lg:px-8 pb-24 lg:pb-10"
        >
          <div className="mx-auto max-w-7xl">
            <OfflineBanner className="mb-5" />
            <PwaInstallBanner />
            <ErrorBoundary resetKey={location.pathname}>
              <Suspense fallback={<LoadingSpinner label="Cargando módulo…" />}>
                <Outlet />
              </Suspense>
            </ErrorBoundary>
          </div>
        </main>
      </div>

      <MobileBottomNav urgentAlertsCount={alerts.totalUrgentCount} />
    </div>
  );
}
