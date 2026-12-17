import type {
  Discipline,
  Membership,
  MembershipEvent,
  MembershipWithStatus,
  Organization,
  OrganizationMember,
  Payment,
  Profile,
  Student,
} from './domain';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      organizations: {
        Row: Organization;
        Insert: {
          id?: string;
          name: string;
          slug: string;
          logo_url?: string | null;
          address?: string | null;
          ruc?: string | null;
          contact_phone?: string | null;
          instagram_url?: string | null;
          facebook_url?: string | null;
          currency?: string;
          currency_symbol?: string;
          timezone?: string;
          default_country_code?: string;
          whatsapp_template_expired?: string;
          whatsapp_template_expiring?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          slug?: string;
          logo_url?: string | null;
          address?: string | null;
          ruc?: string | null;
          contact_phone?: string | null;
          instagram_url?: string | null;
          facebook_url?: string | null;
          currency?: string;
          currency_symbol?: string;
          timezone?: string;
          default_country_code?: string;
          whatsapp_template_expired?: string;
          whatsapp_template_expiring?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: Profile;
        Insert: {
          id: string;
          full_name?: string;
          email?: string;
          phone?: string | null;
          default_organization_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          full_name?: string;
          email?: string;
          phone?: string | null;
          default_organization_id?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      organization_members: {
        Row: OrganizationMember;
        Insert: {
          id?: string;
          organization_id: string;
          user_id: string;
          role: OrganizationMember['role'];
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          role?: OrganizationMember['role'];
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'organization_members_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      disciplines: {
        Row: Discipline;
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          slug: string;
          description?: string | null;
          color_hex?: string;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          slug?: string;
          description?: string | null;
          color_hex?: string;
          is_active?: boolean;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      students: {
        Row: Student;
        Insert: {
          id?: string;
          organization_id: string;
          student_code?: string;
          first_name: string;
          last_name: string;
          phone_country_code?: string;
          phone_number: string;
          phone_e164: string;
          document_type?: Student['document_type'];
          document_number?: string | null;
          emergency_contact_name?: string | null;
          emergency_contact_phone?: string | null;
          email?: string | null;
          birth_date?: string | null;
          registered_at?: string;
          notes?: string | null;
          status?: Student['status'];
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          first_name?: string;
          last_name?: string;
          phone_country_code?: string;
          phone_number?: string;
          phone_e164?: string;
          document_type?: Student['document_type'];
          document_number?: string | null;
          emergency_contact_name?: string | null;
          emergency_contact_phone?: string | null;
          email?: string | null;
          birth_date?: string | null;
          registered_at?: string;
          notes?: string | null;
          status?: Student['status'];
          archived_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      memberships: {
        Row: Membership;
        Insert: {
          id?: string;
          organization_id: string;
          student_id: string;
          discipline_id: string;
          enrolled_at?: string;
          start_date: string;
          duration_months: number;
          end_date?: string;
          agreed_price: number;
          status?: Membership['status'];
          canceled_at?: string | null;
          cancel_reason?: string | null;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          enrolled_at?: string;
          start_date?: string;
          duration_months?: number;
          end_date?: string;
          agreed_price?: number;
          status?: Membership['status'];
          canceled_at?: string | null;
          cancel_reason?: string | null;
          notes?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      payments: {
        Row: Payment;
        Insert: {
          id?: string;
          organization_id: string;
          student_id: string;
          discipline_id: string;
          membership_id: string;
          payment_date?: string;
          amount: number;
          payment_method: Payment['payment_method'];
          receipt_number?: string | null;
          operation_number?: string | null;
          notes?: string | null;
          idempotency_key?: string | null;
          recorded_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          notes?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      membership_events: {
        Row: MembershipEvent;
        Insert: {
          id?: string;
          organization_id: string;
          membership_id?: string | null;
          student_id?: string | null;
          payment_id?: string | null;
          event_type: MembershipEvent['event_type'];
          payload?: Record<string, unknown>;
          actor_id?: string | null;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
    };
    Views: {
      memberships_with_status: {
        Row: MembershipWithStatus;
        Relationships: [];
      };
    };
    Functions: {
      record_payment_and_membership: {
        Args: {
          p_organization_id: string;
          p_student_id: string;
          p_discipline_id: string;
          p_payment_date: string;
          p_start_date: string;
          p_duration_months: number;
          p_amount: number;
          p_payment_method: Payment['payment_method'];
          p_enrolled_at?: string;
          p_notes?: string | null;
          p_idempotency_key?: string | null;
          p_operation_number?: string | null;
        };
        Returns: Json;
      };
      cancel_membership: {
        Args: {
          p_organization_id: string;
          p_membership_id: string;
          p_reason?: string | null;
        };
        Returns: Json;
      };
    };
  };
};
