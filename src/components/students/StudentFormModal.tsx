import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Phone } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { studentFormSchema, type StudentFormValues } from '@/schemas/student';
import type { Student } from '@/types/domain';
import { getTodayInLima } from '@/utils/date';
import { COMMON_COUNTRY_CODES, normalizePhoneToE164 } from '@/utils/phone';

interface StudentFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: StudentFormValues) => Promise<void>;
  student?: Student | null;
  defaultCountryCode?: string;
}

export function StudentFormModal({
  open,
  onClose,
  onSubmit,
  student = null,
  defaultCountryCode = '+51',
}: StudentFormModalProps) {
  const isEditing = Boolean(student);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [useCustomCode, setUseCustomCode] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<StudentFormValues>({
    resolver: zodResolver(studentFormSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      documentType: 'DNI',
      documentNumber: '',
      phoneCountryCode: defaultCountryCode,
      phoneNumber: '',
      email: '',
      birthDate: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      registeredAt: getTodayInLima(),
      notes: '',
      status: 'active',
    },
  });

  useEffect(() => {
    if (!open) return;
    setSubmitError(null);

    if (student) {
      const isKnownCode = COMMON_COUNTRY_CODES.some(
        (c) => c.code === student.phone_country_code,
      );
      setUseCustomCode(!isKnownCode);
      reset({
        firstName: student.first_name,
        lastName: student.last_name,
        documentType: student.document_type ?? 'DNI',
        documentNumber: student.document_number ?? '',
        phoneCountryCode: student.phone_country_code,
        phoneNumber: student.phone_number,
        email: student.email ?? '',
        birthDate: student.birth_date ?? '',
        emergencyContactName: student.emergency_contact_name ?? '',
        emergencyContactPhone: student.emergency_contact_phone ?? '',
        registeredAt: student.registered_at,
        notes: student.notes ?? '',
        status: student.status,
      });
    } else {
      const isKnownDefault = COMMON_COUNTRY_CODES.some(
        (c) => c.code === defaultCountryCode,
      );
      setUseCustomCode(!isKnownDefault);
      reset({
        firstName: '',
        lastName: '',
        documentType: 'DNI',
        documentNumber: '',
        phoneCountryCode: defaultCountryCode,
        phoneNumber: '',
        email: '',
        birthDate: '',
        emergencyContactName: '',
        emergencyContactPhone: '',
        registeredAt: getTodayInLima(),
        notes: '',
        status: 'active',
      });
    }
  }, [defaultCountryCode, open, reset, student]);

  const watchedCode = watch('phoneCountryCode');
  const watchedNumber = watch('phoneNumber');
  const watchedDocType = watch('documentType');

  let previewE164: string | null = null;
  try {
    if (watchedNumber.trim().length >= 5) {
      previewE164 = normalizePhoneToE164(watchedNumber, watchedCode).e164;
    }
  } catch {
    previewE164 = null;
  }

  const handleFormSubmit = async (values: StudentFormValues) => {
    setSubmitError(null);
    try {
      await onSubmit(values);
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'No se pudo guardar el alumno.',
      );
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Editar Alumno' : 'Registrar Alumno'}
      description={
        isEditing
          ? `Actualiza los datos de ${student?.first_name} ${student?.last_name} (${student?.student_code}).`
          : 'El código único del alumno (NM-XXXX) se generará automáticamente.'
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
              Nombres *
            </label>
            <input
              type="text"
              placeholder="Ej. Carlos Alberto"
              {...register('firstName')}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary/50 focus:border-primary-red focus:outline-none"
            />
            {errors.firstName && (
              <p className="mt-1 text-xs text-danger">{errors.firstName.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
              Apellidos *
            </label>
            <input
              type="text"
              placeholder="Ej. Mendoza Quispe"
              {...register('lastName')}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary/50 focus:border-primary-red focus:outline-none"
            />
            {errors.lastName && (
              <p className="mt-1 text-xs text-danger">{errors.lastName.message}</p>
            )}
          </div>
        </div>

        {/* Documento de identidad opcional (DNI / CE / Pasaporte para Notas de Venta) */}
        <div className="grid gap-4 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
              Documento (opcional)
            </label>
            <select
              {...register('documentType')}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            >
              <option value="DNI">DNI (Perú)</option>
              <option value="CE">Carnet de Extranjería</option>
              <option value="PASAPORTE">Pasaporte</option>
            </select>
          </div>

          <div className="sm:col-span-7">
            <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
              N° de {watchedDocType === 'DNI' ? 'DNI' : watchedDocType === 'CE' ? 'Carnet de Extranjería' : 'Pasaporte'}
            </label>
            <input
              type="text"
              inputMode={watchedDocType === 'DNI' ? 'numeric' : 'text'}
              placeholder={
                watchedDocType === 'DNI'
                  ? 'Ej. 71234567 (8 dígitos)'
                  : watchedDocType === 'CE'
                    ? 'Ej. 001234567'
                    : 'Ej. AB123456'
              }
              {...register('documentNumber')}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary/50 focus:border-primary-red focus:outline-none"
            />
            {errors.documentNumber && (
              <p className="mt-1 text-xs text-danger">
                {errors.documentNumber.message}
              </p>
            )}
          </div>
        </div>

        {/* Teléfono con selector de país (+51 por defecto, editable para extranjeros) */}
        <div className="rounded-xl border border-border bg-surface-secondary/40 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-primary-red" />
              Teléfono / WhatsApp *
            </span>
            {previewE164 && (
              <span className="text-[11px] font-medium text-success">
                WhatsApp listo: {previewE164}
              </span>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <select
                aria-label="Código de país"
                value={useCustomCode ? 'CUSTOM' : watchedCode}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'CUSTOM') {
                    setUseCustomCode(true);
                  } else {
                    setUseCustomCode(false);
                    setValue('phoneCountryCode', val, { shouldValidate: true });
                  }
                }}
                className="w-full rounded-xl border border-border bg-surface-secondary px-3 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
              >
                {COMMON_COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
                <option value="CUSTOM">Otro código internacional (+XX)</option>
              </select>
            </div>

            {useCustomCode && (
              <div className="sm:col-span-3">
                <input
                  type="text"
                  placeholder="+595"
                  aria-label="Código internacional personalizado"
                  {...register('phoneCountryCode')}
                  className="w-full rounded-xl border border-border bg-surface-secondary px-3 py-2.5 text-sm text-text-primary placeholder:text-text-secondary/50 focus:border-primary-red focus:outline-none"
                />
              </div>
            )}

            <div className={useCustomCode ? 'sm:col-span-4' : 'sm:col-span-7'}>
              <input
                type="tel"
                inputMode="tel"
                placeholder={watchedCode === '+51' ? '987654321' : 'Número sin prefijo'}
                {...register('phoneNumber')}
                className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary/50 focus:border-primary-red focus:outline-none"
              />
            </div>
          </div>

          {(errors.phoneCountryCode || errors.phoneNumber) && (
            <p className="text-xs text-danger">
              {errors.phoneCountryCode?.message || errors.phoneNumber?.message}
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
              Correo electrónico (opcional)
            </label>
            <input
              type="email"
              placeholder="alumno@correo.com"
              {...register('email')}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary/50 focus:border-primary-red focus:outline-none"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-danger">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
              Fecha de nacimiento (opcional)
            </label>
            <input
              type="date"
              {...register('birthDate')}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            />
            {errors.birthDate && (
              <p className="mt-1 text-xs text-danger">{errors.birthDate.message}</p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
              Fecha de registro *
            </label>
            <input
              type="date"
              {...register('registeredAt')}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            />
            {errors.registeredAt && (
              <p className="mt-1 text-xs text-danger">{errors.registeredAt.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
              Estado
            </label>
            <select
              {...register('status')}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            >
              <option value="active">Activo</option>
              <option value="inactive">Inactivo</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
              Contacto de emergencia (opcional)
            </label>
            <input
              type="text"
              placeholder="Nombre del familiar o contacto"
              {...register('emergencyContactName')}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary/50 focus:border-primary-red focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
              Teléfono de emergencia (opcional)
            </label>
            <input
              type="tel"
              inputMode="tel"
              placeholder="Ej. 987654321"
              {...register('emergencyContactPhone')}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary/50 focus:border-primary-red focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
            Observaciones (opcional)
          </label>
          <textarea
            rows={3}
            placeholder="Lesiones previas, horario preferido, nivel, etc."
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
                : 'Registrar alumno'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
