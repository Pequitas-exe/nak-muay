import type {
  Discipline,
  MembershipWithStatus,
  Payment,
  PaymentMethod,
  Student,
} from '@/types/domain';
import { formatMonthLabel, getMonthKey } from './currency';
import { getTodayInLima } from './date';
import { computeMembershipStatus } from './membershipStatus';
import { enrichPayments, type EnrichedPayment } from './paymentHelpers';

export type DisciplineReportRow = {
  disciplineId: string;
  name: string;
  colorHex: string;
  activeCount: number;
  expiringSoonCount: number;
  pendingCount: number;
  expiredCount: number;
  revenueInRange: number;
  paymentsCountInRange: number;
};

export type MonthlyRevenueRow = {
  monthKey: string;
  label: string;
  paymentsCount: number;
  totalAmount: number;
};

export type RenewalReportRow = {
  membershipId: string;
  studentId: string;
  studentName: string;
  studentCode: string;
  disciplineName: string;
  disciplineColor: string;
  enrolledAt: string;
  startDate: string;
  endDate: string;
  durationMonths: number;
  agreedPrice: number;
};

export type ExpiredMembershipReportRow = {
  membershipId: string;
  studentId: string;
  studentName: string;
  studentCode: string;
  phoneE164: string;
  disciplineName: string;
  disciplineColor: string;
  startDate: string;
  endDate: string;
  daysOverdue: number;
};

export type ReportMetricsResult = {
  studentsSummary: {
    totalRegisteredAllTime: number;
    registeredInRange: number;
    activeTotal: number;
    inactiveTotal: number;
  };
  revenueSummary: {
    totalAmount: number;
    paymentsCount: number;
    byMethod: Record<PaymentMethod, { count: number; amount: number }>;
  };
  byDiscipline: DisciplineReportRow[];
  monthlyRevenue: MonthlyRevenueRow[];
  renewals: RenewalReportRow[];
  expiredMemberships: ExpiredMembershipReportRow[];
  filteredPayments: EnrichedPayment[];
};

function isDateWithinRange(dateIso: string, dateFrom: string, dateTo: string): boolean {
  if (dateFrom && dateIso < dateFrom) return false;
  if (dateTo && dateIso > dateTo) return false;
  return true;
}

export function buildReportMetrics({
  students,
  disciplines,
  memberships,
  payments,
  dateFrom,
  dateTo,
  disciplineId,
  todayLima = getTodayInLima(),
}: {
  students: Student[];
  disciplines: Discipline[];
  memberships: MembershipWithStatus[];
  payments: Payment[];
  dateFrom: string;
  dateTo: string;
  disciplineId: string; // 'all' | discipline.id
  todayLima?: string;
}): ReportMetricsResult {
  const studentMap = new Map(students.map((s) => [s.id, s]));
  const disciplineMap = new Map(disciplines.map((d) => [d.id, d]));

  const registeredInRange = students.filter((s) =>
    isDateWithinRange(s.registered_at, dateFrom, dateTo),
  ).length;

  const activeTotal = students.filter((s) => s.status === 'active').length;
  const inactiveTotal = students.length - activeTotal;

  // Pagos enriquecidos y filtrados por rango + disciplina
  const allEnrichedPayments = enrichPayments({
    payments,
    students,
    disciplines,
    memberships,
    todayLima,
  });

  const filteredPayments = allEnrichedPayments.filter((item) => {
    if (disciplineId !== 'all' && item.payment.discipline_id !== disciplineId) {
      return false;
    }
    return isDateWithinRange(item.payment.payment_date, dateFrom, dateTo);
  });

  const byMethod: Record<PaymentMethod, { count: number; amount: number }> = {
    efectivo: { count: 0, amount: 0 },
    yape: { count: 0, amount: 0 },
    plin: { count: 0, amount: 0 },
    transferencia: { count: 0, amount: 0 },
    otro: { count: 0, amount: 0 },
  };

  let totalRevenue = 0;
  const monthlyMap = new Map<string, { paymentsCount: number; totalAmount: number }>();

  for (const item of filteredPayments) {
    const amount = Number(item.payment.amount) || 0;
    totalRevenue += amount;

    const methodBucket = byMethod[item.payment.payment_method];
    methodBucket.count += 1;
    methodBucket.amount += amount;

    const monthKey = getMonthKey(item.payment.payment_date);
    const currentMonth = monthlyMap.get(monthKey) ?? {
      paymentsCount: 0,
      totalAmount: 0,
    };
    currentMonth.paymentsCount += 1;
    currentMonth.totalAmount += amount;
    monthlyMap.set(monthKey, currentMonth);
  }

  const monthlyRevenue: MonthlyRevenueRow[] = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([monthKey, stats]) => ({
      monthKey,
      label: formatMonthLabel(monthKey),
      paymentsCount: stats.paymentsCount,
      totalAmount: stats.totalAmount,
    }));

  // Detección cronológica de renovaciones (2da+ membresía en la misma disciplina para un alumno)
  const chronologicalMemberships = [...memberships].sort((a, b) => {
    const enrolledDiff = a.enrolled_at.localeCompare(b.enrolled_at);
    if (enrolledDiff !== 0) return enrolledDiff;
    const startDiff = a.start_date.localeCompare(b.start_date);
    return startDiff !== 0 ? startDiff : a.created_at.localeCompare(b.created_at);
  });

  const seenStudentDiscipline = new Set<string>();
  const renewals: RenewalReportRow[] = [];

  for (const m of chronologicalMemberships) {
    const pairKey = `${m.student_id}:${m.discipline_id}`;
    const isRenewal = seenStudentDiscipline.has(pairKey);
    seenStudentDiscipline.add(pairKey);

    if (!isRenewal) continue;
    if (m.status === 'canceled') continue;
    if (disciplineId !== 'all' && m.discipline_id !== disciplineId) continue;
    if (!isDateWithinRange(m.enrolled_at, dateFrom, dateTo)) continue;

    const student = studentMap.get(m.student_id);
    const discipline = disciplineMap.get(m.discipline_id);

    renewals.push({
      membershipId: m.id,
      studentId: m.student_id,
      studentName: student
        ? `${student.first_name} ${student.last_name}`.trim()
        : 'Alumno',
      studentCode: student?.student_code ?? '—',
      disciplineName: discipline?.name ?? 'Disciplina',
      disciplineColor: discipline?.color_hex ?? '#E53935',
      enrolledAt: m.enrolled_at,
      startDate: m.start_date,
      endDate: m.end_date,
      durationMonths: m.duration_months,
      agreedPrice: Number(m.agreed_price) || 0,
    });
  }

  renewals.sort((a, b) => b.enrolledAt.localeCompare(a.enrolledAt));

  // Resumen por disciplina y listado de membresías vencidas actuales
  const activeDisciplines = [...disciplines]
    .filter((d) => (disciplineId === 'all' ? d.is_active : d.id === disciplineId))
    .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));

  const discMap = new Map<string, DisciplineReportRow>(
    activeDisciplines.map((d) => [
      d.id,
      {
        disciplineId: d.id,
        name: d.name,
        colorHex: d.color_hex,
        activeCount: 0,
        expiringSoonCount: 0,
        pendingCount: 0,
        expiredCount: 0,
        revenueInRange: 0,
        paymentsCountInRange: 0,
      },
    ]),
  );

  for (const item of filteredPayments) {
    const row = discMap.get(item.payment.discipline_id);
    if (row) {
      row.revenueInRange += Number(item.payment.amount) || 0;
      row.paymentsCountInRange += 1;
    }
  }

  const expiredMemberships: ExpiredMembershipReportRow[] = [];

  for (const m of memberships) {
    if (disciplineId !== 'all' && m.discipline_id !== disciplineId) continue;

    const computed = computeMembershipStatus(
      {
        status: m.status,
        startDate: m.start_date,
        endDate: m.end_date,
      },
      todayLima,
    );

    const discRow = discMap.get(m.discipline_id);
    if (discRow) {
      if (computed.status === 'active') discRow.activeCount += 1;
      else if (
        computed.status === 'expiring_soon' ||
        computed.status === 'expires_today'
      ) {
        discRow.expiringSoonCount += 1;
      } else if (computed.status === 'pending') discRow.pendingCount += 1;
      else if (computed.status === 'expired') discRow.expiredCount += 1;
    }

    if (computed.status === 'expired' || computed.status === 'expires_today') {
      const student = studentMap.get(m.student_id);
      const discipline = disciplineMap.get(m.discipline_id);
      expiredMemberships.push({
        membershipId: m.id,
        studentId: m.student_id,
        studentName: student
          ? `${student.first_name} ${student.last_name}`.trim()
          : 'Alumno',
        studentCode: student?.student_code ?? '—',
        phoneE164: student?.phone_e164 ?? '',
        disciplineName: discipline?.name ?? 'Disciplina',
        disciplineColor: discipline?.color_hex ?? '#E53935',
        startDate: m.start_date,
        endDate: m.end_date,
        daysOverdue: computed.daysOverdue,
      });
    }
  }

  expiredMemberships.sort((a, b) => b.endDate.localeCompare(a.endDate));

  return {
    studentsSummary: {
      totalRegisteredAllTime: students.length,
      registeredInRange,
      activeTotal,
      inactiveTotal,
    },
    revenueSummary: {
      totalAmount: totalRevenue,
      paymentsCount: filteredPayments.length,
      byMethod,
    },
    byDiscipline: Array.from(discMap.values()),
    monthlyRevenue,
    renewals,
    expiredMemberships,
    filteredPayments,
  };
}
