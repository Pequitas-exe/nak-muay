const MONTH_SHORT_LABELS: readonly string[] = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

export function formatCurrency(amount: number, symbol: string = 'S/'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeAmount);
  return `${symbol} ${formatted}`;
}

export function getMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

export function getLastNMonthKeys(todayLima: string, count: number = 6): string[] {
  const year = Number(todayLima.slice(0, 4));
  const month = Number(todayLima.slice(5, 7));

  if (!Number.isInteger(year) || !Number.isInteger(month) || count < 1) {
    return [];
  }

  const keys: string[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const zeroBased = (year * 12 + (month - 1)) - offset;
    const targetYear = Math.floor(zeroBased / 12);
    const targetMonth = (zeroBased % 12) + 1;
    keys.push(`${String(targetYear).padStart(4, '0')}-${String(targetMonth).padStart(2, '0')}`);
  }
  return keys;
}

export function formatMonthLabel(monthKey: string): string {
  const monthIndex = Number(monthKey.slice(5, 7)) - 1;
  const shortYear = monthKey.slice(2, 4);
  const label = MONTH_SHORT_LABELS[monthIndex] ?? monthKey;
  return `${label} ${shortYear}`;
}
