import { supabase } from '@/lib/supabase';
import type {
  Discipline,
  MembershipWithStatus,
  Payment,
  Student,
} from '@/types/domain';

export interface ExpirationsDataset {
  memberships: MembershipWithStatus[];
  students: Student[];
  disciplines: Discipline[];
  payments: Payment[];
}

function assertSupabase() {
  if (!supabase) {
    throw new Error('Cliente Supabase no configurado');
  }
  return supabase;
}

export async function fetchExpirationsDataset(
  organizationId: string,
): Promise<ExpirationsDataset> {
  const client = assertSupabase();

  const [membershipsRes, studentsRes, disciplinesRes, paymentsRes] =
    await Promise.all([
      client
        .from('memberships_with_status')
        .select('*')
        .eq('organization_id', organizationId)
        .neq('status', 'canceled')
        .order('end_date', { ascending: true }),
      client
        .from('students')
        .select('*')
        .eq('organization_id', organizationId),
      client
        .from('disciplines')
        .select('*')
        .eq('organization_id', organizationId)
        .order('sort_order', { ascending: true }),
      client
        .from('payments')
        .select('*')
        .eq('organization_id', organizationId)
        .order('payment_date', { ascending: false }),
    ]);

  if (membershipsRes.error) throw new Error(membershipsRes.error.message);
  if (studentsRes.error) throw new Error(studentsRes.error.message);
  if (disciplinesRes.error) throw new Error(disciplinesRes.error.message);
  if (paymentsRes.error) throw new Error(paymentsRes.error.message);

  return {
    memberships: membershipsRes.data ?? [],
    students: studentsRes.data ?? [],
    disciplines: disciplinesRes.data ?? [],
    payments: paymentsRes.data ?? [],
  };
}
