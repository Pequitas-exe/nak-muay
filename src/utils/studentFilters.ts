import type {
  Discipline,
  MembershipDynamicStatus,
  MembershipWithStatus,
  Student,
  StudentStatus,
} from '@/types/domain';
import { getTodayInLima } from './date';
import { computeMembershipStatus } from './membershipStatus';

export type StudentDisciplineSummary = {
  disciplineId: string;
  disciplineName: string;
  colorHex: string;
  dynamicStatus: MembershipDynamicStatus;
  endDate: string;
  startDate: string;
};

export type StudentWithDisciplines = {
  student: Student;
  fullName: string;
  initials: string;
  disciplines: StudentDisciplineSummary[];
};

const STATUS_PRIORITY: Record<MembershipDynamicStatus, number> = {
  expiring_soon: 6,
  active: 5,
  expires_today: 4,
  pending: 3,
  expired: 2,
  canceled: 1,
};

export function getStudentInitials(firstName: string, lastName: string): string {
  const first = firstName.trim().charAt(0).toUpperCase();
  const last = lastName.trim().charAt(0).toUpperCase();
  return `${first}${last}` || 'NM';
}

export function buildStudentsWithDisciplines({
  students,
  disciplines,
  memberships,
  todayLima = getTodayInLima(),
}: {
  students: Student[];
  disciplines: Discipline[];
  memberships: MembershipWithStatus[];
  todayLima?: string;
}): StudentWithDisciplines[] {
  const disciplineMap = new Map<string, Discipline>(disciplines.map((d) => [d.id, d]));

  // Agrupa por studentId -> disciplineId conservando la membresía más relevante
  const byStudent = new Map<string, Map<string, StudentDisciplineSummary>>();

  for (const membership of memberships) {
    const discipline = disciplineMap.get(membership.discipline_id);
    if (!discipline) continue;

    const computed = computeMembershipStatus(
      {
        status: membership.status,
        startDate: membership.start_date,
        endDate: membership.end_date,
      },
      todayLima,
    );

    let studentDiscs = byStudent.get(membership.student_id);
    if (!studentDiscs) {
      studentDiscs = new Map();
      byStudent.set(membership.student_id, studentDiscs);
    }

    const candidate: StudentDisciplineSummary = {
      disciplineId: discipline.id,
      disciplineName: discipline.name,
      colorHex: discipline.color_hex,
      dynamicStatus: computed.status,
      endDate: membership.end_date,
      startDate: membership.start_date,
    };

    const existing = studentDiscs.get(discipline.id);
    if (!existing) {
      studentDiscs.set(discipline.id, candidate);
    } else {
      const existingPrio = STATUS_PRIORITY[existing.dynamicStatus];
      const candidatePrio = STATUS_PRIORITY[candidate.dynamicStatus];
      if (
        candidatePrio > existingPrio ||
        (candidatePrio === existingPrio && candidate.endDate > existing.endDate)
      ) {
        studentDiscs.set(discipline.id, candidate);
      }
    }
  }

  return students.map((student) => {
    const discMap = byStudent.get(student.id);
    const list = discMap
      ? Array.from(discMap.values()).sort((a, b) => {
          const orderA = disciplineMap.get(a.disciplineId)?.sort_order ?? 99;
          const orderB = disciplineMap.get(b.disciplineId)?.sort_order ?? 99;
          return orderA - orderB || a.disciplineName.localeCompare(b.disciplineName);
        })
      : [];

    return {
      student,
      fullName: `${student.first_name} ${student.last_name}`.trim(),
      initials: getStudentInitials(student.first_name, student.last_name),
      disciplines: list,
    };
  });
}

export interface StudentFilterCriteria {
  query: string;
  status: 'all' | StudentStatus;
  disciplineId: string; // 'all' | discipline.id
}

export function filterStudents(
  items: StudentWithDisciplines[],
  criteria: StudentFilterCriteria,
): StudentWithDisciplines[] {
  const normalizedQuery = criteria.query.trim().toLowerCase();
  const digitsOnlyQuery = criteria.query.replace(/\D/g, '');

  return items.filter((item) => {
    const { student, fullName, disciplines } = item;

    if (criteria.status !== 'all' && student.status !== criteria.status) {
      return false;
    }

    if (
      criteria.disciplineId !== 'all' &&
      !disciplines.some((d) => d.disciplineId === criteria.disciplineId)
    ) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const matchesText =
      fullName.toLowerCase().includes(normalizedQuery) ||
      student.first_name.toLowerCase().includes(normalizedQuery) ||
      student.last_name.toLowerCase().includes(normalizedQuery) ||
      student.student_code.toLowerCase().includes(normalizedQuery) ||
      (student.document_number?.toLowerCase().includes(normalizedQuery) ?? false) ||
      student.phone_e164.toLowerCase().includes(normalizedQuery) ||
      student.phone_number.toLowerCase().includes(normalizedQuery) ||
      (student.email?.toLowerCase().includes(normalizedQuery) ?? false);

    if (matchesText) {
      return true;
    }

    if (digitsOnlyQuery.length >= 3) {
      return (
        student.phone_number.includes(digitsOnlyQuery) ||
        student.phone_e164.includes(digitsOnlyQuery) ||
        (student.document_number?.includes(digitsOnlyQuery) ?? false)
      );
    }

    return false;
  });
}
