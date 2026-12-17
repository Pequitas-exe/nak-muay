import { useState } from 'react';
import {
  Archive,
  ArrowLeft,
  Calendar,
  CreditCard,
  FileText,
  History,
  IdCard,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { MembershipFormModal } from '@/components/memberships/MembershipFormModal';
import { ReceiptModal } from '@/components/receipts/ReceiptModal';
import { StudentFormModal } from '@/components/students/StudentFormModal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { MembershipStatusBadge } from '@/components/ui/MembershipStatusBadge';
import { useAuth } from '@/contexts/AuthContext';
import { useStudentDetail } from '@/hooks/useStudentDetail';
import type { MembershipFormValues } from '@/schemas/membership';
import { createMembership } from '@/services/membershipsService';
import type { MembershipEvent, Payment } from '@/types/domain';
import { formatCurrency } from '@/utils/currency';
import { formatDatePE, getTodayInLima } from '@/utils/date';
import { computeMembershipStatus } from '@/utils/membershipStatus';
import { buildWhatsAppUrl } from '@/utils/phone';
import {
  buildReceiptNumber,
  formatStudentDocument,
  type ReceiptData,
} from '@/utils/receipt';
import { getStudentInitials } from '@/utils/studentFilters';

const PAYMENT_METHOD_LABELS: Record<Payment['payment_method'], string> = {
  efectivo: 'Efectivo',
  yape: 'Yape',
  plin: 'Plin',
  transferencia: 'Transferencia',
  otro: 'Otro',
};

const EVENT_LABELS: Record<MembershipEvent['event_type'], string> = {
  membership_created: 'Membresía creada',
  membership_renewed: 'Membresía renovada',
  membership_canceled: 'Membresía cancelada',
  membership_updated: 'Membresía actualizada',
  payment_recorded: 'Pago registrado',
  student_archived: 'Alumno archivado',
  student_restored: 'Alumno reactivado',
};

export function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { organization, user } = useAuth();
  const {
    detail,
    loading,
    error,
    refresh,
    updateStudent,
    archiveStudent,
    restoreStudent,
  } = useStudentDetail(id);

  const [editOpen, setEditOpen] = useState(false);
  const [membershipModalOpen, setMembershipModalOpen] = useState(false);
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null);
  const [confirmArchiveOpen, setConfirmArchiveOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);

  const currencySymbol = organization?.currency_symbol ?? 'S/';

  if (loading && !detail) {
    return <LoadingSpinner label="Cargando ficha del alumno..." />;
  }

  if (error || !detail) {
    return (
      <div className="space-y-4">
        <Link
          to="/alumnos"
          className="inline-flex items-center gap-2 text-xs font-semibold text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a Alumnos
        </Link>
        <ErrorAlert
          title="No se pudo cargar el alumno"
          message={error ?? 'Registro no encontrado'}
          onRetry={() => void refresh()}
        />
      </div>
    );
  }

  const { student, disciplines, memberships, payments, events } = detail;
  const disciplineMap = new Map(disciplines.map((d) => [d.id, d]));
  const isActive = student.status === 'active';
  const fullName = `${student.first_name} ${student.last_name}`;
  const initials = getStudentInitials(student.first_name, student.last_name);
  const todayLima = getTodayInLima();

  const waUrl = buildWhatsAppUrl(
    student.phone_e164,
    `Hola ${student.first_name} 👋, te escribimos de ${organization?.name ?? 'NAK MUAY'}.`,
  );

  const handleConfirmArchive = async () => {
    setArchiving(true);
    try {
      if (isActive) {
        await archiveStudent();
      } else {
        await restoreStudent();
      }
      setConfirmArchiveOpen(false);
    } finally {
      setArchiving(false);
    }
  };

  const handleCreateMembershipFromDetail = async (
    values: MembershipFormValues,
    idempotencyKey: string,
  ) => {
    if (!organization?.id) throw new Error('Academia no seleccionada');
    const created = await createMembership(
      organization.id,
      values,
      user?.id ?? null,
      idempotencyKey,
    );
    await refresh();

    const disc = disciplineMap.get(values.disciplineId);
    setReceiptData({
      receiptNumber:
        created.receiptNumber ??
        buildReceiptNumber(created.paymentId ?? created.membershipId),
      organizationName: organization.name,
      organizationAddress: organization.address ?? null,
      organizationRuc: organization.ruc ?? null,
      organizationPhone: organization.contact_phone ?? null,
      logoUrl: organization.logo_url ?? '/logo-nak-muay.jpg',
      studentName: fullName,
      studentCode: student.student_code,
      studentDocumentType: student.document_type ?? null,
      studentDocumentNumber: student.document_number ?? null,
      studentPhoneE164: student.phone_e164,
      disciplineName: disc?.name ?? 'Disciplina',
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
  };

  return (
    <div className="space-y-6">
      {/* Navegación superior */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/alumnos"
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a Alumnos
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-success/30 bg-success/15 px-3.5 py-2 text-xs font-semibold text-success hover:bg-success/25 transition-colors"
          >
            <MessageCircle className="h-4 w-4" />
            Enviar WhatsApp
          </a>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setEditOpen(true)}
          >
            <Pencil className="h-3.5 w-3.5" />
            Editar
          </Button>
          <Button
            variant={isActive ? 'danger' : 'secondary'}
            size="sm"
            onClick={() => setConfirmArchiveOpen(true)}
          >
            {isActive ? (
              <>
                <Archive className="h-3.5 w-3.5" />
                Archivar
              </>
            ) : (
              <>
                <RotateCcw className="h-3.5 w-3.5" />
                Reactivar
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Cabecera de ficha */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-primary-red/40 bg-primary-red/15 font-display text-2xl font-extrabold text-text-primary">
                {initials}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-wide text-text-primary">
                    {fullName}
                  </h2>
                  <Badge tone={isActive ? 'success' : 'neutral'}>
                    {isActive ? 'Activo' : 'Inactivo'}
                  </Badge>
                </div>
                <p className="mt-1 text-xs font-medium text-text-secondary">
                  Código: <span className="text-text-primary">{student.student_code}</span> ·{' '}
                  {formatStudentDocument(student.document_type, student.document_number) && (
                    <>
                      <span className="text-text-primary">
                        {formatStudentDocument(
                          student.document_type,
                          student.document_number,
                        )}
                      </span>{' '}
                      ·{' '}
                    </>
                  )}
                  Registrado el {formatDatePE(student.registered_at)}
                </p>
              </div>
            </div>

            <div className="grid gap-2 text-xs text-text-secondary sm:text-right">
              <div className="inline-flex sm:justify-end items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-primary-red" />
                <span className="text-text-primary font-medium">{student.phone_e164}</span>
              </div>
              {student.email && (
                <div className="inline-flex sm:justify-end items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-primary-red" />
                  <span>{student.email}</span>
                </div>
              )}
              {student.birth_date && (
                <div className="inline-flex sm:justify-end items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-primary-red" />
                  <span>Nacimiento: {formatDatePE(student.birth_date)}</span>
                </div>
              )}
              {(student.emergency_contact_name || student.emergency_contact_phone) && (
                <div className="inline-flex sm:justify-end items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-warning" />
                  <span>
                    Emergencia:{' '}
                    <span className="text-text-primary font-medium">
                      {student.emergency_contact_name || 'Contacto'}
                    </span>
                    {student.emergency_contact_phone && (
                      <>
                        {' · '}
                        <a
                          href={`tel:${student.emergency_contact_phone}`}
                          className="text-brand-blue-soft hover:underline"
                        >
                          {student.emergency_contact_phone}
                        </a>
                      </>
                    )}
                  </span>
                </div>
              )}
            </div>
          </div>

          {student.notes && (
            <div className="mt-5 rounded-xl border border-border bg-surface-secondary/50 p-3.5 text-xs text-text-secondary">
              <span className="font-semibold text-text-primary">Observaciones: </span>
              {student.notes}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Membresías e Historial de Pagos */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Membresías por Disciplina</CardTitle>
              <CardDescription>
                Cada disciplina mantiene su vigencia de forma independiente
              </CardDescription>
            </div>
            <Button
              size="sm"
              onClick={() => setMembershipModalOpen(true)}
              disabled={disciplines.length === 0}
            >
              <Plus className="h-3.5 w-3.5" />
              Nueva membresía
            </Button>
          </CardHeader>
          <CardContent>
            {memberships.length === 0 ? (
              <EmptyState
                icon={IdCard}
                title="Sin membresías registradas"
                description="Registra la primera matrícula de este alumno en MMA, BJJ o Muay Thai."
              />
            ) : (
              <div className="space-y-3">
                {memberships.map((m) => {
                  const disc = disciplineMap.get(m.discipline_id);
                  const linkedPayment = payments.find((p) => p.membership_id === m.id);
                  const computed = computeMembershipStatus(
                    {
                      status: m.status,
                      startDate: m.start_date,
                      endDate: m.end_date,
                    },
                    todayLima,
                  );

                  return (
                    <div
                      key={m.id}
                      className="rounded-xl border border-border bg-surface-secondary/40 p-3.5 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: disc?.color_hex ?? '#E53935' }}
                          />
                          <p className="text-sm font-semibold text-text-primary">
                            {disc?.name ?? 'Disciplina'}
                          </p>
                        </div>
                        <p className="mt-1 text-xs text-text-secondary">
                          Inicio: {formatDatePE(m.start_date)} · Vence:{' '}
                          {formatDatePE(m.end_date)} ({m.duration_months}{' '}
                          {m.duration_months === 1 ? 'mes' : 'meses'})
                        </p>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <MembershipStatusBadge status={computed.status} />
                        <p className="text-xs font-semibold text-text-primary">
                          {formatCurrency(Number(m.agreed_price), currencySymbol)}
                        </p>
                        {computed.status !== 'canceled' && (
                          <button
                            type="button"
                            onClick={() =>
                              setReceiptData({
                                receiptNumber:
                                  linkedPayment?.receipt_number ??
                                  buildReceiptNumber(linkedPayment?.id ?? m.id),
                                organizationName: organization?.name ?? 'NAK MUAY',
                                organizationAddress: organization?.address ?? null,
                                organizationRuc: organization?.ruc ?? null,
                                organizationPhone: organization?.contact_phone ?? null,
                                logoUrl: organization?.logo_url ?? '/logo-nak-muay.jpg',
                                studentName: fullName,
                                studentCode: student.student_code,
                                studentDocumentType: student.document_type ?? null,
                                studentDocumentNumber: student.document_number ?? null,
                                studentPhoneE164: student.phone_e164,
                                disciplineName: disc?.name ?? 'Disciplina',
                                startDate: m.start_date,
                                endDate: m.end_date,
                                durationMonths: m.duration_months,
                                paymentDate:
                                  linkedPayment?.payment_date ?? m.enrolled_at,
                                paymentMethod: linkedPayment?.payment_method ?? null,
                                operationNumber: linkedPayment?.operation_number ?? null,
                                amount: linkedPayment
                                  ? Number(linkedPayment.amount)
                                  : Number(m.agreed_price),
                                currencySymbol,
                                notes: m.notes,
                                isPaid: Boolean(linkedPayment),
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-brand-blue/35 bg-brand-blue/12 px-2 py-0.5 text-[11px] font-semibold text-tone-info hover:bg-brand-blue/20 transition-colors cursor-pointer"
                          >
                            <FileText className="h-3 w-3" />
                            Nota de venta
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Historial de Pagos</CardTitle>
              <CardDescription>
                Cobros registrados al crear o renovar membresías
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {payments.length === 0 ? (
              <EmptyState
                icon={CreditCard}
                title="Sin pagos registrados"
                description="Los pagos registrados desde Membresías aparecerán aquí."
              />
            ) : (
              <div className="divide-y divide-border/70">
                {payments.map((p) => {
                  const disc = disciplineMap.get(p.discipline_id);
                  const linkedMembership = memberships.find(
                    (m) => m.id === p.membership_id,
                  );
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-text-primary">
                          {disc?.name ?? 'Disciplina'}
                        </p>
                        <p className="text-xs text-text-secondary">
                          {p.receipt_number ? `${p.receipt_number} · ` : ''}
                          {formatDatePE(p.payment_date)} ·{' '}
                          {PAYMENT_METHOD_LABELS[p.payment_method]}
                          {p.operation_number ? ` · Op. ${p.operation_number}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <p className="text-sm font-bold text-tone-success">
                          {formatCurrency(Number(p.amount), currencySymbol)}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setReceiptData({
                              receiptNumber:
                                p.receipt_number ?? buildReceiptNumber(p.id),
                              organizationName: organization?.name ?? 'NAK MUAY',
                              organizationAddress: organization?.address ?? null,
                              organizationRuc: organization?.ruc ?? null,
                              organizationPhone: organization?.contact_phone ?? null,
                              logoUrl: organization?.logo_url ?? '/logo-nak-muay.jpg',
                              studentName: fullName,
                              studentCode: student.student_code,
                              studentDocumentType: student.document_type ?? null,
                              studentDocumentNumber: student.document_number ?? null,
                              studentPhoneE164: student.phone_e164,
                              disciplineName: disc?.name ?? 'Disciplina',
                              startDate: linkedMembership?.start_date ?? p.payment_date,
                              endDate: linkedMembership?.end_date ?? p.payment_date,
                              durationMonths: linkedMembership?.duration_months ?? 1,
                              paymentDate: p.payment_date,
                              paymentMethod: p.payment_method,
                              operationNumber: p.operation_number ?? null,
                              amount: Number(p.amount),
                              currencySymbol,
                              notes: p.notes ?? linkedMembership?.notes ?? null,
                              isPaid: true,
                            })
                          }
                          title="Descargar o enviar Nota de Venta PDF"
                          className="inline-flex h-7 items-center gap-1 rounded-lg border border-border bg-surface-secondary px-2 text-[11px] font-medium text-text-primary hover:border-brand-blue/50 transition-colors cursor-pointer"
                        >
                          <FileText className="h-3 w-3 text-primary-red" />
                          Nota de venta
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bitácora de eventos */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Historial de Eventos</CardTitle>
            <CardDescription>Auditoría de cambios y operaciones del alumno</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {events.length === 0 ? (
            <EmptyState
              icon={History}
              title="Sin eventos registrados"
              description="Los movimientos importantes quedarán registrados en esta bitácora."
            />
          ) : (
            <div className="divide-y divide-border/70">
              {events.map((ev) => (
                <div key={ev.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <span className="font-medium text-text-primary">
                    {EVENT_LABELS[ev.event_type] ?? ev.event_type}
                  </span>
                  <span className="text-text-secondary">
                    {new Date(ev.created_at).toLocaleString('es-PE', {
                      timeZone: 'America/Lima',
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <StudentFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={updateStudent}
        student={student}
        defaultCountryCode={organization?.default_country_code ?? '+51'}
      />

      <MembershipFormModal
        open={membershipModalOpen}
        onClose={() => setMembershipModalOpen(false)}
        onSubmit={handleCreateMembershipFromDetail}
        students={[student]}
        disciplines={disciplines.filter((d) => d.is_active)}
        existingMemberships={memberships}
        defaultStudentId={student.id}
        currencySymbol={currencySymbol}
      />

      <ReceiptModal
        data={receiptData}
        onClose={() => setReceiptData(null)}
      />

      <ConfirmDialog
        open={confirmArchiveOpen}
        onClose={() => setConfirmArchiveOpen(false)}
        onConfirm={handleConfirmArchive}
        loading={archiving}
        variant={isActive ? 'danger' : 'primary'}
        title={isActive ? 'Archivar Alumno' : 'Reactivar Alumno'}
        description={
          isActive
            ? `¿Deseas archivar a ${fullName} como inactivo? Todo su historial permanecerá intacto.`
            : `¿Deseas reactivar a ${fullName}?`
        }
        confirmLabel={isActive ? 'Sí, archivar' : 'Sí, reactivar'}
      />
    </div>
  );
}
