import { describe, expect, it } from 'vitest';
import { computeMembershipStatus } from '@/utils/membershipStatus';

describe('computeMembershipStatus', () => {
  const baseMembership = {
    status: 'active' as const,
    startDate: '2027-01-10',
    endDate: '2027-02-10',
  };

  it('marca como pending cuando la fecha de inicio todavía no llega', () => {
    const result = computeMembershipStatus(baseMembership, '2027-01-05');
    expect(result.status).toBe('pending');
    expect(result.isActive).toBe(false);
    expect(result.daysRemaining).toBe(36);
    expect(result.daysOverdue).toBe(0);
  });

  it('marca como active cuando faltan más de 7 días para vencer', () => {
    const result = computeMembershipStatus(baseMembership, '2027-01-10');
    expect(result.status).toBe('active');
    expect(result.isActive).toBe(true);
    expect(result.daysRemaining).toBe(31);
  });

  it('marca como expiring_soon cuando faltan entre 1 y 7 días', () => {
    const sevenDays = computeMembershipStatus(baseMembership, '2027-02-03');
    expect(sevenDays.status).toBe('expiring_soon');
    expect(sevenDays.isActive).toBe(true);
    expect(sevenDays.daysRemaining).toBe(7);

    const oneDay = computeMembershipStatus(baseMembership, '2027-02-09');
    expect(oneDay.status).toBe('expiring_soon');
    expect(oneDay.isActive).toBe(true);
    expect(oneDay.daysRemaining).toBe(1);
  });

  it('marca como expires_today y deja de estar activa en la fecha límite exclusiva', () => {
    const todayEnd = computeMembershipStatus(baseMembership, '2027-02-10');
    expect(todayEnd.status).toBe('expires_today');
    expect(todayEnd.isActive).toBe(false);
    expect(todayEnd.daysRemaining).toBe(0);
    expect(todayEnd.daysOverdue).toBe(0);
  });

  it('marca como expired cuando ya pasó la fecha de vencimiento', () => {
    const oneDayOverdue = computeMembershipStatus(baseMembership, '2027-02-11');
    expect(oneDayOverdue.status).toBe('expired');
    expect(oneDayOverdue.isActive).toBe(false);
    expect(oneDayOverdue.daysOverdue).toBe(1);

    const thirtyDaysOverdue = computeMembershipStatus(baseMembership, '2027-03-12');
    expect(thirtyDaysOverdue.status).toBe('expired');
    expect(thirtyDaysOverdue.daysOverdue).toBe(30);
  });

  it('prioriza canceled sin importar las fechas', () => {
    const canceled = computeMembershipStatus(
      {
        status: 'canceled',
        startDate: '2027-01-10',
        endDate: '2027-02-10',
      },
      '2027-01-15',
    );
    expect(canceled.status).toBe('canceled');
    expect(canceled.isActive).toBe(false);
  });
});
