export interface CountryCodeOption {
  code: string;
  label: string;
  country: string;
}

export const COMMON_COUNTRY_CODES: readonly CountryCodeOption[] = [
  { code: '+51', label: 'Perú (+51)', country: 'PE' },
  { code: '+57', label: 'Colombia (+57)', country: 'CO' },
  { code: '+56', label: 'Chile (+56)', country: 'CL' },
  { code: '+54', label: 'Argentina (+54)', country: 'AR' },
  { code: '+593', label: 'Ecuador (+593)', country: 'EC' },
  { code: '+591', label: 'Bolivia (+591)', country: 'BO' },
  { code: '+55', label: 'Brasil (+55)', country: 'BR' },
  { code: '+52', label: 'México (+52)', country: 'MX' },
  { code: '+58', label: 'Venezuela (+58)', country: 'VE' },
  { code: '+1', label: 'EE. UU. / Canadá (+1)', country: 'US' },
  { code: '+34', label: 'España (+34)', country: 'ES' },
];

export interface NormalizedPhone {
  countryCode: string;
  nationalNumber: string;
  e164: string;
}

const COUNTRY_CODE_REGEX = /^\+[1-9][0-9]{0,3}$/;
const E164_REGEX = /^\+[1-9][0-9]{6,14}$/;

/**
 * Normaliza un número telefónico a formato internacional E.164.
 * - Por defecto utiliza +51 (Perú).
 * - Si el número ingresado ya comienza con `+` (código extranjero), respeta ese código.
 * - Permite separar el prefijo cuando se pasa explícitamente `defaultCountryCode`.
 */
export function normalizePhoneToE164(
  rawPhone: string,
  defaultCountryCode: string = '+51',
): NormalizedPhone {
  const cleanedInput = rawPhone.trim();
  const cleanDefaultCode = defaultCountryCode.trim().startsWith('+')
    ? defaultCountryCode.trim()
    : `+${defaultCountryCode.trim().replace(/\D/g, '')}`;

  if (!COUNTRY_CODE_REGEX.test(cleanDefaultCode)) {
    throw new Error(`Código de país inválido: "${defaultCountryCode}"`);
  }

  // Si empieza con +, detectamos código de país conocido o prefijo de 1-3 dígitos
  if (cleanedInput.startsWith('+')) {
    const digitsOnly = cleanedInput.slice(1).replace(/\D/g, '');
    if (digitsOnly.length < 7 || digitsOnly.length > 15) {
      throw new Error('Número internacional inválido');
    }

    const matchedKnown = [...COMMON_COUNTRY_CODES]
      .sort((a, b) => b.code.length - a.code.length)
      .find((item) => digitsOnly.startsWith(item.code.slice(1)));

    const codeDigits = matchedKnown
      ? matchedKnown.code.slice(1)
      : digitsOnly.slice(0, Math.min(2, digitsOnly.length - 5));

    const countryCode = `+${codeDigits}`;
    const nationalNumber = digitsOnly.slice(codeDigits.length);
    const e164 = `+${digitsOnly}`;

    if (!E164_REGEX.test(e164) || nationalNumber.length < 5) {
      throw new Error('Número internacional inválido');
    }

    return { countryCode, nationalNumber, e164 };
  }

  // Si no empieza con +, limpiamos caracteres de formato y quitamos ceros iniciales locales
  let localDigits = cleanedInput.replace(/\D/g, '');
  const defaultCodeDigits = cleanDefaultCode.slice(1);

  // Si el usuario pegó 51987654321 con código incluido (ej. Perú 51 + 9 dígitos)
  if (
    cleanDefaultCode === '+51' &&
    localDigits.startsWith('51') &&
    localDigits.length === 11
  ) {
    localDigits = localDigits.slice(2);
  } else if (
    localDigits.startsWith('0') &&
    localDigits.length > 9
  ) {
    localDigits = localDigits.replace(/^0+/, '');
  }

  if (cleanDefaultCode === '+51' && !/^9\d{8}$/.test(localDigits)) {
    throw new Error('Ingresa un celular peruano válido de 9 dígitos (ej. 987654321)');
  }

  if (localDigits.length < 5 || localDigits.length > 14) {
    throw new Error('Número telefónico inválido');
  }

  const e164 = `+${defaultCodeDigits}${localDigits}`;
  if (!E164_REGEX.test(e164)) {
    throw new Error('El número no cumple con el formato internacional E.164');
  }

  return {
    countryCode: cleanDefaultCode,
    nationalNumber: localDigits,
    e164,
  };
}

export function interpolateWhatsAppTemplate(
  template: string,
  variables: {
    nombre: string;
    disciplina: string;
    fecha: string;
  },
): string {
  return template
    .replaceAll('[NOMBRE]', variables.nombre.trim())
    .replaceAll('[DISCIPLINA]', variables.disciplina.trim())
    .replaceAll('[FECHA]', variables.fecha.trim());
}

export function buildWhatsAppUrl(phoneE164: string, message: string): string {
  const digits = phoneE164.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) {
    throw new Error(`Teléfono inválido para WhatsApp: "${phoneE164}"`);
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
