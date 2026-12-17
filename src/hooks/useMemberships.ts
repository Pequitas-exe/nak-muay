import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import type { MembershipFormValues } from '@/schemas/membership';
import {
  cancelMembership,
  createMembership,
  fetchMembershipsDataset,
  updateMembership,
} from '@/services/membershipsService';
import type { Discipline, MembershipWithStatus, Student } from '@/types/domain';
import { getTodayInLima } from '@/utils/date';
import {
  enrichMemberships,
  type EnrichedMembership,
} from '@/utils/membershipHelpers';

export function useMemberships() {
  const { organization, user } = useAuth();
  const organizationId = organization?.id ?? null;

  const [items, setItems] = useState<EnrichedMembership[]>([]);
  const [rawMemberships, setRawMemberships] = useState<MembershipWithStatus[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [disciplines, setDisciplines] = useState<Discipline[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!organizationId) {
      setItems([]);
      setRawMemberships([]);
      setStudents([]);
      setDisciplines([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const dataset = await fetchMembershipsDataset(organizationId);
      setRawMemberships(dataset.memberships);
      setStudents(dataset.students);
      setDisciplines(dataset.disciplines.filter((d) => d.is_active));
      setItems(
        enrichMemberships({
          memberships: dataset.memberships,
          students: dataset.students,
          disciplines: dataset.disciplines,
          payments: dataset.payments,
          todayLima: getTodayInLima(),
        }),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudieron cargar las membresías.',
      );
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleCreate = useCallback(
    async (values: MembershipFormValues, idempotencyKey: string) => {
      if (!organizationId) throw new Error('Academia no seleccionada');
      const result = await createMembership(
        organizationId,
        values,
        user?.id ?? null,
        idempotencyKey,
      );
      await refresh();
      return result;
    },
    [organizationId, refresh, user?.id],
  );

  const handleUpdate = useCallback(
    async (
      membershipId: string,
      studentId: string,
      values: MembershipFormValues,
    ) => {
      if (!organizationId) throw new Error('Academia no seleccionada');
      const result = await updateMembership(
        organizationId,
        membershipId,
        studentId,
        values,
        user?.id ?? null,
      );
      await refresh();
      return result;
    },
    [organizationId, refresh, user?.id],
  );

  const handleCancel = useCallback(
    async (membershipId: string, reason: string | null) => {
      if (!organizationId) throw new Error('Academia no seleccionada');
      await cancelMembership(organizationId, membershipId, reason);
      await refresh();
    },
    [organizationId, refresh],
  );

  return {
    items,
    rawMemberships,
    students,
    disciplines,
    loading,
    error,
    refresh,
    createMembership: handleCreate,
    updateMembership: handleUpdate,
    cancelMembership: handleCancel,
  };
}
