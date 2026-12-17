import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import type { MembershipFormValues } from '@/schemas/membership';
import { fetchExpirationsDataset } from '@/services/expirationsService';
import { createMembership } from '@/services/membershipsService';
import type { Discipline, MembershipWithStatus, Student } from '@/types/domain';
import { getTodayInLima } from '@/utils/date';
import {
  buildExpirationAlerts,
  type ExpirationBuckets,
} from '@/utils/expirationAlerts';

const EMPTY_BUCKETS: ExpirationBuckets = {
  expiring_soon: [],
  expires_today: [],
  expired: [],
  pending: [],
};

export function useExpirations() {
  const { organization, user } = useAuth();
  const organizationId = organization?.id ?? null;

  const [buckets, setBuckets] = useState<ExpirationBuckets>(EMPTY_BUCKETS);
  const [rawMemberships, setRawMemberships] = useState<MembershipWithStatus[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [disciplines, setDisciplines] = useState<Discipline[]>([]);
  const [todayLima, setTodayLima] = useState<string>(() => getTodayInLima());
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!organizationId) {
      setBuckets(EMPTY_BUCKETS);
      setRawMemberships([]);
      setStudents([]);
      setDisciplines([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const dataset = await fetchExpirationsDataset(organizationId);
      const currentLima = getTodayInLima();
      setTodayLima(currentLima);
      setRawMemberships(dataset.memberships);
      setStudents(dataset.students);
      setDisciplines(dataset.disciplines.filter((d) => d.is_active));
      setBuckets(
        buildExpirationAlerts({
          ...dataset,
          todayLima: currentLima,
        }),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar las alertas de vencimiento.',
      );
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const recordRenewal = useCallback(
    async (values: MembershipFormValues, idempotencyKey: string) => {
      if (!organizationId) throw new Error('Academia no seleccionada');
      const res = await createMembership(
        organizationId,
        values,
        user?.id ?? null,
        idempotencyKey,
      );
      await refresh();
      return res;
    },
    [organizationId, refresh, user?.id],
  );

  return {
    buckets,
    rawMemberships,
    students,
    disciplines,
    todayLima,
    loading,
    error,
    refresh,
    recordRenewal,
  };
}
