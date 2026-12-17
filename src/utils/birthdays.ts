import type { Student } from '@/types/domain';
import { getTodayInLima } from '@/utils/date';
import { buildWhatsAppUrl } from '@/utils/phone';

export interface BirthdayStudent {
  studentId: string;
  fullName: string;
  firstName: string;
  studentCode: string;
  phoneE164: string;
  birthDate: string;
  turningAge: number | null;
  whatsappUrl: string | null;
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function findTodayBirthdays(
  students: Student[],
  todayLima: string = getTodayInLima(),
  organizationName = 'NAK MUAY',
): BirthdayStudent[] {
  const todayParts = todayLima.split('-').map(Number);
  if (todayParts.length !== 3) return [];
  const [todayYear, todayMonth, todayDay] = todayParts;
  if (!todayYear || !todayMonth || !todayDay) return [];

  const isTodayLeapYear = isLeapYear(todayYear);
  const results: BirthdayStudent[] = [];

  for (const student of students) {
    if (student.status !== 'active' || !student.birth_date) continue;

    const birthParts = student.birth_date.split('-').map(Number);
    if (birthParts.length !== 3) continue;
    const [birthYear, birthMonth, birthDay] = birthParts;
    if (!birthYear || !birthMonth || !birthDay) continue;

    const effectiveDay =
      birthMonth === 2 && birthDay === 29 && !isTodayLeapYear ? 28 : birthDay;

    if (birthMonth !== todayMonth || effectiveDay !== todayDay) continue;

    const age = todayYear - birthYear;
    const turningAge = age > 0 && age < 120 ? age : null;
    const firstName =
      student.first_name.trim().split(/\s+/)[0] || student.first_name;
    const fullName = `${student.first_name} ${student.last_name}`.trim();

    let whatsappUrl: string | null = null;
    if (student.phone_e164?.trim()) {
      try {
        const message = `¡Feliz cumpleaños ${firstName}! 🥊🎂 Todo el equipo de ${organizationName} te desea un gran día lleno de salud, fuerza y éxitos. ¡Te esperamos en el tatami!`;
        whatsappUrl = buildWhatsAppUrl(student.phone_e164, message);
      } catch {
        whatsappUrl = null;
      }
    }

    results.push({
      studentId: student.id,
      fullName,
      firstName,
      studentCode: student.student_code,
      phoneE164: student.phone_e164,
      birthDate: student.birth_date,
      turningAge,
      whatsappUrl,
    });
  }

  return results.sort((a, b) => a.fullName.localeCompare(b.fullName));
}
