import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchDashboardDataset } from '@/services/dashboardService';
import { findTodayBirthdays, type BirthdayStudent } from '@/utils/birthdays';
import {
  buildDashboardMetrics,
  type DashboardSummary,
} from '@/utils/dashboardMetrics';
import { getTodayInLima } from '@/utils/date';

export function useDashboardData() {
  const { organization } = useAuth();
  const organizationId = organization?.id ?? null;
  const organizationName = organization?.name ?? 'NAK MUAY';

  const [metrics, setMetrics] = useState<DashboardSummary | null>(null);
  const [todayBirthdays, setTodayBirthdays] = useState<BirthdayStudent[]>([]);
  const [todayLima, setTodayLima] = useState<string>(() => getTodayInLima());
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!organizationId) {
      setMetrics(null);
      setTodayBirthdays([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const dataset = await fetchDashboardDataset(organizationId);
      const currentLima = getTodayInLima();
      const computed = buildDashboardMetrics({
        ...dataset,
        todayLima: currentLima,
      });
      setTodayLima(currentLima);
      setMetrics(computed);
      setTodayBirthdays(
        findTodayBirthdays(dataset.students, currentLima, organizationName),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar las estadísticas de la academia.',
      );
    } finally {
      setLoading(false);
    }
  }, [organizationId, organizationName]);

  useEffect(() => {
    void load();
  }, [load]);

  return {
    metrics,
    todayBirthdays,
    todayLima,
    loading,
    error,
    refresh: load,
  };
}
