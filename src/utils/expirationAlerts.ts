import type {
  Discipline,
  MembershipDynamicStatus,
  MembershipWithStatus,
  Payment,
  PaymentMethod,
  Student,
} from '@/types/domain';
import { diffDays, formatDatePE, getTodayInLima } from './date';
import { computeMembershipStatus } from './membershipStatus';
import { buildWhatsAppUrl, interpolateWhatsAppTemplate } from './phone';

export const DEFAULT_WHATSAPP_TEMPLATE_EXPIRED = `Hola [NOMBRE] 👋

Te escribimos de NAK MUAY para recordarte que tu membresía de [DISCIPLINA] ha vencido el día [FECHA].

¡Esperamos verte pronto nuevamente en nuestros entrenamientos! 🥊

Puedes comunicarte con nosotros para coordinar la renovación de tu membresía.

¡Gracias por entrenar con NAK MUAY!`;

export const DEFAULT_WHATSAPP_TEMPLATE_EXPIRING = `Hola [NOMBRE] 👋

Te recordamos que tu membresía de [DISCIPLINA] está próxima a vencer el día [FECHA].

Si deseas continuar entrenando con nosotros, puedes coordinar la renovación de tu membresía.

¡Te esperamos en NAK MUAY! 🥊`;

export type ExpirationTab =
  | 'expiring_soon'
  | 'expires_today'
  | 'expired'
  | 'pending';

export type ExpirationAlertRow = {
  membershipId: string;
  studentId: string;
  studentName: string;
  studentFirstName: string;
  studentCode: string;
  phoneE164: string;
  disciplineId: string;
  disciplineName: string;
  disciplineColor: string;
  startDate: string;
  endDate: string;
  durationMonths: number;
  dynamicStatus: MembershipDynamicStatus;
  daysRemaining: number;
  daysOverdue: number;
  daysUntilStart: number;
  lastPaymentDate: string | null;
  lastPaymentAmount: number | null;
  lastPaymentMethod: PaymentMethod | null;
};

export type ExpirationBuckets = {
  expiring_soon: ExpirationAlertRow[];
  expires_today: ExpirationAlertRow[];
  expired: ExpirationAlertRow[];
  pending: ExpirationAlertRow[];
};

export function buildExpirationAlerts({
  memberships,
  students,
  disciplines,
  payments,
  todayLima = getTodayInLima(),
}: {
  memberships: MembershipWithStatus[];
  students: Student[];
  disciplines: Discipline[];
  payments: Payment[];
  todayLima?: string;
}): ExpirationBuckets {
  const studentMap = new Map(students.map((s) => [s.id, s]));
  const disciplineMap = new Map(disciplines.map((d) => [d.id, d]));

  // Ordenar pagos del más reciente al más antiguo para encontrar el último pago
  const sortedPayments = [...payments].sort((a, b) => {
    const dateDiff = b.payment_date.localeCompare(a.payment_date);
    return dateDiff !== 0 ? dateDiff : b.created_at.localeCompare(a.created_at);
  });

  const paymentByMembership = new Map<string, Payment>();
  const latestPaymentByStudentDiscipline = new Map<string, Payment>();

  for (const p of sortedPayments) {
    if (!paymentByMembership.has(p.membership_id)) {
      paymentByMembership.set(p.membership_id, p);
    }
    const pairKey = `${p.student_id}:${p.discipline_id}`;
    if (!latestPaymentByStudentDiscipline.has(pairKey)) {
      latestPaymentByStudentDiscipline.set(pairKey, p);
    }
  }

  const buckets: ExpirationBuckets = {
    expiring_soon: [],
    expires_today: [],
    expired: [],
    pending: [],
  };

  for (const m of memberships) {
    const computed = computeMembershipStatus(
      {
        status: m.status,
        startDate: m.start_date,
        endDate: m.end_date,
      },
      todayLima,
    );

    if (
      computed.status !== 'expiring_soon' &&
      computed.status !== 'expires_today' &&
      computed.status !== 'expired' &&
      computed.status !== 'pending'
    ) {
      continue;
    }

    const student = studentMap.get(m.student_id);
    const discipline = disciplineMap.get(m.discipline_id);
    const lastPayment =
      paymentByMembership.get(m.id) ??
      latestPaymentByStudentDiscipline.get(`${m.student_id}:${m.discipline_id}`) ??
      null;

    const row: ExpirationAlertRow = {
      membershipId: m.id,
      studentId: m.student_id,
      studentName: student
        ? `${student.first_name} ${student.last_name}`.trim()
        : 'Alumno',
      studentFirstName: student?.first_name ?? 'Alumno',
      studentCode: student?.student_code ?? '—',
      phoneE164: student?.phone_e164 ?? '',
      disciplineId: m.discipline_id,
      disciplineName: discipline?.name ?? 'Disciplina',
      disciplineColor: discipline?.color_hex ?? '#E53935',
      startDate: m.start_date,
      endDate: m.end_date,
      durationMonths: m.duration_months,
      dynamicStatus: computed.status,
      daysRemaining: computed.daysRemaining,
      daysOverdue: computed.daysOverdue,
      daysUntilStart: Math.max(0, diffDays(todayLima, m.start_date)),
      lastPaymentDate: lastPayment?.payment_date ?? null,
      lastPaymentAmount: lastPayment ? Number(lastPayment.amount) : null,
      lastPaymentMethod: lastPayment?.payment_method ?? null,
    };

    buckets[computed.status].push(row);
  }

  // Ordenar por vencimiento más próximo (y en pendientes por inicio más próximo)
  buckets.expiring_soon.sort((a, b) => a.endDate.localeCompare(b.endDate));
  buckets.expires_today.sort((a, b) => a.studentName.localeCompare(b.studentName));
  buckets.expired.sort((a, b) => b.endDate.localeCompare(a.endDate));
  buckets.pending.sort((a, b) => a.startDate.localeCompare(b.startDate));

  return buckets;
}

export function filterExpirationAlerts(
  rows: ExpirationAlertRow[],
  {
    query,
    disciplineId,
    dateFrom,
    dateTo,
    tab,
  }: {
    query: string;
    disciplineId: string;
    dateFrom: string;
    dateTo: string;
    tab: ExpirationTab;
  },
): ExpirationAlertRow[] {
  const normalizedQuery = query.trim().toLowerCase();
  const digitsQuery = query.replace(/\D/g, '');

  return rows.filter((row) => {
    if (disciplineId !== 'all' && row.disciplineId !== disciplineId) {
      return false;
    }

    const referenceDate = tab === 'pending' ? row.startDate : row.endDate;
    if (dateFrom && referenceDate < dateFrom) return false;
    if (dateTo && referenceDate > dateTo) return false;

    if (!normalizedQuery) return true;

    if (
      row.studentName.toLowerCase().includes(normalizedQuery) ||
      row.studentCode.toLowerCase().includes(normalizedQuery) ||
      row.disciplineName.toLowerCase().includes(normalizedQuery) ||
      row.phoneE164.toLowerCase().includes(normalizedQuery)
    ) {
      return true;
    }

    if (digitsQuery.length >= 3 && row.phoneE164.includes(digitsQuery)) {
      return true;
    }

    return false;
  });
}

export function buildAlertWhatsAppMessage({
  row,
  organizationName = 'NAK MUAY',
  templateExpired = DEFAULT_WHATSAPP_TEMPLATE_EXPIRED,
  templateExpiring = DEFAULT_WHATSAPP_TEMPLATE_EXPIRING,
}: {
  row: ExpirationAlertRow;
  organizationName?: string;
  templateExpired?: string;
  templateExpiring?: string;
}): string {
  if (row.dynamicStatus === 'pending') {
    return `Hola ${row.studentFirstName} 👋\n\nTe recordamos que tu membresía de ${row.disciplineName} en ${organizationName} comienza el día ${formatDatePE(row.startDate)}.\n\n¡Te esperamos en el entrenamiento! 🥊`;
  }

  const template =
    row.dynamicStatus === 'expired' || row.dynamicStatus === 'expires_today'
      ? templateExpired || DEFAULT_WHATSAPP_TEMPLATE_EXPIRED
      : templateExpiring || DEFAULT_WHATSAPP_TEMPLATE_EXPIRING;

  return interpolateWhatsAppTemplate(template, {
    nombre: row.studentFirstName,
    disciplina: row.disciplineName,
    fecha: formatDatePE(row.endDate),
  });
}

export function buildAlertWhatsAppLink(params: {
  row: ExpirationAlertRow;
  organizationName?: string;
  templateExpired?: string;
  templateExpiring?: string;
}): { message: string; url: string | null } {
  const message = buildAlertWhatsAppMessage(params);
  if (!params.row.phoneE164) {
    return { message, url: null };
  }
  try {
    return {
      message,
      url: buildWhatsAppUrl(params.row.phoneE164, message),
    };
  } catch {
    return { message, url: null };
  }
}
