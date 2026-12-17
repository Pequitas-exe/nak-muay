import type { MembershipDynamicStatus } from '@/types/domain';
import { Badge } from './Badge';

const STATUS_CONFIG: Record<
  MembershipDynamicStatus,
  {
    label: string;
    tone: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
    dotClass: string;
  }
> = {
  pending: {
    label: 'Pendiente',
    tone: 'info',
    dotClass: 'bg-brand-blue-soft',
  },
  active: {
    label: 'Activa',
    tone: 'success',
    dotClass: 'bg-success',
  },
  expiring_soon: {
    label: 'Por vencer',
    tone: 'warning',
    dotClass: 'bg-warning',
  },
  expires_today: {
    label: 'Vence hoy',
    tone: 'danger',
    dotClass: 'bg-danger animate-pulse',
  },
  expired: {
    label: 'Vencida',
    tone: 'danger',
    dotClass: 'bg-danger',
  },
  canceled: {
    label: 'Cancelada',
    tone: 'neutral',
    dotClass: 'bg-text-secondary/60',
  },
};

export function MembershipStatusBadge({ status }: { status: MembershipDynamicStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <Badge tone={cfg.tone}>
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full shrink-0 ${cfg.dotClass}`}
      />
      {cfg.label}
    </Badge>
  );
}
