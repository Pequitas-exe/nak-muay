import { Cake, IdCard, MessageCircle, RefreshCw, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardAlertsPanel } from '@/components/dashboard/DashboardAlertsPanel';
import { DisciplineDistributionChart } from '@/components/dashboard/DisciplineDistributionChart';
import { MonthlyRevenueChart } from '@/components/dashboard/MonthlyRevenueChart';
import { Button } from '@/components/ui/Button';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useAuth } from '@/contexts/AuthContext';
import { useDashboardData } from '@/hooks/useDashboardData';
import { formatDatePE } from '@/utils/date';

export function DashboardPage() {
  const { organization, profile } = useAuth();
  const { metrics, todayBirthdays, todayLima, loading, error, refresh } =
    useDashboardData();

  const currencySymbol = organization?.currency_symbol ?? 'S/';
  const firstName = profile?.full_name?.trim().split(' ')[0] || 'Profesor';

  return (
    <div className="space-y-6">
      {/* Cabecera simple de operaciones */}
      <section className="relative overflow-hidden rounded-2xl nm-card p-5 sm:p-6">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] nm-ring-accent" />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-[0.04em] text-text-primary text-balance">
              Bienvenido, {firstName}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-text-secondary">
              Estado general de {organization?.name ?? 'NAK MUAY'} al{' '}
              <span className="font-mono text-text-primary nm-tabular">
                {formatDatePE(todayLima)}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/membresias"
              className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl bg-primary-red px-3.5 py-2 text-xs font-semibold text-white border border-red-400/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:bg-primary-red-hover transition-colors"
            >
              <IdCard className="h-3.5 w-3.5" aria-hidden="true" />
              Nueva membresía
            </Link>
            <Link
              to="/alumnos"
              className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl border border-border bg-surface-secondary px-3.5 py-2 text-xs font-semibold text-text-primary hover:border-border-strong transition-colors"
            >
              <UserPlus className="h-3.5 w-3.5 text-brand-blue-soft" aria-hidden="true" />
              Alumnos
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void refresh()}
              disabled={loading}
              aria-label="Actualizar estadísticas"
            >
              <RefreshCw
                aria-hidden="true"
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              />
              Actualizar
            </Button>
          </div>
        </div>
      </section>

      {todayBirthdays.length > 0 && (
        <section
          aria-label="Cumpleaños de hoy"
          className="rounded-2xl border border-brand-blue/35 bg-brand-blue/10 p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-blue text-white">
                <Cake className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-text-primary">
                  {todayBirthdays.length === 1
                    ? 'Hoy hay 1 cumpleaños en la academia'
                    : `Hoy hay ${todayBirthdays.length} cumpleaños en la academia`}
                </h3>
                <p className="text-xs text-text-secondary">
                  Saluda a tus alumnos activos por WhatsApp en un clic.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {todayBirthdays.map((b) => (
              <div
                key={b.studentId}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <Link
                    to={`/alumnos/${b.studentId}`}
                    className="text-xs font-semibold text-text-primary hover:text-primary-red truncate block"
                  >
                    {b.fullName}
                  </Link>
                  <p className="text-[11px] text-text-secondary nm-tabular">
                    {b.studentCode}
                    {b.turningAge !== null ? ` · Cumple ${b.turningAge} años` : ''}
                  </p>
                </div>
                {b.whatsappUrl && (
                  <a
                    href={b.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-success/35 bg-success/15 px-2.5 py-1.5 text-[11px] font-semibold text-tone-success hover:bg-success/25 transition-colors"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Saludar
                  </a>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {error && (
        <ErrorAlert message={error} onRetry={() => void refresh()} />
      )}

      {loading && !metrics ? (
        <LoadingSpinner label="Cargando estadísticas desde Supabase…" />
      ) : metrics ? (
        <>
          {/* Ingresos Mensuales + Alumnos por Disciplina */}
          <section className="grid gap-6 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <MonthlyRevenueChart
                data={metrics.monthlyRevenueSeries}
                currencySymbol={currencySymbol}
              />
            </div>
            <div className="lg:col-span-2">
              <DisciplineDistributionChart data={metrics.studentsByDiscipline} />
            </div>
          </section>

          {/* Alertas de Membresías */}
          <section>
            <DashboardAlertsPanel
              expiringSoon={metrics.alerts.expiringSoon}
              expired={metrics.alerts.expired}
              upcomingStarts={metrics.alerts.upcomingStarts}
            />
          </section>
        </>
      ) : null}
    </div>
  );
}
