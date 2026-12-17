import type { PaymentMethod, StudentDocumentType } from '@/types/domain';
import { formatCurrency } from '@/utils/currency';
import { formatDatePE } from '@/utils/date';
import { PAYMENT_METHOD_LABELS } from '@/utils/paymentHelpers';
import { buildWhatsAppUrl } from '@/utils/phone';

export interface ReceiptData {
  receiptNumber: string;
  organizationName: string;
  organizationAddress?: string | null;
  organizationRuc?: string | null;
  organizationPhone: string | null;
  logoUrl: string | null;
  studentName: string;
  studentCode: string;
  studentDocumentType?: StudentDocumentType | null;
  studentDocumentNumber?: string | null;
  studentPhoneE164: string;
  disciplineName: string;
  startDate: string;
  endDate: string;
  durationMonths: number;
  paymentDate: string;
  paymentMethod: PaymentMethod | null;
  operationNumber?: string | null;
  amount: number;
  currencySymbol: string;
  notes: string | null;
  isPaid: boolean;
}

export function buildReceiptNumber(sourceId: string): string {
  const clean = sourceId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase();
  return `NV-${clean || '00000001'}`;
}

export function formatStudentDocument(
  documentType?: StudentDocumentType | null,
  documentNumber?: string | null,
): string | null {
  const cleanNumber = documentNumber?.trim();
  if (!cleanNumber) return null;
  const label =
    documentType === 'CE'
      ? 'CE'
      : documentType === 'PASAPORTE'
        ? 'Pasaporte'
        : 'DNI';
  return `${label}: ${cleanNumber}`;
}

const UNITS = [
  '',
  'UNO',
  'DOS',
  'TRES',
  'CUATRO',
  'CINCO',
  'SEIS',
  'SIETE',
  'OCHO',
  'NUEVE',
];

const TEENS = [
  'DIEZ',
  'ONCE',
  'DOCE',
  'TRECE',
  'CATORCE',
  'QUINCE',
  'DIECISÉIS',
  'DIECISIETE',
  'DIECIOCHO',
  'DIECINUEVE',
];

const TWENTIES = [
  'VEINTE',
  'VEINTIUNO',
  'VEINTIDÓS',
  'VEINTITRÉS',
  'VEINTICUATRO',
  'VEINTICINCO',
  'VEINTISÉIS',
  'VEINTISIETE',
  'VEINTIOCHO',
  'VEINTINUEVE',
];

const TENS = [
  '',
  '',
  '',
  'TREINTA',
  'CUARENTA',
  'CINCUENTA',
  'SESENTA',
  'SETENTA',
  'OCHENTA',
  'NOVENTA',
];

const HUNDREDS = [
  '',
  'CIENTO',
  'DOSCIENTOS',
  'TRESCIENTOS',
  'CUATROCIENTOS',
  'QUINIENTOS',
  'SEISCIENTOS',
  'SETECIENTOS',
  'OCHOCIENTOS',
  'NOVECIENTOS',
];

function convertUnder1000(n: number, apocopateOne = false): string {
  if (n === 0) return '';
  if (n === 100) return 'CIEN';

  const hundreds = Math.floor(n / 100);
  const remainder = n % 100;
  const parts: string[] = [];

  if (hundreds > 0) {
    parts.push(HUNDREDS[hundreds]);
  }

  if (remainder > 0) {
    if (remainder < 10) {
      parts.push(apocopateOne && remainder === 1 ? 'UN' : UNITS[remainder]);
    } else if (remainder < 20) {
      parts.push(TEENS[remainder - 10]);
    } else if (remainder < 30) {
      parts.push(apocopateOne && remainder === 21 ? 'VEINTIÚN' : TWENTIES[remainder - 20]);
    } else {
      const ten = Math.floor(remainder / 10);
      const unit = remainder % 10;
      if (unit === 0) {
        parts.push(TENS[ten]);
      } else {
        const unitWord = apocopateOne && unit === 1 ? 'UN' : UNITS[unit];
        parts.push(`${TENS[ten]} Y ${unitWord}`);
      }
    }
  }

  return parts.join(' ');
}

export function formatAmountInWordsPE(
  amount: number,
  currencyName = 'SOLES',
): string {
  const safeAmount = Number.isFinite(amount) && amount >= 0 ? amount : 0;
  const totalCents = Math.round(safeAmount * 100);
  const integerPart = Math.floor(totalCents / 100);
  const cents = String(totalCents % 100).padStart(2, '0');

  let words: string;
  if (integerPart === 0) {
    words = 'CERO';
  } else if (integerPart > 999999) {
    words = String(integerPart);
  } else {
    const thousands = Math.floor(integerPart / 1000);
    const rest = integerPart % 1000;
    const chunks: string[] = [];

    if (thousands === 1) {
      chunks.push('MIL');
    } else if (thousands > 1) {
      chunks.push(`${convertUnder1000(thousands, true)} MIL`);
    }

    if (rest > 0) {
      chunks.push(convertUnder1000(rest, false));
    }

    words = chunks.join(' ');
  }

  return `SON: ${words} CON ${cents}/100 ${currencyName}`;
}

export function buildReceiptFileName(data: ReceiptData): string {
  const slugify = (text: string) =>
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const org = slugify(data.organizationName) || 'NAK-MUAY';
  const code = slugify(data.studentCode) || slugify(data.studentName) || 'ALUMNO';
  const date = slugify(data.paymentDate) || 'hoy';
  return `NotaDeVenta-${org}-${code}-${date}.pdf`;
}

export function buildReceiptWhatsAppMessage(data: ReceiptData): string {
  const firstName = data.studentName.trim().split(/\s+/)[0] || data.studentName;
  const durationLabel =
    data.durationMonths === 1 ? '1 mes' : `${data.durationMonths} meses`;
  const methodLabel =
    data.isPaid && data.paymentMethod
      ? PAYMENT_METHOD_LABELS[data.paymentMethod]
      : 'Pendiente de cobro';
  const totalFormatted = formatCurrency(data.amount, data.currencySymbol);
  const docText = formatStudentDocument(
    data.studentDocumentType,
    data.studentDocumentNumber,
  );

  const lines = [
    `Hola ${firstName} 👋, te enviamos tu Nota de Venta de ${data.organizationName} 🥊`,
    '',
    `🧾 *Nota de Venta:* ${data.receiptNumber}`,
    `👤 *Alumno:* ${data.studentName} (${data.studentCode})`,
  ];

  if (docText) {
    lines.push(`🪪 *Documento:* ${docText}`);
  }

  lines.push(
    `🥋 *Disciplina:* ${data.disciplineName}`,
    `📅 *Inicio de clases:* ${formatDatePE(data.startDate)}`,
    `⏳ *Vencimiento:* ${formatDatePE(data.endDate)} (${durationLabel})`,
    `💳 *Método de pago:* ${methodLabel}`,
  );

  if (data.operationNumber?.trim()) {
    lines.push(`🔢 *N° Operación:* ${data.operationNumber.trim()}`);
  }

  lines.push(
    `🗓️ *Fecha de pago:* ${formatDatePE(data.paymentDate)}`,
    `💰 *Total:* ${totalFormatted} (${data.isPaid ? 'Pagado' : 'Pendiente'})`,
  );

  if (data.notes?.trim()) {
    lines.push(`📝 *Nota:* ${data.notes.trim()}`);
  }

  lines.push(
    '',
    '_Documento interno de control — NOTA DE VENTA (No válido como comprobante tributario SUNAT)._',
    `¡Gracias por entrenar en ${data.organizationName}!`,
  );

  return lines.join('\n');
}

export function buildReceiptWhatsAppUrl(data: ReceiptData): string | null {
  if (!data.studentPhoneE164?.trim()) {
    return null;
  }
  try {
    return buildWhatsAppUrl(
      data.studentPhoneE164,
      buildReceiptWhatsAppMessage(data),
    );
  } catch {
    return null;
  }
}
