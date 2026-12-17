import { z } from 'zod';
import { isValidIsoDate } from '@/utils/date';
import { normalizePhoneToE164 } from '@/utils/phone';

export const studentDocumentTypeValues = ['DNI', 'CE', 'PASAPORTE'] as const;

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
    documentType: z.enum(studentDocumentTypeValues),
    documentNumber: z
      .string()
      .trim()
      .max(20, 'Máximo 20 caracteres'),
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
    emergencyContactName: z
      .string()
      .trim()
      .max(100, 'Máximo 100 caracteres'),
    emergencyContactPhone: z
      .string()
      .trim()
      .max(30, 'Máximo 30 caracteres'),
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

    if (data.documentNumber !== '') {
      if (data.documentType === 'DNI' && !/^\d{8}$/.test(data.documentNumber)) {
        ctx.addIssue({
          code: 'custom',
          path: ['documentNumber'],
          message: 'El DNI debe tener exactamente 8 dígitos numéricos',
        });
      } else if (
        data.documentType === 'CE' &&
        !/^[A-Za-z0-9-]{6,12}$/.test(data.documentNumber)
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['documentNumber'],
          message: 'El Carnet de Extranjería debe tener entre 6 y 12 caracteres',
        });
      } else if (
        data.documentType === 'PASAPORTE' &&
        !/^[A-Za-z0-9-]{6,12}$/.test(data.documentNumber)
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['documentNumber'],
          message: 'El Pasaporte debe tener entre 6 y 12 caracteres',
        });
      }
    }
  });

export type StudentFormValues = z.infer<typeof studentFormSchema>;
