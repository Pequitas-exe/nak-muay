import { LogOut, Shield } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { SocialLinks } from '@/components/ui/SocialLinks';
import { useAuth } from '@/contexts/AuthContext';
import { NAV_ITEMS, type NavItem } from './navigation';

const DAILY_IDS = new Set(['dashboard', 'students', 'memberships', 'expirations', 'payments']);

function SidebarLink({
  item,
  urgentAlertsCount,
}: {
  item: NavItem;
  urgentAlertsCount: number;
}) {
  const Icon = item.icon;
  const showBadge = item.id === 'expirations' && urgentAlertsCount > 0;

  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      className={({ isActive }) =>
        `group relative flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 ${
          isActive
            ? 'bg-surface-secondary text-text-primary border border-border-strong'
            : 'text-text-secondary hover:text-text-primary hover:bg-surface-secondary/50 border border-transparent'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span
              aria-hidden="true"
              className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-primary-red"
            />
          )}
          <span className="flex items-center gap-3 min-w-0">
            <Icon
              aria-hidden="true"
              className={`h-4 w-4 shrink-0 transition-colors ${
                isActive
                  ? 'text-primary-red'
                  : 'text-text-secondary group-hover:text-brand-blue-soft'
              }`}
            />
            <span className="truncate">{item.label}</span>
          </span>
          {showBadge && (
            <span className="ml-2 inline-flex min-w-[20px] items-center justify-center rounded-full bg-primary-red px-1.5 py-0.5 text-[10px] font-bold text-white nm-tabular">
              {urgentAlertsCount > 99 ? '99+' : urgentAlertsCount}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
}

export function Sidebar({ urgentAlertsCount }: { urgentAlertsCount: number }) {
  const { organization, profile, role, signOut } = useAuth();

  const dailyItems = NAV_ITEMS.filter((item) => DAILY_IDS.has(item.id));
  const managementItems = NAV_ITEMS.filter((item) => !DAILY_IDS.has(item.id));

  return (
    <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-border bg-sidebar z-30">
      <div className="h-[2px] w-full nm-ring-accent shrink-0" />

      {/* Marca */}
      <div className="flex items-center gap-3.5 px-5 py-5 border-b border-border">
        <div className="relative shrink-0">
          <div className="rounded-full p-0.5 bg-gradient-to-b from-brand-blue to-primary-red">
            <img
              src={organization?.logo_url || '/logo-nak-muay.jpg'}
              alt={organization?.name || 'NAK MUAY'}
              width={44}
              height={44}
              className="h-11 w-11 rounded-full object-cover bg-bg"
            />
          </div>
          <span
            aria-hidden="true"
            className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-success border-2 border-sidebar"
          />
        </div>
        <div className="min-w-0">
          <p
            translate="no"
            className="font-display text-xl font-extrabold tracking-[0.06em] uppercase text-text-primary truncate leading-tight"
          >
            {organization?.name || 'NAK MUAY'}
          </p>
          <p className="text-[11px] font-medium text-brand-blue-soft">
            Perú · Combat Club
          </p>
        </div>
      </div>

      {/* Navegación agrupada */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Menú principal">
        <div className="space-y-1">
          <p className="px-3.5 pb-1 text-[11px] font-semibold text-text-secondary/80">
            Operación diaria
          </p>
          {dailyItems.map((item) => (
            <SidebarLink
              key={item.id}
              item={item}
              urgentAlertsCount={urgentAlertsCount}
            />
          ))}
        </div>

        <div className="space-y-1">
          <p className="px-3.5 pb-1 text-[11px] font-semibold text-text-secondary/80">
            Gestión
          </p>
          {managementItems.map((item) => (
            <SidebarLink
              key={item.id}
              item={item}
              urgentAlertsCount={urgentAlertsCount}
            />
          ))}
        </div>
      </nav>

      {/* Pie del sidebar */}
      <div className="border-t border-border p-4 space-y-3 bg-sidebar-footer">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-text-secondary">
            Redes oficiales
          </span>
          <SocialLinks
            instagramUrl={organization?.instagram_url}
            facebookUrl={organization?.facebook_url}
            compact
          />
        </div>

        <div className="rounded-xl border border-border bg-surface p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-blue/15 border border-brand-blue/35 text-brand-blue-soft">
              <Shield className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-text-primary truncate">
                {profile?.full_name || profile?.email || 'Administrador'}
              </p>
              <p className="text-[11px] font-mono text-text-secondary">
                {role ?? 'owner'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void signOut()}
            className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface-secondary px-3 py-1.5 text-xs font-medium text-text-secondary hover:border-primary-red/50 hover:text-text-primary transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 text-primary-red" aria-hidden="true" />
            Cerrar sesión
          </button>
        </div>
      </div>
    </aside>
  );
}
