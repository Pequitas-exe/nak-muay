import type { MembershipDynamicStatus, MembershipRecordStatus } from '@/types/domain';
import { diffDays, getTodayInLima } from './date';

export const EXPIRING_SOON_DAYS_THRESHOLD = 7;

export interface MembershipStatusInput {
  status: MembershipRecordStatus;
  startDate: string;
  endDate: string;
}

export interface ComputedMembershipStatus {
  status: MembershipDynamicStatus;
  isActive: boolean;
  daysRemaining: number;
  daysOverdue: number;
  label: string;
}

const STATUS_LABELS: Record<MembershipDynamicStatus, string> = {
  pending: 'Pendiente',
  active: 'Activa',
  expiring_soon: 'Por vencer',
  expires_today: 'Vence hoy',
  expired: 'Vencida',
  canceled: 'Cancelada',
};

/**
 * Calcula el estado dinámico de una membresía respecto a la fecha actual de Lima.
 * `endDate` es límite exclusivo: cuando `today >= endDate`, deja de estar activa.
 */
export function computeMembershipStatus(
  input: MembershipStatusInput,
  todayLima: string = getTodayInLima(),
): ComputedMembershipStatus {
  const daysRemaining = diffDays(todayLima, input.endDate);
  const daysOverdue = Math.max(0, diffDays(input.endDate, todayLima));

  if (input.status === 'canceled') {
    return {
      status: 'canceled',
      isActive: false,
      daysRemaining,
      daysOverdue,
      label: STATUS_LABELS.canceled,
    };
  }

  if (todayLima < input.startDate) {
    return {
      status: 'pending',
      isActive: false,
      daysRemaining,
      daysOverdue: 0,
      label: STATUS_LABELS.pending,
    };
  }

  if (todayLima > input.endDate) {
    return {
      status: 'expired',
      isActive: false,
      daysRemaining,
      daysOverdue,
      label: STATUS_LABELS.expired,
    };
  }

  if (todayLima === input.endDate) {
    return {
      status: 'expires_today',
      isActive: false,
      daysRemaining: 0,
      daysOverdue: 0,
      label: STATUS_LABELS.expires_today,
    };
  }

  if (daysRemaining <= EXPIRING_SOON_DAYS_THRESHOLD) {
    return {
      status: 'expiring_soon',
      isActive: true,
      daysRemaining,
      daysOverdue: 0,
      label: STATUS_LABELS.expiring_soon,
    };
  }

  return {
    status: 'active',
    isActive: true,
    daysRemaining,
    daysOverdue: 0,
    label: STATUS_LABELS.active,
  };
}
