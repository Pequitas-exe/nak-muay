import { describe, expect, it } from 'vitest';
import type { Discipline, MembershipWithStatus, Student } from '@/types/domain';
import {
  buildStudentsWithDisciplines,
  filterStudents,
  getStudentInitials,
} from '@/utils/studentFilters';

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
    email: 'carlos@example.com',
    birth_date: null,
    registered_at: '2026-12-01',
    notes: null,
    status: 'active',
    archived_at: null,
    created_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-01T00:00:00Z',
  },
  {
    id: 'stu-2',
    organization_id: ORG_ID,
    student_code: 'NM-0002',
    first_name: 'María',
    last_name: 'Gómez',
    phone_country_code: '+57',
    phone_number: '3001234567',
    phone_e164: '+573001234567',
    email: null,
    birth_date: null,
    registered_at: '2026-12-02',
    notes: null,
    status: 'inactive',
    archived_at: '2026-12-10T00:00:00Z',
    created_at: '2026-12-02T00:00:00Z',
    updated_at: '2026-12-10T00:00:00Z',
  },
];

const memberships: MembershipWithStatus[] = [
  {
    id: 'mem-1',
    organization_id: ORG_ID,
    student_id: 'stu-1',
    discipline_id: 'disc-mma',
    enrolled_at: '2026-12-01',
    start_date: '2026-12-01',
    duration_months: 1,
    end_date: '2027-01-01',
    agreed_price: 180,
    status: 'active',
    canceled_at: null,
    cancel_reason: null,
    notes: null,
    created_by: null,
    created_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-01T00:00:00Z',
    dynamic_status: 'active',
    days_remaining: 16,
    days_overdue: 0,
  },
  // Misma disciplina renovada sobre una antigua vencida: debe mostrar la activa
  {
    id: 'mem-old',
    organization_id: ORG_ID,
    student_id: 'stu-1',
    discipline_id: 'disc-mma',
    enrolled_at: '2026-10-01',
    start_date: '2026-10-01',
    duration_months: 1,
    end_date: '2026-11-01',
    agreed_price: 180,
    status: 'active',
    canceled_at: null,
    cancel_reason: null,
    notes: null,
    created_by: null,
    created_at: '2026-10-01T00:00:00Z',
    updated_at: '2026-10-01T00:00:00Z',
    dynamic_status: 'expired',
    days_remaining: -45,
    days_overdue: 45,
  },
  {
    id: 'mem-2',
    organization_id: ORG_ID,
    student_id: 'stu-1',
    discipline_id: 'disc-bjj',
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
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z',
    dynamic_status: 'expired',
    days_remaining: -15,
    days_overdue: 15,
  },
];

describe('studentFilters', () => {
  it('genera iniciales correctamente', () => {
    expect(getStudentInitials('Carlos', 'Mendoza')).toBe('CM');
    expect(getStudentInitials(' ana ', ' lópez')).toBe('AL');
  });

  it('resume disciplinas independientes priorizando estado activo sobre historial vencido', () => {
    const enriched = buildStudentsWithDisciplines({
      students,
      disciplines,
      memberships,
      todayLima: '2026-12-16',
    });

    const carlos = enriched.find((s) => s.student.id === 'stu-1');
    expect(carlos?.disciplines).toHaveLength(2);
    expect(carlos?.disciplines[0]).toMatchObject({
      disciplineName: 'MMA',
      dynamicStatus: 'active',
    });
    expect(carlos?.disciplines[1]).toMatchObject({
      disciplineName: 'Brazilian Jiu-Jitsu',
      dynamicStatus: 'expired',
    });
  });

  it('filtra por nombre, código, teléfono, estado y disciplina', () => {
    const enriched = buildStudentsWithDisciplines({
      students,
      disciplines,
      memberships,
      todayLima: '2026-12-16',
    });

    expect(
      filterStudents(enriched, { query: 'mendoza', status: 'all', disciplineId: 'all' }),
    ).toHaveLength(1);

    expect(
      filterStudents(enriched, { query: '300123', status: 'all', disciplineId: 'all' }),
    ).toHaveLength(1);

    expect(
      filterStudents(enriched, { query: '', status: 'inactive', disciplineId: 'all' }),
    ).toHaveLength(1);

    expect(
      filterStudents(enriched, { query: '', status: 'all', disciplineId: 'disc-bjj' }),
    ).toHaveLength(1);
  });
});
