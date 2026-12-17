-- ==============================================================================
-- NAK MUAY — Migración 0003: Redes sociales de la academia
-- ==============================================================================

ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS instagram_url TEXT,
  ADD COLUMN IF NOT EXISTS facebook_url TEXT;
