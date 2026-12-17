import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchAlertsDataset } from '@/services/dashboardService';
import { getTodayInLima } from '@/utils/date';
import {
  buildDashboardMetrics,
  type DashboardAlertItem,
} from '@/utils/dashboardMetrics';

export interface AlertsSummaryState {
  expiringSoon: DashboardAlertItem[];
  expired: DashboardAlertItem[];
  upcomingStarts: DashboardAlertItem[];
  totalUrgentCount: number;
  loading: boolean;
  refresh: () => Promise<void>;
}

export function useAlertsSummary(): AlertsSummaryState {
  const { organization } = useAuth();
  const organizationId = organization?.id ?? null;

  const [alerts, setAlerts] = useState<{
    expiringSoon: DashboardAlertItem[];
    expired: DashboardAlertItem[];
    upcomingStarts: DashboardAlertItem[];
    totalUrgentCount: number;
  }>({
    expiringSoon: [],
    expired: [],
    upcomingStarts: [],
    totalUrgentCount: 0,
  });
  const [loading, setLoading] = useState<boolean>(false);

  const load = useCallback(async () => {
    if (!organizationId) return;
    setLoading(true);
    try {
      const dataset = await fetchAlertsDataset(organizationId);
      const summary = buildDashboardMetrics({
        students: dataset.students,
        disciplines: dataset.disciplines,
        memberships: dataset.memberships,
        payments: [],
        todayLima: getTodayInLima(),
      });
      setAlerts(summary.alerts);
    } catch {
      // Mantiene estado previo sin romper la barra de navegación
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  useEffect(() => {
    void load();
  }, [load]);

  return {
    ...alerts,
    loading,
    refresh: load,
  };
}
