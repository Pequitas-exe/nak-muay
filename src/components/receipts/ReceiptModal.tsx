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
      : 'Pendiente de cobro';

  const handleDownloadPdf = async () => {
    setBusyAction('download');
    setError(null);
    setNotice(null);
    try {
      const { fileName } = await downloadReceiptPdf(data);
      setNotice(`Boleta PDF descargada: ${fileName}`);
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
        setNotice('Boleta PDF compartida.');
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
        `Se descargó ${fileName} y se abrió WhatsApp con el comprobante listo (puedes adjuntar el PDF si deseas).`,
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
      title="Boleta de Pago (PDF)"
      description="Descarga la boleta electrónica interna en PDF o envíala por WhatsApp."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        {/* Vista previa tipo ticket blanco limpio */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm">
          <div className="h-1.5 w-full nm-ring-accent" />
          <div className="p-5 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={data.logoUrl || '/logo-nak-muay.jpg'}
                  alt={data.organizationName}
                  width={44}
                  height={44}
                  className="h-11 w-11 rounded-full object-cover border border-slate-300 shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-display text-lg font-extrabold uppercase tracking-wide text-slate-900 truncate">
                    {data.organizationName}
                  </p>
                  {data.organizationRuc && (
                    <p className="text-[11px] font-medium text-slate-600">
                      RUC: {data.organizationRuc}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-500">
                    {data.organizationAddress || 'Academia de Artes Marciales · Perú'}
                  </p>
                  {data.organizationPhone && (
                    <p className="text-[11px] text-slate-500">{data.organizationPhone}</p>
                  )}
                </div>
              </div>

              <div className="text-right shrink-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Boleta Interna
                </p>
                <p className="font-mono text-xs font-bold text-slate-900">
                  {data.receiptNumber}
                </p>
                <span
                  className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    data.isPaid
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {data.isPaid ? 'Pagado' : 'Pendiente'}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                Alumno
              </p>
              <p className="text-sm font-bold text-slate-900">{data.studentName}</p>
              <p className="text-slate-600">
                {docText && (
                  <>
                    <span className="font-semibold text-slate-800">{docText}</span> ·{' '}
                  </>
                )}
                Código: <span className="font-mono font-medium">{data.studentCode}</span> ·
                WhatsApp: <span className="font-mono">{data.studentPhoneE164 || '—'}</span>
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 overflow-hidden text-xs">
              <div className="grid grid-cols-12 bg-slate-100 px-3 py-2 font-bold uppercase tracking-wider text-[10px] text-slate-600">
                <span className="col-span-6">Disciplina y Vigencia</span>
                <span className="col-span-3 text-center">Duración</span>
                <span className="col-span-3 text-right">Importe</span>
              </div>
              <div className="grid grid-cols-12 items-center px-3 py-3 bg-white">
                <div className="col-span-6 pr-2">
                  <p className="font-bold text-slate-900">{data.disciplineName}</p>
                  <p className="text-[11px] text-slate-600 nm-tabular">
                    {formatDatePE(data.startDate)} → {formatDatePE(data.endDate)}
                  </p>
                </div>
                <span className="col-span-3 text-center font-medium text-slate-700">
                  {durationLabel}
                </span>
                <span className="col-span-3 text-right font-mono font-bold text-slate-900 nm-tabular">
                  {formatCurrency(data.amount, data.currencySymbol)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
              <div className="space-y-0.5 text-slate-600">
                <p>
                  <span className="font-semibold text-slate-800">Fecha de pago:</span>{' '}
                  {formatDatePE(data.paymentDate)}
                </p>
                <p>
                  <span className="font-semibold text-slate-800">Método:</span>{' '}
                  {methodLabel}
                </p>
                {data.operationNumber?.trim() && (
                  <p>
                    <span className="font-semibold text-slate-800">N° Operación:</span>{' '}
                    <span className="font-mono">{data.operationNumber.trim()}</span>
                  </p>
                )}
              </div>
              <div className="rounded-xl bg-red-600 px-3.5 py-2 text-right text-white">
                <p className="text-[10px] font-bold uppercase tracking-wider text-red-100">
                  Total
                </p>
                <p className="font-mono text-base font-extrabold nm-tabular">
                  {formatCurrency(data.amount, data.currencySymbol)}
                </p>
              </div>
            </div>

            {data.notes?.trim() && (
              <p className="text-[11px] text-slate-600">
                <span className="font-semibold text-slate-800">Nota:</span>{' '}
                {data.notes.trim()}
              </p>
            )}

            <p className="border-t border-slate-200 pt-2.5 text-center text-[10px] text-slate-500">
              Comprobante interno de pago — No válido como comprobante tributario SUNAT.
            </p>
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
