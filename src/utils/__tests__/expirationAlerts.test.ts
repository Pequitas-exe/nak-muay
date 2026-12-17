import { describe, expect, it } from 'vitest';
import type {
  Discipline,
  MembershipWithStatus,
  Payment,
  Student,
} from '@/types/domain';
import {
  buildAlertWhatsAppLink,
  buildExpirationAlerts,
  filterExpirationAlerts,
} from '@/utils/expirationAlerts';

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
    registered_at: '2026-10-01',
    notes: null,
    status: 'active',
    archived_at: null,
    created_at: '2026-10-01T00:00:00Z',
    updated_at: '2026-10-01T00:00:00Z',
  },
  {
    id: 'stu-2',
    organization_id: ORG_ID,
    student_code: 'NM-0002',
    first_name: 'Andrés',
    last_name: 'Rojas',
    phone_country_code: '+57',
    phone_number: '3001234567',
    phone_e164: '+573001234567',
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

function makeMembership(
  overrides: Partial<MembershipWithStatus> &
    Pick<MembershipWithStatus, 'id' | 'student_id' | 'discipline_id' | 'start_date' | 'end_date'>,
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
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z',
    dynamic_status: 'active',
    days_remaining: 0,
    days_overdue: 0,
    ...overrides,
  };
}

describe('expirationAlerts', () => {
  const todayLima = '2026-12-17';

  const memberships: MembershipWithStatus[] = [
    // Por vencer en 3 días
    makeMembership({
      id: 'mem-expiring',
      student_id: 'stu-1',
      discipline_id: 'disc-mt',
      start_date: '2026-11-20',
      end_date: '2026-12-20',
    }),
    // Vence hoy
    makeMembership({
      id: 'mem-today',
      student_id: 'stu-2',
      discipline_id: 'disc-mma',
      start_date: '2026-11-17',
      end_date: '2026-12-17',
    }),
    // Vencida hace 7 días
    makeMembership({
      id: 'mem-expired',
      student_id: 'stu-1',
      discipline_id: 'disc-mma',
      start_date: '2026-11-10',
      end_date: '2026-12-10',
    }),
    // Próxima a comenzar
    makeMembership({
      id: 'mem-pending',
      student_id: 'stu-2',
      discipline_id: 'disc-mt',
      start_date: '2026-12-25',
      end_date: '2027-01-25',
    }),
    // Activa (>7 días) no debe aparecer en alertas
    makeMembership({
      id: 'mem-active',
      student_id: 'stu-1',
      discipline_id: 'disc-mt',
      start_date: '2026-12-15',
      end_date: '2027-01-15',
    }),
  ];

  const payments: Payment[] = [
    {
      id: 'pay-1',
      organization_id: ORG_ID,
      student_id: 'stu-1',
      discipline_id: 'disc-mt',
      membership_id: 'mem-expiring',
      payment_date: '2026-11-20',
      amount: 180,
      payment_method: 'yape',
      notes: null,
      idempotency_key: null,
      recorded_by: null,
      created_at: '2026-11-20T10:00:00Z',
      updated_at: '2026-11-20T10:00:00Z',
    },
  ];

  it('clasifica correctamente en los 4 tabs y adjunta el último pago', () => {
    const buckets = buildExpirationAlerts({
      memberships,
      students,
      disciplines,
      payments,
      todayLima,
    });

    expect(buckets.expiring_soon).toHaveLength(1);
    expect(buckets.expiring_soon[0].daysRemaining).toBe(3);
    expect(buckets.expiring_soon[0].lastPaymentAmount).toBe(180);
    expect(buckets.expiring_soon[0].lastPaymentMethod).toBe('yape');

    expect(buckets.expires_today).toHaveLength(1);
    expect(buckets.expired).toHaveLength(1);
    expect(buckets.expired[0].daysOverdue).toBe(7);
    expect(buckets.pending).toHaveLength(1);
    expect(buckets.pending[0].daysUntilStart).toBe(8);
  });

  it('genera enlaces wa.me codificados para Perú (+51) y extranjero (+57)', () => {
    const buckets = buildExpirationAlerts({
      memberships,
      students,
      disciplines,
      payments,
      todayLima,
    });

    const expiringRow = buckets.expiring_soon[0];
    const expiringWa = buildAlertWhatsAppLink({ row: expiringRow });
    expect(expiringWa.message).toContain('Hola Carlos');
    expect(expiringWa.message).toContain('Muay Thai');
    expect(expiringWa.message).toContain('20/12/2026');
    expect(expiringWa.url?.startsWith('https://wa.me/51987654321?text=')).toBe(true);

    const todayRow = buckets.expires_today[0];
    const todayWa = buildAlertWhatsAppLink({ row: todayRow });
    expect(todayWa.message).toContain('Hola Andrés');
    expect(todayWa.message).toContain('MMA');
    expect(todayWa.url?.startsWith('https://wa.me/573001234567?text=')).toBe(true);
  });

  it('filtra alertas por disciplina, texto y rango de fechas', () => {
    const buckets = buildExpirationAlerts({
      memberships,
      students,
      disciplines,
      payments,
      todayLima,
    });

    expect(
      filterExpirationAlerts(buckets.expiring_soon, {
        query: 'carlos',
        disciplineId: 'disc-mt',
        dateFrom: '2026-12-18',
        dateTo: '2026-12-21',
        tab: 'expiring_soon',
      }),
    ).toHaveLength(1);

    expect(
      filterExpirationAlerts(buckets.expiring_soon, {
        query: '',
        disciplineId: 'disc-mma',
        dateFrom: '',
        dateTo: '',
        tab: 'expiring_soon',
      }),
    ).toHaveLength(0);
  });
});
