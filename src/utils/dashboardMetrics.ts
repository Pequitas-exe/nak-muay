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
import { formatMonthLabel, getLastNMonthKeys, getMonthKey } from './currency';

export type DisciplineMetric = {
  disciplineId: string;
  name: string;
  colorHex: string;
  activeStudentsCount: number;
  activeMembershipsCount: number;
  percentageOfTotal: number;
};

export type MonthlyRevenuePoint = {
  monthKey: string;
  label: string;
  amount: number;
};

export type MonthlyEnrollmentPoint = {
  monthKey: string;
  label: string;
  count: number;
};

export type DashboardAlertItem = {
  membershipId: string;
  studentId: string;
  studentName: string;
  studentCode: string;
  phoneE164: string;
  disciplineId: string;
  disciplineName: string;
  disciplineColor: string;
  startDate: string;
  endDate: string;
  dynamicStatus: MembershipDynamicStatus;
  daysRemaining: number;
  daysOverdue: number;
};

export type RecentMembershipItem = {
  id: string;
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
  dynamicStatus: MembershipDynamicStatus;
};

export type RecentPaymentItem = {
  id: string;
  studentId: string;
  studentName: string;
  disciplineName: string;
  disciplineColor: string;
  paymentDate: string;
  amount: number;
  paymentMethod: PaymentMethod;
};

export type DashboardSummary = {
  kpis: {
    totalStudents: number;
    activeStudents: number;
    inactiveStudents: number;
    expiringSoonCount: number;
    expiresTodayCount: number;
    expiredCount: number;
    pendingCount: number;
    monthlyRevenue: number;
  };
  studentsByDiscipline: DisciplineMetric[];
  monthlyRevenueSeries: MonthlyRevenuePoint[];
  enrollmentTrendSeries: MonthlyEnrollmentPoint[];
  alerts: {
    expiringSoon: DashboardAlertItem[];
    expired: DashboardAlertItem[];
    upcomingStarts: DashboardAlertItem[];
    totalUrgentCount: number;
  };
  recentMemberships: RecentMembershipItem[];
  recentPayments: RecentPaymentItem[];
};

export interface BuildDashboardMetricsInput {
  students: Student[];
  disciplines: Discipline[];
  memberships: MembershipWithStatus[];
  payments: Payment[];
  todayLima?: string;
}

export function buildDashboardMetrics({
  students,
  disciplines,
  memberships,
  payments,
  todayLima = getTodayInLima(),
}: BuildDashboardMetricsInput): DashboardSummary {
  const studentMap = new Map<string, Student>(students.map((s) => [s.id, s]));
  const disciplineMap = new Map<string, Discipline>(disciplines.map((d) => [d.id, d]));

  const activeStudents = students.filter((s) => s.status === 'active').length;
  const inactiveStudents = students.filter((s) => s.status === 'inactive').length;

  // Recalculamos el estado respecto a todayLima para garantizar consistencia exacta
  const enrichedMemberships = memberships.map((m) => {
    const computed = computeMembershipStatus(
      {
        status: m.status,
        startDate: m.start_date,
        endDate: m.end_date,
      },
      todayLima,
    );
    return {
      raw: m,
      computed,
    };
  });

  const expiringSoonAlerts: DashboardAlertItem[] = [];
  const expiredAlerts: DashboardAlertItem[] = [];
  const upcomingStartAlerts: DashboardAlertItem[] = [];

  let expiresTodayCount = 0;

  for (const { raw, computed } of enrichedMemberships) {
    const student = studentMap.get(raw.student_id);
    const discipline = disciplineMap.get(raw.discipline_id);

    const alertItem: DashboardAlertItem = {
      membershipId: raw.id,
      studentId: raw.student_id,
      studentName: student ? `${student.first_name} ${student.last_name}` : 'Alumno eliminado',
      studentCode: student?.student_code ?? '—',
      phoneE164: student?.phone_e164 ?? '',
      disciplineId: raw.discipline_id,
      disciplineName: discipline?.name ?? 'Disciplina',
      disciplineColor: discipline?.color_hex ?? '#E53935',
      startDate: raw.start_date,
      endDate: raw.end_date,
      dynamicStatus: computed.status,
      daysRemaining: computed.daysRemaining,
      daysOverdue: computed.daysOverdue,
    };

    if (computed.status === 'expires_today') {
      expiresTodayCount += 1;
      expiringSoonAlerts.push(alertItem);
    } else if (computed.status === 'expiring_soon') {
      expiringSoonAlerts.push(alertItem);
    } else if (computed.status === 'expired') {
      expiredAlerts.push(alertItem);
    } else if (computed.status === 'pending') {
      upcomingStartAlerts.push(alertItem);
    }
  }

  expiringSoonAlerts.sort((a, b) => a.endDate.localeCompare(b.endDate));
  expiredAlerts.sort((a, b) => b.endDate.localeCompare(a.endDate));
  upcomingStartAlerts.sort((a, b) => a.startDate.localeCompare(b.startDate));

  // Alumnos por disciplina (disciplinas independientes: cuenta membresías vigentes o por vencer)
  const activeStudentsPerDiscipline = new Map<string, Set<string>>();
  const activeMembershipsPerDiscipline = new Map<string, number>();

  for (const d of disciplines) {
    activeStudentsPerDiscipline.set(d.id, new Set());
    activeMembershipsPerDiscipline.set(d.id, 0);
  }

  for (const { raw, computed } of enrichedMemberships) {
    if (computed.status === 'active' || computed.status === 'expiring_soon') {
      const studentSet = activeStudentsPerDiscipline.get(raw.discipline_id);
      if (studentSet) {
        studentSet.add(raw.student_id);
      }
      activeMembershipsPerDiscipline.set(
        raw.discipline_id,
        (activeMembershipsPerDiscipline.get(raw.discipline_id) ?? 0) + 1,
      );
    }
  }

  const totalDisciplineAssignments = Array.from(activeStudentsPerDiscipline.values()).reduce(
    (sum, set) => sum + set.size,
    0,
  );

  const studentsByDiscipline: DisciplineMetric[] = [...disciplines]
    .filter((d) => d.is_active)
    .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name))
    .map((d) => {
      const uniqueCount = activeStudentsPerDiscipline.get(d.id)?.size ?? 0;
      const membershipCount = activeMembershipsPerDiscipline.get(d.id) ?? 0;
      return {
        disciplineId: d.id,
        name: d.name,
        colorHex: d.color_hex,
        activeStudentsCount: uniqueCount,
        activeMembershipsCount: membershipCount,
        percentageOfTotal:
          totalDisciplineAssignments > 0
            ? Math.round((uniqueCount / totalDisciplineAssignments) * 100)
            : 0,
      };
    });

  // Ingresos del mes actual (America/Lima) y serie de últimos 6 meses
  const currentMonthKey = getMonthKey(todayLima);
  const last6Months = getLastNMonthKeys(todayLima, 6);

  const revenueByMonth = new Map<string, number>(last6Months.map((k) => [k, 0]));
  let monthlyRevenue = 0;

  for (const payment of payments) {
    const amount = Number(payment.amount) || 0;
    const monthKey = getMonthKey(payment.payment_date);
    if (monthKey === currentMonthKey) {
      monthlyRevenue += amount;
    }
    if (revenueByMonth.has(monthKey)) {
      revenueByMonth.set(monthKey, (revenueByMonth.get(monthKey) ?? 0) + amount);
    }
  }

  const monthlyRevenueSeries: MonthlyRevenuePoint[] = last6Months.map((monthKey) => ({
    monthKey,
    label: formatMonthLabel(monthKey),
    amount: revenueByMonth.get(monthKey) ?? 0,
  }));

  // Evolución de matrículas (memberships.enrolled_at) en últimos 6 meses
  const enrollmentsByMonth = new Map<string, number>(last6Months.map((k) => [k, 0]));
  for (const m of memberships) {
    const monthKey = getMonthKey(m.enrolled_at);
    if (enrollmentsByMonth.has(monthKey)) {
      enrollmentsByMonth.set(monthKey, (enrollmentsByMonth.get(monthKey) ?? 0) + 1);
    }
  }

  const enrollmentTrendSeries: MonthlyEnrollmentPoint[] = last6Months.map((monthKey) => ({
    monthKey,
    label: formatMonthLabel(monthKey),
    count: enrollmentsByMonth.get(monthKey) ?? 0,
  }));

  // Matrículas recientes (top 5)
  const recentMemberships: RecentMembershipItem[] = [...enrichedMemberships]
    .sort((a, b) => {
      const enrolledDiff = b.raw.enrolled_at.localeCompare(a.raw.enrolled_at);
      return enrolledDiff !== 0
        ? enrolledDiff
        : b.raw.created_at.localeCompare(a.raw.created_at);
    })
    .slice(0, 5)
    .map(({ raw, computed }) => {
      const student = studentMap.get(raw.student_id);
      const discipline = disciplineMap.get(raw.discipline_id);
      return {
        id: raw.id,
        studentId: raw.student_id,
        studentName: student ? `${student.first_name} ${student.last_name}` : 'Alumno',
        studentCode: student?.student_code ?? '—',
        disciplineName: discipline?.name ?? 'Disciplina',
        disciplineColor: discipline?.color_hex ?? '#E53935',
        enrolledAt: raw.enrolled_at,
        startDate: raw.start_date,
        endDate: raw.end_date,
        durationMonths: raw.duration_months,
        agreedPrice: Number(raw.agreed_price) || 0,
        dynamicStatus: computed.status,
      };
    });

  // Pagos recientes (top 5)
  const recentPayments: RecentPaymentItem[] = [...payments]
    .sort((a, b) => {
      const dateDiff = b.payment_date.localeCompare(a.payment_date);
      return dateDiff !== 0 ? dateDiff : b.created_at.localeCompare(a.created_at);
    })
    .slice(0, 5)
    .map((p) => {
      const student = studentMap.get(p.student_id);
      const discipline = disciplineMap.get(p.discipline_id);
      return {
        id: p.id,
        studentId: p.student_id,
        studentName: student ? `${student.first_name} ${student.last_name}` : 'Alumno',
        disciplineName: discipline?.name ?? 'Disciplina',
        disciplineColor: discipline?.color_hex ?? '#E53935',
        paymentDate: p.payment_date,
        amount: Number(p.amount) || 0,
        paymentMethod: p.payment_method,
      };
    });

  return {
    kpis: {
      totalStudents: students.length,
      activeStudents,
      inactiveStudents,
      expiringSoonCount: expiringSoonAlerts.length,
      expiresTodayCount,
      expiredCount: expiredAlerts.length,
      pendingCount: upcomingStartAlerts.length,
      monthlyRevenue,
    },
    studentsByDiscipline,
    monthlyRevenueSeries,
    enrollmentTrendSeries,
    alerts: {
      expiringSoon: expiringSoonAlerts,
      expired: expiredAlerts,
      upcomingStarts: upcomingStartAlerts,
      totalUrgentCount: expiringSoonAlerts.length + expiredAlerts.length,
    },
    recentMemberships,
    recentPayments,
  };
}
