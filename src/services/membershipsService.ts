import { supabase } from '@/lib/supabase';
import type { MembershipFormValues } from '@/schemas/membership';
import type {
  Discipline,
  MembershipWithStatus,
  Payment,
  Student,
} from '@/types/domain';
import { calculateMembershipEndDate } from '@/utils/date';

export type MembershipLinkedPayment = Pick<
  Payment,
  | 'id'
  | 'membership_id'
  | 'payment_date'
  | 'payment_method'
  | 'amount'
  | 'receipt_number'
  | 'operation_number'
>;

export interface MembershipsDataset {
  memberships: MembershipWithStatus[];
  students: Student[];
  disciplines: Discipline[];
  payments: MembershipLinkedPayment[];
}

function assertSupabase() {
  if (!supabase) {
    throw new Error('Cliente Supabase no configurado');
  }
  return supabase;
}

export async function fetchMembershipsDataset(
  organizationId: string,
): Promise<MembershipsDataset> {
  const client = assertSupabase();

  const [membershipsRes, studentsRes, disciplinesRes, paymentsRes] = await Promise.all([
    client
      .from('memberships_with_status')
      .select('*')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false }),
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
      .from('payments')
      .select('id, membership_id, payment_date, payment_method, amount, receipt_number, operation_number')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false }),
  ]);

  if (membershipsRes.error) throw new Error(membershipsRes.error.message);
  if (studentsRes.error) throw new Error(studentsRes.error.message);
  if (disciplinesRes.error) throw new Error(disciplinesRes.error.message);
  if (paymentsRes.error) throw new Error(paymentsRes.error.message);

  return {
    memberships: membershipsRes.data ?? [],
    students: studentsRes.data ?? [],
    disciplines: disciplinesRes.data ?? [],
    payments: (paymentsRes.data ?? []) as MembershipLinkedPayment[],
  };
}

export async function createMembership(
  organizationId: string,
  values: MembershipFormValues,
  actorId: string | null,
  idempotencyKey: string,
): Promise<{
  membershipId: string;
  paymentId: string | null;
  receiptNumber: string | null;
  endDate: string;
}> {
  const client = assertSupabase();
  const cleanNotes = values.notes.trim() || null;

  if (values.recordPaymentNow) {
    const { data, error } = await client.rpc('record_payment_and_membership', {
      p_organization_id: organizationId,
      p_student_id: values.studentId,
      p_discipline_id: values.disciplineId,
      p_payment_date: values.paymentDate,
      p_start_date: values.startDate,
      p_duration_months: values.durationMonths,
      p_amount: values.agreedPrice,
      p_payment_method: values.paymentMethod,
      p_enrolled_at: values.enrolledAt,
      p_notes: cleanNotes,
      p_idempotency_key: idempotencyKey,
      p_operation_number: values.operationNumber.trim() || null,
    });

    if (error) {
      throw new Error(error.message);
    }

    const payload = data as {
      membership_id: string;
      payment_id: string;
      receipt_number?: string | null;
      end_date: string;
    };

    return {
      membershipId: payload.membership_id,
      paymentId: payload.payment_id,
      receiptNumber: payload.receipt_number ?? null,
      endDate: payload.end_date,
    };
  }

  // Solo creación de membresía (pago diferido)
  const { data: priorRows, error: priorError } = await client
    .from('memberships')
    .select('id')
    .eq('organization_id', organizationId)
    .eq('student_id', values.studentId)
    .eq('discipline_id', values.disciplineId)
    .limit(1);

  if (priorError) throw new Error(priorError.message);
  const isRenewal = (priorRows?.length ?? 0) > 0;

  const computedEndDate = calculateMembershipEndDate(
    values.startDate,
    values.durationMonths,
  );

  const { data: inserted, error: insertError } = await client
    .from('memberships')
    .insert({
      organization_id: organizationId,
      student_id: values.studentId,
      discipline_id: values.disciplineId,
      enrolled_at: values.enrolledAt,
      start_date: values.startDate,
      duration_months: values.durationMonths,
      end_date: computedEndDate,
      agreed_price: values.agreedPrice,
      status: 'active',
      notes: cleanNotes,
      created_by: actorId,
    })
    .select('id, end_date')
    .single();

  if (insertError) throw new Error(insertError.message);

  await client.from('membership_events').insert({
    organization_id: organizationId,
    membership_id: inserted.id,
    student_id: values.studentId,
    event_type: isRenewal ? 'membership_renewed' : 'membership_created',
    payload: {
      discipline_id: values.disciplineId,
      start_date: values.startDate,
      duration_months: values.durationMonths,
      end_date: inserted.end_date,
      agreed_price: values.agreedPrice,
      payment_deferred: true,
    },
    actor_id: actorId,
  });

  return {
    membershipId: inserted.id,
    paymentId: null,
    receiptNumber: null,
    endDate: inserted.end_date,
  };
}

export async function updateMembership(
  organizationId: string,
  membershipId: string,
  studentId: string,
  values: MembershipFormValues,
  actorId: string | null,
): Promise<{ endDate: string }> {
  const client = assertSupabase();
  const computedEndDate = calculateMembershipEndDate(
    values.startDate,
    values.durationMonths,
  );

  const { data, error } = await client
    .from('memberships')
    .update({
      enrolled_at: values.enrolledAt,
      start_date: values.startDate,
      duration_months: values.durationMonths,
      end_date: computedEndDate,
      agreed_price: values.agreedPrice,
      notes: values.notes.trim() || null,
    })
    .eq('organization_id', organizationId)
    .eq('id', membershipId)
    .select('id, end_date')
    .single();

  if (error) throw new Error(error.message);

  await client.from('membership_events').insert({
    organization_id: organizationId,
    membership_id: membershipId,
    student_id: studentId,
    event_type: 'membership_updated',
    payload: {
      start_date: values.startDate,
      duration_months: values.durationMonths,
      end_date: data.end_date,
      agreed_price: values.agreedPrice,
    },
    actor_id: actorId,
  });

  return { endDate: data.end_date };
}

export async function cancelMembership(
  organizationId: string,
  membershipId: string,
  reason: string | null,
): Promise<void> {
  const client = assertSupabase();
  const { error } = await client.rpc('cancel_membership', {
    p_organization_id: organizationId,
    p_membership_id: membershipId,
    p_reason: reason?.trim() || null,
  });

  if (error) throw new Error(error.message);
}
