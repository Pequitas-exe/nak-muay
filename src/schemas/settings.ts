import { z } from 'zod';

function isValidOptionalUrl(value: string): boolean {
  if (value.trim() === '') return true;
  if (value.startsWith('/')) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const organizationSettingsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Ingresa al menos 2 caracteres para el nombre de la academia')
    .max(80, 'Máximo 80 caracteres'),
  logoUrl: z
    .string()
    .trim()
    .refine(isValidOptionalUrl, 'Ingresa una ruta local (/...) o URL http(s) válida'),
  address: z.string().trim().max(200, 'Máximo 200 caracteres'),
  ruc: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || /^\d{11}$/.test(val),
      'El RUC debe tener 11 dígitos numéricos',
    ),
  contactPhone: z.string().trim().max(30, 'Máximo 30 caracteres'),
  instagramUrl: z
    .string()
    .trim()
    .refine(isValidOptionalUrl, 'URL de Instagram inválida'),
  facebookUrl: z
    .string()
    .trim()
    .refine(isValidOptionalUrl, 'URL de Facebook inválida'),
  currency: z
    .string()
    .trim()
    .min(3, 'Código de moneda requerido (ej. PEN)')
    .max(5, 'Máximo 5 caracteres'),
  currencySymbol: z
    .string()
    .trim()
    .min(1, 'Símbolo requerido (ej. S/)')
    .max(5, 'Máximo 5 caracteres'),
  timezone: z.string().trim().min(3, 'Zona horaria requerida'),
  defaultCountryCode: z
    .string()
    .trim()
    .regex(/^\+[1-9][0-9]{0,3}$/, 'Código de país inválido (ej. +51)'),
});

export const whatsappTemplatesSchema = z.object({
  whatsappTemplateExpired: z
    .string()
    .trim()
    .min(10, 'La plantilla de membresía vencida es demasiado corta')
    .max(2000, 'Máximo 2000 caracteres'),
  whatsappTemplateExpiring: z
    .string()
    .trim()
    .min(10, 'La plantilla de próximo vencimiento es demasiado corta')
    .max(2000, 'Máximo 2000 caracteres'),
});

export const disciplineFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Ingresa al menos 2 caracteres')
    .max(60, 'Máximo 60 caracteres'),
  description: z.string().trim().max(250, 'Máximo 250 caracteres'),
  colorHex: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Color hexadecimal inválido (ej. #E53935)'),
  isActive: z.boolean(),
});

export const adminProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Ingresa tu nombre completo')
    .max(100, 'Máximo 100 caracteres'),
  phone: z.string().trim().max(30, 'Máximo 30 caracteres'),
});

export type OrganizationSettingsValues = z.infer<typeof organizationSettingsSchema>;
export type WhatsAppTemplatesValues = z.infer<typeof whatsappTemplatesSchema>;
export type DisciplineFormValues = z.infer<typeof disciplineFormSchema>;
export type AdminProfileValues = z.infer<typeof adminProfileSchema>;
