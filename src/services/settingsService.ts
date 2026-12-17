import { supabase } from '@/lib/supabase';
import type {
  AdminProfileValues,
  DisciplineFormValues,
  OrganizationSettingsValues,
  WhatsAppTemplatesValues,
} from '@/schemas/settings';
import type { Discipline } from '@/types/domain';

function assertSupabase() {
  if (!supabase) {
    throw new Error('Cliente Supabase no configurado');
  }
  return supabase;
}

function toDisciplineSlug(name: string): string {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || `disciplina-${Date.now()}`;
}

export async function updateOrganizationSettings(
  organizationId: string,
  values: OrganizationSettingsValues,
): Promise<void> {
  const client = assertSupabase();

  const { error } = await client
    .from('organizations')
    .update({
      name: values.name.trim(),
      logo_url: values.logoUrl.trim() || null,
      address: values.address.trim() || null,
      ruc: values.ruc.trim() || null,
      contact_phone: values.contactPhone.trim() || null,
      instagram_url: values.instagramUrl.trim() || null,
      facebook_url: values.facebookUrl.trim() || null,
      currency: values.currency.trim().toUpperCase(),
      currency_symbol: values.currencySymbol.trim(),
      timezone: values.timezone.trim(),
      default_country_code: values.defaultCountryCode.trim(),
    })
    .eq('id', organizationId);

  if (error) throw new Error(error.message);
}

export async function updateWhatsAppTemplates(
  organizationId: string,
  values: WhatsAppTemplatesValues,
): Promise<void> {
  const client = assertSupabase();

  const { error } = await client
    .from('organizations')
    .update({
      whatsapp_template_expired: values.whatsappTemplateExpired,
      whatsapp_template_expiring: values.whatsappTemplateExpiring,
    })
    .eq('id', organizationId);

  if (error) throw new Error(error.message);
}

export async function fetchOrganizationDisciplines(
  organizationId: string,
): Promise<Discipline[]> {
  const client = assertSupabase();

  const { data, error } = await client
    .from('disciplines')
    .select('*')
    .eq('organization_id', organizationId)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function createDiscipline(
  organizationId: string,
  values: DisciplineFormValues,
  sortOrder: number,
): Promise<Discipline> {
  const client = assertSupabase();

  const { data, error } = await client
    .from('disciplines')
    .insert({
      organization_id: organizationId,
      name: values.name.trim(),
      slug: toDisciplineSlug(values.name),
      description: values.description.trim() || null,
      color_hex: values.colorHex.trim(),
      is_active: values.isActive,
      sort_order: sortOrder,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateDiscipline(
  organizationId: string,
  disciplineId: string,
  values: DisciplineFormValues,
): Promise<Discipline> {
  const client = assertSupabase();

  const { data, error } = await client
    .from('disciplines')
    .update({
      name: values.name.trim(),
      description: values.description.trim() || null,
      color_hex: values.colorHex.trim(),
      is_active: values.isActive,
    })
    .eq('organization_id', organizationId)
    .eq('id', disciplineId)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateAdminProfile(
  userId: string,
  values: AdminProfileValues,
): Promise<void> {
  const client = assertSupabase();

  const { error } = await client
    .from('profiles')
    .update({
      full_name: values.fullName.trim(),
      phone: values.phone.trim() || null,
    })
    .eq('id', userId);

  if (error) throw new Error(error.message);
}
