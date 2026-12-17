import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import type { PaymentFormValues } from '@/schemas/payment';
import {
  fetchPaymentsDataset,
  recordPaymentAndMembership,
  type RecordPaymentResult,
} from '@/services/paymentsService';
import type { Discipline, MembershipWithStatus, Student } from '@/types/domain';
import { getTodayInLima } from '@/utils/date';
import { enrichPayments, type EnrichedPayment } from '@/utils/paymentHelpers';

export function usePayments() {
  const { organization } = useAuth();
  const organizationId = organization?.id ?? null;

  const [items, setItems] = useState<EnrichedPayment[]>([]);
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
      const dataset = await fetchPaymentsDataset(organizationId);
      setRawMemberships(dataset.memberships);
      setStudents(dataset.students);
      setDisciplines(dataset.disciplines.filter((d) => d.is_active));
      setItems(
        enrichPayments({
          payments: dataset.payments,
          students: dataset.students,
          disciplines: dataset.disciplines,
          memberships: dataset.memberships,
          todayLima: getTodayInLima(),
        }),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar el historial de pagos.',
      );
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleRecordPayment = useCallback(
    async (
      values: PaymentFormValues,
      idempotencyKey: string,
    ): Promise<RecordPaymentResult> => {
      if (!organizationId) throw new Error('Academia no seleccionada');
      const result = await recordPaymentAndMembership(
        organizationId,
        values,
        idempotencyKey,
      );
      await refresh();
      return result;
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
    recordPayment: handleRecordPayment,
  };
}
