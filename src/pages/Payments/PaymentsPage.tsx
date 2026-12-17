import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Download,
  Plus,
  RefreshCw,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import { PaymentFormModal } from '@/components/payments/PaymentFormModal';
import { PaymentsCardList } from '@/components/payments/PaymentsCardList';
import { PaymentsTable } from '@/components/payments/PaymentsTable';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { StatCard } from '@/components/ui/StatCard';
import { useAuth } from '@/contexts/AuthContext';
import { usePayments } from '@/hooks/usePayments';
import type { PaymentFormValues } from '@/schemas/payment';
import type { PaymentMethod } from '@/types/domain';
import { downloadCsvFile } from '@/utils/csvExport';
import { formatCurrency } from '@/utils/currency';
import { formatDatePE, getTodayInLima } from '@/utils/date';
import {
  filterPayments,
  PAYMENT_METHOD_LABELS,
  summarizePayments,
} from '@/utils/paymentHelpers';

function getMonthRange(todayLima: string): { from: string; to: string } {
  return {
    from: `${todayLima.slice(0, 7)}-01`,
    to: todayLima,
  };
}

export function PaymentsPage() {
  const { organization } = useAuth();
  const {
    items,
    rawMemberships,
    students,
    disciplines,
    loading,
    error,
    refresh,
    recordPayment,
  } = usePayments();

  const todayLima = getTodayInLima();
  const defaultRange = useMemo(() => getMonthRange(todayLima), [todayLima]);

  const [query, setQuery] = useState('');
  const [disciplineFilter, setDisciplineFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');
  const [dateFrom, setDateFrom] = useState(defaultRange.from);
  const [dateTo, setDateTo] = useState(defaultRange.to);

  const [modalOpen, setModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const currencySymbol = organization?.currency_symbol ?? 'S/';

  const filteredItems = useMemo(
    () =>
      filterPayments(items, {
        query,
        disciplineId: disciplineFilter,
        paymentMethod: methodFilter,
        dateFrom,
        dateTo,
      }),
    [dateFrom, dateTo, disciplineFilter, items, methodFilter, query],
  );

  const summary = useMemo(() => summarizePayments(filteredItems), [filteredItems]);

  const handleSavePayment = async (
    values: PaymentFormValues,
    idempotencyKey: string,
  ) => {
    const res = await recordPayment(values, idempotencyKey);
    setFeedback(
      res.deduplicated
        ? 'Operación ya registrada previamente (protección anti-duplicados).'
        : `${res.isRenewal ? 'Renovación' : 'Pago'} registrado con éxito. Vence el ${formatDatePE(res.endDate)}.`,
    );
  };

  const handleExportCsv = () => {
    const headers = [
      'Fecha de pago',
      'Código alumno',
      'Alumno',
      'Teléfono',
      'Disciplina',
      'Método de pago',
      'Monto (PEN)',
      'Inicio membresía',
      'Vencimiento membresía',
      'Observaciones',
    ];
    const rows = filteredItems.map((item) => [
      item.payment.payment_date,
      item.studentCode,
      item.studentName,
      item.studentPhoneE164,
      item.disciplineName,
      PAYMENT_METHOD_LABELS[item.payment.payment_method],
      Number(item.payment.amount).toFixed(2),
      item.membershipStartDate ?? '',
      item.membershipEndDate ?? '',
      item.payment.notes ?? '',
    ]);

    downloadCsvFile(`nak-muay-pagos-${todayLima}.csv`, headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-text-primary">
            Caja, Cobros y Renovaciones
          </h2>
          <p className="mt-0.5 text-sm text-text-secondary">
            Historial financiero inmutable con registro atómico por disciplina
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportCsv}
            disabled={filteredItems.length === 0}
          >
            <Download className="h-3.5 w-3.5" />
            Exportar CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void refresh()}
            disabled={loading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
          <Button
            disabled={students.length === 0 || disciplines.length === 0}
            onClick={() => setModalOpen(true)}
          >
            <Plus className="h-4 w-4" />
            Registrar pago
          </Button>
        </div>
      </div>

      {feedback && (
        <div
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-xs text-tone-success"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {feedback}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-success/80 hover:text-success cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && <ErrorAlert message={error} onRetry={() => void refresh()} />}

      {/* Resumen del filtro */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Filtrado"
          value={formatCurrency(summary.totalAmount, currencySymbol)}
          subtitle={`${summary.count} ${summary.count === 1 ? 'operación' : 'operaciones'}`}
          icon={Wallet}
          accent="red"
        />
        <StatCard
          title="Efectivo"
          value={formatCurrency(summary.byMethod.efectivo.amount, currencySymbol)}
          subtitle={`${summary.byMethod.efectivo.count} cobros`}
          icon={CreditCard}
          accent="success"
        />
        <StatCard
          title="Yape / Plin"
          value={formatCurrency(
            summary.byMethod.yape.amount + summary.byMethod.plin.amount,
            currencySymbol,
          )}
          subtitle={`${summary.byMethod.yape.count} Yape · ${summary.byMethod.plin.count} Plin`}
          icon={CreditCard}
          accent="neutral"
        />
        <StatCard
          title="Transferencia / Otro"
          value={formatCurrency(
            summary.byMethod.transferencia.amount + summary.byMethod.otro.amount,
            currencySymbol,
          )}
          subtitle={`${
            summary.byMethod.transferencia.count + summary.byMethod.otro.count
          } operaciones`}
          icon={CreditCard}
          accent="neutral"
        />
      </section>

      {/* Filtros */}
      <div className="rounded-2xl border border-border bg-surface p-4 space-y-3">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar alumno, código, teléfono..."
              className="w-full rounded-xl border border-border bg-surface-secondary pl-10 pr-4 py-2.5 text-sm text-text-primary placeholder:text-text-secondary/50 focus:border-primary-red focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filtrar por disciplina"
              value={disciplineFilter}
              onChange={(e) => setDisciplineFilter(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            >
              <option value="all">Todas las disciplinas</option>
              {disciplines.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filtrar por método de pago"
              value={methodFilter}
              onChange={(e) =>
                setMethodFilter(e.target.value as 'all' | PaymentMethod)
              }
              className="w-full rounded-xl border border-border bg-surface-secondary px-3 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            >
              <option value="all">Todos los métodos</option>
              {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((key) => (
                <option key={key} value={key}>
                  {PAYMENT_METHOD_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <input
              type="date"
              aria-label="Fecha desde"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <input
              type="date"
              aria-label="Fecha hasta"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-text-secondary">Rango rápido:</span>
          <button
            type="button"
            onClick={() => {
              setDateFrom(defaultRange.from);
              setDateTo(defaultRange.to);
            }}
            className="rounded-lg border border-border bg-surface-secondary px-2.5 py-1 text-text-secondary hover:text-text-primary cursor-pointer"
          >
            Este mes
          </button>
          <button
            type="button"
            onClick={() => {
              setDateFrom('');
              setDateTo('');
            }}
            className="rounded-lg border border-border bg-surface-secondary px-2.5 py-1 text-text-secondary hover:text-text-primary cursor-pointer"
          >
            Todo el historial
          </button>
        </div>
      </div>

      {/* Tabla / Tarjetas */}
      {loading && items.length === 0 ? (
        <LoadingSpinner label="Cargando historial de pagos..." />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title={
            items.length === 0
              ? 'Aún no hay pagos registrados'
              : 'Sin pagos en este rango o filtro'
          }
          description={
            students.length === 0
              ? 'Primero registra un alumno en Alumnos para registrar su primer pago.'
              : items.length === 0
                ? 'Registra el primer pago en Efectivo, Yape, Plin o Transferencia.'
                : 'Amplía el rango de fechas o limpia los filtros para ver todo el historial.'
          }
          action={
            items.length === 0 && students.length > 0 ? (
              <Button onClick={() => setModalOpen(true)}>
                <Plus className="h-4 w-4" />
                Registrar primer pago
              </Button>
            ) : items.length > 0 ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setQuery('');
                  setDisciplineFilter('all');
                  setMethodFilter('all');
                  setDateFrom('');
                  setDateTo('');
                }}
              >
                Ver todo el historial
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <PaymentsTable items={filteredItems} currencySymbol={currencySymbol} />
          <PaymentsCardList items={filteredItems} currencySymbol={currencySymbol} />
        </>
      )}

      <PaymentFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSavePayment}
        students={students}
        disciplines={disciplines}
        existingMemberships={rawMemberships}
        currencySymbol={currencySymbol}
      />
    </div>
  );
}
