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
  return `BOL-${clean || '00000001'}`;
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
  return `Boleta-${org}-${code}-${date}.pdf`;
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
    `Hola ${firstName} 👋, te enviamos tu boleta de ${data.organizationName} 🥊`,
    '',
    `🧾 *Boleta:* ${data.receiptNumber}`,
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
    '_Comprobante interno de pago — No válido como comprobante tributario SUNAT._',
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
