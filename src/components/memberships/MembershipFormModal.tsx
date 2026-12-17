import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CreditCard,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { MembershipStatusBadge } from '@/components/ui/MembershipStatusBadge';
import { Modal } from '@/components/ui/Modal';
import {
  membershipFormSchema,
  type MembershipFormValues,
} from '@/schemas/membership';
import type {
  Discipline,
  MembershipWithStatus,
  Student,
} from '@/types/domain';
import {
  calculateMembershipEndDate,
  formatDatePE,
  getTodayInLima,
  isValidIsoDate,
} from '@/utils/date';
import {
  findOverlappingMemberships,
  suggestNextStartDate,
} from '@/utils/membershipHelpers';
import { computeMembershipStatus } from '@/utils/membershipStatus';
import { generateUuid } from '@/utils/uuid';

interface MembershipFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (
    values: MembershipFormValues,
    idempotencyKey: string,
  ) => Promise<void>;
  students: Student[];
  disciplines: Discipline[];
  existingMemberships: MembershipWithStatus[];
  editingMembership?: MembershipWithStatus | null;
  defaultStudentId?: string;
  defaultDisciplineId?: string;
  currencySymbol?: string;
}

const QUICK_MONTHS = [1, 2, 3, 6, 12] as const;

export function MembershipFormModal({
  open,
  onClose,
  onSubmit,
  students,
  disciplines,
  existingMemberships,
  editingMembership = null,
  defaultStudentId,
  defaultDisciplineId,
  currencySymbol = 'S/',
}: MembershipFormModalProps) {
  const isEditing = Boolean(editingMembership);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    generateUuid(),
  );

  const todayLima = getTodayInLima();

  const sortedStudents = useMemo(
    () =>
      [...students].sort((a, b) => {
        if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
        return `${a.first_name} ${a.last_name}`.localeCompare(
          `${b.first_name} ${b.last_name}`,
        );
      }),
    [students],
  );

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<MembershipFormValues>({
    resolver: zodResolver(membershipFormSchema),
    defaultValues: {
      studentId: '',
      disciplineId: '',
      enrolledAt: todayLima,
      startDate: todayLima,
      durationMonths: 1,
      agreedPrice: 0,
      notes: '',
      recordPaymentNow: true,
      paymentDate: todayLima,
      paymentMethod: 'efectivo',
      operationNumber: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    setSubmitError(null);
    setIdempotencyKey(generateUuid());

    if (editingMembership) {
      reset({
        studentId: editingMembership.student_id,
        disciplineId: editingMembership.discipline_id,
        enrolledAt: editingMembership.enrolled_at,
        startDate: editingMembership.start_date,
        durationMonths: editingMembership.duration_months,
        agreedPrice: Number(editingMembership.agreed_price),
        notes: editingMembership.notes ?? '',
        recordPaymentNow: false,
        paymentDate: todayLima,
        paymentMethod: 'efectivo',
        operationNumber: '',
      });
    } else {
      const initialStudentId =
        defaultStudentId ?? sortedStudents[0]?.id ?? '';
      const initialDisciplineId =
        defaultDisciplineId ?? disciplines[0]?.id ?? '';

      reset({
        studentId: initialStudentId,
        disciplineId: initialDisciplineId,
        enrolledAt: todayLima,
        startDate: todayLima,
        durationMonths: 1,
        agreedPrice: 0,
        notes: '',
        recordPaymentNow: true,
        paymentDate: todayLima,
        paymentMethod: 'efectivo',
        operationNumber: '',
      });
    }
  }, [
    defaultDisciplineId,
    defaultStudentId,
    disciplines,
    editingMembership,
    open,
    reset,
    sortedStudents,
    todayLima,
  ]);

  const watchedStudentId = watch('studentId');
  const watchedDisciplineId = watch('disciplineId');
  const watchedStartDate = watch('startDate');
  const watchedDuration = watch('durationMonths');
  const watchedRecordPayment = watch('recordPaymentNow');

  const computedPreview = useMemo(() => {
    if (
      !isValidIsoDate(watchedStartDate) ||
      !Number.isInteger(watchedDuration) ||
      watchedDuration < 1 ||
      watchedDuration > 120
    ) {
      return null;
    }
    const endDate = calculateMembershipEndDate(watchedStartDate, watchedDuration);
    const dynamic = computeMembershipStatus(
      {
        status: 'active',
        startDate: watchedStartDate,
        endDate,
      },
      todayLima,
    );
    return { endDate, dynamic };
  }, [todayLima, watchedDuration, watchedStartDate]);

  const suggestedRenewalDate = useMemo(() => {
    if (isEditing || !watchedStudentId || !watchedDisciplineId) return null;
    return suggestNextStartDate(
      existingMemberships,
      watchedStudentId,
      watchedDisciplineId,
      todayLima,
    );
  }, [
    existingMemberships,
    isEditing,
    todayLima,
    watchedDisciplineId,
    watchedStudentId,
  ]);

  const overlappingMemberships = useMemo(() => {
    if (!computedPreview || !watchedStudentId || !watchedDisciplineId) return [];
    return findOverlappingMemberships(existingMemberships, {
      studentId: watchedStudentId,
      disciplineId: watchedDisciplineId,
      startDate: watchedStartDate,
      endDate: computedPreview.endDate,
      excludeMembershipId: editingMembership?.id,
    });
  }, [
    computedPreview,
    editingMembership?.id,
    existingMemberships,
    watchedDisciplineId,
    watchedStartDate,
    watchedStudentId,
  ]);

  const handleFormSubmit = async (values: MembershipFormValues) => {
    setSubmitError(null);
    const derivedEnrolledAt = editingMembership
      ? editingMembership.enrolled_at
      : values.recordPaymentNow && isValidIsoDate(values.paymentDate)
        ? values.paymentDate
        : values.startDate;
    try {
      await onSubmit({ ...values, enrolledAt: derivedEnrolledAt }, idempotencyKey);
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'No se pudo guardar la membresía.',
      );
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Editar Membresía' : 'Nueva Membresía / Matrícula'}
      description={
        isEditing
          ? 'Ajusta la fecha de inicio, duración o precio. El vencimiento se recalculará automáticamente.'
          : 'Cada disciplina es independiente. Elige manualmente la fecha de inicio (pasada, hoy o futura).'
      }
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
        {submitError && (
          <div className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs text-danger">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
              Alumno *
            </label>
            <select
              disabled={isEditing}
              {...register('studentId')}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary disabled:opacity-60 focus:border-primary-red focus:outline-none"
            >
              <option value="">Selecciona un alumno</option>
              {sortedStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.first_name} {s.last_name} ({s.student_code})
                  {s.status === 'inactive' ? ' [Inactivo]' : ''}
                </option>
              ))}
            </select>
            {errors.studentId && (
              <p className="mt-1 text-xs text-danger">{errors.studentId.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
              Disciplina *
            </label>
            <select
              disabled={isEditing}
              {...register('disciplineId')}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary disabled:opacity-60 focus:border-primary-red focus:outline-none"
            >
              <option value="">Selecciona una disciplina</option>
              {disciplines.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            {errors.disciplineId && (
              <p className="mt-1 text-xs text-danger">
                {errors.disciplineId.message}
              </p>
            )}
          </div>
        </div>

        {/* Fecha de inicio manual + duración flexible */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-medium uppercase tracking-wider text-text-secondary">
                Fecha de inicio de clases *
              </label>
              {suggestedRenewalDate && suggestedRenewalDate !== watchedStartDate && (
                <button
                  type="button"
                  onClick={() =>
                    setValue('startDate', suggestedRenewalDate, {
                      shouldValidate: true,
                    })
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary-red hover:underline cursor-pointer"
                >
                  <Sparkles className="h-3 w-3" />
                  Usar {formatDatePE(suggestedRenewalDate)}
                </button>
              )}
            </div>
            <input
              type="date"
              {...register('startDate')}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            />
            {errors.startDate && (
              <p className="mt-1 text-xs text-danger">{errors.startDate.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
              Duración (meses enteros) *
            </label>
            <input
              type="number"
              min={1}
              max={120}
              step={1}
              {...register('durationMonths', { valueAsNumber: true })}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_MONTHS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() =>
                    setValue('durationMonths', m, { shouldValidate: true })
                  }
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    watchedDuration === m
                      ? 'border-primary-red bg-primary-red/20 text-text-primary'
                      : 'border-border bg-surface-secondary text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {m} {m === 1 ? 'mes' : 'meses'}
                </button>
              ))}
            </div>
            {errors.durationMonths && (
              <p className="mt-1 text-xs text-danger">
                {errors.durationMonths.message}
              </p>
            )}
          </div>
        </div>

        {/* Previsualización automática del vencimiento */}
        {computedPreview && (
          <div className="rounded-xl border border-border bg-surface-secondary/50 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-red/15 text-primary-red">
                <Calendar className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-text-secondary">
                  Vencimiento calculado (límite exclusivo)
                </p>
                <p className="text-sm font-bold text-text-primary">
                  {formatDatePE(computedPreview.endDate)} · {watchedDuration}{' '}
                  {watchedDuration === 1 ? 'mes' : 'meses'}
                </p>
              </div>
            </div>
            <MembershipStatusBadge status={computedPreview.dynamic.status} />
          </div>
        )}

        {/* Advertencia no bloqueante por cruce en la misma disciplina */}
        {overlappingMemberships.length > 0 && (
          <div className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 p-3.5 text-xs text-warning">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                Aviso: cruce de fechas en la misma disciplina
              </p>
              <p className="mt-0.5 text-text-secondary">
                Este alumno ya tiene {overlappingMemberships.length}{' '}
                {overlappingMemberships.length === 1
                  ? 'membresía vigente/programada'
                  : 'membresías vigentes/programadas'}{' '}
                que se cruza con este rango (ej.{' '}
                {formatDatePE(overlappingMemberships[0].start_date)} al{' '}
                {formatDatePE(overlappingMemberships[0].end_date)}). Puedes continuar si es intencional.
              </p>
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
            Precio acordado ({currencySymbol}) *
          </label>
          <input
            type="number"
            min={0}
            step="0.01"
            placeholder="180.00"
            {...register('agreedPrice', { valueAsNumber: true })}
            className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
          />
          {errors.agreedPrice && (
            <p className="mt-1 text-xs text-danger">
              {errors.agreedPrice.message}
            </p>
          )}
        </div>

        {/* Opción de registrar pago inmediato en transacción atómica */}
        {!isEditing && (
          <div className="rounded-xl border border-border bg-surface-secondary/40 p-4 space-y-3">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="flex items-center gap-2 text-xs font-semibold text-text-primary">
                <CreditCard className="h-4 w-4 text-primary-red" />
                Registrar pago ahora (operación atómica)
              </span>
              <input
                type="checkbox"
                {...register('recordPaymentNow')}
                className="h-4 w-4 accent-primary-red rounded cursor-pointer"
              />
            </label>

            {watchedRecordPayment && (
              <div className="space-y-3 pt-2 border-t border-border/70">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-medium uppercase tracking-wider text-text-secondary mb-1">
                      Método de pago
                    </label>
                    <select
                      {...register('paymentMethod')}
                      className="w-full rounded-xl border border-border bg-surface-secondary px-3 py-2 text-sm text-text-primary focus:border-primary-red focus:outline-none"
                    >
                      <option value="efectivo">Efectivo</option>
                      <option value="yape">Yape</option>
                      <option value="plin">Plin</option>
                      <option value="transferencia">Transferencia</option>
                      <option value="otro">Otro</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium uppercase tracking-wider text-text-secondary mb-1">
                      Fecha de pago
                    </label>
                    <input
                      type="date"
                      {...register('paymentDate')}
                      className="w-full rounded-xl border border-border bg-surface-secondary px-3 py-2 text-sm text-text-primary focus:border-primary-red focus:outline-none"
                    />
                    {errors.paymentDate && (
                      <p className="mt-1 text-xs text-danger">
                        {errors.paymentDate.message}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium uppercase tracking-wider text-text-secondary mb-1">
                    N° de operación (opcional — Yape / Plin / Transf.)
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. 482910"
                    {...register('operationNumber')}
                    className="w-full rounded-xl border border-border bg-surface-secondary px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary/50 focus:border-primary-red focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
            Observaciones (opcional)
          </label>
          <textarea
            rows={2}
            placeholder="Acuerdos especiales, días de tolerancia acordados, etc."
            {...register('notes')}
            className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary/50 focus:border-primary-red focus:outline-none"
          />
          {errors.notes && (
            <p className="mt-1 text-xs text-danger">{errors.notes.message}</p>
          )}
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2 border-t border-border">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? 'Guardando...'
              : isEditing
                ? 'Guardar cambios'
                : watchedRecordPayment
                  ? 'Crear membresía y pago'
                  : 'Crear membresía'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
