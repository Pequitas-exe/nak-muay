import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Info,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { AlertsCardList } from '@/components/alerts/AlertsCardList';
import { AlertsTable } from '@/components/alerts/AlertsTable';
import { WhatsAppPreviewModal } from '@/components/alerts/WhatsAppPreviewModal';
import { MembershipFormModal } from '@/components/memberships/MembershipFormModal';
import { ReceiptModal } from '@/components/receipts/ReceiptModal';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useAuth } from '@/contexts/AuthContext';
import { useExpirations } from '@/hooks/useExpirations';
import type { MembershipFormValues } from '@/schemas/membership';
import { formatDatePE } from '@/utils/date';
import {
  DEFAULT_WHATSAPP_TEMPLATE_EXPIRED,
  DEFAULT_WHATSAPP_TEMPLATE_EXPIRING,
  filterExpirationAlerts,
  type ExpirationAlertRow,
  type ExpirationTab,
} from '@/utils/expirationAlerts';
import { buildReceiptNumber, type ReceiptData } from '@/utils/receipt';

const TABS: Array<{
  id: ExpirationTab;
  label: string;
  icon: typeof AlertTriangle;
}> = [
  { id: 'expiring_soon', label: 'Próximos a vencer', icon: AlertTriangle },
  { id: 'expires_today', label: 'Vencen hoy', icon: Clock },
  { id: 'expired', label: 'Vencidos', icon: AlertOctagon },
  { id: 'pending', label: 'Próximos a comenzar', icon: CalendarClock },
];

export function ExpirationsPage() {
  const { organization } = useAuth();
  const {
    buckets,
    rawMemberships,
    students,
    disciplines,
    todayLima,
    loading,
    error,
    refresh,
    recordRenewal,
  } = useExpirations();

  const [activeTab, setActiveTab] = useState<ExpirationTab>('expiring_soon');
  const [query, setQuery] = useState('');
  const [disciplineFilter, setDisciplineFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [previewTarget, setPreviewTarget] = useState<{
    row: ExpirationAlertRow;
    message: string;
  } | null>(null);
  const [renewTarget, setRenewTarget] = useState<ExpirationAlertRow | null>(null);
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const organizationName = organization?.name ?? 'NAK MUAY';
  const currencySymbol = organization?.currency_symbol ?? 'S/';
  const templateExpired =
    organization?.whatsapp_template_expired || DEFAULT_WHATSAPP_TEMPLATE_EXPIRED;
  const templateExpiring =
    organization?.whatsapp_template_expiring || DEFAULT_WHATSAPP_TEMPLATE_EXPIRING;

  const filteredRows = useMemo(
    () =>
      filterExpirationAlerts(buckets[activeTab], {
        query,
        disciplineId: disciplineFilter,
        dateFrom,
        dateTo,
        tab: activeTab,
      }),
    [activeTab, buckets, dateFrom, dateTo, disciplineFilter, query],
  );

  const handleConfirmRenewal = async (
    values: MembershipFormValues,
    idempotencyKey: string,
  ) => {
    const res = await recordRenewal(values, idempotencyKey);
    setFeedback(
      `Renovación registrada correctamente. Nuevo vencimiento: ${formatDatePE(res.endDate)}.`,
    );

    const student = students.find((s) => s.id === values.studentId);
    const discipline = disciplines.find((d) => d.id === values.disciplineId);
    if (student && discipline) {
      setReceiptData({
        receiptNumber:
          res.receiptNumber ??
          buildReceiptNumber(res.paymentId ?? res.membershipId),
        organizationName,
        organizationAddress: organization?.address ?? null,
        organizationRuc: organization?.ruc ?? null,
        organizationPhone: organization?.contact_phone ?? null,
        logoUrl: organization?.logo_url ?? '/logo-nak-muay.jpg',
        studentName: `${student.first_name} ${student.last_name}`.trim(),
        studentCode: student.student_code,
        studentDocumentType: student.document_type ?? null,
        studentDocumentNumber: student.document_number ?? null,
        studentPhoneE164: student.phone_e164,
        disciplineName: discipline.name,
        startDate: values.startDate,
        endDate: res.endDate,
        durationMonths: values.durationMonths,
        paymentDate: values.recordPaymentNow ? values.paymentDate : values.enrolledAt,
        paymentMethod: values.recordPaymentNow ? values.paymentMethod : null,
        operationNumber: values.recordPaymentNow
          ? values.operationNumber.trim() || null
          : null,
        amount: values.agreedPrice,
        currencySymbol,
        notes: values.notes.trim() || null,
        isPaid: Boolean(res.paymentId),
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-text-primary">
            Control de Vencimientos
          </h2>
          <p className="mt-0.5 text-sm text-text-secondary nm-tabular">
            Actualizado al {formatDatePE(todayLima)} (America/Lima)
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

      {/* Aviso de envío manual */}
      <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface p-3.5 text-xs text-text-secondary">
        <Info className="h-4 w-4 text-primary-red shrink-0 mt-0.5" />
        <span>
          Los botones <strong>Enviar WhatsApp</strong> abren el enlace oficial{' '}
          <code className="text-text-primary">wa.me</code> con el mensaje personalizado para
          que tú lo revises y presiones enviar manualmente en WhatsApp.
        </span>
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

      {/* Pestañas */}
      <div className="grid gap-2 grid-cols-2 lg:grid-cols-4">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const count = buckets[tab.id].length;
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-between gap-2 rounded-2xl border p-3.5 text-left transition-colors cursor-pointer ${
                selected
                  ? 'border-primary-red/50 bg-primary-red/12 text-text-primary'
                  : 'border-border bg-surface text-text-secondary hover:text-text-primary'
              }`}
            >
              <span className="flex items-center gap-2 text-xs font-semibold">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    selected ? 'text-primary-red' : 'text-text-secondary'
                  }`}
                />
                {tab.label}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                  selected
                    ? 'bg-primary-red text-white'
                    : 'bg-surface-secondary text-text-primary'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filtros */}
      <div className="rounded-2xl border border-border bg-surface p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar alumno, código o teléfono..."
              className="w-full rounded-xl border border-border bg-surface-secondary pl-10 pr-4 py-2 text-sm text-text-primary placeholder:text-text-secondary/50 focus:border-primary-red focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filtrar por disciplina"
              value={disciplineFilter}
              onChange={(e) => setDisciplineFilter(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3 py-2 text-sm text-text-primary focus:border-primary-red focus:outline-none"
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
            <input
              type="date"
              aria-label="Fecha desde"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3 py-2 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <input
              type="date"
              aria-label="Fecha hasta"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3 py-2 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Tabla / Tarjetas */}
      {loading && rawMemberships.length === 0 ? (
        <LoadingSpinner label="Calculando vencimientos en Lima..." />
      ) : filteredRows.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="Sin alertas en esta categoría"
          description="No hay membresías que coincidan con esta pestaña y filtros actuales."
          action={
            query || disciplineFilter !== 'all' || dateFrom || dateTo ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setQuery('');
                  setDisciplineFilter('all');
                  setDateFrom('');
                  setDateTo('');
                }}
              >
                Limpiar filtros
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <AlertsTable
            rows={filteredRows}
            tab={activeTab}
            organizationName={organizationName}
            templateExpired={templateExpired}
            templateExpiring={templateExpiring}
            currencySymbol={currencySymbol}
            onPreviewWhatsApp={(row, message) => setPreviewTarget({ row, message })}
            onRenew={(row) => setRenewTarget(row)}
          />
          <AlertsCardList
            rows={filteredRows}
            tab={activeTab}
            organizationName={organizationName}
            templateExpired={templateExpired}
            templateExpiring={templateExpiring}
            currencySymbol={currencySymbol}
            onPreviewWhatsApp={(row, message) => setPreviewTarget({ row, message })}
            onRenew={(row) => setRenewTarget(row)}
          />
        </>
      )}

      <WhatsAppPreviewModal
        row={previewTarget?.row ?? null}
        initialMessage={previewTarget?.message ?? ''}
        onClose={() => setPreviewTarget(null)}
      />

      <MembershipFormModal
        open={Boolean(renewTarget)}
        onClose={() => setRenewTarget(null)}
        onSubmit={handleConfirmRenewal}
        students={students}
        disciplines={disciplines}
        existingMemberships={rawMemberships}
        defaultStudentId={renewTarget?.studentId}
        defaultDisciplineId={renewTarget?.disciplineId}
        currencySymbol={currencySymbol}
      />

      <ReceiptModal
        data={receiptData}
        onClose={() => setReceiptData(null)}
      />
    </div>
  );
}
