-- ==============================================================================
-- NAK MUAY — Migración 0002: Row Level Security (RLS) y RPCs Transaccionales
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Habilitar RLS en todas las tablas y revocar acceso anónimo
-- ------------------------------------------------------------------------------

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disciplines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.organizations FROM anon;
REVOKE ALL ON public.profiles FROM anon;
REVOKE ALL ON public.organization_members FROM anon;
REVOKE ALL ON public.organization_counters FROM anon, authenticated;
REVOKE ALL ON public.disciplines FROM anon;
REVOKE ALL ON public.students FROM anon;
REVOKE ALL ON public.memberships FROM anon;
REVOKE ALL ON public.payments FROM anon;
REVOKE ALL ON public.membership_events FROM anon;

-- ------------------------------------------------------------------------------
-- 2. Funciones auxiliares de autorización (SECURITY DEFINER con search_path fijo)
-- ------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_org_member(p_org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members om
    WHERE om.organization_id = p_org_id
      AND om.user_id = auth.uid()
      AND om.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.has_org_role(p_org_id UUID, p_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members om
    WHERE om.organization_id = p_org_id
      AND om.user_id = auth.uid()
      AND om.is_active = true
      AND om.role = ANY(p_roles)
  );
$$;

-- ------------------------------------------------------------------------------
-- 3. Políticas RLS por tabla
-- ------------------------------------------------------------------------------

-- organizations
CREATE POLICY organizations_select_member ON public.organizations
  FOR SELECT TO authenticated
  USING (public.is_org_member(id));

CREATE POLICY organizations_update_admin ON public.organizations
  FOR UPDATE TO authenticated
  USING (public.has_org_role(id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_org_role(id, ARRAY['owner', 'admin']));

-- profiles
CREATE POLICY profiles_select_own_or_coworker ON public.profiles
  FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.organization_members om1
      JOIN public.organization_members om2
        ON om1.organization_id = om2.organization_id
      WHERE om1.user_id = auth.uid()
        AND om1.is_active = true
        AND om2.user_id = profiles.id
        AND om2.is_active = true
    )
  );

CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- organization_members
CREATE POLICY org_members_select_member ON public.organization_members
  FOR SELECT TO authenticated
  USING (public.is_org_member(organization_id));

CREATE POLICY org_members_insert_owner_admin ON public.organization_members
  FOR INSERT TO authenticated
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin']));

CREATE POLICY org_members_update_owner_admin ON public.organization_members
  FOR UPDATE TO authenticated
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin']));

-- disciplines
CREATE POLICY disciplines_select_member ON public.disciplines
  FOR SELECT TO authenticated
  USING (public.is_org_member(organization_id));

CREATE POLICY disciplines_insert_admin ON public.disciplines
  FOR INSERT TO authenticated
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin']));

CREATE POLICY disciplines_update_admin ON public.disciplines
  FOR UPDATE TO authenticated
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin']));

-- students
CREATE POLICY students_select_member ON public.students
  FOR SELECT TO authenticated
  USING (public.is_org_member(organization_id));

CREATE POLICY students_insert_staff ON public.students
  FOR INSERT TO authenticated
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'staff']));

CREATE POLICY students_update_staff ON public.students
  FOR UPDATE TO authenticated
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'staff']))
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'staff']));

-- memberships
CREATE POLICY memberships_select_member ON public.memberships
  FOR SELECT TO authenticated
  USING (public.is_org_member(organization_id));

CREATE POLICY memberships_insert_staff ON public.memberships
  FOR INSERT TO authenticated
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'staff']));

CREATE POLICY memberships_update_staff ON public.memberships
  FOR UPDATE TO authenticated
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'staff']))
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'staff']));

-- payments (inmutables: sin DELETE ni UPDATE libre desde cliente)
CREATE POLICY payments_select_member ON public.payments
  FOR SELECT TO authenticated
  USING (public.is_org_member(organization_id));

CREATE POLICY payments_insert_staff ON public.payments
  FOR INSERT TO authenticated
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'staff']));

-- membership_events (bitácora append-only: solo SELECT e INSERT autorizado)
CREATE POLICY events_select_member ON public.membership_events
  FOR SELECT TO authenticated
  USING (public.is_org_member(organization_id));

CREATE POLICY events_insert_member ON public.membership_events
  FOR INSERT TO authenticated
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'staff']));

-- ------------------------------------------------------------------------------
-- 4. RPC Atómica: Registrar pago + crear membresía + bitácora (sin duplicados)
-- ------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.record_payment_and_membership(
  p_organization_id UUID,
  p_student_id UUID,
  p_discipline_id UUID,
  p_payment_date DATE,
  p_start_date DATE,
  p_duration_months INTEGER,
  p_amount NUMERIC,
  p_payment_method TEXT,
  p_enrolled_at DATE DEFAULT public.lima_today(),
  p_notes TEXT DEFAULT NULL,
  p_idempotency_key UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_existing_payment public.payments%ROWTYPE;
  v_existing_membership public.memberships%ROWTYPE;
  v_is_renewal BOOLEAN := false;
  v_membership_id UUID;
  v_end_date DATE;
  v_payment_id UUID;
  v_student_exists BOOLEAN;
  v_discipline_exists BOOLEAN;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Sesión no autenticada';
  END IF;

  IF NOT public.has_org_role(p_organization_id, ARRAY['owner', 'admin', 'staff']) THEN
    RAISE EXCEPTION 'No tienes permisos para registrar pagos en esta academia';
  END IF;

  -- Prevención de duplicados por idempotency_key
  IF p_idempotency_key IS NOT NULL THEN
    SELECT * INTO v_existing_payment
    FROM public.payments
    WHERE organization_id = p_organization_id
      AND idempotency_key = p_idempotency_key
    LIMIT 1;

    IF FOUND THEN
      SELECT * INTO v_existing_membership
      FROM public.memberships
      WHERE id = v_existing_payment.membership_id;

      RETURN jsonb_build_object(
        'membership_id', v_existing_payment.membership_id,
        'payment_id', v_existing_payment.id,
        'end_date', v_existing_membership.end_date,
        'is_renewal', false,
        'deduplicated', true
      );
    END IF;
  END IF;

  IF p_duration_months IS NULL OR p_duration_months < 1 OR p_duration_months > 120 THEN
    RAISE EXCEPTION 'La duración debe ser un entero entre 1 y 120 meses';
  END IF;

  IF p_amount IS NULL OR p_amount < 0 THEN
    RAISE EXCEPTION 'El monto debe ser mayor o igual a 0';
  END IF;

  IF p_payment_method NOT IN ('efectivo', 'yape', 'plin', 'transferencia', 'otro') THEN
    RAISE EXCEPTION 'Método de pago inválido: %', p_payment_method;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.students
    WHERE id = p_student_id AND organization_id = p_organization_id
  ) INTO v_student_exists;

  IF NOT v_student_exists THEN
    RAISE EXCEPTION 'El alumno no pertenece a esta academia';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.disciplines
    WHERE id = p_discipline_id AND organization_id = p_organization_id
  ) INTO v_discipline_exists;

  IF NOT v_discipline_exists THEN
    RAISE EXCEPTION 'La disciplina no pertenece a esta academia';
  END IF;

  -- Detecta si el alumno ya tuvo una membresía previa en la misma disciplina
  SELECT EXISTS (
    SELECT 1 FROM public.memberships
    WHERE organization_id = p_organization_id
      AND student_id = p_student_id
      AND discipline_id = p_discipline_id
  ) INTO v_is_renewal;

  INSERT INTO public.memberships (
    organization_id,
    student_id,
    discipline_id,
    enrolled_at,
    start_date,
    duration_months,
    end_date,
    agreed_price,
    status,
    notes,
    created_by
  ) VALUES (
    p_organization_id,
    p_student_id,
    p_discipline_id,
    COALESCE(p_enrolled_at, public.lima_today()),
    p_start_date,
    p_duration_months,
    public.calculate_membership_end_date(p_start_date, p_duration_months),
    p_amount,
    'active',
    p_notes,
    v_user_id
  )
  RETURNING id, end_date INTO v_membership_id, v_end_date;

  INSERT INTO public.payments (
    organization_id,
    student_id,
    discipline_id,
    membership_id,
    payment_date,
    amount,
    payment_method,
    notes,
    idempotency_key,
    recorded_by
  ) VALUES (
    p_organization_id,
    p_student_id,
    p_discipline_id,
    v_membership_id,
    COALESCE(p_payment_date, public.lima_today()),
    p_amount,
    p_payment_method,
    p_notes,
    p_idempotency_key,
    v_user_id
  )
  RETURNING id INTO v_payment_id;

  INSERT INTO public.membership_events (
    organization_id,
    membership_id,
    student_id,
    payment_id,
    event_type,
    payload,
    actor_id
  ) VALUES
  (
    p_organization_id,
    v_membership_id,
    p_student_id,
    v_payment_id,
    CASE WHEN v_is_renewal THEN 'membership_renewed' ELSE 'membership_created' END,
    jsonb_build_object(
      'discipline_id', p_discipline_id,
      'start_date', p_start_date,
      'duration_months', p_duration_months,
      'end_date', v_end_date,
      'amount', p_amount
    ),
    v_user_id
  ),
  (
    p_organization_id,
    v_membership_id,
    p_student_id,
    v_payment_id,
    'payment_recorded',
    jsonb_build_object(
      'amount', p_amount,
      'payment_method', p_payment_method,
      'payment_date', COALESCE(p_payment_date, public.lima_today())
    ),
    v_user_id
  );

  RETURN jsonb_build_object(
    'membership_id', v_membership_id,
    'payment_id', v_payment_id,
    'end_date', v_end_date,
    'is_renewal', v_is_renewal,
    'deduplicated', false
  );
END;
$$;

-- ------------------------------------------------------------------------------
-- 5. RPC Atómica: Cancelar membresía manualmente con bitácora
-- ------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.cancel_membership(
  p_organization_id UUID,
  p_membership_id UUID,
  p_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_membership public.memberships%ROWTYPE;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Sesión no autenticada';
  END IF;

  IF NOT public.has_org_role(p_organization_id, ARRAY['owner', 'admin', 'staff']) THEN
    RAISE EXCEPTION 'No tienes permisos para cancelar membresías en esta academia';
  END IF;

  SELECT * INTO v_membership
  FROM public.memberships
  WHERE id = p_membership_id
    AND organization_id = p_organization_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Membresía no encontrada en esta academia';
  END IF;

  IF v_membership.status = 'canceled' THEN
    RETURN jsonb_build_object(
      'membership_id', v_membership.id,
      'status', 'canceled',
      'already_canceled', true
    );
  END IF;

  UPDATE public.memberships
  SET status = 'canceled',
      canceled_at = now(),
      cancel_reason = p_reason
  WHERE id = v_membership.id;

  INSERT INTO public.membership_events (
    organization_id,
    membership_id,
    student_id,
    event_type,
    payload,
    actor_id
  ) VALUES (
    p_organization_id,
    v_membership.id,
    v_membership.student_id,
    'membership_canceled',
    jsonb_build_object('reason', p_reason),
    v_user_id
  );

  RETURN jsonb_build_object(
    'membership_id', v_membership.id,
    'status', 'canceled',
    'already_canceled', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_payment_and_membership(UUID, UUID, UUID, DATE, DATE, INTEGER, NUMERIC, TEXT, DATE, TEXT, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_payment_and_membership(UUID, UUID, UUID, DATE, DATE, INTEGER, NUMERIC, TEXT, DATE, TEXT, UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.cancel_membership(UUID, UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_membership(UUID, UUID, TEXT) TO authenticated;
