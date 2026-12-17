import { describe, expect, it } from 'vitest';
import {
  buildReceiptFileName,
  buildReceiptNumber,
  buildReceiptWhatsAppMessage,
  buildReceiptWhatsAppUrl,
  formatAmountInWordsPE,
  formatStudentDocument,
  type ReceiptData,
} from '@/utils/receipt';

const baseReceipt: ReceiptData = {
  receiptNumber: 'NV01-000001',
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
  it('genera número de nota de venta de respaldo y formatea DNI / CE / Pasaporte', () => {
    expect(buildReceiptNumber('a1b2c3d4-e5f6-4789-abcd-1234567890ef')).toBe(
      'NV-A1B2C3D4',
    );
    expect(formatStudentDocument('DNI', '71234567')).toBe('DNI: 71234567');
    expect(formatStudentDocument('CE', '001234567')).toBe('CE: 001234567');
    expect(formatStudentDocument('PASAPORTE', 'AB123456')).toBe(
      'Pasaporte: AB123456',
    );
    expect(formatStudentDocument('DNI', '')).toBeNull();
  });

  it('convierte montos en Soles a letras correctamente', () => {
    expect(formatAmountInWordsPE(0)).toBe('SON: CERO CON 00/100 SOLES');
    expect(formatAmountInWordsPE(1)).toBe('SON: UNO CON 00/100 SOLES');
    expect(formatAmountInWordsPE(21)).toBe('SON: VEINTIUNO CON 00/100 SOLES');
    expect(formatAmountInWordsPE(100)).toBe('SON: CIEN CON 00/100 SOLES');
    expect(formatAmountInWordsPE(180)).toBe('SON: CIENTO OCHENTA CON 00/100 SOLES');
    expect(formatAmountInWordsPE(350.5)).toBe('SON: TRESCIENTOS CINCUENTA CON 50/100 SOLES');
    expect(formatAmountInWordsPE(1000)).toBe('SON: MIL CON 00/100 SOLES');
    expect(formatAmountInWordsPE(1250.75)).toBe(
      'SON: MIL DOSCIENTOS CINCUENTA CON 75/100 SOLES',
    );
    expect(formatAmountInWordsPE(21000)).toBe('SON: VEINTIÚN MIL CON 00/100 SOLES');
  });

  it('construye un nombre de archivo PDF limpio para Nota de Venta', () => {
    const fileName = buildReceiptFileName({
      ...baseReceipt,
      organizationName: 'NAK MUAY PERÚ',
    });
    expect(fileName).toBe('NotaDeVenta-NAK-MUAY-PERU-NM-0001-2026-12-17.pdf');
  });

  it('formatea el mensaje de Nota de Venta para WhatsApp incluyendo DNI, serie y operación', () => {
    const paidMsg = buildReceiptWhatsAppMessage(baseReceipt);
    expect(paidMsg).toContain('Nota de Venta');
    expect(paidMsg).toContain('NV01-000001');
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
