import { describe, expect, it } from 'vitest';
import type { Student } from '@/types/domain';
import { findTodayBirthdays } from '@/utils/birthdays';

const ORG_ID = '11111111-1111-4111-8111-111111111111';

function makeStudent(overrides: Partial<Student>): Student {
  return {
    id: 'stu-1',
    organization_id: ORG_ID,
    student_code: 'NM-0001',
    first_name: 'Carlos',
    last_name: 'Mendoza',
    phone_country_code: '+51',
    phone_number: '987654321',
    phone_e164: '+51987654321',
    email: null,
    birth_date: '2000-12-17',
    registered_at: '2026-01-01',
    notes: null,
    status: 'active',
    archived_at: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('findTodayBirthdays', () => {
  it('detecta cumpleaños de alumnos activos y construye enlace wa.me', () => {
    const list = findTodayBirthdays(
      [
        makeStudent({ id: 's1', first_name: 'Lucia', birth_date: '1998-12-17' }),
        makeStudent({
          id: 's2',
          first_name: 'Inactivo',
          birth_date: '1995-12-17',
          status: 'inactive',
        }),
        makeStudent({ id: 's3', first_name: 'Otro', birth_date: '2001-05-10' }),
      ],
      '2026-12-17',
      'NAK MUAY',
    );

    expect(list).toHaveLength(1);
    expect(list[0].firstName).toBe('Lucia');
    expect(list[0].turningAge).toBe(28);
    expect(list[0].whatsappUrl?.startsWith('https://wa.me/51987654321?text=')).toBe(true);
  });

  it('celebra el 28 de febrero en años no bisiestos para nacidos el 29/02', () => {
    const leapStudent = makeStudent({
      id: 's-leap',
      first_name: 'Mateo',
      birth_date: '2004-02-29',
    });

    const nonLeapResult = findTodayBirthdays([leapStudent], '2027-02-28');
    expect(nonLeapResult).toHaveLength(1);
    expect(nonLeapResult[0].turningAge).toBe(23);

    const leapDayResult = findTodayBirthdays([leapStudent], '2024-02-29');
    expect(leapDayResult).toHaveLength(1);

    const leapFeb28Result = findTodayBirthdays([leapStudent], '2024-02-28');
    expect(leapFeb28Result).toHaveLength(0);
  });
});
