import { useEffect, useRef, useState } from 'react';
import { Bell, CalendarClock, ChevronRight, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MembershipStatusBadge } from '@/components/ui/MembershipStatusBadge';
import type { AlertsSummaryState } from '@/hooks/useAlertsSummary';
import { formatDatePE } from '@/utils/date';

export function NotificationsPopover({ alerts }: { alerts: AlertsSummaryState }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const urgentItems = [...alerts.expiringSoon, ...alerts.expired].slice(0, 6);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notificaciones internas"
        aria-expanded={open}
        className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface-secondary text-text-secondary hover:text-text-primary hover:border-border-strong transition-colors cursor-pointer"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {alerts.totalUrgentCount > 0 && (
          <span className="absolute -top-1 -right-1 inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-primary-red px-1 text-[10px] font-bold text-white nm-tabular">
            {alerts.totalUrgentCount > 99 ? '99+' : alerts.totalUrgentCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl nm-card z-50 overflow-hidden overscroll-contain">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-text-primary">Notificaciones</p>
              <p className="text-[11px] text-text-secondary">
                Vencimientos y próximos inicios en Lima
              </p>
            </div>
            {alerts.totalUrgentCount > 0 && (
              <span className="rounded-full bg-primary-red/15 border border-primary-red/35 px-2 py-0.5 text-[11px] font-semibold text-tone-red nm-tabular">
                {alerts.totalUrgentCount} urgentes
              </span>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-border/80">
            {urgentItems.length === 0 && alerts.upcomingStarts.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <CalendarClock className="mx-auto h-6 w-6 text-text-secondary mb-2" />
                <p className="text-xs font-medium text-text-primary">Sin alertas pendientes</p>
                <p className="text-[11px] text-text-secondary mt-1">
                  No hay membresías por vencer, vencidas o próximas a iniciar.
                </p>
              </div>
            ) : (
              <>
                {urgentItems.map((item) => (
                  <Link
                    key={item.membershipId}
                    to="/vencimientos"
                    onClick={() => setOpen(false)}
                    className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-surface-secondary/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-text-primary truncate">
                        {item.studentName}
                      </p>
                      <p className="text-[11px] text-text-secondary mt-0.5">
                        {item.disciplineName} · Vence {formatDatePE(item.endDate)}
                      </p>
                    </div>
                    <MembershipStatusBadge status={item.dynamicStatus} />
                  </Link>
                ))}

                {urgentItems.length === 0 &&
                  alerts.upcomingStarts.slice(0, 4).map((item) => (
                    <Link
                      key={item.membershipId}
                      to="/vencimientos"
                      onClick={() => setOpen(false)}
                      className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-surface-secondary/70 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-text-primary truncate">
                          {item.studentName}
                        </p>
                        <p className="text-[11px] text-text-secondary mt-0.5">
                          {item.disciplineName} · Inicia {formatDatePE(item.startDate)}
                        </p>
                      </div>
                      <MembershipStatusBadge status={item.dynamicStatus} />
                    </Link>
                  ))}
              </>
            )}
          </div>

          <Link
            to="/vencimientos"
            onClick={() => setOpen(false)}
            className="flex items-center justify-between border-t border-border bg-surface-secondary/40 px-4 py-2.5 text-xs font-semibold text-text-primary hover:bg-surface-secondary transition-colors"
          >
            <span className="flex items-center gap-2">
              <ShieldAlert className="h-3.5 w-3.5 text-primary-red" />
              Ir a Vencimientos
            </span>
            <ChevronRight className="h-4 w-4 text-text-secondary" />
          </Link>
        </div>
      )}
    </div>
  );
}
