import { describe, expect, it } from 'vitest';
import type {
  Discipline,
  MembershipWithStatus,
  Payment,
  Student,
} from '@/types/domain';
import { buildCsvString, escapeCsvCell } from '@/utils/csvExport';
import {
  enrichPayments,
  filterPayments,
  summarizePayments,
} from '@/utils/paymentHelpers';
import { buildReportMetrics } from '@/utils/reportMetrics';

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
    id: 'disc-mt',
    organization_id: ORG_ID,
    name: 'Muay Thai',
    slug: 'muay-thai',
    description: null,
    color_hex: '#F59E0B',
    is_active: true,
    sort_order: 2,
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
    registered_at: '2026-11-01',
    notes: null,
    status: 'active',
    archived_at: null,
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z',
  },
];

const memberships: MembershipWithStatus[] = [
  {
    id: 'mem-1',
    organization_id: ORG_ID,
    student_id: 'stu-1',
    discipline_id: 'disc-mma',
    enrolled_at: '2026-11-01',
    start_date: '2026-11-01',
    duration_months: 1,
    end_date: '2026-12-01',
    agreed_price: 180,
    status: 'active',
    canceled_at: null,
    cancel_reason: null,
    notes: null,
    created_by: null,
    created_at: '2026-11-01T10:00:00Z',
    updated_at: '2026-11-01T10:00:00Z',
    dynamic_status: 'expired',
    days_remaining: -16,
    days_overdue: 16,
  },
  // Renovación en MMA
  {
    id: 'mem-2',
    organization_id: ORG_ID,
    student_id: 'stu-1',
    discipline_id: 'disc-mma',
    enrolled_at: '2026-12-01',
    start_date: '2026-12-01',
    duration_months: 1,
    end_date: '2027-01-01',
    agreed_price: 200,
    status: 'active',
    canceled_at: null,
    cancel_reason: null,
    notes: null,
    created_by: null,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
    dynamic_status: 'active',
    days_remaining: 15,
    days_overdue: 0,
  },
  // Primera matrícula en Muay Thai (NO es renovación porque es disciplina independiente)
  {
    id: 'mem-3',
    organization_id: ORG_ID,
    student_id: 'stu-1',
    discipline_id: 'disc-mt',
    enrolled_at: '2026-12-05',
    start_date: '2026-12-05',
    duration_months: 1,
    end_date: '2027-01-05',
    agreed_price: 150,
    status: 'active',
    canceled_at: null,
    cancel_reason: null,
    notes: null,
    created_by: null,
    created_at: '2026-12-05T10:00:00Z',
    updated_at: '2026-12-05T10:00:00Z',
    dynamic_status: 'active',
    days_remaining: 19,
    days_overdue: 0,
  },
];

const payments: Payment[] = [
  {
    id: 'pay-1',
    organization_id: ORG_ID,
    student_id: 'stu-1',
    discipline_id: 'disc-mma',
    membership_id: 'mem-1',
    payment_date: '2026-11-01',
    amount: 180,
    payment_method: 'efectivo',
    notes: null,
    idempotency_key: null,
    recorded_by: null,
    created_at: '2026-11-01T10:00:00Z',
    updated_at: '2026-11-01T10:00:00Z',
  },
  {
    id: 'pay-2',
    organization_id: ORG_ID,
    student_id: 'stu-1',
    discipline_id: 'disc-mma',
    membership_id: 'mem-2',
    payment_date: '2026-12-01',
    amount: 200,
    payment_method: 'yape',
    notes: 'Operación 9921',
    idempotency_key: null,
    recorded_by: null,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
  },
  {
    id: 'pay-3',
    organization_id: ORG_ID,
    student_id: 'stu-1',
    discipline_id: 'disc-mt',
    membership_id: 'mem-3',
    payment_date: '2026-12-05',
    amount: 150,
    payment_method: 'plin',
    notes: null,
    idempotency_key: null,
    recorded_by: null,
    created_at: '2026-12-05T10:00:00Z',
    updated_at: '2026-12-05T10:00:00Z',
  },
];

describe('paymentHelpers', () => {
  it('filtra por método, disciplina y rango y resume totales correctamente', () => {
    const enriched = enrichPayments({
      payments,
      students,
      disciplines,
      memberships,
      todayLima: '2026-12-17',
    });

    const decemberPayments = filterPayments(enriched, {
      query: '',
      disciplineId: 'all',
      paymentMethod: 'all',
      dateFrom: '2026-12-01',
      dateTo: '2026-12-31',
    });

    expect(decemberPayments).toHaveLength(2);
    const summary = summarizePayments(decemberPayments);
    expect(summary.totalAmount).toBe(350);
    expect(summary.byMethod.yape.amount).toBe(200);
    expect(summary.byMethod.plin.amount).toBe(150);
  });
});

describe('buildReportMetrics', () => {
  it('detecta renovaciones por disciplina independiente y calcula ingresos mensuales', () => {
    const result = buildReportMetrics({
      students,
      disciplines,
      memberships,
      payments,
      dateFrom: '2026-12-01',
      dateTo: '2026-12-31',
      disciplineId: 'all',
      todayLima: '2026-12-17',
    });

    // mem-2 es renovación en MMA; mem-3 es primera matrícula en Muay Thai
    expect(result.renewals).toHaveLength(1);
    expect(result.renewals[0].membershipId).toBe('mem-2');

    // mem-1 sigue vencida
    expect(result.expiredMemberships).toHaveLength(1);
    expect(result.expiredMemberships[0].membershipId).toBe('mem-1');

    expect(result.revenueSummary.totalAmount).toBe(350);
    expect(result.monthlyRevenue).toEqual([
      {
        monthKey: '2026-12',
        label: 'Dic 26',
        paymentsCount: 2,
        totalAmount: 350,
      },
    ]);
  });
});

describe('csvExport', () => {
  it('preserva teléfonos +51, escapa comillas y neutraliza fórmulas peligrosas', () => {
    expect(escapeCsvCell('+51987654321')).toBe('+51987654321');
    expect(escapeCsvCell('-15.50')).toBe('-15.50');
    expect(escapeCsvCell('=SUM(A1:A5)')).toBe("'=SUM(A1:A5)");
    expect(escapeCsvCell('Hola, "Nak Muay"')).toBe('"Hola, ""Nak Muay"""');

    const csv = buildCsvString(['Nombre', 'Teléfono'], [['Carlos', '+51987654321']]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Nombre,Teléfono\r\nCarlos,+51987654321');
  });
});
