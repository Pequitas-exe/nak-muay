import { formatCurrency } from '@/utils/currency';
import { formatDatePE } from '@/utils/date';
import { PAYMENT_METHOD_LABELS } from '@/utils/paymentHelpers';
import {
  buildReceiptFileName,
  buildReceiptWhatsAppMessage,
  formatAmountInWordsPE,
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
  const margin = 10;
  const contentWidth = pageWidth - margin * 2; // 128 mm

  // Fondo blanco limpio
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // Franja superior bicolor institucional
  doc.setFillColor(29, 78, 216);
  doc.rect(0, 0, pageWidth / 2, 2.5, 'F');
  doc.setFillColor(220, 38, 38);
  doc.rect(pageWidth / 2, 0, pageWidth / 2, 2.5, 'F');

  // Bloque derecho: Recuadro formal tipo comprobante electrónico peruano
  const boxW = 49;
  const boxX = pageWidth - margin - boxW;
  const boxY = 8;
  const boxH = 24;

  // Doble borde formal
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.45);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(boxX, boxY, boxW, boxH, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(15, 23, 42);
  const topBoxText = data.organizationRuc?.trim()
    ? `R.U.C. ${data.organizationRuc.trim()}`
    : 'COMPROBANTE INTERNO';
  doc.text(topBoxText, boxX + boxW / 2, boxY + 5, { align: 'center' });

  // Banda oscura NOTA DE VENTA
  doc.setFillColor(15, 23, 42);
  doc.rect(boxX, boxY + 7.2, boxW, 7.6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text('NOTA DE VENTA', boxX + boxW / 2, boxY + 12.2, { align: 'center' });

  // Correlativo NV01-XXXXXX
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`N° ${data.receiptNumber}`, boxX + boxW / 2, boxY + 20.5, {
    align: 'center',
  });

  // Bloque izquierdo: Logo + Datos de la Academia
  const logoSource = data.logoUrl || '/logo-nak-muay.jpg';
  const loadedLogo = await loadImageAsDataUrl(logoSource);

  let headerTextX = margin;
  if (loadedLogo) {
    try {
      doc.addImage(loadedLogo.dataUrl, loadedLogo.format, margin, 8.5, 17, 17);
      headerTextX = margin + 20;
    } catch {
      headerTextX = margin;
    }
  }

  const maxHeaderTextW = Math.max(boxX - headerTextX - 4, 38);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.text((data.organizationName || 'NAK MUAY').toUpperCase(), headerTextX, 12.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(29, 78, 216);
  doc.text('ACADEMIA DE ARTES MARCIALES', headerTextX, 16.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(71, 85, 105);

  let metaY = 20.4;
  if (data.organizationAddress?.trim()) {
    const addrLines = doc.splitTextToSize(
      data.organizationAddress.trim(),
      maxHeaderTextW,
    ) as string[];
    doc.text(addrLines.slice(0, 2), headerTextX, metaY);
    metaY += Math.min(addrLines.length, 2) * 3.4 + 0.5;
  }
  if (data.organizationPhone?.trim()) {
    doc.text(`Tel: ${data.organizationPhone.trim()}`, headerTextX, metaY);
    metaY += 3.5;
  }

  // Cuadro formal de datos del cliente y emisión (2 columnas)
  const gridY = Math.max(36, metaY + 3);
  const gridH = 29;
  const colSplitX = margin + 74;

  doc.setLineWidth(0.25);
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, gridY, contentWidth, gridH, 1.5, 1.5, 'FD');
  doc.line(colSplitX, gridY, colSplitX, gridY + gridH);

  // Columna izquierda: Alumno
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(71, 85, 105);
  doc.text('SEÑOR(ES):', margin + 3, gridY + 5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(15, 23, 42);
  const studentLines = doc.splitTextToSize(data.studentName, 68) as string[];
  doc.text(studentLines.slice(0, 2), margin + 3, gridY + 9.5);

  const docText = formatStudentDocument(
    data.studentDocumentType,
    data.studentDocumentNumber,
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(51, 65, 85);
  doc.text(
    docText || 'Documento: No registrado',
    margin + 3,
    gridY + 18.8,
  );
  doc.text(
    `Cód: ${data.studentCode}  ·  WSP: ${data.studentPhoneE164 || '—'}`,
    margin + 3,
    gridY + 23.6,
  );

  // Columna derecha: Detalles de emisión y pago
  const rightX = colSplitX + 3;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.3);
  doc.setTextColor(51, 65, 85);
  doc.text('FECHA DE PAGO:', rightX, gridY + 5.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(formatDatePE(data.paymentDate), rightX + 24, gridY + 5.5);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(51, 65, 85);
  doc.text('MONEDA:', rightX, gridY + 10.8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text('SOLES (PEN)', rightX + 24, gridY + 10.8);

  const methodLabel =
    data.isPaid && data.paymentMethod
      ? PAYMENT_METHOD_LABELS[data.paymentMethod]
      : 'Pendiente';
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(51, 65, 85);
  doc.text('FORMA PAGO:', rightX, gridY + 16.1);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(
    data.operationNumber?.trim()
      ? `${methodLabel} (Op. ${data.operationNumber.trim()})`
      : methodLabel,
    rightX + 24,
    gridY + 16.1,
  );

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(51, 65, 85);
  doc.text('ESTADO:', rightX, gridY + 22.5);

  if (data.isPaid) {
    doc.setFillColor(220, 252, 231);
    doc.setTextColor(4, 120, 87);
  } else {
    doc.setFillColor(254, 243, 199);
    doc.setTextColor(180, 83, 9);
  }
  doc.roundedRect(rightX + 24, gridY + 18.8, 22, 5.2, 1, 1, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.text(data.isPaid ? 'PAGADO' : 'PENDIENTE', rightX + 35, gridY + 22.4, {
    align: 'center',
  });

  // Tabla formal de ítems
  let y = gridY + gridH + 5;
  doc.setFillColor(30, 41, 59);
  doc.rect(margin, y, contentWidth, 7.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(255, 255, 255);
  doc.text('CANT.', margin + 7, y + 5, { align: 'center' });
  doc.text('DESCRIPCIÓN', margin + 16, y + 5);
  doc.text('P. UNIT.', margin + 98, y + 5, { align: 'right' });
  doc.text('IMPORTE', pageWidth - margin - 3, y + 5, { align: 'right' });

  y += 7.5;
  const rowH = 19.5;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.rect(margin, y, contentWidth, rowH, 'FD');

  // Líneas verticales sutiles de tabla
  doc.line(margin + 14, y, margin + 14, y + rowH);
  doc.line(margin + 78, y, margin + 78, y + rowH);
  doc.line(margin + 102, y, margin + 102, y + rowH);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('1', margin + 7, y + 10.5, { align: 'center' });

  const durationText =
    data.durationMonths === 1 ? '1 mes' : `${data.durationMonths} meses`;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.6);
  doc.text(
    `MEMBRESÍA ${data.disciplineName.toUpperCase()} (${durationText})`,
    margin + 16,
    y + 6.8,
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Inicio: ${formatDatePE(data.startDate)}   |   Vence: ${formatDatePE(data.endDate)}`,
    margin + 16,
    y + 12.2,
  );
  doc.text(`Alumno: ${data.studentCode}`, margin + 16, y + 16.5);

  const totalText = formatCurrency(data.amount, data.currencySymbol);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(totalText, margin + 100, y + 10.5, { align: 'right' });
  doc.setFont('helvetica', 'bold');
  doc.text(totalText, pageWidth - margin - 3, y + 10.5, { align: 'right' });

  // Sección de Totales + Monto en letras
  y += rowH + 5;
  const leftTotW = 75;
  const rightTotX = margin + leftTotW + 4;
  const rightTotW = contentWidth - leftTotW - 4;

  // Caja Importe en letras
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, leftTotW, 17, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(29, 78, 216);
  doc.text('IMPORTE EN LETRAS', margin + 3, y + 4.8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(15, 23, 42);
  const wordsLines = doc.splitTextToSize(
    formatAmountInWordsPE(data.amount),
    leftTotW - 6,
  ) as string[];
  doc.text(wordsLines.slice(0, 2), margin + 3, y + 9.8);

  // Caja Totales derecha
  doc.setFillColor(255, 255, 255);
  doc.rect(rightTotX, y, rightTotW, 7, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('SUBTOTAL', rightTotX + 3, y + 4.8);
  doc.setTextColor(15, 23, 42);
  doc.text(totalText, rightTotX + rightTotW - 3, y + 4.8, { align: 'right' });

  doc.setFillColor(15, 23, 42);
  doc.rect(rightTotX, y + 7, rightTotW, 10, 'F');
  doc.setFillColor(220, 38, 38);
  doc.rect(rightTotX, y + 7, 2, 10, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(226, 232, 240);
  doc.text('TOTAL', rightTotX + 5, y + 13.4);
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text(totalText, rightTotX + rightTotW - 3, y + 13.6, { align: 'right' });

  // Observaciones opcionales
  if (data.notes?.trim()) {
    y += 22;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    doc.text('OBSERVACIONES:', margin, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    const wrapped = doc.splitTextToSize(data.notes.trim(), contentWidth);
    doc.text(wrapped.slice(0, 3), margin, y + 4.2);
  }

  // Pie de página formal
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, pageHeight - 22, pageWidth - margin, pageHeight - 22);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.3);
  doc.setTextColor(51, 65, 85);
  doc.text(
    'DOCUMENTO INTERNO DE CONTROL — NOTA DE VENTA',
    pageWidth / 2,
    pageHeight - 17,
    { align: 'center' },
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'No válido para crédito fiscal ni como comprobante tributario SUNAT.',
    pageWidth / 2,
    pageHeight - 12.8,
    { align: 'center' },
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Gracias por entrenar en ${data.organizationName}`,
    pageWidth / 2,
    pageHeight - 7.5,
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

export function canSharePdfFile(fileName = 'nota-de-venta.pdf'): boolean {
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
      title: `Nota de Venta ${data.receiptNumber} — ${data.organizationName}`,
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
