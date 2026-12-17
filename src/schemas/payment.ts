import { z } from 'zod';
import { isValidIsoDate } from '@/utils/date';

export const paymentMethodValues = [
  'efectivo',
  'yape',
  'plin',
  'transferencia',
  'otro',
] as const;

export const paymentFormSchema = z.object({
  studentId: z.string().uuid('Selecciona un alumno válido'),
  disciplineId: z.string().uuid('Selecciona una disciplina válida'),
  paymentDate: z
    .string()
    .refine(isValidIsoDate, 'Fecha de pago inválida'),
  startDate: z
    .string()
    .refine(isValidIsoDate, 'Fecha de inicio inválida'),
  durationMonths: z
    .number({ error: 'Ingresa una duración válida en meses' })
    .int('La duración debe ser un número entero de meses')
    .min(1, 'Mínimo 1 mes')
    .max(120, 'Máximo 120 meses'),
  amount: z
    .number({ error: 'Ingresa un monto válido' })
    .min(0, 'El monto no puede ser negativo'),
  paymentMethod: z.enum(paymentMethodValues),
  notes: z.string().trim().max(1000, 'Máximo 1000 caracteres'),
});

export type PaymentFormValues = z.infer<typeof paymentFormSchema>;
