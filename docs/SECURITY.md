# Seguridad y Control de Acceso — NAK MUAY

## 1. Principios Aplicados

- **Sin `service_role` en el cliente:** El frontend solo utiliza `VITE_SUPABASE_ANON_KEY`. Todas las consultas pasan por PostgREST con el JWT del usuario autenticado.
- **Acceso restringido:** El trigger `handle_new_user()` crea el registro en `profiles`, pero no otorga acceso a ninguna organización. Si alguien logra crear un usuario en Auth sin estar registrado en `organization_members`, las consultas RLS retornan vacío y `ProtectedRoute` bloquea la entrada con la pantalla de acceso restringido.
- **Row Level Security (RLS) obligatorio:** Todas las tablas tienen RLS habilitado y todos los privilegios del rol `anon` están revocados en `0002_rls_and_rpc.sql`.
- **Aislamiento multi-tenant reforzado en BD:**
  - Las funciones `is_org_member(org_id)` y `has_org_role(org_id, roles)` validan `auth.uid()` con `SECURITY DEFINER` y `SET search_path = public`.
  - Llaves foráneas compuestas `(organization_id, id)` impiden vincular un pago o membresía de una academia con un alumno o disciplina de otra academia.
  - Triggers `prevent_organization_id_change()` impiden cambiar el `organization_id` de registros existentes.
- **Integridad financiera y auditoría:**
  - La RPC `record_payment_and_membership` crea membresía, pago y eventos de auditoría en una sola transacción atómica, verificando `idempotency_key` para evitar pagos duplicados por reintentos o doble clic.
  - `payments` no permite `DELETE` y `membership_events` es append-only.

## 2. Lista de Verificación antes de Producción

1. Confirmar que **Enable Signups** está desactivado en Supabase Auth.
2. Configurar las **Redirect URLs** permitidas en Supabase Auth (`http://localhost:5173/**` en desarrollo y el dominio de Cloudflare Pages en producción) para la recuperación de contraseña.
3. Verificar que `.env.local` nunca sea subido al repositorio Git (cubierto por `.gitignore`).
