import { describe, expect, it } from 'vitest';
import {
  buildReceiptFileName,
  buildReceiptNumber,
  buildReceiptWhatsAppMessage,
  buildReceiptWhatsAppUrl,
  formatStudentDocument,
  type ReceiptData,
} from '@/utils/receipt';

const baseReceipt: ReceiptData = {
  receiptNumber: 'B001-000001',
  organizationName: 'NAK MUAY',
  organizationAddress: 'Av. Nicolás Ayllón 232, Chaclacayo 15472',
  organizationRuc: '20000000001',
  organizationPhone: '+51 987 654 321',
  logoUrl: '/logo-nak-muay.jpg',
  studentName: 'Carlos Mendoza',
  studentCode: 'NM-0001',
  studentDocumentType: 'DNI',
  studentDocumentNumber: '71234567',
  studentPhoneE164: '+51987654321',
  disciplineName: 'Muay Thai',
  startDate: '2026-12-17',
  endDate: '2027-01-17',
  durationMonths: 1,
  paymentDate: '2026-12-17',
  paymentMethod: 'yape',
  operationNumber: '482910',
  amount: 180,
  currencySymbol: 'S/',
  notes: 'Guantes propios',
  isPaid: true,
};

describe('receipt helpers', () => {
  it('genera número de boleta corto de respaldo y formatea DNI / CE / Pasaporte', () => {
    expect(buildReceiptNumber('a1b2c3d4-e5f6-4789-abcd-1234567890ef')).toBe(
      'BOL-A1B2C3D4',
    );
    expect(formatStudentDocument('DNI', '71234567')).toBe('DNI: 71234567');
    expect(formatStudentDocument('CE', '001234567')).toBe('CE: 001234567');
    expect(formatStudentDocument('PASAPORTE', 'AB123456')).toBe(
      'Pasaporte: AB123456',
    );
    expect(formatStudentDocument('DNI', '')).toBeNull();
  });

  it('construye un nombre de archivo PDF limpio y sin espacios', () => {
    const fileName = buildReceiptFileName({
      ...baseReceipt,
      organizationName: 'NAK MUAY PERÚ',
    });
    expect(fileName).toBe('Boleta-NAK-MUAY-PERU-NM-0001-2026-12-17.pdf');
  });

  it('formatea el mensaje de boleta para WhatsApp incluyendo DNI, correlativo y operación', () => {
    const paidMsg = buildReceiptWhatsAppMessage(baseReceipt);
    expect(paidMsg).toContain('B001-000001');
    expect(paidMsg).toContain('Carlos Mendoza (NM-0001)');
    expect(paidMsg).toContain('DNI: 71234567');
    expect(paidMsg).toContain('Muay Thai');
    expect(paidMsg).toContain('17/12/2026');
    expect(paidMsg).toContain('17/01/2027');
    expect(paidMsg).toContain('Yape');
    expect(paidMsg).toContain('482910');
    expect(paidMsg).toContain('180.00');
    expect(paidMsg).toContain('(Pagado)');
    expect(paidMsg).toContain('No válido como comprobante tributario SUNAT');

    const pendingMsg = buildReceiptWhatsAppMessage({
      ...baseReceipt,
      isPaid: false,
      paymentMethod: null,
      operationNumber: null,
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
