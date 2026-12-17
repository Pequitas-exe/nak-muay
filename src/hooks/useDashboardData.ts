import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchDashboardDataset } from '@/services/dashboardService';
import { getTodayInLima } from '@/utils/date';
import {
  buildDashboardMetrics,
  type DashboardSummary,
} from '@/utils/dashboardMetrics';

export function useDashboardData() {
  const { organization } = useAuth();
  const organizationId = organization?.id ?? null;

  const [metrics, setMetrics] = useState<DashboardSummary | null>(null);
  const [todayLima, setTodayLima] = useState<string>(() => getTodayInLima());
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!organizationId) {
      setMetrics(null);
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
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar las estadísticas de la academia.',
      );
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  useEffect(() => {
    void load();
  }, [load]);

  return {
    metrics,
    todayLima,
    loading,
    error,
    refresh: load,
  };
}
