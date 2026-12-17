import { describe, expect, it } from 'vitest';
import type { Discipline, MembershipWithStatus, Student } from '@/types/domain';
import {
  enrichMemberships,
  filterMemberships,
  findOverlappingMemberships,
  suggestNextStartDate,
} from '@/utils/membershipHelpers';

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
    registered_at: '2026-12-01',
    notes: null,
    status: 'active',
    archived_at: null,
    created_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-01T00:00:00Z',
  },
];

const memberships: MembershipWithStatus[] = [
  {
    id: 'mem-mma-1',
    organization_id: ORG_ID,
    student_id: 'stu-1',
    discipline_id: 'disc-mma',
    enrolled_at: '2027-01-01',
    start_date: '2027-01-01',
    duration_months: 1,
    end_date: '2027-02-01',
    agreed_price: 180,
    status: 'active',
    canceled_at: null,
    cancel_reason: null,
    notes: null,
    created_by: null,
    created_at: '2027-01-01T10:00:00Z',
    updated_at: '2027-01-01T10:00:00Z',
    dynamic_status: 'active',
    days_remaining: 20,
    days_overdue: 0,
  },
  {
    id: 'mem-bjj-canceled',
    organization_id: ORG_ID,
    student_id: 'stu-1',
    discipline_id: 'disc-bjj',
    enrolled_at: '2027-01-05',
    start_date: '2027-01-05',
    duration_months: 1,
    end_date: '2027-02-05',
    agreed_price: 180,
    status: 'canceled',
    canceled_at: '2027-01-06T00:00:00Z',
    cancel_reason: 'Error',
    notes: null,
    created_by: null,
    created_at: '2027-01-05T10:00:00Z',
    updated_at: '2027-01-06T10:00:00Z',
    dynamic_status: 'canceled',
    days_remaining: 24,
    days_overdue: 0,
  },
];

describe('membershipHelpers', () => {
  it('respeta end_date exclusivo al detectar cruces en la misma disciplina', () => {
    // Renovación que inicia exactamente el 2027-02-01 NO se solapa
    expect(
      findOverlappingMemberships(memberships, {
        studentId: 'stu-1',
        disciplineId: 'disc-mma',
        startDate: '2027-02-01',
        endDate: '2027-03-01',
      }),
    ).toHaveLength(0);

    // Inicio el 2027-01-20 sí se cruza con mem-mma-1
    expect(
      findOverlappingMemberships(memberships, {
        studentId: 'stu-1',
        disciplineId: 'disc-mma',
        startDate: '2027-01-20',
        endDate: '2027-02-20',
      }),
    ).toHaveLength(1);

    // Excluye la propia membresía al editar
    expect(
      findOverlappingMemberships(memberships, {
        studentId: 'stu-1',
        disciplineId: 'disc-mma',
        startDate: '2027-01-01',
        endDate: '2027-02-01',
        excludeMembershipId: 'mem-mma-1',
      }),
    ).toHaveLength(0);

    // Disciplina distinta o membresía cancelada no generan cruce
    expect(
      findOverlappingMemberships(memberships, {
        studentId: 'stu-1',
        disciplineId: 'disc-bjj',
        startDate: '2027-01-10',
        endDate: '2027-02-10',
      }),
    ).toHaveLength(0);
  });

  it('sugiere la fecha de vencimiento actual para renovar sin huecos', () => {
    expect(
      suggestNextStartDate(memberships, 'stu-1', 'disc-mma', '2027-01-15'),
    ).toBe('2027-02-01');
    expect(
      suggestNextStartDate(memberships, 'stu-1', 'disc-bjj', '2027-01-15'),
    ).toBeNull();
  });

  it('enriquece y filtra membresías por estado dinámico, disciplina y búsqueda', () => {
    const enriched = enrichMemberships({
      memberships,
      students,
      disciplines,
      todayLima: '2027-01-10',
    });

    expect(
      filterMemberships(enriched, {
        query: 'carlos',
        disciplineId: 'disc-mma',
        status: 'active',
      }),
    ).toHaveLength(1);

    expect(
      filterMemberships(enriched, {
        query: '',
        disciplineId: 'all',
        status: 'canceled',
      }),
    ).toHaveLength(1);
  });
});
