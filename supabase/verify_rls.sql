-- ==============================================================================
-- NAK MUAY — Auditoría de Seguridad RLS y Aislamiento Multi-Tenant
-- Ejecutar en Supabase SQL Editor (solo lectura) para verificar la BD en producción.
-- ==============================================================================

-- 1. Confirmar que las 9 tablas tienen Row Level Security habilitado (rowsecurity = true)
SELECT
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'organizations',
    'profiles',
    'organization_members',
    'organization_counters',
    'disciplines',
    'students',
    'memberships',
    'payments',
    'membership_events'
  )
ORDER BY tablename;

-- 2. Confirmar que existen políticas RLS activas en las tablas protegidas
SELECT
  tablename,
  policyname,
  cmd,
  roles
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- 3. Confirmar que el rol `anon` NO tiene privilegios de tabla en el esquema public
SELECT
  table_name,
  privilege_type
FROM information_schema.role_table_grants
WHERE grantee = 'anon'
  AND table_schema = 'public';
-- Resultado esperado: 0 filas.

-- 4. Confirmar que la vista `memberships_with_status` usa security_invoker = true
SELECT
  c.relname AS view_name,
  c.reloptions
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname = 'memberships_with_status';
-- Resultado esperado: {security_invoker=true}

-- ==============================================================================
-- PRUEBA MANUAL DE AISLAMIENTO MULTI-TENANT (Sección 21 - Prueba #17):
-- Para comprobar que un usuario de la Academia A no puede ver ni modificar datos
-- de la Academia B, puedes crear temporalmente una 2da organización y un 2do
-- usuario en Authentication -> Users, simular su JWT en SQL Editor:
--
--   SET LOCAL ROLE authenticated;
--   SET LOCAL request.jwt.claims TO '{"sub":"<UUID_USUARIO_ORG_B>","role":"authenticated"}';
--   SELECT count(*) FROM public.students WHERE organization_id = '11111111-1111-4111-8111-111111111111';
--   -- Debe retornar 0 filas.
--   RESET ROLE;
-- ==============================================================================
