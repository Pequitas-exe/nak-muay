import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  MessageCircle,
  Share2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { formatCurrency } from '@/utils/currency';
import { formatDatePE } from '@/utils/date';
import { PAYMENT_METHOD_LABELS } from '@/utils/paymentHelpers';
import {
  buildReceiptWhatsAppUrl,
  formatAmountInWordsPE,
  formatStudentDocument,
  type ReceiptData,
} from '@/utils/receipt';
import {
  canSharePdfFile,
  downloadReceiptPdf,
  shareReceiptPdfFile,
} from '@/utils/receiptPdf';

interface ReceiptModalProps {
  data: ReceiptData | null;
  onClose: () => void;
}

export function ReceiptModal({ data, onClose }: ReceiptModalProps) {
  const [busyAction, setBusyAction] = useState<'download' | 'share' | 'whatsapp' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setNotice(null);
    setError(null);
    setBusyAction(null);
  }, [data]);

  if (!data) return null;

  const waUrl = buildReceiptWhatsAppUrl(data);
  const supportsNativeFileShare = canSharePdfFile();
  const docText = formatStudentDocument(
    data.studentDocumentType,
    data.studentDocumentNumber,
  );
  const durationLabel =
    data.durationMonths === 1 ? '1 mes' : `${data.durationMonths} meses`;
  const methodLabel =
    data.isPaid && data.paymentMethod
      ? PAYMENT_METHOD_LABELS[data.paymentMethod]
      : 'Pendiente';
  const totalFormatted = formatCurrency(data.amount, data.currencySymbol);
  const amountInWords = formatAmountInWordsPE(data.amount);

  const handleDownloadPdf = async () => {
    setBusyAction('download');
    setError(null);
    setNotice(null);
    try {
      const { fileName } = await downloadReceiptPdf(data);
      setNotice(`Nota de Venta PDF descargada: ${fileName}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo generar el PDF.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSharePdf = async () => {
    setBusyAction('share');
    setError(null);
    setNotice(null);
    try {
      const status = await shareReceiptPdfFile(data);
      if (status === 'shared') {
        setNotice('Nota de Venta PDF compartida.');
      } else if (status === 'unsupported') {
        const { fileName } = await downloadReceiptPdf(data);
        setNotice(
          `Tu navegador no admite compartir archivos directo; se descargó ${fileName} para enviarlo por WhatsApp.`,
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo compartir el PDF.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendWhatsApp = async () => {
    if (!waUrl) return;
    setBusyAction('whatsapp');
    setError(null);
    setNotice(null);
    try {
      const { fileName } = await downloadReceiptPdf(data);
      window.open(waUrl, '_blank', 'noopener,noreferrer');
      setNotice(
        `Se descargó ${fileName} y se abrió WhatsApp con la Nota de Venta lista (puedes adjuntar el PDF si deseas).`,
      );
    } catch {
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <Modal
      open={Boolean(data)}
      onClose={onClose}
      title="Nota de Venta (PDF)"
      description="Descarga la Nota de Venta en formato formal PDF o envíala por WhatsApp."
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        {/* Vista previa formal tipo comprobante electrónico peruano */}
        <div className="overflow-hidden rounded-xl border border-slate-300 bg-white text-slate-900 shadow-sm">
          <div className="h-1.5 w-full nm-ring-accent" />
          <div className="p-4 sm:p-5 space-y-3.5">
            {/* Encabezado 2 columnas */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <img
                  src={data.logoUrl || '/logo-nak-muay.jpg'}
                  alt={data.organizationName}
                  width={48}
                  height={48}
                  className="h-12 w-12 rounded-full object-cover border border-slate-300 shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-display text-lg font-extrabold uppercase tracking-wide text-slate-900 leading-tight truncate">
                    {data.organizationName}
                  </p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                    Academia de Artes Marciales
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600 leading-snug">
                    {data.organizationAddress || 'Lima, Perú'}
                  </p>
                  {data.organizationPhone && (
                    <p className="text-[11px] text-slate-600">
                      Tel: {data.organizationPhone}
                    </p>
                  )}
                </div>
              </div>

              {/* Caja RUC / NOTA DE VENTA / Serie */}
              <div className="shrink-0 sm:w-44 overflow-hidden rounded-lg border-2 border-slate-900 text-center">
                <div className="px-2.5 py-1 text-[11px] font-bold text-slate-900 bg-white">
                  {data.organizationRuc
                    ? `R.U.C. ${data.organizationRuc}`
                    : 'COMPROBANTE INTERNO'}
                </div>
                <div className="bg-slate-900 px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider text-white">
                  NOTA DE VENTA
                </div>
                <div className="px-2.5 py-1 font-mono text-xs font-bold text-slate-900 bg-white">
                  N° {data.receiptNumber}
                </div>
              </div>
            </div>

            {/* Cuadro formal de datos en 2 columnas */}
            <div className="grid sm:grid-cols-12 rounded-lg border border-slate-300 bg-slate-50 text-xs overflow-hidden">
              <div className="sm:col-span-7 p-3 space-y-1 border-b sm:border-b-0 sm:border-r border-slate-300">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Señor(es)
                </p>
                <p className="text-sm font-bold text-slate-900">{data.studentName}</p>
                <p className="text-slate-700">
                  {docText || 'Documento: No registrado'}
                </p>
                <p className="text-[11px] text-slate-600 font-mono">
                  Cód: {data.studentCode} · WSP: {data.studentPhoneE164 || '—'}
                </p>
              </div>

              <div className="sm:col-span-5 p-3 space-y-1 text-[11px]">
                <div className="flex justify-between gap-2">
                  <span className="font-semibold text-slate-600">Fecha pago:</span>
                  <span className="font-mono text-slate-900">
                    {formatDatePE(data.paymentDate)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="font-semibold text-slate-600">Moneda:</span>
                  <span className="text-slate-900">SOLES (PEN)</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="font-semibold text-slate-600">Forma pago:</span>
                  <span className="text-slate-900 text-right">
                    {methodLabel}
                    {data.operationNumber?.trim()
                      ? ` (Op. ${data.operationNumber.trim()})`
                      : ''}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="font-semibold text-slate-600">Estado:</span>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                      data.isPaid
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {data.isPaid ? 'Pagado' : 'Pendiente'}
                  </span>
                </div>
              </div>
            </div>

            {/* Tabla formal */}
            <div className="rounded-lg border border-slate-300 overflow-hidden text-xs">
              <div className="grid grid-cols-12 bg-slate-800 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-white">
                <span className="col-span-2 text-center">Cant.</span>
                <span className="col-span-6">Descripción</span>
                <span className="col-span-2 text-right">P. Unit.</span>
                <span className="col-span-2 text-right">Importe</span>
              </div>
              <div className="grid grid-cols-12 items-center px-3 py-3 bg-white">
                <span className="col-span-2 text-center font-bold text-slate-900">
                  1
                </span>
                <div className="col-span-6 pr-2">
                  <p className="font-bold text-slate-900 uppercase">
                    Membresía {data.disciplineName} ({durationLabel})
                  </p>
                  <p className="text-[11px] text-slate-600 nm-tabular">
                    Inicio: {formatDatePE(data.startDate)} | Vence:{' '}
                    {formatDatePE(data.endDate)}
                  </p>
                </div>
                <span className="col-span-2 text-right font-mono text-slate-700 nm-tabular">
                  {totalFormatted}
                </span>
                <span className="col-span-2 text-right font-mono font-bold text-slate-900 nm-tabular">
                  {totalFormatted}
                </span>
              </div>
            </div>

            {/* Totales e Importe en letras */}
            <div className="grid sm:grid-cols-12 gap-3 items-stretch">
              <div className="sm:col-span-7 rounded-lg border border-slate-300 bg-slate-50 p-2.5 flex flex-col justify-center">
                <p className="text-[9px] font-bold uppercase tracking-wider text-blue-700">
                  Importe en letras
                </p>
                <p className="mt-0.5 text-[11px] font-bold text-slate-900">
                  {amountInWords}
                </p>
              </div>

              <div className="sm:col-span-5 overflow-hidden rounded-lg border border-slate-300">
                <div className="flex items-center justify-between bg-white px-3 py-1.5 text-[11px] text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono font-medium text-slate-900">
                    {totalFormatted}
                  </span>
                </div>
                <div className="flex items-center justify-between bg-slate-900 border-l-4 border-red-600 px-3 py-2 text-white">
                  <span className="text-xs font-bold uppercase">Total</span>
                  <span className="font-mono text-sm font-extrabold nm-tabular">
                    {totalFormatted}
                  </span>
                </div>
              </div>
            </div>

            {data.notes?.trim() && (
              <p className="text-[11px] text-slate-600">
                <span className="font-semibold text-slate-800">Observaciones:</span>{' '}
                {data.notes.trim()}
              </p>
            )}

            <div className="border-t border-slate-200 pt-2.5 text-center space-y-0.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                Documento interno de control — Nota de Venta
              </p>
              <p className="text-[10px] text-slate-500">
                No válido para crédito fiscal ni como comprobante tributario SUNAT.
              </p>
            </div>
          </div>
        </div>

        {notice && (
          <div className="flex items-start gap-2 rounded-xl border border-success/35 bg-success/10 px-3.5 py-2.5 text-xs text-tone-success">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-danger/35 bg-danger/10 px-3.5 py-2.5 text-xs text-tone-danger">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-border">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cerrar
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => void handleDownloadPdf()}
            disabled={busyAction !== null}
          >
            <Download className="h-3.5 w-3.5 text-primary-red" />
            {busyAction === 'download' ? 'Generando PDF…' : 'Descargar PDF'}
          </Button>

          {supportsNativeFileShare && (
            <Button
              variant="accent"
              size="sm"
              onClick={() => void handleSharePdf()}
              disabled={busyAction !== null}
            >
              <Share2 className="h-3.5 w-3.5" />
              {busyAction === 'share' ? 'Preparando PDF…' : 'Compartir PDF'}
            </Button>
          )}

          {waUrl && (
            <button
              type="button"
              onClick={() => void handleSendWhatsApp()}
              disabled={busyAction !== null}
              className="inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg border border-success/40 bg-success/15 px-3 py-1.5 text-xs font-semibold text-tone-success hover:bg-success/25 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              {busyAction === 'whatsapp' ? 'Abriendo…' : 'Enviar por WhatsApp'}
              <ExternalLink className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
