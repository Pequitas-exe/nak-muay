import { describe, expect, it } from 'vitest';
import type {
  Discipline,
  MembershipWithStatus,
  Payment,
  Student,
} from '@/types/domain';
import { buildCsvString } from '@/utils/csvExport';
import { calculateMembershipEndDate, formatDatePE } from '@/utils/date';
import {
  buildAlertWhatsAppLink,
  buildExpirationAlerts,
} from '@/utils/expirationAlerts';
import { findOverlappingMemberships } from '@/utils/membershipHelpers';
import { computeMembershipStatus } from '@/utils/membershipStatus';
import { normalizePhoneToE164 } from '@/utils/phone';
import { buildReportMetrics } from '@/utils/reportMetrics';
import { buildStudentsWithDisciplines } from '@/utils/studentFilters';

const ORG_ID = '11111111-1111-4111-8111-111111111111';

const disciplines: Discipline[] = [
  {
    id: 'd-mma',
    organization_id: ORG_ID,
    name: 'MMA',
    slug: 'mma',
    description: null,
    color_hex: '#E53935',
    is_active: true,
    sort_order: 1,
    created_at: '2027-01-01T00:00:00Z',
    updated_at: '2027-01-01T00:00:00Z',
  },
  {
    id: 'd-bjj',
    organization_id: ORG_ID,
    name: 'Brazilian Jiu-Jitsu',
    slug: 'bjj',
    description: null,
    color_hex: '#3B82F6',
    is_active: true,
    sort_order: 2,
    created_at: '2027-01-01T00:00:00Z',
    updated_at: '2027-01-01T00:00:00Z',
  },
  {
    id: 'd-mt',
    organization_id: ORG_ID,
    name: 'Muay Thai',
    slug: 'muay-thai',
    description: null,
    color_hex: '#F59E0B',
    is_active: true,
    sort_order: 3,
    created_at: '2027-01-01T00:00:00Z',
    updated_at: '2027-01-01T00:00:00Z',
  },
];

describe('QA Integral — Flujos obligatorios de negocio (Sección 21)', () => {
  it('verifica multi-disciplina independiente, vencimientos, fin de mes, renovaciones, WhatsApp y CSV', () => {
    // 1-2. Alumno con teléfono peruano normalizado
    const phone = normalizePhoneToE164('987654321', '+51');
    expect(phone.e164).toBe('+51987654321');

    const student: Student = {
      id: 'stu-qa-1',
      organization_id: ORG_ID,
      student_code: 'NM-0001',
      first_name: 'Carlos',
      last_name: 'Mendoza',
      phone_country_code: phone.countryCode,
      phone_number: phone.nationalNumber,
      phone_e164: phone.e164,
      email: null,
      birth_date: null,
      registered_at: '2027-01-01',
      notes: null,
      status: 'active',
      archived_at: null,
      created_at: '2027-01-01T09:00:00Z',
      updated_at: '2027-01-01T09:00:00Z',
    };

    // 5-9. Cálculo de vencimientos (1 mes, varios meses, fin de mes y bisiesto)
    expect(calculateMembershipEndDate('2027-01-01', 1)).toBe('2027-02-01');
    expect(calculateMembershipEndDate('2027-01-15', 2)).toBe('2027-03-15');
    expect(calculateMembershipEndDate('2027-01-20', 3)).toBe('2027-04-20');
    expect(calculateMembershipEndDate('2027-01-31', 1)).toBe('2027-02-28');
    expect(calculateMembershipEndDate('2024-01-31', 1)).toBe('2024-02-29');

    const todayLima = '2027-02-15';

    // 3-4-7-10. MMA activa, BJJ vencida, Muay Thai futura (Pendiente)
    const mmaActive: MembershipWithStatus = {
      id: 'm-mma-1',
      organization_id: ORG_ID,
      student_id: student.id,
      discipline_id: 'd-mma',
      enrolled_at: '2027-02-01',
      start_date: '2027-02-01',
      duration_months: 3,
      end_date: calculateMembershipEndDate('2027-02-01', 3), // 2027-05-01
      agreed_price: 480,
      status: 'active',
      canceled_at: null,
      cancel_reason: null,
      notes: null,
      created_by: null,
      created_at: '2027-02-01T10:00:00Z',
      updated_at: '2027-02-01T10:00:00Z',
      dynamic_status: 'active',
      days_remaining: 75,
      days_overdue: 0,
    };

    const bjjExpired: MembershipWithStatus = {
      id: 'm-bjj-1',
      organization_id: ORG_ID,
      student_id: student.id,
      discipline_id: 'd-bjj',
      enrolled_at: '2027-01-01',
      start_date: '2027-01-01',
      duration_months: 1,
      end_date: calculateMembershipEndDate('2027-01-01', 1), // 2027-02-01
      agreed_price: 180,
      status: 'active',
      canceled_at: null,
      cancel_reason: null,
      notes: null,
      created_by: null,
      created_at: '2027-01-01T10:00:00Z',
      updated_at: '2027-01-01T10:00:00Z',
      dynamic_status: 'expired',
      days_remaining: -14,
      days_overdue: 14,
    };

    const mtPending: MembershipWithStatus = {
      id: 'm-mt-1',
      organization_id: ORG_ID,
      student_id: student.id,
      discipline_id: 'd-mt',
      enrolled_at: '2027-02-10',
      start_date: '2027-03-01',
      duration_months: 1,
      end_date: calculateMembershipEndDate('2027-03-01', 1), // 2027-04-01
      agreed_price: 170,
      status: 'active',
      canceled_at: null,
      cancel_reason: null,
      notes: null,
      created_by: null,
      created_at: '2027-02-10T10:00:00Z',
      updated_at: '2027-02-10T10:00:00Z',
      dynamic_status: 'pending',
      days_remaining: 45,
      days_overdue: 0,
    };

    // Verificar independencia de disciplinas
    const studentView = buildStudentsWithDisciplines({
      students: [student],
      disciplines,
      memberships: [mmaActive, bjjExpired, mtPending],
      todayLima,
    })[0];

    expect(studentView.disciplines.map((d) => [d.disciplineName, d.dynamicStatus])).toEqual([
      ['MMA', 'active'],
      ['Brazilian Jiu-Jitsu', 'expired'],
      ['Muay Thai', 'pending'],
    ]);

    // Verificar límite exclusivo exacto: el día de vencimiento ya no es activa
    expect(
      computeMembershipStatus(
        { status: 'active', startDate: '2027-02-01', endDate: '2027-05-01' },
        '2027-05-01',
      ),
    ).toMatchObject({ status: 'expires_today', isActive: false });

    // 11-12. Renovar MMA iniciando exactamente el 2027-05-01 sin perder historial ni solapar
    expect(
      findOverlappingMemberships([mmaActive, bjjExpired, mtPending], {
        studentId: student.id,
        disciplineId: 'd-mma',
        startDate: '2027-05-01',
        endDate: '2027-06-01',
      }),
    ).toHaveLength(0);

    const mmaRenewal: MembershipWithStatus = {
      ...mmaActive,
      id: 'm-mma-2',
      enrolled_at: '2027-02-15',
      start_date: '2027-05-01',
      duration_months: 1,
      end_date: '2027-06-01',
      agreed_price: 190,
      created_at: '2027-02-15T12:00:00Z',
    };

    const payments: Payment[] = [
      {
        id: 'p-1',
        organization_id: ORG_ID,
        student_id: student.id,
        discipline_id: 'd-mma',
        membership_id: mmaActive.id,
        payment_date: '2027-02-01',
        amount: 480,
        payment_method: 'transferencia',
        notes: null,
        idempotency_key: null,
        recorded_by: null,
        created_at: '2027-02-01T10:00:00Z',
        updated_at: '2027-02-01T10:00:00Z',
      },
      {
        id: 'p-2',
        organization_id: ORG_ID,
        student_id: student.id,
        discipline_id: 'd-mma',
        membership_id: mmaRenewal.id,
        payment_date: '2027-02-15',
        amount: 190,
        payment_method: 'yape',
        notes: null,
        idempotency_key: null,
        recorded_by: null,
        created_at: '2027-02-15T12:00:00Z',
        updated_at: '2027-02-15T12:00:00Z',
      },
    ];

    const report = buildReportMetrics({
      students: [student],
      disciplines,
      memberships: [mmaActive, bjjExpired, mtPending, mmaRenewal],
      payments,
      dateFrom: '2027-02-01',
      dateTo: '2027-02-28',
      disciplineId: 'all',
      todayLima,
    });

    expect(report.renewals).toHaveLength(1);
    expect(report.renewals[0].membershipId).toBe('m-mma-2');
    expect(report.revenueSummary.totalAmount).toBe(670);

    // 13. WhatsApp personalizado para membresía vencida (BJJ)
    const buckets = buildExpirationAlerts({
      memberships: [mmaActive, bjjExpired, mtPending, mmaRenewal],
      students: [student],
      disciplines,
      payments,
      todayLima,
    });
    expect(buckets.expired).toHaveLength(1);
    const wa = buildAlertWhatsAppLink({ row: buckets.expired[0] });
    expect(wa.url?.startsWith('https://wa.me/51987654321?text=')).toBe(true);
    expect(wa.message).toContain('Carlos');
    expect(wa.message).toContain('Brazilian Jiu-Jitsu');
    expect(wa.message).toContain(formatDatePE('2027-02-01'));

    // 14. Exportación CSV
    const csv = buildCsvString(
      ['Código', 'Alumno', 'Teléfono'],
      [[student.student_code, `${student.first_name} ${student.last_name}`, student.phone_e164]],
    );
    expect(csv).toBe('\uFEFFCódigo,Alumno,Teléfono\r\nNM-0001,Carlos Mendoza,+51987654321');
  });
});
