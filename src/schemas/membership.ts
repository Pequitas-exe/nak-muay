import { z } from 'zod';
import { isValidIsoDate } from '@/utils/date';
import { paymentMethodValues } from './payment';

export const membershipFormSchema = z
  .object({
    studentId: z.string().uuid('Selecciona un alumno válido'),
    disciplineId: z.string().uuid('Selecciona una disciplina válida'),
    enrolledAt: z
      .string()
      .refine(isValidIsoDate, 'Fecha de matrícula inválida'),
    startDate: z
      .string()
      .refine(isValidIsoDate, 'Fecha de inicio inválida'),
    durationMonths: z
      .number({ error: 'Ingresa una duración válida en meses' })
      .int('La duración debe ser un número entero de meses')
      .min(1, 'Mínimo 1 mes')
      .max(120, 'Máximo 120 meses'),
    agreedPrice: z
      .number({ error: 'Ingresa un monto válido' })
      .min(0, 'El precio no puede ser negativo'),
    notes: z.string().trim().max(1000, 'Máximo 1000 caracteres'),
    recordPaymentNow: z.boolean(),
    paymentDate: z.string(),
    paymentMethod: z.enum(paymentMethodValues),
    operationNumber: z.string().trim().max(60, 'Máximo 60 caracteres'),
  })
  .superRefine((data, ctx) => {
    if (data.recordPaymentNow && !isValidIsoDate(data.paymentDate)) {
      ctx.addIssue({
        code: 'custom',
        path: ['paymentDate'],
        message: 'Fecha de pago inválida',
      });
    }
  });

export type MembershipFormValues = z.infer<typeof membershipFormSchema>;
