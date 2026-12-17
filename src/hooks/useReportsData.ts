import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchReportsDataset, type ReportsDataset } from '@/services/reportsService';

export function useReportsData() {
  const { organization } = useAuth();
  const organizationId = organization?.id ?? null;

  const [dataset, setDataset] = useState<ReportsDataset | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!organizationId) {
      setDataset(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await fetchReportsDataset(organizationId);
      setDataset(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudieron cargar los reportes.',
      );
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    dataset,
    loading,
    error,
    refresh,
  };
}
