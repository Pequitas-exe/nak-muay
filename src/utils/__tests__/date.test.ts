import { describe, expect, it } from 'vitest';
import {
  calculateMembershipEndDate,
  diffDays,
  formatDatePE,
  getTodayInLima,
  isValidIsoDate,
} from '@/utils/date';

describe('calculateMembershipEndDate', () => {
  it('calcula correctamente los ejemplos exactos de negocio', () => {
    expect(calculateMembershipEndDate('2027-01-01', 1)).toBe('2027-02-01');
    expect(calculateMembershipEndDate('2027-01-15', 2)).toBe('2027-03-15');
    expect(calculateMembershipEndDate('2027-01-20', 3)).toBe('2027-04-20');
  });

  it('ajusta correctamente finales de mes en años no bisiestos y bisiestos', () => {
    expect(calculateMembershipEndDate('2027-01-31', 1)).toBe('2027-02-28');
    expect(calculateMembershipEndDate('2024-01-31', 1)).toBe('2024-02-29');
    expect(calculateMembershipEndDate('2027-03-31', 1)).toBe('2027-04-30');
    expect(calculateMembershipEndDate('2027-08-31', 1)).toBe('2027-09-30');
  });

  it('maneja duraciones largas y cruces de año', () => {
    expect(calculateMembershipEndDate('2026-11-15', 6)).toBe('2027-05-15');
    expect(calculateMembershipEndDate('2026-02-28', 12)).toBe('2027-02-28');
    expect(calculateMembershipEndDate('2024-02-29', 12)).toBe('2025-02-28');
    expect(calculateMembershipEndDate('2026-05-10', 24)).toBe('2028-05-10');
  });

  it('rechaza fechas inválidas o meses fuera de rango', () => {
    expect(() => calculateMembershipEndDate('2027-02-29', 1)).toThrow();
    expect(() => calculateMembershipEndDate('2027-01-01', 0)).toThrow();
    expect(() => calculateMembershipEndDate('2027-01-01', -3)).toThrow();
    expect(() => calculateMembershipEndDate('2027-01-01', 1.5)).toThrow();
  });
});

describe('utilidades de fecha y zona horaria Lima', () => {
  it('valida fechas ISO de calendario reales', () => {
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2027-02-29')).toBe(false);
    expect(isValidIsoDate('2027-13-01')).toBe(false);
  });

  it('calcula diferencia exacta en días sin desfase de zona horaria', () => {
    expect(diffDays('2027-01-01', '2027-02-01')).toBe(31);
    expect(diffDays('2027-02-01', '2027-01-01')).toBe(-31);
    expect(diffDays('2027-03-15', '2027-03-15')).toBe(0);
  });

  it('formatea fechas al estándar peruano DD/MM/YYYY', () => {
    expect(formatDatePE('2027-01-05')).toBe('05/01/2027');
  });

  it('obtiene la fecha actual en America/Lima en formato YYYY-MM-DD', () => {
    // 2027-01-15T03:30:00Z corresponde a 2027-01-14 22:30 en Lima (UTC-5)
    const utcLateNight = new Date('2027-01-15T03:30:00.000Z');
    expect(getTodayInLima(utcLateNight)).toBe('2027-01-14');
  });
});
