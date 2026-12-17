import type {
  Discipline,
  MembershipDynamicStatus,
  MembershipWithStatus,
  Payment,
  PaymentMethod,
  Student,
} from '@/types/domain';
import { getTodayInLima } from './date';
import { computeMembershipStatus } from './membershipStatus';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  efectivo: 'Efectivo',
  yape: 'Yape',
  plin: 'Plin',
  transferencia: 'Transferencia',
  otro: 'Otro',
};

export type EnrichedPayment = {
  payment: Payment;
  studentName: string;
  studentCode: string;
  studentPhoneE164: string;
  disciplineName: string;
  disciplineColor: string;
  membershipStartDate: string | null;
  membershipEndDate: string | null;
  membershipDurationMonths: number | null;
  membershipDynamicStatus: MembershipDynamicStatus | null;
};

export function enrichPayments({
  payments,
  students,
  disciplines,
  memberships,
  todayLima = getTodayInLima(),
}: {
  payments: Payment[];
  students: Student[];
  disciplines: Discipline[];
  memberships: MembershipWithStatus[];
  todayLima?: string;
}): EnrichedPayment[] {
  const studentMap = new Map(students.map((s) => [s.id, s]));
  const disciplineMap = new Map(disciplines.map((d) => [d.id, d]));
  const membershipMap = new Map(memberships.map((m) => [m.id, m]));

  return [...payments]
    .sort((a, b) => {
      const dateDiff = b.payment_date.localeCompare(a.payment_date);
      return dateDiff !== 0 ? dateDiff : b.created_at.localeCompare(a.created_at);
    })
    .map((payment) => {
      const student = studentMap.get(payment.student_id);
      const discipline = disciplineMap.get(payment.discipline_id);
      const membership = membershipMap.get(payment.membership_id);

      const computedStatus = membership
        ? computeMembershipStatus(
            {
              status: membership.status,
              startDate: membership.start_date,
              endDate: membership.end_date,
            },
            todayLima,
          ).status
        : null;

      return {
        payment,
        studentName: student
          ? `${student.first_name} ${student.last_name}`.trim()
          : 'Alumno',
        studentCode: student?.student_code ?? '—',
        studentPhoneE164: student?.phone_e164 ?? '',
        disciplineName: discipline?.name ?? 'Disciplina',
        disciplineColor: discipline?.color_hex ?? '#E53935',
        membershipStartDate: membership?.start_date ?? null,
        membershipEndDate: membership?.end_date ?? null,
        membershipDurationMonths: membership?.duration_months ?? null,
        membershipDynamicStatus: computedStatus,
      };
    });
}

export interface PaymentFilterCriteria {
  query: string;
  disciplineId: string;
  paymentMethod: 'all' | PaymentMethod;
  dateFrom: string;
  dateTo: string;
}

export function filterPayments(
  items: EnrichedPayment[],
  criteria: PaymentFilterCriteria,
): EnrichedPayment[] {
  const normalizedQuery = criteria.query.trim().toLowerCase();
  const digitsQuery = criteria.query.replace(/\D/g, '');

  return items.filter((item) => {
    const { payment } = item;

    if (
      criteria.disciplineId !== 'all' &&
      payment.discipline_id !== criteria.disciplineId
    ) {
      return false;
    }

    if (
      criteria.paymentMethod !== 'all' &&
      payment.payment_method !== criteria.paymentMethod
    ) {
      return false;
    }

    if (criteria.dateFrom && payment.payment_date < criteria.dateFrom) {
      return false;
    }

    if (criteria.dateTo && payment.payment_date > criteria.dateTo) {
      return false;
    }

    if (!normalizedQuery) return true;

    if (
      item.studentName.toLowerCase().includes(normalizedQuery) ||
      item.studentCode.toLowerCase().includes(normalizedQuery) ||
      item.disciplineName.toLowerCase().includes(normalizedQuery) ||
      item.studentPhoneE164.toLowerCase().includes(normalizedQuery) ||
      (payment.notes?.toLowerCase().includes(normalizedQuery) ?? false)
    ) {
      return true;
    }

    if (digitsQuery.length >= 3 && item.studentPhoneE164.includes(digitsQuery)) {
      return true;
    }

    return false;
  });
}

export type PaymentsSummary = {
  totalAmount: number;
  count: number;
  byMethod: Record<PaymentMethod, { count: number; amount: number }>;
};

export function summarizePayments(items: EnrichedPayment[]): PaymentsSummary {
  const byMethod: Record<PaymentMethod, { count: number; amount: number }> = {
    efectivo: { count: 0, amount: 0 },
    yape: { count: 0, amount: 0 },
    plin: { count: 0, amount: 0 },
    transferencia: { count: 0, amount: 0 },
    otro: { count: 0, amount: 0 },
  };

  let totalAmount = 0;

  for (const item of items) {
    const amount = Number(item.payment.amount) || 0;
    totalAmount += amount;
    const methodBucket = byMethod[item.payment.payment_method];
    methodBucket.count += 1;
    methodBucket.amount += amount;
  }

  return {
    totalAmount,
    count: items.length,
    byMethod,
  };
}
