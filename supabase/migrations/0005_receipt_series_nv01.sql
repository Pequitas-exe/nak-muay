-- ==============================================================================
-- NAK MUAY — Migración 0005: Cambio de serie de Boleta (B001) a Nota de Venta (NV01)
-- ==============================================================================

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

  RETURN 'NV01-' || lpad(v_next::TEXT, 6, '0');
END;
$$;

REVOKE ALL ON FUNCTION public.next_receipt_number(UUID) FROM PUBLIC, anon, authenticated;

UPDATE public.payments
SET receipt_number = 'NV01-' || substr(receipt_number, 6)
WHERE receipt_number LIKE 'B001-%';
