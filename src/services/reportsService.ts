import { supabase } from '@/lib/supabase';
import type {
  Discipline,
  MembershipWithStatus,
  Payment,
  Student,
} from '@/types/domain';

export interface ReportsDataset {
  students: Student[];
  disciplines: Discipline[];
  memberships: MembershipWithStatus[];
  payments: Payment[];
}

function assertSupabase() {
  if (!supabase) {
    throw new Error('Cliente Supabase no configurado');
  }
  return supabase;
}

export async function fetchReportsDataset(
  organizationId: string,
): Promise<ReportsDataset> {
  const client = assertSupabase();

  const [studentsRes, disciplinesRes, membershipsRes, paymentsRes] =
    await Promise.all([
      client
        .from('students')
        .select('*')
        .eq('organization_id', organizationId)
        .order('registered_at', { ascending: false }),
      client
        .from('disciplines')
        .select('*')
        .eq('organization_id', organizationId)
        .order('sort_order', { ascending: true }),
      client
        .from('memberships_with_status')
        .select('*')
        .eq('organization_id', organizationId)
        .order('enrolled_at', { ascending: false }),
      client
        .from('payments')
        .select('*')
        .eq('organization_id', organizationId)
        .order('payment_date', { ascending: false }),
    ]);

  if (studentsRes.error) throw new Error(studentsRes.error.message);
  if (disciplinesRes.error) throw new Error(disciplinesRes.error.message);
  if (membershipsRes.error) throw new Error(membershipsRes.error.message);
  if (paymentsRes.error) throw new Error(paymentsRes.error.message);

  return {
    students: studentsRes.data ?? [],
    disciplines: disciplinesRes.data ?? [],
    memberships: membershipsRes.data ?? [],
    payments: paymentsRes.data ?? [],
  };
}
