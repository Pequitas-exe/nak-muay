import { describe, expect, it } from 'vitest';
import type {
  Discipline,
  MembershipWithStatus,
  Payment,
  Student,
} from '@/types/domain';
import { formatCurrency, getLastNMonthKeys } from '@/utils/currency';
import { buildDashboardMetrics } from '@/utils/dashboardMetrics';

const ORG_ID = '11111111-1111-4111-8111-111111111111';

const disciplines: Discipline[] = [
  {
    id: 'disc-mma',
    organization_id: ORG_ID,
    name: 'MMA',
    slug: 'mma',
    description: null,
    color_hex: '#E53935',
    is_active: true,
    sort_order: 1,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'disc-bjj',
    organization_id: ORG_ID,
    name: 'Brazilian Jiu-Jitsu',
    slug: 'bjj',
    description: null,
    color_hex: '#3B82F6',
    is_active: true,
    sort_order: 2,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'disc-mt',
    organization_id: ORG_ID,
    name: 'Muay Thai',
    slug: 'muay-thai',
    description: null,
    color_hex: '#F59E0B',
    is_active: true,
    sort_order: 3,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
];

const students: Student[] = [
  {
    id: 'stu-1',
    organization_id: ORG_ID,
    student_code: 'NM-0001',
    first_name: 'Carlos',
    last_name: 'Mendoza',
    phone_country_code: '+51',
    phone_number: '987654321',
    phone_e164: '+51987654321',
    email: null,
    birth_date: null,
    registered_at: '2026-10-01',
    notes: null,
    status: 'active',
    archived_at: null,
    created_at: '2026-10-01T10:00:00Z',
    updated_at: '2026-10-01T10:00:00Z',
  },
  {
    id: 'stu-2',
    organization_id: ORG_ID,
    student_code: 'NM-0002',
    first_name: 'Lucía',
    last_name: 'Quispe',
    phone_country_code: '+51',
    phone_number: '912345678',
    phone_e164: '+51912345678',
    email: null,
    birth_date: null,
    registered_at: '2026-11-10',
    notes: null,
    status: 'inactive',
    archived_at: '2026-12-01T00:00:00Z',
    created_at: '2026-11-10T10:00:00Z',
    updated_at: '2026-12-01T00:00:00Z',
  },
];

function makeMembership(
  overrides: Partial<MembershipWithStatus> & Pick<MembershipWithStatus, 'id' | 'student_id' | 'discipline_id' | 'start_date' | 'end_date'>,
): MembershipWithStatus {
  return {
    organization_id: ORG_ID,
    enrolled_at: overrides.start_date,
    duration_months: 1,
    agreed_price: 180,
    status: 'active',
    canceled_at: null,
    cancel_reason: null,
    notes: null,
    created_by: null,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
    dynamic_status: 'active',
    days_remaining: 10,
    days_overdue: 0,
    ...overrides,
  };
}

describe('currency helpers', () => {
  it('formatea montos en soles peruanos', () => {
    expect(formatCurrency(180)).toBe('S/ 180.00');
    expect(formatCurrency(0)).toBe('S/ 0.00');
  });

  it('genera los últimos 6 meses incluyendo cambio de año', () => {
    expect(getLastNMonthKeys('2027-02-15', 6)).toEqual([
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
      '2027-01',
      '2027-02',
    ]);
  });
});

describe('buildDashboardMetrics', () => {
  it('calcula KPIs, disciplinas independientes, ingresos del mes y alertas correctamente', () => {
    const todayLima = '2026-12-16';

    const memberships: MembershipWithStatus[] = [
      // Carlos en MMA: activa (vence en 25 días)
      makeMembership({
        id: 'mem-1',
        student_id: 'stu-1',
        discipline_id: 'disc-mma',
        enrolled_at: '2026-12-10',
        start_date: '2026-12-10',
        end_date: '2027-01-10',
      }),
      // Carlos en Muay Thai: por vencer (vence en 4 días)
      makeMembership({
        id: 'mem-2',
        student_id: 'stu-1',
        discipline_id: 'disc-mt',
        enrolled_at: '2026-11-20',
        start_date: '2026-11-20',
        end_date: '2026-12-20',
      }),
      // Carlos en BJJ: vencida
      makeMembership({
        id: 'mem-3',
        student_id: 'stu-1',
        discipline_id: 'disc-bjj',
        enrolled_at: '2026-11-01',
        start_date: '2026-11-01',
        end_date: '2026-12-01',
      }),
      // Lucía en MMA: vence hoy
      makeMembership({
        id: 'mem-4',
        student_id: 'stu-2',
        discipline_id: 'disc-mma',
        enrolled_at: '2026-11-16',
        start_date: '2026-11-16',
        end_date: '2026-12-16',
      }),
      // Carlos en MMA futuro: pendiente
      makeMembership({
        id: 'mem-5',
        student_id: 'stu-1',
        discipline_id: 'disc-mma',
        enrolled_at: '2026-12-15',
        start_date: '2027-01-10',
        end_date: '2027-02-10',
      }),
      // Membresía cancelada: no debe aparecer en alertas activas/vencidas
      makeMembership({
        id: 'mem-6',
        student_id: 'stu-2',
        discipline_id: 'disc-bjj',
        enrolled_at: '2026-10-01',
        start_date: '2026-10-01',
        end_date: '2026-11-01',
        status: 'canceled',
      }),
    ];

    const payments: Payment[] = [
      {
        id: 'pay-1',
        organization_id: ORG_ID,
        student_id: 'stu-1',
        discipline_id: 'disc-mma',
        membership_id: 'mem-1',
        payment_date: '2026-12-10',
        amount: 200,
        payment_method: 'yape',
        notes: null,
        idempotency_key: null,
        recorded_by: null,
        created_at: '2026-12-10T12:00:00Z',
        updated_at: '2026-12-10T12:00:00Z',
      },
      {
        id: 'pay-2',
        organization_id: ORG_ID,
        student_id: 'stu-1',
        discipline_id: 'disc-mma',
        membership_id: 'mem-5',
        payment_date: '2026-12-15',
        amount: 180,
        payment_method: 'efectivo',
        notes: null,
        idempotency_key: null,
        recorded_by: null,
        created_at: '2026-12-15T12:00:00Z',
        updated_at: '2026-12-15T12:00:00Z',
      },
      {
        id: 'pay-3',
        organization_id: ORG_ID,
        student_id: 'stu-1',
        discipline_id: 'disc-mt',
        membership_id: 'mem-2',
        payment_date: '2026-11-20',
        amount: 150,
        payment_method: 'plin',
        notes: null,
        idempotency_key: null,
        recorded_by: null,
        created_at: '2026-11-20T12:00:00Z',
        updated_at: '2026-11-20T12:00:00Z',
      },
    ];

    const result = buildDashboardMetrics({
      students,
      disciplines,
      memberships,
      payments,
      todayLima,
    });

    expect(result.kpis).toEqual({
      totalStudents: 2,
      activeStudents: 1,
      inactiveStudents: 1,
      expiringSoonCount: 2, // mem-2 (por vencer) + mem-4 (vence hoy)
      expiresTodayCount: 1,
      expiredCount: 1, // solo mem-3 (mem-6 cancelada excluida)
      pendingCount: 1, // mem-5
      monthlyRevenue: 380, // 200 + 180 de diciembre
    });

    // Carlos cuenta en MMA (activa) y Muay Thai (por vencer), NO en BJJ (vencida)
    const mmaMetric = result.studentsByDiscipline.find((d) => d.disciplineId === 'disc-mma');
    const mtMetric = result.studentsByDiscipline.find((d) => d.disciplineId === 'disc-mt');
    const bjjMetric = result.studentsByDiscipline.find((d) => d.disciplineId === 'disc-bjj');

    expect(mmaMetric?.activeStudentsCount).toBe(1);
    expect(mtMetric?.activeStudentsCount).toBe(1);
    expect(bjjMetric?.activeStudentsCount).toBe(0);

    expect(result.alerts.expiringSoon.map((a) => a.membershipId)).toEqual(['mem-4', 'mem-2']);
    expect(result.alerts.expired.map((a) => a.membershipId)).toEqual(['mem-3']);
    expect(result.alerts.upcomingStarts.map((a) => a.membershipId)).toEqual(['mem-5']);
    expect(result.alerts.totalUrgentCount).toBe(3);

    expect(result.recentPayments[0].id).toBe('pay-2');
    expect(result.recentMemberships[0].id).toBe('mem-5');
  });
});
