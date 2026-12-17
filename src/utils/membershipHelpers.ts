import type {
  Discipline,
  MembershipDynamicStatus,
  MembershipWithStatus,
  Payment,
  PaymentMethod,
  Student,
  StudentDocumentType,
  StudentStatus,
} from '@/types/domain';
import { getTodayInLima } from './date';
import { computeMembershipStatus } from './membershipStatus';

export type MembershipPaymentSummary = Pick<
  Payment,
  | 'id'
  | 'membership_id'
  | 'payment_date'
  | 'payment_method'
  | 'amount'
  | 'receipt_number'
  | 'operation_number'
>;

export type EnrichedMembership = {
  membership: MembershipWithStatus;
  studentName: string;
  studentCode: string;
  studentPhoneE164: string;
  studentDocumentType: StudentDocumentType | null;
  studentDocumentNumber: string | null;
  studentStatus: StudentStatus;
  disciplineName: string;
  disciplineColor: string;
  dynamicStatus: MembershipDynamicStatus;
  isActive: boolean;
  daysRemaining: number;
  daysOverdue: number;
  paymentId: string | null;
  paymentDate: string | null;
  paymentMethod: PaymentMethod | null;
  paymentAmount: number | null;
  receiptNumber: string | null;
  operationNumber: string | null;
};

const STATUS_SORT_WEIGHT: Record<MembershipDynamicStatus, number> = {
  expires_today: 1,
  expiring_soon: 2,
  expired: 3,
  pending: 4,
  active: 5,
  canceled: 6,
};

export function enrichMemberships({
  memberships,
  students,
  disciplines,
  payments = [],
  todayLima = getTodayInLima(),
}: {
  memberships: MembershipWithStatus[];
  students: Student[];
  disciplines: Discipline[];
  payments?: MembershipPaymentSummary[];
  todayLima?: string;
}): EnrichedMembership[] {
  const studentMap = new Map(students.map((s) => [s.id, s]));
  const disciplineMap = new Map(disciplines.map((d) => [d.id, d]));
  const paymentByMembership = new Map<string, MembershipPaymentSummary>();
  for (const p of payments) {
    if (p.membership_id && !paymentByMembership.has(p.membership_id)) {
      paymentByMembership.set(p.membership_id, p);
    }
  }

  return memberships
    .map((m) => {
      const student = studentMap.get(m.student_id);
      const discipline = disciplineMap.get(m.discipline_id);
      const payment = paymentByMembership.get(m.id);
      const computed = computeMembershipStatus(
        {
          status: m.status,
          startDate: m.start_date,
          endDate: m.end_date,
        },
        todayLima,
      );

      return {
        membership: m,
        studentName: student
          ? `${student.first_name} ${student.last_name}`.trim()
          : 'Alumno',
        studentCode: student?.student_code ?? '—',
        studentPhoneE164: student?.phone_e164 ?? '',
        studentDocumentType: student?.document_type ?? null,
        studentDocumentNumber: student?.document_number ?? null,
        studentStatus: student?.status ?? 'inactive',
        disciplineName: discipline?.name ?? 'Disciplina',
        disciplineColor: discipline?.color_hex ?? '#E53935',
        dynamicStatus: computed.status,
        isActive: computed.isActive,
        daysRemaining: computed.daysRemaining,
        daysOverdue: computed.daysOverdue,
        paymentId: payment?.id ?? null,
        paymentDate: payment?.payment_date ?? null,
        paymentMethod: payment?.payment_method ?? null,
        paymentAmount: payment ? Number(payment.amount) : null,
        receiptNumber: payment?.receipt_number ?? null,
        operationNumber: payment?.operation_number ?? null,
      };
    })
    .sort((a, b) => {
      const weightDiff =
        STATUS_SORT_WEIGHT[a.dynamicStatus] - STATUS_SORT_WEIGHT[b.dynamicStatus];
      if (weightDiff !== 0) return weightDiff;
      return b.membership.created_at.localeCompare(a.membership.created_at);
    });
}

/**
 * Detecta si existen membresías no canceladas del mismo alumno y misma disciplina
 * cuyas fechas se cruzan. Respeta `end_date` como límite exclusivo:
 * una renovación que empieza exactamente en `end_date` NO se solapa.
 */
export function findOverlappingMemberships(
  memberships: MembershipWithStatus[],
  params: {
    studentId: string;
    disciplineId: string;
    startDate: string;
    endDate: string;
    excludeMembershipId?: string;
  },
): MembershipWithStatus[] {
  return memberships.filter((m) => {
    if (m.status === 'canceled') return false;
    if (params.excludeMembershipId && m.id === params.excludeMembershipId) return false;
    if (m.student_id !== params.studentId || m.discipline_id !== params.disciplineId) {
      return false;
    }
    return params.startDate < m.end_date && m.start_date < params.endDate;
  });
}

/**
 * Sugiere la fecha de inicio de renovación para una disciplina:
 * el `end_date` más lejano >= hoyLima de una membresía vigente del mismo alumno/disciplina.
 */
export function suggestNextStartDate(
  memberships: MembershipWithStatus[],
  studentId: string,
  disciplineId: string,
  todayLima: string = getTodayInLima(),
): string | null {
  const candidates = memberships
    .filter(
      (m) =>
        m.status !== 'canceled' &&
        m.student_id === studentId &&
        m.discipline_id === disciplineId &&
        m.end_date >= todayLima,
    )
    .map((m) => m.end_date)
    .sort((a, b) => b.localeCompare(a));

  return candidates[0] ?? null;
}

export interface MembershipFilterCriteria {
  query: string;
  disciplineId: string;
  status: 'all' | MembershipDynamicStatus;
}

export function filterMemberships(
  items: EnrichedMembership[],
  criteria: MembershipFilterCriteria,
): EnrichedMembership[] {
  const normalizedQuery = criteria.query.trim().toLowerCase();
  const digitsQuery = criteria.query.replace(/\D/g, '');

  return items.filter((item) => {
    if (
      criteria.disciplineId !== 'all' &&
      item.membership.discipline_id !== criteria.disciplineId
    ) {
      return false;
    }

    if (criteria.status !== 'all' && item.dynamicStatus !== criteria.status) {
      return false;
    }

    if (!normalizedQuery) return true;

    if (
      item.studentName.toLowerCase().includes(normalizedQuery) ||
      item.studentCode.toLowerCase().includes(normalizedQuery) ||
      item.disciplineName.toLowerCase().includes(normalizedQuery) ||
      item.studentPhoneE164.toLowerCase().includes(normalizedQuery)
    ) {
      return true;
    }

    if (digitsQuery.length >= 3 && item.studentPhoneE164.includes(digitsQuery)) {
      return true;
    }

    return false;
  });
}
