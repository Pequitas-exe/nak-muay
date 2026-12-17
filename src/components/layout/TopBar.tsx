import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, Settings, User } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import type { AlertsSummaryState } from '@/hooks/useAlertsSummary';
import { formatDatePE, getTodayInLima } from '@/utils/date';
import { GlobalSearch } from './GlobalSearch';
import { getPageTitleByPath } from './navigation';
import { NotificationsPopover } from './NotificationsPopover';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

export function TopBar({ alerts }: { alerts: AlertsSummaryState }) {
  const { organization, profile, role, signOut } = useAuth();
  const location = useLocation();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const pageTitle = getPageTitleByPath(location.pathname);
  const todayLima = formatDatePE(getTodayInLima());

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-bg/85 backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Identidad móvil + título del módulo */}
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/" className="lg:hidden shrink-0" aria-label="Ir al inicio">
            <img
              src={organization?.logo_url || '/logo-nak-muay.jpg'}
              alt={organization?.name || 'NAK MUAY'}
              width={36}
              height={36}
              className="h-9 w-9 rounded-full object-cover border border-brand-blue-soft/60"
            />
          </Link>
          <div className="flex items-baseline gap-3 min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-[0.05em] text-text-primary truncate">
              {pageTitle}
            </h1>
            <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-0.5 font-mono text-[11px] text-text-secondary nm-tabular">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-success" />
              Lima, {todayLima}
            </span>
          </div>
        </div>

        {/* Controles globales */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <GlobalSearch />
          <ThemeToggle />
          <NotificationsPopover alerts={alerts} />

          {/* Perfil del administrador */}
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              aria-label="Perfil del administrador"
              aria-expanded={profileMenuOpen}
              className="flex h-9 items-center gap-2 rounded-xl border border-border bg-surface-secondary px-2.5 text-left hover:border-border-strong transition-colors cursor-pointer"
            >
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-blue/20 text-brand-blue-soft">
                <User className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <span className="hidden sm:block max-w-[130px] truncate text-xs font-medium text-text-primary">
                {profile?.full_name || 'Profesor'}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-text-secondary hidden sm:block" aria-hidden="true" />
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl nm-card z-50 overflow-hidden overscroll-contain">
                <div className="border-b border-border px-4 py-3">
                  <p className="text-xs font-semibold text-text-primary truncate">
                    {profile?.full_name || 'Administrador'}
                  </p>
                  <p className="text-[11px] text-text-secondary truncate">
                    {profile?.email}
                  </p>
                  <span className="mt-2 inline-block rounded-full border border-brand-blue/35 bg-brand-blue/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-tone-info">
                    {role ?? 'owner'}
                  </span>
                </div>

                <div className="p-1.5 space-y-1">
                  <Link
                    to="/configuracion"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-text-secondary hover:bg-surface-secondary hover:text-text-primary transition-colors"
                  >
                    <Settings className="h-4 w-4" aria-hidden="true" />
                    Configuración
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      void signOut();
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-tone-danger hover:bg-danger/10 transition-colors cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Cerrar sesión
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
