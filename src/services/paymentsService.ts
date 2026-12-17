import { supabase } from '@/lib/supabase';
import type { PaymentFormValues } from '@/schemas/payment';
import type {
  Discipline,
  MembershipWithStatus,
  Payment,
  Student,
} from '@/types/domain';

export interface PaymentsDataset {
  payments: Payment[];
  students: Student[];
  disciplines: Discipline[];
  memberships: MembershipWithStatus[];
}

export interface RecordPaymentResult {
  membershipId: string;
  paymentId: string;
  endDate: string;
  isRenewal: boolean;
  deduplicated: boolean;
}

function assertSupabase() {
  if (!supabase) {
    throw new Error('Cliente Supabase no configurado');
  }
  return supabase;
}

export async function fetchPaymentsDataset(
  organizationId: string,
): Promise<PaymentsDataset> {
  const client = assertSupabase();

  const [paymentsRes, studentsRes, disciplinesRes, membershipsRes] =
    await Promise.all([
      client
        .from('payments')
        .select('*')
        .eq('organization_id', organizationId)
        .order('payment_date', { ascending: false }),
      client
        .from('students')
        .select('*')
        .eq('organization_id', organizationId)
        .order('first_name', { ascending: true }),
      client
        .from('disciplines')
        .select('*')
        .eq('organization_id', organizationId)
        .order('sort_order', { ascending: true }),
      client
        .from('memberships_with_status')
        .select('*')
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false }),
    ]);

  if (paymentsRes.error) throw new Error(paymentsRes.error.message);
  if (studentsRes.error) throw new Error(studentsRes.error.message);
  if (disciplinesRes.error) throw new Error(disciplinesRes.error.message);
  if (membershipsRes.error) throw new Error(membershipsRes.error.message);

  return {
    payments: paymentsRes.data ?? [],
    students: studentsRes.data ?? [],
    disciplines: disciplinesRes.data ?? [],
    memberships: membershipsRes.data ?? [],
  };
}

export async function recordPaymentAndMembership(
  organizationId: string,
  values: PaymentFormValues,
  idempotencyKey: string,
): Promise<RecordPaymentResult> {
  const client = assertSupabase();

  const { data, error } = await client.rpc('record_payment_and_membership', {
    p_organization_id: organizationId,
    p_student_id: values.studentId,
    p_discipline_id: values.disciplineId,
    p_payment_date: values.paymentDate,
    p_start_date: values.startDate,
    p_duration_months: values.durationMonths,
    p_amount: values.amount,
    p_payment_method: values.paymentMethod,
    p_enrolled_at: values.paymentDate,
    p_notes: values.notes.trim() || null,
    p_idempotency_key: idempotencyKey,
  });

  if (error) {
    throw new Error(error.message);
  }

  const payload = data as {
    membership_id: string;
    payment_id: string;
    end_date: string;
    is_renewal: boolean;
    deduplicated: boolean;
  };

  return {
    membershipId: payload.membership_id,
    paymentId: payload.payment_id,
    endDate: payload.end_date,
    isRenewal: payload.is_renewal,
    deduplicated: payload.deduplicated,
  };
}
