-- ==============================================================================
-- NAK MUAY — Seed inicial (Producción limpia, sin alumnos ficticios)
-- Ejecutar después de 0001_initial_schema.sql y 0002_rls_and_rpc.sql
-- ==============================================================================

INSERT INTO public.organizations (
  id,
  name,
  slug,
  logo_url,
  address,
  ruc,
  instagram_url,
  facebook_url,
  currency,
  currency_symbol,
  timezone,
  default_country_code
) VALUES (
  '11111111-1111-4111-8111-111111111111',
  'NAK MUAY',
  'nak-muay',
  '/logo-nak-muay.jpg',
  'Av. Nicolás Ayllón 232, Chaclacayo 15472',
  '20000000001',
  'https://www.instagram.com/nakmuayperuu/',
  'https://www.facebook.com/NAKMUAYPERU.EH/',
  'PEN',
  'S/',
  'America/Lima',
  '+51'
)
ON CONFLICT (slug) DO UPDATE
SET
  address = COALESCE(public.organizations.address, EXCLUDED.address),
  ruc = COALESCE(public.organizations.ruc, EXCLUDED.ruc),
  instagram_url = COALESCE(public.organizations.instagram_url, EXCLUDED.instagram_url),
  facebook_url = COALESCE(public.organizations.facebook_url, EXCLUDED.facebook_url);

INSERT INTO public.disciplines (organization_id, name, slug, description, color_hex, sort_order)
SELECT
  o.id,
  d.name,
  d.slug,
  d.description,
  d.color_hex,
  d.sort_order
FROM public.organizations o
CROSS JOIN (
  VALUES
    ('MMA', 'mma', 'Artes Marciales Mixtas', '#E53935', 1),
    ('Brazilian Jiu-Jitsu', 'bjj', 'Lucha de sumisión y suelo (BJJ)', '#3B82F6', 2),
    ('Muay Thai', 'muay-thai', 'El arte de las ocho extremidades', '#F59E0B', 3)
) AS d(name, slug, description, color_hex, sort_order)
WHERE o.slug = 'nak-muay'
ON CONFLICT (organization_id, slug) DO NOTHING;

-- ==============================================================================
-- PASO MANUAL OBLIGATORIO PARA DAR ACCESO AL ADMINISTRADOR / PROFESOR:
-- 1. Crea el usuario en Supabase Dashboard -> Authentication -> Users -> Add user.
-- 2. Desactiva "Allow new users to sign up" en Authentication -> Providers / Settings.
-- 3. Ejecuta el siguiente bloque reemplazando 'profesor@nakmuay.pe' por el correo real:
--
-- INSERT INTO public.organization_members (organization_id, user_id, role, is_active)
-- SELECT
--   o.id,
--   u.id,
--   'owner',
--   true
-- FROM public.organizations o
-- JOIN auth.users u ON lower(u.email) = lower('profesor@nakmuay.pe')
-- WHERE o.slug = 'nak-muay'
-- ON CONFLICT (organization_id, user_id) DO UPDATE
--   SET role = 'owner', is_active = true;
--
-- UPDATE public.profiles p
-- SET default_organization_id = o.id
-- FROM public.organizations o, auth.users u
-- WHERE o.slug = 'nak-muay'
--   AND u.id = p.id
--   AND lower(u.email) = lower('profesor@nakmuay.pe');
-- ==============================================================================
