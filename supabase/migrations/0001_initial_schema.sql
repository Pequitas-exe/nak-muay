-- ==============================================================================
-- NAK MUAY — Migración 0001: Esquema Relacional Multi-Tenant
-- Zona horaria de negocio por defecto: America/Lima
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ------------------------------------------------------------------------------
-- 1. Funciones utilitarias de fecha, auditoría y protección de tenant
-- ------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.prevent_organization_id_change()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.organization_id IS DISTINCT FROM OLD.organization_id THEN
    RAISE EXCEPTION 'No está permitido modificar organization_id de un registro existente';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.lima_today()
RETURNS DATE
LANGUAGE sql
STABLE
AS $$
  SELECT (now() AT TIME ZONE 'America/Lima')::date;
$$;

-- Calcula la fecha de vencimiento exacta en calendario:
-- Ejemplos:
--   2027-01-01 + 1 mes = 2027-02-01
--   2027-01-31 + 1 mes = 2027-02-28
--   2024-01-31 + 1 mes = 2024-02-29 (bisiesto)
CREATE OR REPLACE FUNCTION public.calculate_membership_end_date(
  p_start_date DATE,
  p_months INTEGER
)
RETURNS DATE
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF p_start_date IS NULL THEN
    RAISE EXCEPTION 'La fecha de inicio es obligatoria';
  END IF;

  IF p_months IS NULL OR p_months < 1 OR p_months > 120 THEN
    RAISE EXCEPTION 'La duración debe ser un entero entre 1 y 120 meses';
  END IF;

  RETURN (p_start_date + make_interval(months => p_months))::date;
END;
$$;

-- Estado dinámico calculado sobre fechas de Lima; end_date es límite exclusivo
CREATE OR REPLACE FUNCTION public.compute_membership_dynamic_status(
  p_status TEXT,
  p_start_date DATE,
  p_end_date DATE,
  p_today DATE DEFAULT public.lima_today()
)
RETURNS TEXT
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_days_remaining INTEGER;
BEGIN
  IF p_status = 'canceled' THEN
    RETURN 'canceled';
  END IF;

  IF p_today < p_start_date THEN
    RETURN 'pending';
  END IF;

  IF p_today > p_end_date THEN
    RETURN 'expired';
  END IF;

  IF p_today = p_end_date THEN
    RETURN 'expires_today';
  END IF;

  v_days_remaining := p_end_date - p_today;
  IF v_days_remaining <= 7 THEN
    RETURN 'expiring_soon';
  END IF;

  RETURN 'active';
END;
$$;

-- ------------------------------------------------------------------------------
-- 2. Tablas base multi-tenant y autenticación
-- ------------------------------------------------------------------------------

CREATE TABLE public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  logo_url TEXT,
  contact_phone TEXT,
  currency TEXT NOT NULL DEFAULT 'PEN',
  currency_symbol TEXT NOT NULL DEFAULT 'S/',
  timezone TEXT NOT NULL DEFAULT 'America/Lima',
  default_country_code TEXT NOT NULL DEFAULT '+51' CHECK (default_country_code ~ '^\+[1-9][0-9]{0,3}$'),
  whatsapp_template_expired TEXT NOT NULL DEFAULT E'Hola [NOMBRE] 👋\n\nTe escribimos de NAK MUAY para recordarte que tu membresía de [DISCIPLINA] ha vencido el día [FECHA].\n\n¡Esperamos verte pronto nuevamente en nuestros entrenamientos! 🥊\n\nPuedes comunicarte con nosotros para coordinar la renovación de tu membresía.\n\n¡Gracias por entrenar con NAK MUAY!',
  whatsapp_template_expiring TEXT NOT NULL DEFAULT E'Hola [NOMBRE] 👋\n\nTe recordamos que tu membresía de [DISCIPLINA] está próxima a vencer el día [FECHA].\n\nSi deseas continuar entrenando con nosotros, puedes coordinar la renovación de tu membresía.\n\n¡Te esperamos en NAK MUAY! 🥊',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT,
  default_organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Crea perfil automáticamente al registrarse un usuario en auth.users,
-- SIN asignarle permisos en ninguna organización (acceso restringido).
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(COALESCE(NEW.email, ''), '@', 1)),
    COALESCE(NEW.email, '')
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'coach', 'staff')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_org_members_org_user UNIQUE (organization_id, user_id)
);

CREATE TABLE public.organization_counters (
  organization_id UUID PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  last_student_number INTEGER NOT NULL DEFAULT 0 CHECK (last_student_number >= 0)
);

-- ------------------------------------------------------------------------------
-- 3. Tablas de negocio (todas con organization_id y FKs compuestas)
-- ------------------------------------------------------------------------------

CREATE TABLE public.disciplines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  slug TEXT NOT NULL CHECK (slug ~ '^[a-z0-9-]+$'),
  description TEXT,
  color_hex TEXT NOT NULL DEFAULT '#E53935' CHECK (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_disciplines_org_slug UNIQUE (organization_id, slug),
  CONSTRAINT uq_disciplines_org_id UNIQUE (organization_id, id)
);

CREATE TABLE public.students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  student_code TEXT NOT NULL,
  first_name TEXT NOT NULL CHECK (char_length(trim(first_name)) >= 1),
  last_name TEXT NOT NULL CHECK (char_length(trim(last_name)) >= 1),
  phone_country_code TEXT NOT NULL DEFAULT '+51' CHECK (phone_country_code ~ '^\+[1-9][0-9]{0,3}$'),
  phone_number TEXT NOT NULL CHECK (phone_number ~ '^[0-9]{5,14}$'),
  phone_e164 TEXT NOT NULL CHECK (phone_e164 ~ '^\+[1-9][0-9]{6,14}$'),
  email TEXT,
  birth_date DATE,
  registered_at DATE NOT NULL DEFAULT public.lima_today(),
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_students_org_code UNIQUE (organization_id, student_code),
  CONSTRAINT uq_students_org_id UNIQUE (organization_id, id)
);

CREATE OR REPLACE FUNCTION public.assign_student_code()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_next_number INTEGER;
BEGIN
  IF NEW.student_code IS NULL OR trim(NEW.student_code) = '' THEN
    INSERT INTO public.organization_counters (organization_id, last_student_number)
    VALUES (NEW.organization_id, 1)
    ON CONFLICT (organization_id)
    DO UPDATE SET last_student_number = public.organization_counters.last_student_number + 1
    RETURNING last_student_number INTO v_next_number;

    NEW.student_code := 'NM-' || lpad(v_next_number::text, 4, '0');
  END IF;

  RETURN NEW;
END;
$$;

CREATE TABLE public.memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  student_id UUID NOT NULL,
  discipline_id UUID NOT NULL,
  enrolled_at DATE NOT NULL DEFAULT public.lima_today(),
  start_date DATE NOT NULL,
  duration_months INTEGER NOT NULL CHECK (duration_months >= 1 AND duration_months <= 120),
  end_date DATE NOT NULL,
  agreed_price NUMERIC(10, 2) NOT NULL CHECK (agreed_price >= 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'canceled')),
  canceled_at TIMESTAMPTZ,
  cancel_reason TEXT,
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_memberships_org_id UNIQUE (organization_id, id),
  CONSTRAINT fk_memberships_student_org
    FOREIGN KEY (organization_id, student_id)
    REFERENCES public.students(organization_id, id)
    ON DELETE RESTRICT,
  CONSTRAINT fk_memberships_discipline_org
    FOREIGN KEY (organization_id, discipline_id)
    REFERENCES public.disciplines(organization_id, id)
    ON DELETE RESTRICT,
  CONSTRAINT chk_memberships_dates CHECK (end_date > start_date)
);

CREATE OR REPLACE FUNCTION public.sync_membership_end_date()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.end_date := public.calculate_membership_end_date(NEW.start_date, NEW.duration_months);
  RETURN NEW;
END;
$$;

CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  student_id UUID NOT NULL,
  discipline_id UUID NOT NULL,
  membership_id UUID NOT NULL,
  payment_date DATE NOT NULL DEFAULT public.lima_today(),
  amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('efectivo', 'yape', 'plin', 'transferencia', 'otro')),
  notes TEXT,
  idempotency_key UUID,
  recorded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_payments_org_id UNIQUE (organization_id, id),
  CONSTRAINT fk_payments_student_org
    FOREIGN KEY (organization_id, student_id)
    REFERENCES public.students(organization_id, id)
    ON DELETE RESTRICT,
  CONSTRAINT fk_payments_discipline_org
    FOREIGN KEY (organization_id, discipline_id)
    REFERENCES public.disciplines(organization_id, id)
    ON DELETE RESTRICT,
  CONSTRAINT fk_payments_membership_org
    FOREIGN KEY (organization_id, membership_id)
    REFERENCES public.memberships(organization_id, id)
    ON DELETE RESTRICT
);

CREATE TABLE public.membership_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  membership_id UUID,
  student_id UUID,
  payment_id UUID,
  event_type TEXT NOT NULL CHECK (
    event_type IN (
      'membership_created',
      'membership_renewed',
      'membership_canceled',
      'membership_updated',
      'payment_recorded',
      'student_archived',
      'student_restored'
    )
  ),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_events_membership_org
    FOREIGN KEY (organization_id, membership_id)
    REFERENCES public.memberships(organization_id, id)
    ON DELETE SET NULL,
  CONSTRAINT fk_events_student_org
    FOREIGN KEY (organization_id, student_id)
    REFERENCES public.students(organization_id, id)
    ON DELETE SET NULL,
  CONSTRAINT fk_events_payment_org
    FOREIGN KEY (organization_id, payment_id)
    REFERENCES public.payments(organization_id, id)
    ON DELETE SET NULL
);

-- ------------------------------------------------------------------------------
-- 4. Triggers de integridad, fechas y updated_at
-- ------------------------------------------------------------------------------

CREATE TRIGGER trg_organizations_updated_at
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_org_members_updated_at
  BEFORE UPDATE ON public.organization_members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_org_members_lock_org
  BEFORE UPDATE ON public.organization_members
  FOR EACH ROW EXECUTE FUNCTION public.prevent_organization_id_change();

CREATE TRIGGER trg_disciplines_updated_at
  BEFORE UPDATE ON public.disciplines
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_disciplines_lock_org
  BEFORE UPDATE ON public.disciplines
  FOR EACH ROW EXECUTE FUNCTION public.prevent_organization_id_change();

CREATE TRIGGER trg_students_assign_code
  BEFORE INSERT ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.assign_student_code();

CREATE TRIGGER trg_students_updated_at
  BEFORE UPDATE ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_students_lock_org
  BEFORE UPDATE ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.prevent_organization_id_change();

CREATE TRIGGER trg_memberships_sync_end_date
  BEFORE INSERT OR UPDATE OF start_date, duration_months ON public.memberships
  FOR EACH ROW EXECUTE FUNCTION public.sync_membership_end_date();

CREATE TRIGGER trg_memberships_updated_at
  BEFORE UPDATE ON public.memberships
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_memberships_lock_org
  BEFORE UPDATE ON public.memberships
  FOR EACH ROW EXECUTE FUNCTION public.prevent_organization_id_change();

CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_payments_lock_org
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.prevent_organization_id_change();

-- ------------------------------------------------------------------------------
-- 5. Índices de consulta e idempotencia
-- ------------------------------------------------------------------------------

CREATE INDEX idx_org_members_user_active ON public.organization_members (user_id, is_active);
CREATE INDEX idx_disciplines_org_sort ON public.disciplines (organization_id, sort_order, name);
CREATE INDEX idx_students_org_status ON public.students (organization_id, status);
CREATE INDEX idx_students_org_name ON public.students (organization_id, last_name, first_name);
CREATE INDEX idx_students_org_phone ON public.students (organization_id, phone_e164);

CREATE INDEX idx_memberships_org_end_date ON public.memberships (organization_id, end_date);
CREATE INDEX idx_memberships_org_start_date ON public.memberships (organization_id, start_date);
CREATE INDEX idx_memberships_org_student_disc ON public.memberships (organization_id, student_id, discipline_id);
CREATE INDEX idx_memberships_org_enrolled_at ON public.memberships (organization_id, enrolled_at DESC);

CREATE INDEX idx_payments_org_date ON public.payments (organization_id, payment_date DESC);
CREATE INDEX idx_payments_org_student ON public.payments (organization_id, student_id);
CREATE INDEX idx_payments_org_discipline ON public.payments (organization_id, discipline_id);
CREATE UNIQUE INDEX uq_payments_org_idempotency
  ON public.payments (organization_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE INDEX idx_events_org_created ON public.membership_events (organization_id, created_at DESC);
CREATE INDEX idx_events_org_student ON public.membership_events (organization_id, student_id);

-- ------------------------------------------------------------------------------
-- 6. Vista con estado dinámico (security_invoker = true para respetar RLS)
-- ------------------------------------------------------------------------------

CREATE OR REPLACE VIEW public.memberships_with_status
WITH (security_invoker = true) AS
SELECT
  m.id,
  m.organization_id,
  m.student_id,
  m.discipline_id,
  m.enrolled_at,
  m.start_date,
  m.duration_months,
  m.end_date,
  m.agreed_price,
  m.status,
  m.canceled_at,
  m.cancel_reason,
  m.notes,
  m.created_by,
  m.created_at,
  m.updated_at,
  public.compute_membership_dynamic_status(m.status, m.start_date, m.end_date, public.lima_today()) AS dynamic_status,
  (m.end_date - public.lima_today()) AS days_remaining,
  GREATEST(0, public.lima_today() - m.end_date) AS days_overdue
FROM public.memberships m;
