export type MemberRole = 'owner' | 'admin' | 'coach' | 'staff';

export type StudentStatus = 'active' | 'inactive';

export type StudentDocumentType = 'DNI' | 'CE' | 'PASAPORTE';

export type MembershipRecordStatus = 'active' | 'canceled';

export type MembershipDynamicStatus =
  | 'pending'
  | 'active'
  | 'expiring_soon'
  | 'expires_today'
  | 'expired'
  | 'canceled';

export type PaymentMethod = 'efectivo' | 'yape' | 'plin' | 'transferencia' | 'otro';

export type MembershipEventType =
  | 'membership_created'
  | 'membership_renewed'
  | 'membership_canceled'
  | 'membership_updated'
  | 'payment_recorded'
  | 'student_archived'
  | 'student_restored';

export type Organization = {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  address?: string | null;
  ruc?: string | null;
  contact_phone: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  currency: string;
  currency_symbol: string;
  timezone: string;
  default_country_code: string;
  whatsapp_template_expired: string;
  whatsapp_template_expiring: string;
  created_at: string;
  updated_at: string;
};

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  default_organization_id: string | null;
  created_at: string;
  updated_at: string;
};

export type OrganizationMember = {
  id: string;
  organization_id: string;
  user_id: string;
  role: MemberRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Discipline = {
  id: string;
  organization_id: string;
  name: string;
  slug: string;
  description: string | null;
  color_hex: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type Student = {
  id: string;
  organization_id: string;
  student_code: string;
  first_name: string;
  last_name: string;
  phone_country_code: string;
  phone_number: string;
  phone_e164: string;
  document_type?: StudentDocumentType | null;
  document_number?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  email: string | null;
  birth_date: string | null;
  registered_at: string;
  notes: string | null;
  status: StudentStatus;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Membership = {
  id: string;
  organization_id: string;
  student_id: string;
  discipline_id: string;
  enrolled_at: string;
  start_date: string;
  duration_months: number;
  end_date: string;
  agreed_price: number;
  status: MembershipRecordStatus;
  canceled_at: string | null;
  cancel_reason: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type MembershipWithStatus = Membership & {
  dynamic_status: MembershipDynamicStatus;
  days_remaining: number;
  days_overdue: number;
};

export type Payment = {
  id: string;
  organization_id: string;
  student_id: string;
  discipline_id: string;
  membership_id: string;
  payment_date: string;
  amount: number;
  payment_method: PaymentMethod;
  receipt_number?: string | null;
  operation_number?: string | null;
  notes: string | null;
  idempotency_key: string | null;
  recorded_by: string | null;
  created_at: string;
  updated_at: string;
};

export type MembershipEvent = {
  id: string;
  organization_id: string;
  membership_id: string | null;
  student_id: string | null;
  payment_id: string | null;
  event_type: MembershipEventType;
  payload: Record<string, unknown>;
  actor_id: string | null;
  created_at: string;
};
