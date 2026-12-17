import { useEffect, useState } from 'react';
import { ExternalLink, Info, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import type { ExpirationAlertRow } from '@/utils/expirationAlerts';
import { buildWhatsAppUrl } from '@/utils/phone';

interface WhatsAppPreviewModalProps {
  row: ExpirationAlertRow | null;
  initialMessage: string;
  onClose: () => void;
}

export function WhatsAppPreviewModal({
  row,
  initialMessage,
  onClose,
}: WhatsAppPreviewModalProps) {
  const [message, setMessage] = useState(initialMessage);

  useEffect(() => {
    setMessage(initialMessage);
  }, [initialMessage, row]);

  if (!row) return null;

  let waUrl: string | null = null;
  try {
    if (row.phoneE164) {
      waUrl = buildWhatsAppUrl(row.phoneE164, message);
    }
  } catch {
    waUrl = null;
  }

  return (
    <Modal
      open={Boolean(row)}
      onClose={onClose}
      title="Preparar Mensaje de WhatsApp"
      description={`${row.studentName} · ${row.phoneE164 || 'Sin teléfono válido'} · ${row.disciplineName}`}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-secondary/50 p-3 text-xs text-text-secondary">
          <Info className="h-4 w-4 text-primary-red shrink-0 mt-0.5" />
          <span>
            Al presionar <strong>Abrir en WhatsApp</strong>, se abrirá WhatsApp con
            este mensaje preparado para que tú revises y confirmes el envío manualmente.
          </span>
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
            Mensaje personalizado
          </label>
          <textarea
            rows={9}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-xl border border-border bg-surface-secondary p-3.5 text-sm text-text-primary focus:border-primary-red focus:outline-none leading-relaxed"
          />
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2 border-t border-border">
          <Button variant="secondary" onClick={onClose}>
            Cerrar
          </Button>
          {waUrl ? (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-success/40 bg-success/20 px-4 py-2.5 text-sm font-semibold text-success hover:bg-success/30 transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              Abrir en WhatsApp
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <Button disabled>Teléfono inválido</Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
