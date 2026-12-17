import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  Download,
  RefreshCw,
  Repeat,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { StatCard } from '@/components/ui/StatCard';
import { useAuth } from '@/contexts/AuthContext';
import { useReportsData } from '@/hooks/useReportsData';
import type { PaymentMethod } from '@/types/domain';
import { downloadCsvFile } from '@/utils/csvExport';
import { formatCurrency } from '@/utils/currency';
import { formatDatePE, getTodayInLima } from '@/utils/date';
import { enrichMemberships } from '@/utils/membershipHelpers';
import { PAYMENT_METHOD_LABELS } from '@/utils/paymentHelpers';
import { buildReportMetrics } from '@/utils/reportMetrics';

export function ReportsPage() {
  const { organization } = useAuth();
  const { dataset, loading, error, refresh } = useReportsData();

  const todayLima = getTodayInLima();
  const [dateFrom, setDateFrom] = useState(`${todayLima.slice(0, 4)}-01-01`);
  const [dateTo, setDateTo] = useState(todayLima);
  const [disciplineFilter, setDisciplineFilter] = useState('all');

  const currencySymbol = organization?.currency_symbol ?? 'S/';

  const activeDisciplines = useMemo(
    () => (dataset?.disciplines ?? []).filter((d) => d.is_active),
    [dataset?.disciplines],
  );

  const report = useMemo(() => {
    if (!dataset) return null;
    return buildReportMetrics({
      students: dataset.students,
      disciplines: dataset.disciplines,
      memberships: dataset.memberships,
      payments: dataset.payments,
      dateFrom,
      dateTo,
      disciplineId: disciplineFilter,
      todayLima,
    });
  }, [dataset, dateFrom, dateTo, disciplineFilter, todayLima]);

  const exportPaymentsCsv = () => {
    if (!report) return;
    downloadCsvFile(
      `nak-muay-reporte-pagos-${todayLima}.csv`,
      [
        'N° Nota de Venta',
        'Fecha pago',
        'Código',
        'Alumno',
        'Teléfono',
        'Disciplina',
        'Método',
        'N° Operación',
        'Monto (PEN)',
        'Inicio membresía',
        'Fin membresía',
        'Observaciones',
      ],
      report.filteredPayments.map((p) => [
        p.payment.receipt_number ?? '',
        p.payment.payment_date,
        p.studentCode,
        p.studentName,
        p.studentPhoneE164,
        p.disciplineName,
        PAYMENT_METHOD_LABELS[p.payment.payment_method],
        p.payment.operation_number ?? '',
        Number(p.payment.amount).toFixed(2),
        p.membershipStartDate ?? '',
        p.membershipEndDate ?? '',
        p.payment.notes ?? '',
      ]),
    );
  };

  const exportMonthlyRevenueCsv = () => {
    if (!report) return;
    downloadCsvFile(
      `nak-muay-ingresos-mensuales-${todayLima}.csv`,
      ['Mes (YYYY-MM)', 'Etiqueta', 'Cantidad de pagos', 'Total recaudado (PEN)'],
      report.monthlyRevenue.map((m) => [
        m.monthKey,
        m.label,
        m.paymentsCount,
        m.totalAmount.toFixed(2),
      ]),
    );
  };

  const exportExpiredCsv = () => {
    if (!report) return;
    downloadCsvFile(
      `nak-muay-membresias-vencidas-${todayLima}.csv`,
      [
        'Código',
        'Alumno',
        'Teléfono',
        'Disciplina',
        'Inicio',
        'Vencimiento',
        'Días de retraso',
      ],
      report.expiredMemberships.map((m) => [
        m.studentCode,
        m.studentName,
        m.phoneE164,
        m.disciplineName,
        m.startDate,
        m.endDate,
        m.daysOverdue,
      ]),
    );
  };

  const exportStudentsBackupCsv = () => {
    if (!dataset) return;
    downloadCsvFile(
      `nak-muay-respaldo-alumnos-${todayLima}.csv`,
      [
        'Código',
        'Tipo Doc.',
        'N° Documento',
        'Nombres',
        'Apellidos',
        'Código país',
        'Teléfono E.164',
        'Correo',
        'Fecha nacimiento',
        'Contacto emergencia',
        'Tel. emergencia',
        'Fecha registro',
        'Estado',
        'Observaciones',
      ],
      dataset.students.map((s) => [
        s.student_code,
        s.document_type ?? '',
        s.document_number ?? '',
        s.first_name,
        s.last_name,
        s.phone_country_code,
        s.phone_e164,
        s.email ?? '',
        s.birth_date ?? '',
        s.emergency_contact_name ?? '',
        s.emergency_contact_phone ?? '',
        s.registered_at,
        s.status === 'active' ? 'Activo' : 'Inactivo',
        s.notes ?? '',
      ]),
    );
  };

  const exportMembershipsBackupCsv = () => {
    if (!dataset) return;
    const enriched = enrichMemberships({
      memberships: dataset.memberships,
      students: dataset.students,
      disciplines: dataset.disciplines,
      todayLima,
    });
    downloadCsvFile(
      `nak-muay-respaldo-membresias-${todayLima}.csv`,
      [
        'Código alumno',
        'Alumno',
        'Disciplina',
        'Fecha matrícula',
        'Inicio',
        'Meses',
        'Vencimiento',
        'Precio (PEN)',
        'Estado dinámico',
        'Observaciones',
      ],
      enriched.map((item) => [
        item.studentCode,
        item.studentName,
        item.disciplineName,
        item.membership.enrolled_at,
        item.membership.start_date,
        item.membership.duration_months,
        item.membership.end_date,
        Number(item.membership.agreed_price).toFixed(2),
        item.dynamicStatus,
        item.membership.notes ?? '',
      ]),
    );
  };

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-text-primary">
            Reportes y Respaldos CSV
          </h2>
          <p className="mt-0.5 text-sm text-text-secondary">
            Estadísticas reales de alumnos, ingresos, renovaciones y exportación compatible con Excel
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => void refresh()}
          disabled={loading}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </Button>
      </div>

      {error && <ErrorAlert message={error} onRetry={() => void refresh()} />}

      {/* Filtros de período y disciplina */}
      <div className="rounded-2xl border border-border bg-surface p-4 space-y-3">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <label className="block text-[11px] uppercase tracking-wider text-text-secondary mb-1">
              Disciplina
            </label>
            <select
              value={disciplineFilter}
              onChange={(e) => setDisciplineFilter(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            >
              <option value="all">Todas las disciplinas</option>
              {activeDisciplines.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label className="block text-[11px] uppercase tracking-wider text-text-secondary mb-1">
              Desde
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <label className="block text-[11px] uppercase tracking-wider text-text-secondary mb-1">
              Hasta
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-text-secondary">Atajos:</span>
          <button
            type="button"
            onClick={() => {
              setDateFrom(`${todayLima.slice(0, 7)}-01`);
              setDateTo(todayLima);
            }}
            className="rounded-lg border border-border bg-surface-secondary px-2.5 py-1 text-text-secondary hover:text-text-primary cursor-pointer"
          >
            Este mes
          </button>
          <button
            type="button"
            onClick={() => {
              setDateFrom(`${todayLima.slice(0, 4)}-01-01`);
              setDateTo(todayLima);
            }}
            className="rounded-lg border border-border bg-surface-secondary px-2.5 py-1 text-text-secondary hover:text-text-primary cursor-pointer"
          >
            Este año
          </button>
          <button
            type="button"
            onClick={() => {
              setDateFrom('');
              setDateTo('');
            }}
            className="rounded-lg border border-border bg-surface-secondary px-2.5 py-1 text-text-secondary hover:text-text-primary cursor-pointer"
          >
            Histórico completo
          </button>
        </div>
      </div>

      {loading && !report ? (
        <LoadingSpinner label="Calculando reportes desde Supabase..." />
      ) : report ? (
        <>
          {/* Exportación rápida CSV */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Exportación CSV / Respaldo Excel</CardTitle>
                <CardDescription>
                  Descarga los reportes filtrados o un respaldo completo de tus registros
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={exportPaymentsCsv}
                disabled={report.filteredPayments.length === 0}
              >
                <Download className="h-3.5 w-3.5 text-primary-red" />
                Historial de pagos ({report.filteredPayments.length})
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={exportMonthlyRevenueCsv}
                disabled={report.monthlyRevenue.length === 0}
              >
                <Download className="h-3.5 w-3.5 text-primary-red" />
                Ingresos mensuales ({report.monthlyRevenue.length})
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={exportExpiredCsv}
                disabled={report.expiredMemberships.length === 0}
              >
                <Download className="h-3.5 w-3.5 text-primary-red" />
                Membresías vencidas ({report.expiredMemberships.length})
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={exportStudentsBackupCsv}
                disabled={!dataset || dataset.students.length === 0}
              >
                <Download className="h-3.5 w-3.5 text-success" />
                Respaldo Alumnos ({dataset?.students.length ?? 0})
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={exportMembershipsBackupCsv}
                disabled={!dataset || dataset.memberships.length === 0}
              >
                <Download className="h-3.5 w-3.5 text-success" />
                Respaldo Membresías ({dataset?.memberships.length ?? 0})
              </Button>
            </CardContent>
          </Card>

          {/* KPIs */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard
              title="Alumnos Registrados"
              value={report.studentsSummary.totalRegisteredAllTime}
              subtitle={`${report.studentsSummary.registeredInRange} en el rango`}
              icon={Users}
              accent="neutral"
            />
            <StatCard
              title="Alumnos Activos"
              value={report.studentsSummary.activeTotal}
              subtitle={`${report.studentsSummary.inactiveTotal} inactivos`}
              icon={UserCheck}
              accent="success"
            />
            <StatCard
              title="Ingresos del Rango"
              value={formatCurrency(report.revenueSummary.totalAmount, currencySymbol)}
              subtitle={`${report.revenueSummary.paymentsCount} pagos`}
              icon={Wallet}
              accent="red"
            />
            <StatCard
              title="Renovaciones"
              value={report.renewals.length}
              subtitle="En el rango seleccionado"
              icon={Repeat}
              accent="neutral"
            />
            <StatCard
              title="Membresías Vencidas"
              value={report.expiredMemberships.length}
              subtitle="Estado actual sin renovar"
              icon={AlertOctagon}
              accent="danger"
            />
          </section>

          {/* Desglose por disciplina e ingresos mensuales */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Alumnos e Ingresos por Disciplina</CardTitle>
                  <CardDescription>
                    Estado actual de membresías y cobros del rango
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                {report.byDiscipline.length === 0 ? (
                  <EmptyState
                    icon={Users}
                    title="Sin disciplinas"
                    description="No hay disciplinas activas en este filtro."
                  />
                ) : (
                  <div className="divide-y divide-border/70 text-xs">
                    {report.byDiscipline.map((row) => (
                      <div key={row.disciplineId} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 font-semibold text-sm text-text-primary">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: row.colorHex }}
                            />
                            {row.name}
                          </span>
                          <span className="font-bold text-success">
                            {formatCurrency(row.revenueInRange, currencySymbol)}
                          </span>
                        </div>
                        <p className="text-text-secondary">
                          {row.activeCount} activas · {row.expiringSoonCount} por vencer/hoy ·{' '}
                          {row.pendingCount} pendientes · {row.expiredCount} vencidas
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Ingresos Mensuales y Métodos</CardTitle>
                  <CardDescription>Resumen acumulado del rango filtrado</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((method) => {
                    const bucket = report.revenueSummary.byMethod[method];
                    return (
                      <div
                        key={method}
                        className="rounded-xl border border-border bg-surface-secondary/50 px-3 py-2 text-xs"
                      >
                        <span className="text-text-secondary">
                          {PAYMENT_METHOD_LABELS[method]}:{' '}
                        </span>
                        <span className="font-bold text-text-primary">
                          {formatCurrency(bucket.amount, currencySymbol)}
                        </span>
                        <span className="text-text-secondary"> ({bucket.count})</span>
                      </div>
                    );
                  })}
                </div>

                {report.monthlyRevenue.length === 0 ? (
                  <EmptyState
                    icon={Wallet}
                    title="Sin ingresos en este rango"
                    description="No se registraron pagos en las fechas seleccionadas."
                  />
                ) : (
                  <div className="divide-y divide-border/70 text-xs">
                    {report.monthlyRevenue.map((m) => (
                      <div
                        key={m.monthKey}
                        className="flex items-center justify-between py-2.5"
                      >
                        <span className="font-semibold text-text-primary">
                          {m.label} ({m.paymentsCount}{' '}
                          {m.paymentsCount === 1 ? 'pago' : 'pagos'})
                        </span>
                        <span className="font-bold text-success">
                          {formatCurrency(m.totalAmount, currencySymbol)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Renovaciones y Vencidas */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Renovaciones ({report.renewals.length})</CardTitle>
                  <CardDescription>
                    Inscripciones posteriores en la misma disciplina
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                {report.renewals.length === 0 ? (
                  <EmptyState
                    icon={Repeat}
                    title="Sin renovaciones en el rango"
                    description="Cuando un alumno renueve una disciplina ya cursada aparecerá aquí."
                  />
                ) : (
                  <div className="divide-y divide-border/70 text-xs max-h-80 overflow-y-auto">
                    {report.renewals.map((r) => (
                      <div
                        key={r.membershipId}
                        className="flex items-center justify-between gap-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <Link
                            to={`/alumnos/${r.studentId}`}
                            className="font-semibold text-text-primary hover:text-primary-red truncate block"
                          >
                            {r.studentName} ({r.studentCode})
                          </Link>
                          <p className="text-text-secondary">
                            {r.disciplineName} · {formatDatePE(r.startDate)} →{' '}
                            {formatDatePE(r.endDate)}
                          </p>
                        </div>
                        <span className="font-semibold text-text-primary shrink-0">
                          {formatCurrency(r.agreedPrice, currencySymbol)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>
                    Membresías Vencidas ({report.expiredMemberships.length})
                  </CardTitle>
                  <CardDescription>Vigencias vencidas al día de hoy</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                {report.expiredMemberships.length === 0 ? (
                  <EmptyState
                    icon={AlertOctagon}
                    title="Sin membresías vencidas"
                    description="No hay membresías vencidas para la disciplina seleccionada."
                  />
                ) : (
                  <div className="divide-y divide-border/70 text-xs max-h-80 overflow-y-auto">
                    {report.expiredMemberships.map((m) => (
                      <div
                        key={m.membershipId}
                        className="flex items-center justify-between gap-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <Link
                            to={`/alumnos/${m.studentId}`}
                            className="font-semibold text-text-primary hover:text-primary-red truncate block"
                          >
                            {m.studentName} ({m.studentCode})
                          </Link>
                          <p className="text-text-secondary">
                            {m.disciplineName} · Venció el {formatDatePE(m.endDate)}
                          </p>
                        </div>
                        <span className="rounded-full border border-danger/30 bg-danger/10 px-2.5 py-0.5 font-semibold text-danger shrink-0">
                          {m.daysOverdue === 0 ? 'Vence hoy' : `${m.daysOverdue} d`}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
