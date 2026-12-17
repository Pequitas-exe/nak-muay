import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { formatDatePE } from '@/utils/date';
import type { EnrichedMembership } from '@/utils/membershipHelpers';

interface CancelMembershipModalProps {
  target: EnrichedMembership | null;
  onClose: () => void;
  onConfirm: (membershipId: string, reason: string | null) => Promise<void>;
}

export function CancelMembershipModal({
  target,
  onClose,
  onConfirm,
}: CancelMembershipModalProps) {
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  if (!target) return null;

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await onConfirm(target.membership.id, reason.trim() || null);
      setReason('');
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={Boolean(target)}
      onClose={onClose}
      title="Cancelar Membresía"
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger/10 p-3.5 text-xs">
          <AlertTriangle className="h-4 w-4 text-danger shrink-0 mt-0.5" />
          <div className="text-text-secondary space-y-1">
            <p className="font-semibold text-text-primary">
              {target.studentName} · {target.disciplineName}
            </p>
            <p>
              Vigencia del {formatDatePE(target.membership.start_date)} al{' '}
              {formatDatePE(target.membership.end_date)}. Esta operación conservará el
              historial de pagos pero marcará la membresía como cancelada.
            </p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
            Motivo de cancelación (opcional)
          </label>
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Ej. Cambio de horario, retiro temporal, error de registro..."
            className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary/50 focus:border-primary-red focus:outline-none"
          />
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Volver
          </Button>
          <Button variant="danger" onClick={() => void handleConfirm()} disabled={loading}>
            {loading ? 'Cancelando...' : 'Sí, cancelar membresía'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
