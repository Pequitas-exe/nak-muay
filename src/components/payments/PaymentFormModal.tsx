import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { MembershipStatusBadge } from '@/components/ui/MembershipStatusBadge';
import { Modal } from '@/components/ui/Modal';
import { paymentFormSchema, type PaymentFormValues } from '@/schemas/payment';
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
import { PAYMENT_METHOD_LABELS } from '@/utils/paymentHelpers';
import { generateUuid } from '@/utils/uuid';

interface PaymentFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (
    values: PaymentFormValues,
    idempotencyKey: string,
  ) => Promise<void>;
  students: Student[];
  disciplines: Discipline[];
  existingMemberships: MembershipWithStatus[];
  defaultStudentId?: string;
  defaultDisciplineId?: string;
  currencySymbol?: string;
}

const QUICK_MONTHS = [1, 2, 3, 6, 12] as const;

export function PaymentFormModal({
  open,
  onClose,
  onSubmit,
  students,
  disciplines,
  existingMemberships,
  defaultStudentId,
  defaultDisciplineId,
  currencySymbol = 'S/',
}: PaymentFormModalProps) {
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
  } = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentFormSchema),
    defaultValues: {
      studentId: '',
      disciplineId: '',
      paymentDate: todayLima,
      startDate: todayLima,
      durationMonths: 1,
      amount: 0,
      paymentMethod: 'efectivo',
      notes: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    setSubmitError(null);
    setIdempotencyKey(generateUuid());

    const initialStudentId = defaultStudentId ?? sortedStudents[0]?.id ?? '';
    const initialDisciplineId =
      defaultDisciplineId ?? disciplines[0]?.id ?? '';
    const suggested =
      initialStudentId && initialDisciplineId
        ? suggestNextStartDate(
            existingMemberships,
            initialStudentId,
            initialDisciplineId,
            todayLima,
          )
        : null;

    reset({
      studentId: initialStudentId,
      disciplineId: initialDisciplineId,
      paymentDate: todayLima,
      startDate: suggested ?? todayLima,
      durationMonths: 1,
      amount: 0,
      paymentMethod: 'efectivo',
      notes: '',
    });
  }, [
    defaultDisciplineId,
    defaultStudentId,
    disciplines,
    existingMemberships,
    open,
    reset,
    sortedStudents,
    todayLima,
  ]);

  const watchedStudentId = watch('studentId');
  const watchedDisciplineId = watch('disciplineId');
  const watchedStartDate = watch('startDate');
  const watchedDuration = watch('durationMonths');

  const isRenewal = useMemo(() => {
    if (!watchedStudentId || !watchedDisciplineId) return false;
    return existingMemberships.some(
      (m) =>
        m.student_id === watchedStudentId &&
        m.discipline_id === watchedDisciplineId,
    );
  }, [existingMemberships, watchedDisciplineId, watchedStudentId]);

  const suggestedRenewalDate = useMemo(() => {
    if (!watchedStudentId || !watchedDisciplineId) return null;
    return suggestNextStartDate(
      existingMemberships,
      watchedStudentId,
      watchedDisciplineId,
      todayLima,
    );
  }, [existingMemberships, todayLima, watchedDisciplineId, watchedStudentId]);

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

  const overlappingMemberships = useMemo(() => {
    if (!computedPreview || !watchedStudentId || !watchedDisciplineId) return [];
    return findOverlappingMemberships(existingMemberships, {
      studentId: watchedStudentId,
      disciplineId: watchedDisciplineId,
      startDate: watchedStartDate,
      endDate: computedPreview.endDate,
    });
  }, [
    computedPreview,
    existingMemberships,
    watchedDisciplineId,
    watchedStartDate,
    watchedStudentId,
  ]);

  const handleFormSubmit = async (values: PaymentFormValues) => {
    setSubmitError(null);
    try {
      await onSubmit(values, idempotencyKey);
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'No se pudo registrar el pago.',
      );
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Registrar Pago / Renovación"
      description="Cada pago genera un registro histórico independiente y crea la membresía de la disciplina seleccionada."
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
              {...register('studentId')}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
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
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-medium uppercase tracking-wider text-text-secondary">
                Disciplina *
              </label>
              {watchedStudentId && watchedDisciplineId && (
                <Badge tone={isRenewal ? 'info' : 'red'}>
                  <RefreshCw className="h-3 w-3" />
                  {isRenewal ? 'Renovación' : 'Primera inscripción'}
                </Badge>
              )}
            </div>
            <select
              {...register('disciplineId')}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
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

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
              Fecha de pago *
            </label>
            <input
              type="date"
              {...register('paymentDate')}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            />
            {errors.paymentDate && (
              <p className="mt-1 text-xs text-danger">
                {errors.paymentDate.message}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-medium uppercase tracking-wider text-text-secondary">
                Inicio de membresía (manual) *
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
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
              Meses contratados *
            </label>
            <input
              type="number"
              min={1}
              max={120}
              step={1}
              {...register('durationMonths', { valueAsNumber: true })}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-1">
              {QUICK_MONTHS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() =>
                    setValue('durationMonths', m, { shouldValidate: true })
                  }
                  className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                    watchedDuration === m
                      ? 'border-primary-red bg-primary-red/20 text-text-primary'
                      : 'border-border bg-surface-secondary text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {m}m
                </button>
              ))}
            </div>
            {errors.durationMonths && (
              <p className="mt-1 text-xs text-danger">
                {errors.durationMonths.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
              Monto recibido ({currencySymbol}) *
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              placeholder="180.00"
              {...register('amount', { valueAsNumber: true })}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            />
            {errors.amount && (
              <p className="mt-1 text-xs text-danger">{errors.amount.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
              Método de pago *
            </label>
            <select
              {...register('paymentMethod')}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            >
              {(Object.keys(PAYMENT_METHOD_LABELS) as Array<keyof typeof PAYMENT_METHOD_LABELS>).map(
                (key) => (
                  <option key={key} value={key}>
                    {PAYMENT_METHOD_LABELS[key]}
                  </option>
                ),
              )}
            </select>
            {errors.paymentMethod && (
              <p className="mt-1 text-xs text-danger">
                {errors.paymentMethod.message}
              </p>
            )}
          </div>
        </div>

        {/* Previsualización de vencimiento */}
        {computedPreview && (
          <div className="rounded-xl border border-border bg-surface-secondary/50 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-red/15 text-primary-red">
                <Calendar className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-text-secondary">
                  Vencimiento automático de esta membresía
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

        {overlappingMemberships.length > 0 && (
          <div className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 p-3.5 text-xs text-warning">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                Aviso: cruce de fechas en la misma disciplina
              </p>
              <p className="mt-0.5 text-text-secondary">
                Ya existe un período del{' '}
                {formatDatePE(overlappingMemberships[0].start_date)} al{' '}
                {formatDatePE(overlappingMemberships[0].end_date)}. Si deseas que
                inicie después de vencer, usa el botón rápido de fecha sugerida.
              </p>
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
            Observaciones (opcional)
          </label>
          <textarea
            rows={2}
            placeholder="Nro. de operación Yape/Plin, descuento acordado, etc."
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
            {isSubmitting ? 'Registrando pago...' : 'Confirmar y registrar pago'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
