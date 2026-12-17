import { useState } from 'react';
import { LogOut, MoreHorizontal, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { SocialLinks } from '@/components/ui/SocialLinks';
import { useAuth } from '@/contexts/AuthContext';
import { MOBILE_PRIMARY_NAV_IDS, NAV_ITEMS } from './navigation';

export function MobileBottomNav({ urgentAlertsCount }: { urgentAlertsCount: number }) {
  const { organization, signOut } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const primaryItems = NAV_ITEMS.filter((item) =>
    (MOBILE_PRIMARY_NAV_IDS as readonly string[]).includes(item.id),
  );
  const secondaryItems = NAV_ITEMS.filter(
    (item) => !(MOBILE_PRIMARY_NAV_IDS as readonly string[]).includes(item.id),
  );

  return (
    <>
      <nav
        aria-label="Navegación móvil"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-border bg-sidebar/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-16">
          {primaryItems.map((item) => {
            const Icon = item.icon;
            const showBadge = item.id === 'expirations' && urgentAlertsCount > 0;

            return (
              <NavLink
                key={item.id}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) =>
                  `relative flex flex-col items-center justify-center gap-1 min-h-[48px] text-[10px] font-semibold transition-colors ${
                    isActive ? 'text-text-primary' : 'text-text-secondary hover:text-text-primary'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute top-0 inset-x-4 h-[2px] rounded-b-full bg-primary-red"
                      />
                    )}
                    <div className="relative">
                      <Icon
                        aria-hidden="true"
                        className={`h-5 w-5 ${isActive ? 'text-primary-red' : ''}`}
                      />
                      {showBadge && (
                        <span className="absolute -top-1.5 -right-2 inline-flex min-w-[16px] h-4 items-center justify-center rounded-full bg-primary-red px-1 text-[9px] font-bold text-white nm-tabular">
                          {urgentAlertsCount > 99 ? '99+' : urgentAlertsCount}
                        </span>
                      )}
                    </div>
                    <span>{item.shortLabel}</span>
                  </>
                )}
              </NavLink>
            );
          })}

          <button
            type="button"
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-expanded={drawerOpen}
            className={`flex flex-col items-center justify-center gap-1 min-h-[48px] text-[10px] font-semibold transition-colors cursor-pointer ${
              drawerOpen ? 'text-brand-blue-soft' : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
            <span>Más</span>
          </button>
        </div>
      </nav>

      {/* Cajón inferior */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div
            className="absolute inset-0 bg-backdrop backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="absolute bottom-0 inset-x-0 rounded-t-3xl border-t border-border bg-surface px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl overscroll-contain">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-border" />

            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <img
                  src={organization?.logo_url || '/logo-nak-muay.jpg'}
                  alt={organization?.name || 'NAK MUAY'}
                  width={32}
                  height={32}
                  className="h-8 w-8 rounded-full object-cover border border-brand-blue-soft/60"
                />
                <span className="font-display text-lg font-bold uppercase tracking-wider text-text-primary">
                  Más módulos
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Cerrar menú"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface-secondary text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 mb-5">
              {secondaryItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.id}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      `flex flex-col items-center justify-center gap-2 rounded-2xl border p-3.5 text-xs font-medium transition-colors ${
                        isActive
                          ? 'border-brand-blue/45 bg-brand-blue/15 text-text-primary'
                          : 'border-border bg-surface-secondary text-text-secondary hover:text-text-primary'
                      }`
                    }
                  >
                    <Icon className="h-5 w-5 text-brand-blue-soft" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-border pt-4">
              <SocialLinks
                instagramUrl={organization?.instagram_url}
                facebookUrl={organization?.facebook_url}
              />
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  void signOut();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2 text-xs font-semibold text-tone-danger cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Salir
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
