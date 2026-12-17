import { describe, expect, it } from 'vitest';
import {
  buildReceiptFileName,
  buildReceiptNumber,
  buildReceiptWhatsAppMessage,
  buildReceiptWhatsAppUrl,
  type ReceiptData,
} from '@/utils/receipt';

const baseReceipt: ReceiptData = {
  receiptNumber: buildReceiptNumber('a1b2c3d4-e5f6-4789-abcd-1234567890ef'),
  organizationName: 'NAK MUAY',
  organizationPhone: '+51 987 654 321',
  logoUrl: '/logo-nak-muay.jpg',
  studentName: 'Carlos Mendoza',
  studentCode: 'NM-0001',
  studentPhoneE164: '+51987654321',
  disciplineName: 'Muay Thai',
  startDate: '2026-12-17',
  endDate: '2027-01-17',
  durationMonths: 1,
  paymentDate: '2026-12-17',
  paymentMethod: 'yape',
  amount: 180,
  currencySymbol: 'S/',
  notes: 'Guantes propios',
  isPaid: true,
};

describe('receipt helpers', () => {
  it('genera número de boleta corto y determinista', () => {
    expect(buildReceiptNumber('a1b2c3d4-e5f6-4789-abcd-1234567890ef')).toBe(
      'BOL-A1B2C3D4',
    );
  });

  it('construye un nombre de archivo PDF limpio y sin espacios', () => {
    const fileName = buildReceiptFileName({
      ...baseReceipt,
      organizationName: 'NAK MUAY PERÚ',
    });
    expect(fileName).toBe('Boleta-NAK-MUAY-PERU-NM-0001-2026-12-17.pdf');
  });

  it('formatea el mensaje de boleta para WhatsApp en estado pagado y pendiente', () => {
    const paidMsg = buildReceiptWhatsAppMessage(baseReceipt);
    expect(paidMsg).toContain('BOL-A1B2C3D4');
    expect(paidMsg).toContain('Carlos Mendoza (NM-0001)');
    expect(paidMsg).toContain('Muay Thai');
    expect(paidMsg).toContain('17/12/2026');
    expect(paidMsg).toContain('17/01/2027');
    expect(paidMsg).toContain('Yape');
    expect(paidMsg).toContain('180.00');
    expect(paidMsg).toContain('(Pagado)');
    expect(paidMsg).toContain('No válido como comprobante tributario SUNAT');

    const pendingMsg = buildReceiptWhatsAppMessage({
      ...baseReceipt,
      isPaid: false,
      paymentMethod: null,
      notes: null,
    });
    expect(pendingMsg).toContain('Pendiente de cobro');
    expect(pendingMsg).toContain('(Pendiente)');
  });

  it('construye enlace wa.me válido o null si falta teléfono', () => {
    const url = buildReceiptWhatsAppUrl(baseReceipt);
    expect(url).not.toBeNull();
    expect(url?.startsWith('https://wa.me/51987654321?text=')).toBe(true);

    expect(
      buildReceiptWhatsAppUrl({ ...baseReceipt, studentPhoneE164: '' }),
    ).toBeNull();
  });
});
