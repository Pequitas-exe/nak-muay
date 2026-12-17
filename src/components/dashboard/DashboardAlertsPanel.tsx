import { useState } from 'react';
import { AlertTriangle, ArrowRight, CalendarClock, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { MembershipStatusBadge } from '@/components/ui/MembershipStatusBadge';
import { formatDatePE } from '@/utils/date';
import type { DashboardAlertItem } from '@/utils/dashboardMetrics';

type AlertTab = 'expiring' | 'expired' | 'upcoming';

export function DashboardAlertsPanel({
  expiringSoon,
  expired,
  upcomingStarts,
}: {
  expiringSoon: DashboardAlertItem[];
  expired: DashboardAlertItem[];
  upcomingStarts: DashboardAlertItem[];
}) {
  const [tab, setTab] = useState<AlertTab>('expiring');

  const tabs: Array<{
    id: AlertTab;
    label: string;
    count: number;
    items: DashboardAlertItem[];
  }> = [
    { id: 'expiring', label: 'Por vencer / Hoy', count: expiringSoon.length, items: expiringSoon },
    { id: 'expired', label: 'Vencidas', count: expired.length, items: expired },
    { id: 'upcoming', label: 'Próximos inicios', count: upcomingStarts.length, items: upcomingStarts },
  ];

  const activeTab = tabs.find((t) => t.id === tab) ?? tabs[0];

  return (
    <Card className="h-full">
      <CardHeader>
        <div>
          <CardTitle>Alertas de Membresías</CardTitle>
          <CardDescription>
            Control de vencimientos y fechas futuras programadas
          </CardDescription>
        </div>
        <Link
          to="/vencimientos"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-blue-soft hover:text-text-primary transition-colors"
        >
          Ver Vencimientos
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const selected = t.id === tab;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  selected
                    ? 'border-primary-red/45 bg-primary-red/15 text-text-primary'
                    : 'border-border bg-surface-secondary text-text-secondary hover:text-text-primary'
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] nm-tabular ${
                    selected ? 'bg-primary-red text-white' : 'bg-bg text-text-secondary'
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        {activeTab.items.length === 0 ? (
          <EmptyState
            icon={tab === 'upcoming' ? CalendarClock : AlertTriangle}
            title={`Sin registros en “${activeTab.label}”`}
            description="Todo está al día en esta categoría según la fecha actual de Lima."
          />
        ) : (
          <div className="divide-y divide-border rounded-xl border border-border bg-bg/40">
            {activeTab.items.slice(0, 6).map((item) => (
              <Link
                key={item.membershipId}
                to={`/alumnos/${item.studentId}`}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-surface-secondary/60 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: item.disciplineColor }}
                    />
                    <p className="text-sm font-semibold text-text-primary truncate">
                      {item.studentName}
                    </p>
                    <span className="font-mono text-[11px] text-text-secondary shrink-0">
                      {item.studentCode}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-text-secondary nm-tabular">
                    {item.disciplineName} —{' '}
                    {tab === 'upcoming'
                      ? `Inicia ${formatDatePE(item.startDate)}`
                      : `Vence ${formatDatePE(item.endDate)}`}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-text-secondary nm-tabular">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {item.dynamicStatus === 'expires_today' && 'Hoy'}
                    {item.dynamicStatus === 'expiring_soon' && `En ${item.daysRemaining}d`}
                    {item.dynamicStatus === 'expired' && `-${item.daysOverdue}d`}
                    {item.dynamicStatus === 'pending' && formatDatePE(item.startDate)}
                  </span>
                  <MembershipStatusBadge status={item.dynamicStatus} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
