-- ==============================================================================
-- NAK MUAY — Migración 0004:
-- 1) Dirección y RUC de la academia (para Boleta PDF)
-- 2) DNI / CE / Pasaporte y Contacto de Emergencia en Alumnos
-- 3) Correlativo automático de Boletas (B001-000001...) y N° de operación en Pagos
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Dirección y RUC en organizations
-- ------------------------------------------------------------------------------
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS address TEXT,
  ADD COLUMN IF NOT EXISTS ruc TEXT;

UPDATE public.organizations
SET
  address = COALESCE(address, 'Av. Nicolás Ayllón 232, Chaclacayo 15472'),
  ruc = COALESCE(ruc, '20000000001')
WHERE slug = 'nak-muay';

-- ------------------------------------------------------------------------------
-- 2. Documento de identidad y contacto de emergencia en students
-- ------------------------------------------------------------------------------
ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS document_type TEXT,
  ADD COLUMN IF NOT EXISTS document_number TEXT,
  ADD COLUMN IF NOT EXISTS emergency_contact_name TEXT,
  ADD COLUMN IF NOT EXISTS emergency_contact_phone TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'students_document_type_check'
      AND conrelid = 'public.students'::regclass
  ) THEN
    ALTER TABLE public.students
      ADD CONSTRAINT students_document_type_check
      CHECK (document_type IS NULL OR document_type IN ('DNI', 'CE', 'PASAPORTE'));
  END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_students_org_document
  ON public.students (organization_id, document_type, upper(document_number))
  WHERE document_number IS NOT NULL AND btrim(document_number) <> '';

-- ------------------------------------------------------------------------------
-- 3. Correlativo B001-000001 y N° de operación en payments
-- ------------------------------------------------------------------------------
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS receipt_number TEXT,
  ADD COLUMN IF NOT EXISTS operation_number TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_org_receipt_number
  ON public.payments (organization_id, receipt_number)
  WHERE receipt_number IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.organization_receipt_counters (
  organization_id UUID PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  last_number INTEGER NOT NULL DEFAULT 0 CHECK (last_number >= 0)
);

ALTER TABLE public.organization_receipt_counters ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.organization_receipt_counters FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.next_receipt_number(p_organization_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_next INTEGER;
BEGIN
  INSERT INTO public.organization_receipt_counters (organization_id, last_number)
  VALUES (p_organization_id, 1)
  ON CONFLICT (organization_id) DO UPDATE
    SET last_number = public.organization_receipt_counters.last_number + 1
  RETURNING last_number INTO v_next;

  RETURN 'B001-' || lpad(v_next::TEXT, 6, '0');
END;
$$;

REVOKE ALL ON FUNCTION public.next_receipt_number(UUID) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.assign_payment_receipt_number()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.receipt_number IS NULL OR btrim(NEW.receipt_number) = '' THEN
    NEW.receipt_number := public.next_receipt_number(NEW.organization_id);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_payments_set_receipt_number ON public.payments;
CREATE TRIGGER trg_payments_set_receipt_number
  BEFORE INSERT ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.assign_payment_receipt_number();

-- Backfill de correlativo para pagos existentes sin receipt_number
DO $$
DECLARE
  rec RECORD;
BEGIN
  FOR rec IN
    SELECT id, organization_id
    FROM public.payments
    WHERE receipt_number IS NULL
    ORDER BY created_at ASC, id ASC
  LOOP
    UPDATE public.payments
    SET receipt_number = public.next_receipt_number(rec.organization_id)
    WHERE id = rec.id;
  END LOOP;
END;
$$;

-- ------------------------------------------------------------------------------
-- 4. Actualizar RPC Atómica record_payment_and_membership (incluye p_operation_number y receipt_number)
-- ------------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.record_payment_and_membership(
  UUID, UUID, UUID, DATE, DATE, INTEGER, NUMERIC, TEXT, DATE, TEXT, UUID
);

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
  p_idempotency_key UUID DEFAULT NULL,
  p_operation_number TEXT DEFAULT NULL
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
  v_receipt_number TEXT;
  v_clean_operation TEXT;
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
        'receipt_number', v_existing_payment.receipt_number,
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

  SELECT EXISTS (
    SELECT 1 FROM public.memberships
    WHERE organization_id = p_organization_id
      AND student_id = p_student_id
      AND discipline_id = p_discipline_id
  ) INTO v_is_renewal;

  v_clean_operation := NULLIF(btrim(p_operation_number), '');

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
    operation_number,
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
    v_clean_operation,
    p_notes,
    p_idempotency_key,
    v_user_id
  )
  RETURNING id, receipt_number INTO v_payment_id, v_receipt_number;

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
      'payment_date', COALESCE(p_payment_date, public.lima_today()),
      'receipt_number', v_receipt_number,
      'operation_number', v_clean_operation
    ),
    v_user_id
  );

  RETURN jsonb_build_object(
    'membership_id', v_membership_id,
    'payment_id', v_payment_id,
    'receipt_number', v_receipt_number,
    'end_date', v_end_date,
    'is_renewal', v_is_renewal,
    'deduplicated', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_payment_and_membership(UUID, UUID, UUID, DATE, DATE, INTEGER, NUMERIC, TEXT, DATE, TEXT, UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_payment_and_membership(UUID, UUID, UUID, DATE, DATE, INTEGER, NUMERIC, TEXT, DATE, TEXT, UUID, TEXT) TO authenticated;
