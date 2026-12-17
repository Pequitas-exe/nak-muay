import { formatCurrency } from '@/utils/currency';
import { formatDatePE } from '@/utils/date';
import { PAYMENT_METHOD_LABELS } from '@/utils/paymentHelpers';
import {
  buildReceiptFileName,
  buildReceiptWhatsAppMessage,
  formatStudentDocument,
  type ReceiptData,
} from '@/utils/receipt';

async function loadImageAsDataUrl(
  url: string,
): Promise<{ dataUrl: string; format: 'PNG' | 'JPEG' } | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const blob = await response.blob();
    const dataUrl = await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
    if (!dataUrl) return null;
    const format = dataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
    return { dataUrl, format };
  } catch {
    return null;
  }
}

export async function generateReceiptPdfBlob(data: ReceiptData): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a5',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 148 mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 210 mm
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;

  // Fondo blanco limpio
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // Franja superior bicolor (Azul cobalto + Rojo carmesí)
  doc.setFillColor(29, 78, 216);
  doc.rect(0, 0, pageWidth / 2, 3, 'F');
  doc.setFillColor(220, 38, 38);
  doc.rect(pageWidth / 2, 0, pageWidth / 2, 3, 'F');

  // Cabecera: Logo + Datos Academia + Recuadro Nro Boleta
  const logoSource = data.logoUrl || '/logo-nak-muay.jpg';
  const loadedLogo = await loadImageAsDataUrl(logoSource);

  let headerTextX = margin;
  if (loadedLogo) {
    try {
      doc.addImage(loadedLogo.dataUrl, loadedLogo.format, margin, 10, 16, 16);
      headerTextX = margin + 19.5;
    } catch {
      headerTextX = margin;
    }
  }

  const boxW = 42;
  const boxX = pageWidth - margin - boxW;
  const maxHeaderTextW = Math.max(boxX - headerTextX - 4, 40);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text((data.organizationName || 'NAK MUAY').toUpperCase(), headerTextX, 14.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(71, 85, 105);

  let metaY = 18.8;
  if (data.organizationRuc?.trim()) {
    doc.text(`RUC: ${data.organizationRuc.trim()}`, headerTextX, metaY);
    metaY += 3.8;
  }
  if (data.organizationAddress?.trim()) {
    const addrLines = doc.splitTextToSize(
      data.organizationAddress.trim(),
      maxHeaderTextW,
    ) as string[];
    doc.text(addrLines.slice(0, 2), headerTextX, metaY);
    metaY += Math.min(addrLines.length, 2) * 3.6 + 0.4;
  } else {
    doc.text('Academia de Artes Marciales · Perú', headerTextX, metaY);
    metaY += 3.8;
  }
  if (data.organizationPhone?.trim()) {
    doc.text(`Tel: ${data.organizationPhone.trim()}`, headerTextX, metaY);
    metaY += 3.8;
  }

  // Caja derecha de boleta
  doc.setDrawColor(213, 222, 236);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(boxX, 9.5, boxW, 20, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('BOLETA DE PAGO', boxX + boxW / 2, 14, { align: 'center' });

  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(data.receiptNumber, boxX + boxW / 2, 19.5, { align: 'center' });

  // Estado PAGADO / PENDIENTE
  if (data.isPaid) {
    doc.setFillColor(220, 252, 231);
    doc.setTextColor(4, 120, 87);
  } else {
    doc.setFillColor(254, 243, 199);
    doc.setTextColor(180, 83, 9);
  }
  doc.roundedRect(boxX + 6, 22.2, boxW - 12, 5.2, 1.5, 1.5, 'F');
  doc.setFontSize(7.5);
  doc.text(data.isPaid ? 'PAGADO' : 'PENDIENTE', boxX + boxW / 2, 25.8, {
    align: 'center',
  });

  // Separador dinámico debajo de la cabecera
  const dividerY = Math.max(35, metaY + 2);
  doc.setDrawColor(213, 222, 236);
  doc.line(margin, dividerY, pageWidth - margin, dividerY);

  // Bloque Datos del Alumno
  let y = dividerY + 5.5;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(213, 222, 236);
  doc.roundedRect(margin, y, contentWidth, 24, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(29, 78, 216);
  doc.text('DATOS DEL ALUMNO', margin + 4, y + 5.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(data.studentName, margin + 4, y + 11.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  doc.setTextColor(71, 85, 105);

  const docText = formatStudentDocument(
    data.studentDocumentType,
    data.studentDocumentNumber,
  );
  doc.text(
    docText ? `${docText}  ·  Código: ${data.studentCode}` : `Código: ${data.studentCode}`,
    margin + 4,
    y + 17,
  );
  doc.text(
    `WhatsApp: ${data.studentPhoneE164 || 'No registrado'}`,
    margin + 4,
    y + 21.3,
  );

  // Detalle de Membresía
  y += 31;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('DETALLE DE MEMBRESÍA', margin, y);

  y += 3;
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(213, 222, 236);
  doc.rect(margin, y, contentWidth, 8, 'FD');

  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('DISCIPLINA / VIGENCIA', margin + 3.5, y + 5.2);
  doc.text('DURACIÓN', margin + 81, y + 5.2, { align: 'center' });
  doc.text('IMPORTE', pageWidth - margin - 3.5, y + 5.2, { align: 'right' });

  y += 8;
  doc.setFillColor(255, 255, 255);
  doc.rect(margin, y, contentWidth, 18, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(data.disciplineName, margin + 3.5, y + 6.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Inicio: ${formatDatePE(data.startDate)}  ->  Vence: ${formatDatePE(data.endDate)}`,
    margin + 3.5,
    y + 12.5,
  );

  const durationText =
    data.durationMonths === 1 ? '1 mes' : `${data.durationMonths} meses`;
  doc.setTextColor(15, 23, 42);
  doc.text(durationText, margin + 81, y + 9.5, { align: 'center' });

  const totalText = formatCurrency(data.amount, data.currencySymbol);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(totalText, pageWidth - margin - 3.5, y + 9.5, { align: 'right' });

  // Resumen de Pago + Total destacado
  y += 24;
  const hasOperation = Boolean(data.operationNumber?.trim());
  const infoH = hasOperation ? 23 : 20;
  const infoW = contentWidth - 46;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(213, 222, 236);
  doc.roundedRect(margin, y, infoW, infoH, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('INFORMACIÓN DE PAGO', margin + 3.5, y + 5.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  doc.setTextColor(15, 23, 42);
  doc.text(`Fecha de pago: ${formatDatePE(data.paymentDate)}`, margin + 3.5, y + 10.8);
  const methodLabel =
    data.isPaid && data.paymentMethod
      ? PAYMENT_METHOD_LABELS[data.paymentMethod]
      : 'Pendiente de cobro';
  doc.text(`Método: ${methodLabel}`, margin + 3.5, y + 15.6);
  if (hasOperation) {
    doc.text(
      `N° Operación: ${data.operationNumber!.trim()}`,
      margin + 3.5,
      y + 20.4,
    );
  }

  const totalBoxX = margin + infoW + 4;
  const totalBoxW = 42;
  doc.setFillColor(220, 38, 38);
  doc.roundedRect(totalBoxX, y, totalBoxW, infoH, 2, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(254, 226, 226);
  doc.text('TOTAL', totalBoxX + totalBoxW / 2, y + 6.5, { align: 'center' });

  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text(totalText, totalBoxX + totalBoxW / 2, y + 14.5, { align: 'center' });

  // Observaciones opcionales
  if (data.notes?.trim()) {
    y += infoH + 5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text('OBSERVACIONES', margin, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    const wrapped = doc.splitTextToSize(data.notes.trim(), contentWidth);
    doc.text(wrapped.slice(0, 3), margin, y + 4.5);
  }

  // Pie de página
  doc.setDrawColor(213, 222, 236);
  doc.line(margin, pageHeight - 20, pageWidth - margin, pageHeight - 20);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Comprobante interno de pago — No válido como comprobante tributario SUNAT.',
    pageWidth / 2,
    pageHeight - 14.5,
    { align: 'center' },
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Gracias por entrenar en ${data.organizationName}`,
    pageWidth / 2,
    pageHeight - 9.5,
    { align: 'center' },
  );

  return doc.output('blob');
}

export async function downloadReceiptPdf(
  data: ReceiptData,
): Promise<{ fileName: string; blob: Blob }> {
  const blob = await generateReceiptPdfBlob(data);
  const fileName = buildReceiptFileName(data);
  const url = URL.createObjectURL(blob);

  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return { fileName, blob };
}

export function canSharePdfFile(fileName = 'boleta.pdf'): boolean {
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.share !== 'function' ||
    typeof navigator.canShare !== 'function' ||
    typeof File === 'undefined'
  ) {
    return false;
  }
  try {
    const testFile = new File([''], fileName, { type: 'application/pdf' });
    return navigator.canShare({ files: [testFile] });
  } catch {
    return false;
  }
}

export async function shareReceiptPdfFile(
  data: ReceiptData,
): Promise<'shared' | 'cancelled' | 'unsupported'> {
  const fileName = buildReceiptFileName(data);
  if (!canSharePdfFile(fileName)) {
    return 'unsupported';
  }

  const blob = await generateReceiptPdfBlob(data);
  const file = new File([blob], fileName, { type: 'application/pdf' });

  try {
    await navigator.share({
      title: `Boleta ${data.receiptNumber} — ${data.organizationName}`,
      text: buildReceiptWhatsAppMessage(data),
      files: [file],
    });
    return 'shared';
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return 'cancelled';
    }
    return 'unsupported';
  }
}
