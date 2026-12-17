import {
  AlertOctagon,
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  CreditCard,
  IdCard,
  RefreshCw,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardAlertsPanel } from '@/components/dashboard/DashboardAlertsPanel';
import { DisciplineDistributionChart } from '@/components/dashboard/DisciplineDistributionChart';
import { EnrollmentTrendChart } from '@/components/dashboard/EnrollmentTrendChart';
import { MonthlyRevenueChart } from '@/components/dashboard/MonthlyRevenueChart';
import { RecentActivityPanels } from '@/components/dashboard/RecentActivityPanels';
import { Button } from '@/components/ui/Button';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { StatCard } from '@/components/ui/StatCard';
import { useAuth } from '@/contexts/AuthContext';
import { useDashboardData } from '@/hooks/useDashboardData';
import { formatCurrency } from '@/utils/currency';
import { formatDatePE } from '@/utils/date';

export function DashboardPage() {
  const { organization, profile } = useAuth();
  const { metrics, todayLima, loading, error, refresh } = useDashboardData();

  const currencySymbol = organization?.currency_symbol ?? 'S/';
  const firstName = profile?.full_name?.trim().split(' ')[0] || 'Profesor';

  return (
    <div className="space-y-6">
      {/* Toolbar limpia de operaciones */}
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
              to="/pagos"
              className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl bg-primary-red px-3.5 py-2 text-xs font-semibold text-white border border-red-400/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:bg-primary-red-hover transition-colors"
            >
              <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
              Registrar pago
            </Link>
            <Link
              to="/alumnos"
              className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl border border-border bg-surface-secondary px-3.5 py-2 text-xs font-semibold text-text-primary hover:border-border-strong transition-colors"
            >
              <UserPlus className="h-3.5 w-3.5 text-brand-blue-soft" aria-hidden="true" />
              Alumnos
            </Link>
            <Link
              to="/membresias"
              className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl border border-border bg-surface-secondary px-3.5 py-2 text-xs font-semibold text-text-primary hover:border-border-strong transition-colors"
            >
              <IdCard className="h-3.5 w-3.5 text-brand-blue-soft" aria-hidden="true" />
              Membresías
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

      {error && (
        <ErrorAlert message={error} onRetry={() => void refresh()} />
      )}

      {loading && !metrics ? (
        <LoadingSpinner label="Cargando estadísticas desde Supabase…" />
      ) : metrics ? (
        <>
          {/* Grilla KPI Bento 4 columnas */}
          <section
            aria-label="Indicadores principales"
            className="grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4"
          >
            <StatCard
              title="Ingresos del mes"
              value={formatCurrency(metrics.kpis.monthlyRevenue, currencySymbol)}
              subtitle="Cobros confirmados este mes"
              icon={Wallet}
              accent="red"
              to="/pagos"
              featured
            />

            <Link
              to="/alumnos"
              className="group relative overflow-hidden rounded-2xl p-5 nm-card transition-colors duration-150 hover:border-brand-blue-soft/45 focus:outline-none"
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-brand-blue" />
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-medium text-text-secondary">
                      Total alumnos
                    </p>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="h-3.5 w-3.5 text-text-secondary/50 opacity-0 group-hover:opacity-100 group-hover:text-text-primary transition-opacity"
                    />
                  </div>
                  <p className="mt-2 font-display text-[32px] leading-none font-extrabold text-text-primary nm-tabular">
                    {metrics.kpis.totalStudents}
                  </p>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-blue/35 bg-brand-blue/15 text-tone-info">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </div>
              </div>
              <div className="mt-3 flex items-center gap-3 text-xs nm-tabular">
                <span className="inline-flex items-center gap-1.5 text-tone-success font-semibold">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-success" />
                  {metrics.kpis.activeStudents} activos
                </span>
                <span className="text-border">•</span>
                <span className="text-text-secondary">
                  {metrics.kpis.inactiveStudents} inactivos
                </span>
              </div>
            </Link>

            <StatCard
              title="Por vencer / hoy"
              value={metrics.kpis.expiringSoonCount}
              subtitle={
                metrics.kpis.expiresTodayCount > 0
                  ? `${metrics.kpis.expiresTodayCount} vencen hoy`
                  : 'Próximos 7 días'
              }
              icon={AlertTriangle}
              accent="warning"
              to="/vencimientos"
            />

            <Link
              to="/vencimientos"
              className="group relative overflow-hidden rounded-2xl p-5 nm-card transition-colors duration-150 hover:border-brand-blue-soft/45 focus:outline-none"
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-danger" />
              <div className="grid grid-cols-2 gap-3 h-full">
                <div className="flex flex-col justify-between pr-2 border-r border-border">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-text-secondary">
                    <AlertOctagon className="h-3.5 w-3.5 text-tone-danger shrink-0" aria-hidden="true" />
                    <span className="truncate">Vencidas</span>
                  </div>
                  <p className="mt-2 font-display text-[30px] leading-none font-extrabold text-tone-danger nm-tabular">
                    {metrics.kpis.expiredCount}
                  </p>
                  <p className="mt-1 text-[11px] text-text-secondary truncate">
                    Sin renovar
                  </p>
                </div>

                <div className="flex flex-col justify-between pl-1">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-text-secondary">
                    <CalendarClock className="h-3.5 w-3.5 text-brand-blue-soft shrink-0" aria-hidden="true" />
                    <span className="truncate">Inician</span>
                  </div>
                  <p className="mt-2 font-display text-[30px] leading-none font-extrabold text-text-primary nm-tabular">
                    {metrics.kpis.pendingCount}
                  </p>
                  <p className="mt-1 text-[11px] text-text-secondary truncate">
                    Fecha futura
                  </p>
                </div>
              </div>
            </Link>
          </section>

          {/* Gráficos */}
          <section className="grid gap-6 lg:grid-cols-2">
            <MonthlyRevenueChart
              data={metrics.monthlyRevenueSeries}
              currencySymbol={currencySymbol}
            />
            <EnrollmentTrendChart data={metrics.enrollmentTrendSeries} />
          </section>

          {/* Distribución por disciplina + Alertas */}
          <section className="grid gap-6 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <DisciplineDistributionChart data={metrics.studentsByDiscipline} />
            </div>
            <div className="lg:col-span-3">
              <DashboardAlertsPanel
                expiringSoon={metrics.alerts.expiringSoon}
                expired={metrics.alerts.expired}
                upcomingStarts={metrics.alerts.upcomingStarts}
              />
            </div>
          </section>

          {/* Matrículas y pagos recientes */}
          <RecentActivityPanels
            recentMemberships={metrics.recentMemberships}
            recentPayments={metrics.recentPayments}
            currencySymbol={currencySymbol}
          />
        </>
      ) : null}
    </div>
  );
}
