const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export const BUSINESS_TIMEZONE = 'America/Lima';

export interface CalendarDateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonth(year: number, month: number): number {
  switch (month) {
    case 2:
      return isLeapYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

export function parseIsoDate(isoDate: string): CalendarDateParts | null {
  if (typeof isoDate !== 'string') {
    return null;
  }
  const match = ISO_DATE_REGEX.exec(isoDate.trim());
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12) {
    return null;
  }

  const maxDay = getDaysInMonth(year, month);
  if (day < 1 || day > maxDay) {
    return null;
  }

  return { year, month, day };
}

export function isValidIsoDate(isoDate: string): boolean {
  return parseIsoDate(isoDate) !== null;
}

export function formatIsoDate(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Obtiene la fecha actual (YYYY-MM-DD) en la zona horaria America/Lima,
 * independiente de la zona horaria del dispositivo del usuario.
 */
export function getTodayInLima(referenceDate: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: BUSINESS_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(referenceDate);
}

/**
 * Calcula la fecha de vencimiento sumando meses enteros de calendario,
 * ajustando al último día válido del mes destino cuando corresponde
 * (ej. 31/01/2027 + 1 mes = 28/02/2027; 31/01/2024 + 1 mes = 29/02/2024).
 */
export function calculateMembershipEndDate(
  startDateIso: string,
  durationMonths: number,
): string {
  const parsed = parseIsoDate(startDateIso);
  if (!parsed) {
    throw new Error(`Fecha de inicio inválida: "${startDateIso}"`);
  }

  if (!Number.isInteger(durationMonths) || durationMonths < 1 || durationMonths > 120) {
    throw new Error(`Duración en meses inválida: ${durationMonths}`);
  }

  const zeroBasedMonth = parsed.month - 1 + durationMonths;
  const targetYear = parsed.year + Math.floor(zeroBasedMonth / 12);
  const targetMonth = (zeroBasedMonth % 12) + 1;
  const targetDay = Math.min(parsed.day, getDaysInMonth(targetYear, targetMonth));

  return formatIsoDate(targetYear, targetMonth, targetDay);
}

/**
 * Calcula la diferencia exacta en días entre dos fechas ISO (toIso - fromIso)
 * usando aritmética UTC sobre días puros, evitando desfases por DST o timezone.
 */
export function diffDays(fromIso: string, toIso: string): number {
  const from = parseIsoDate(fromIso);
  const to = parseIsoDate(toIso);

  if (!from || !to) {
    throw new Error(`Fechas inválidas para calcular diferencia: "${fromIso}", "${toIso}"`);
  }

  const fromUtc = Date.UTC(from.year, from.month - 1, from.day);
  const toUtc = Date.UTC(to.year, to.month - 1, to.day);
  const MS_PER_DAY = 86_400_000;

  return Math.round((toUtc - fromUtc) / MS_PER_DAY);
}

export function formatDatePE(isoDate: string): string {
  if (typeof isoDate !== 'string' || !isoDate.trim()) {
    return '—';
  }
  const parsed = parseIsoDate(isoDate);
  if (!parsed) {
    return isoDate;
  }

  const dd = String(parsed.day).padStart(2, '0');
  const mm = String(parsed.month).padStart(2, '0');
  return `${dd}/${mm}/${parsed.year}`;
}
