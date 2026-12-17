import { supabase } from '@/lib/supabase';
import type { StudentFormValues } from '@/schemas/student';
import type {
  Discipline,
  MembershipEvent,
  MembershipWithStatus,
  Payment,
  Student,
} from '@/types/domain';
import { normalizePhoneToE164 } from '@/utils/phone';

export interface StudentsDataset {
  students: Student[];
  disciplines: Discipline[];
  memberships: MembershipWithStatus[];
}

export interface StudentDetailDataset {
  student: Student;
  disciplines: Discipline[];
  memberships: MembershipWithStatus[];
  payments: Payment[];
  events: MembershipEvent[];
}

function assertSupabase() {
  if (!supabase) {
    throw new Error('Cliente Supabase no configurado');
  }
  return supabase;
}

export async function fetchStudentsDataset(
  organizationId: string,
): Promise<StudentsDataset> {
  const client = assertSupabase();

  const [studentsRes, disciplinesRes, membershipsRes] = await Promise.all([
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

export async function fetchStudentDetail(
  organizationId: string,
  studentId: string,
): Promise<StudentDetailDataset> {
  const client = assertSupabase();

  const [studentRes, disciplinesRes, membershipsRes, paymentsRes, eventsRes] =
    await Promise.all([
      client
        .from('students')
        .select('*')
        .eq('organization_id', organizationId)
        .eq('id', studentId)
        .maybeSingle(),
      client
        .from('disciplines')
        .select('*')
        .eq('organization_id', organizationId)
        .order('sort_order', { ascending: true }),
      client
        .from('memberships_with_status')
        .select('*')
        .eq('organization_id', organizationId)
        .eq('student_id', studentId)
        .order('start_date', { ascending: false }),
      client
        .from('payments')
        .select('*')
        .eq('organization_id', organizationId)
        .eq('student_id', studentId)
        .order('payment_date', { ascending: false }),
      client
        .from('membership_events')
        .select('*')
        .eq('organization_id', organizationId)
        .eq('student_id', studentId)
        .order('created_at', { ascending: false }),
    ]);

  if (studentRes.error) throw new Error(studentRes.error.message);
  if (!studentRes.data) {
    throw new Error('Alumno no encontrado en esta academia');
  }
  if (disciplinesRes.error) throw new Error(disciplinesRes.error.message);
  if (membershipsRes.error) throw new Error(membershipsRes.error.message);
  if (paymentsRes.error) throw new Error(paymentsRes.error.message);
  if (eventsRes.error) throw new Error(eventsRes.error.message);

  return {
    student: studentRes.data,
    disciplines: disciplinesRes.data ?? [],
    memberships: membershipsRes.data ?? [],
    payments: paymentsRes.data ?? [],
    events: eventsRes.data ?? [],
  };
}

export async function createStudent(
  organizationId: string,
  values: StudentFormValues,
): Promise<Student> {
  const client = assertSupabase();
  const normalizedPhone = normalizePhoneToE164(
    values.phoneNumber,
    values.phoneCountryCode,
  );
  const cleanDocument = values.documentNumber.trim().toUpperCase();

  const { data, error } = await client
    .from('students')
    .insert({
      organization_id: organizationId,
      first_name: values.firstName.trim(),
      last_name: values.lastName.trim(),
      document_type: cleanDocument ? values.documentType : null,
      document_number: cleanDocument || null,
      phone_country_code: normalizedPhone.countryCode,
      phone_number: normalizedPhone.nationalNumber,
      phone_e164: normalizedPhone.e164,
      email: values.email.trim() || null,
      birth_date: values.birthDate || null,
      emergency_contact_name: values.emergencyContactName.trim() || null,
      emergency_contact_phone: values.emergencyContactPhone.trim() || null,
      registered_at: values.registeredAt,
      notes: values.notes.trim() || null,
      status: values.status,
      archived_at: values.status === 'inactive' ? new Date().toISOString() : null,
    })
    .select('*')
    .single();

  if (error) {
    if (error.message.includes('uq_students_org_document')) {
      throw new Error(
        'Ya existe otro alumno registrado con ese tipo y número de documento.',
      );
    }
    throw new Error(error.message);
  }

  return data;
}

export async function updateStudent(
  organizationId: string,
  studentId: string,
  values: StudentFormValues,
): Promise<Student> {
  const client = assertSupabase();
  const normalizedPhone = normalizePhoneToE164(
    values.phoneNumber,
    values.phoneCountryCode,
  );
  const cleanDocument = values.documentNumber.trim().toUpperCase();

  const { data, error } = await client
    .from('students')
    .update({
      first_name: values.firstName.trim(),
      last_name: values.lastName.trim(),
      document_type: cleanDocument ? values.documentType : null,
      document_number: cleanDocument || null,
      phone_country_code: normalizedPhone.countryCode,
      phone_number: normalizedPhone.nationalNumber,
      phone_e164: normalizedPhone.e164,
      email: values.email.trim() || null,
      birth_date: values.birthDate || null,
      emergency_contact_name: values.emergencyContactName.trim() || null,
      emergency_contact_phone: values.emergencyContactPhone.trim() || null,
      registered_at: values.registeredAt,
      notes: values.notes.trim() || null,
      status: values.status,
      archived_at: values.status === 'inactive' ? new Date().toISOString() : null,
    })
    .eq('organization_id', organizationId)
    .eq('id', studentId)
    .select('*')
    .single();

  if (error) {
    if (error.message.includes('uq_students_org_document')) {
      throw new Error(
        'Ya existe otro alumno registrado con ese tipo y número de documento.',
      );
    }
    throw new Error(error.message);
  }

  return data;
}

export async function archiveStudent(
  organizationId: string,
  studentId: string,
  actorId: string | null,
): Promise<Student> {
  const client = assertSupabase();
  const nowIso = new Date().toISOString();

  const { data, error } = await client
    .from('students')
    .update({
      status: 'inactive',
      archived_at: nowIso,
    })
    .eq('organization_id', organizationId)
    .eq('id', studentId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  await client.from('membership_events').insert({
    organization_id: organizationId,
    student_id: studentId,
    event_type: 'student_archived',
    payload: { archived_at: nowIso },
    actor_id: actorId,
  });

  return data;
}

export async function restoreStudent(
  organizationId: string,
  studentId: string,
  actorId: string | null,
): Promise<Student> {
  const client = assertSupabase();

  const { data, error } = await client
    .from('students')
    .update({
      status: 'active',
      archived_at: null,
    })
    .eq('organization_id', organizationId)
    .eq('id', studentId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  await client.from('membership_events').insert({
    organization_id: organizationId,
    student_id: studentId,
    event_type: 'student_restored',
    payload: { restored_at: new Date().toISOString() },
    actor_id: actorId,
  });

  return data;
}
