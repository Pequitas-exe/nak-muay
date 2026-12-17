import { z } from 'zod';
import { isValidIsoDate } from '@/utils/date';
import { normalizePhoneToE164 } from '@/utils/phone';

export const studentFormSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(2, 'Ingresa al menos 2 caracteres en nombres')
      .max(80, 'Máximo 80 caracteres'),
    lastName: z
      .string()
      .trim()
      .min(2, 'Ingresa al menos 2 caracteres en apellidos')
      .max(80, 'Máximo 80 caracteres'),
    phoneCountryCode: z
      .string()
      .trim()
      .regex(/^\+[1-9][0-9]{0,3}$/, 'Código de país inválido (ej. +51)'),
    phoneNumber: z
      .string()
      .trim()
      .min(5, 'Ingresa un número de teléfono válido'),
    email: z
      .string()
      .trim()
      .refine(
        (val) => val === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
        'Correo electrónico inválido',
      ),
    birthDate: z
      .string()
      .refine((val) => val === '' || isValidIsoDate(val), 'Fecha de nacimiento inválida'),
    registeredAt: z
      .string()
      .refine(isValidIsoDate, 'Fecha de registro inválida'),
    notes: z.string().trim().max(1000, 'Máximo 1000 caracteres'),
    status: z.enum(['active', 'inactive']),
  })
  .superRefine((data, ctx) => {
    try {
      normalizePhoneToE164(data.phoneNumber, data.phoneCountryCode);
    } catch (error) {
      ctx.addIssue({
        code: 'custom',
        path: ['phoneNumber'],
        message:
          error instanceof Error ? error.message : 'Número telefónico inválido',
      });
    }
  });

export type StudentFormValues = z.infer<typeof studentFormSchema>;
