import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  IdCard,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { CancelMembershipModal } from '@/components/memberships/CancelMembershipModal';
import { MembershipFormModal } from '@/components/memberships/MembershipFormModal';
import { MembershipsCardList } from '@/components/memberships/MembershipsCardList';
import { MembershipsTable } from '@/components/memberships/MembershipsTable';
import { ReceiptModal } from '@/components/receipts/ReceiptModal';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useAuth } from '@/contexts/AuthContext';
import { useMemberships } from '@/hooks/useMemberships';
import type { MembershipFormValues } from '@/schemas/membership';
import type { MembershipDynamicStatus } from '@/types/domain';
import { formatDatePE } from '@/utils/date';
import {
  filterMemberships,
  type EnrichedMembership,
} from '@/utils/membershipHelpers';
import { buildReceiptNumber, type ReceiptData } from '@/utils/receipt';

const STATUS_FILTERS: Array<{
  id: 'all' | MembershipDynamicStatus;
  label: string;
}> = [
  { id: 'all', label: 'Todas' },
  { id: 'active', label: 'Activas' },
  { id: 'expiring_soon', label: 'Por vencer' },
  { id: 'expires_today', label: 'Vencen hoy' },
  { id: 'pending', label: 'Pendientes' },
  { id: 'expired', label: 'Vencidas' },
  { id: 'canceled', label: 'Canceladas' },
];

export function MembershipsPage() {
  const { organization } = useAuth();
  const {
    items,
    rawMemberships,
    students,
    disciplines,
    loading,
    error,
    refresh,
    createMembership,
    updateMembership,
    cancelMembership,
  } = useMemberships();

  const [query, setQuery] = useState('');
  const [disciplineFilter, setDisciplineFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | MembershipDynamicStatus>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<EnrichedMembership | null>(null);
  const [cancelTarget, setCancelTarget] = useState<EnrichedMembership | null>(null);
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const currencySymbol = organization?.currency_symbol ?? 'S/';
  const organizationName = organization?.name ?? 'NAK MUAY';

  const buildReceiptFromItem = (item: EnrichedMembership): ReceiptData => ({
    receiptNumber:
      item.receiptNumber ?? buildReceiptNumber(item.paymentId ?? item.membership.id),
    organizationName,
    organizationAddress: organization?.address ?? null,
    organizationRuc: organization?.ruc ?? null,
    organizationPhone: organization?.contact_phone ?? null,
    logoUrl: organization?.logo_url ?? '/logo-nak-muay.jpg',
    studentName: item.studentName,
    studentCode: item.studentCode,
    studentDocumentType: item.studentDocumentType,
    studentDocumentNumber: item.studentDocumentNumber,
    studentPhoneE164: item.studentPhoneE164,
    disciplineName: item.disciplineName,
    startDate: item.membership.start_date,
    endDate: item.membership.end_date,
    durationMonths: item.membership.duration_months,
    paymentDate: item.paymentDate ?? item.membership.enrolled_at,
    paymentMethod: item.paymentMethod,
    operationNumber: item.operationNumber,
    amount: item.paymentAmount ?? Number(item.membership.agreed_price),
    currencySymbol,
    notes: item.membership.notes,
    isPaid: Boolean(item.paymentId),
  });

  const filteredItems = useMemo(
    () =>
      filterMemberships(items, {
        query,
        disciplineId: disciplineFilter,
        status: statusFilter,
      }),
    [disciplineFilter, items, query, statusFilter],
  );

  const counts = useMemo(() => {
    const map: Record<MembershipDynamicStatus, number> = {
      active: 0,
      expiring_soon: 0,
      expires_today: 0,
      pending: 0,
      expired: 0,
      canceled: 0,
    };
    for (const item of items) {
      map[item.dynamicStatus] += 1;
    }
    return map;
  }, [items]);

  const handleSave = async (
    values: MembershipFormValues,
    idempotencyKey: string,
  ) => {
    if (editingItem) {
      const updated = await updateMembership(
        editingItem.membership.id,
        editingItem.membership.student_id,
        values,
      );
      setFeedback(
        `Membresía actualizada. Nuevo vencimiento: ${formatDatePE(updated.endDate)}.`,
      );
    } else {
      const created = await createMembership(values, idempotencyKey);
      setFeedback(
        created.paymentId
          ? `Membresía y pago registrados correctamente. Vence el ${formatDatePE(created.endDate)}.`
          : `Membresía registrada correctamente. Vence el ${formatDatePE(created.endDate)}.`,
      );

      const student = students.find((s) => s.id === values.studentId);
      const discipline = disciplines.find((d) => d.id === values.disciplineId);
      if (student && discipline) {
        setReceiptData({
          receiptNumber:
            created.receiptNumber ??
            buildReceiptNumber(created.paymentId ?? created.membershipId),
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
          endDate: created.endDate,
          durationMonths: values.durationMonths,
          paymentDate: values.recordPaymentNow ? values.paymentDate : values.enrolledAt,
          paymentMethod: values.recordPaymentNow ? values.paymentMethod : null,
          operationNumber: values.recordPaymentNow
            ? values.operationNumber.trim() || null
            : null,
          amount: values.agreedPrice,
          currencySymbol,
          notes: values.notes.trim() || null,
          isPaid: Boolean(created.paymentId),
        });
      }
    }
  };

  const handleConfirmCancel = async (
    membershipId: string,
    reason: string | null,
  ) => {
    await cancelMembership(membershipId, reason);
    setFeedback('Membresía cancelada correctamente conservando su historial.');
  };

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-text-primary">
            Matrículas y Vigencias
          </h2>
          <p className="mt-0.5 text-sm text-text-secondary nm-tabular">
            {counts.active} activas, {counts.expiring_soon + counts.expires_today} por vencer/hoy,{' '}
            {counts.pending} pendientes y {counts.expired} vencidas
          </p>
        </div>

        <div className="flex items-center gap-2.5">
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
            onClick={() => {
              setEditingItem(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Nueva membresía
          </Button>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-xs text-success">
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

      {/* Filtros */}
      <div className="rounded-2xl border border-border bg-surface p-4 space-y-3">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por alumno, código (NM-...), teléfono o disciplina..."
              className="w-full rounded-xl border border-border bg-surface-secondary pl-10 pr-4 py-2.5 text-sm text-text-primary placeholder:text-text-secondary/50 focus:border-primary-red focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filtrar por disciplina"
              value={disciplineFilter}
              onChange={(e) => setDisciplineFilter(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            >
              <option value="all">Todas las disciplinas</option>
              {disciplines.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filtrar por estado"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | MembershipDynamicStatus)
              }
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            >
              {STATUS_FILTERS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Listado */}
      {loading && items.length === 0 ? (
        <LoadingSpinner label="Cargando membresías..." />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={IdCard}
          title={
            items.length === 0
              ? 'Aún no hay membresías registradas'
              : 'Sin coincidencias con los filtros'
          }
          description={
            students.length === 0
              ? 'Primero registra un alumno en el módulo Alumnos para poder crear su primera membresía.'
              : items.length === 0
                ? 'Crea la primera membresía eligiendo alumno, disciplina, fecha de inicio manual y duración en meses.'
                : 'Prueba limpiando el buscador o seleccionando otra disciplina/estado.'
          }
          action={
            items.length === 0 && students.length > 0 ? (
              <Button
                onClick={() => {
                  setEditingItem(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Crear primera membresía
              </Button>
            ) : items.length > 0 ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setQuery('');
                  setDisciplineFilter('all');
                  setStatusFilter('all');
                }}
              >
                Limpiar filtros
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <MembershipsTable
            items={filteredItems}
            currencySymbol={currencySymbol}
            onEdit={(item) => {
              setEditingItem(item);
              setFormOpen(true);
            }}
            onCancel={(item) => setCancelTarget(item)}
            onOpenReceipt={(item) => setReceiptData(buildReceiptFromItem(item))}
          />
          <MembershipsCardList
            items={filteredItems}
            currencySymbol={currencySymbol}
            onEdit={(item) => {
              setEditingItem(item);
              setFormOpen(true);
            }}
            onCancel={(item) => setCancelTarget(item)}
            onOpenReceipt={(item) => setReceiptData(buildReceiptFromItem(item))}
          />
        </>
      )}

      <MembershipFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingItem(null);
        }}
        onSubmit={handleSave}
        students={students}
        disciplines={disciplines}
        existingMemberships={rawMemberships}
        editingMembership={editingItem?.membership ?? null}
        currencySymbol={currencySymbol}
      />

      <CancelMembershipModal
        target={cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
      />

      <ReceiptModal
        data={receiptData}
        onClose={() => setReceiptData(null)}
      />
    </div>
  );
}
