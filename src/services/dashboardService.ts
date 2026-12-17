import { supabase } from '@/lib/supabase';
import type {
  Discipline,
  MembershipWithStatus,
  Payment,
  Student,
} from '@/types/domain';

export interface DashboardDataset {
  students: Student[];
  disciplines: Discipline[];
  memberships: MembershipWithStatus[];
  payments: Payment[];
}

export interface GlobalSearchResult {
  students: Student[];
  disciplines: Discipline[];
}

function assertSupabase() {
  if (!supabase) {
    throw new Error('Cliente Supabase no configurado');
  }
  return supabase;
}

export async function fetchDashboardDataset(
  organizationId: string,
): Promise<DashboardDataset> {
  const client = assertSupabase();

  const [studentsRes, disciplinesRes, membershipsRes, paymentsRes] = await Promise.all([
    client
      .from('students')
      .select('*')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false }),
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

export async function fetchAlertsDataset(organizationId: string): Promise<{
  students: Student[];
  disciplines: Discipline[];
  memberships: MembershipWithStatus[];
}> {
  const client = assertSupabase();

  const [studentsRes, disciplinesRes, membershipsRes] = await Promise.all([
    client
      .from('students')
      .select('*')
      .eq('organization_id', organizationId),
    client
      .from('disciplines')
      .select('*')
      .eq('organization_id', organizationId),
    client
      .from('memberships_with_status')
      .select('*')
      .eq('organization_id', organizationId)
      .in('dynamic_status', ['expires_today', 'expiring_soon', 'expired', 'pending'])
      .order('end_date', { ascending: true }),
  ]);

  if (studentsRes.error) throw new Error(studentsRes.error.message);
  if (disciplinesRes.error) throw new Error(disciplinesRes.error.message);
  if (membershipsRes.error) throw new Error(membershipsRes.error.message);

  return {
    students: studentsRes.data ?? [],
    disciplines: disciplinesRes.data ?? [],
    memberships: membershipsRes.data ?? [],
  };
}

function sanitizePostgrestPattern(raw: string): string {
  return raw.replace(/[,%()*\\]/g, ' ').trim();
}

export async function searchGlobalEntities(
  organizationId: string,
  rawQuery: string,
): Promise<GlobalSearchResult> {
  const client = assertSupabase();
  const safeQuery = sanitizePostgrestPattern(rawQuery);

  if (safeQuery.length < 2) {
    return { students: [], disciplines: [] };
  }

  const pattern = `%${safeQuery}%`;

  const [studentsRes, disciplinesRes] = await Promise.all([
    client
      .from('students')
      .select('*')
      .eq('organization_id', organizationId)
      .or(
        `first_name.ilike.${pattern},last_name.ilike.${pattern},student_code.ilike.${pattern},document_number.ilike.${pattern},phone_number.ilike.${pattern},phone_e164.ilike.${pattern}`,
      )
      .order('first_name', { ascending: true })
      .limit(6),
    client
      .from('disciplines')
      .select('*')
      .eq('organization_id', organizationId)
      .ilike('name', pattern)
      .order('sort_order', { ascending: true })
      .limit(4),
  ]);

  if (studentsRes.error) throw new Error(studentsRes.error.message);
  if (disciplinesRes.error) throw new Error(disciplinesRes.error.message);

  return {
    students: studentsRes.data ?? [],
    disciplines: disciplinesRes.data ?? [],
  };
}
