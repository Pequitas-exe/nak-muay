import { describe, expect, it } from 'vitest';
import {
  buildWhatsAppUrl,
  interpolateWhatsAppTemplate,
  normalizePhoneToE164,
} from '@/utils/phone';

describe('normalizePhoneToE164', () => {
  it('normaliza números peruanos con +51 por defecto', () => {
    expect(normalizePhoneToE164('987654321')).toEqual({
      countryCode: '+51',
      nationalNumber: '987654321',
      e164: '+51987654321',
    });

    expect(normalizePhoneToE164('987 654 321')).toEqual({
      countryCode: '+51',
      nationalNumber: '987654321',
      e164: '+51987654321',
    });

    expect(normalizePhoneToE164('51 987-654-321')).toEqual({
      countryCode: '+51',
      nationalNumber: '987654321',
      e164: '+51987654321',
    });
  });

  it('permite números de otros países mediante selector o prefijo +XX', () => {
    expect(normalizePhoneToE164('+57 300 123 4567')).toEqual({
      countryCode: '+57',
      nationalNumber: '3001234567',
      e164: '+573001234567',
    });

    expect(normalizePhoneToE164('612345678', '+34')).toEqual({
      countryCode: '+34',
      nationalNumber: '612345678',
      e164: '+34612345678',
    });

    expect(normalizePhoneToE164('3055551234', '+1')).toEqual({
      countryCode: '+1',
      nationalNumber: '3055551234',
      e164: '+13055551234',
    });
  });

  it('rechaza números inválidos', () => {
    expect(() => normalizePhoneToE164('12345')).toThrow();
    expect(() => normalizePhoneToE164('887654321', '+51')).toThrow();
  });
});

describe('WhatsApp URL e interpolación', () => {
  it('reemplaza los marcadores y codifica el enlace wa.me correctamente', () => {
    const template =
      'Hola [NOMBRE] 👋\nTu membresía de [DISCIPLINA] vence el [FECHA].';
    const message = interpolateWhatsAppTemplate(template, {
      nombre: 'Carlos Mendoza',
      disciplina: 'Muay Thai',
      fecha: '15/03/2027',
    });

    expect(message).toContain('Carlos Mendoza');
    expect(message).toContain('Muay Thai');
    expect(message).toContain('15/03/2027');

    const url = buildWhatsAppUrl('+51987654321', message);
    expect(url.startsWith('https://wa.me/51987654321?text=')).toBe(true);
    expect(decodeURIComponent(url.split('?text=')[1])).toBe(message);
  });
});
