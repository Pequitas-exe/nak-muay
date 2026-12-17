# Base de Datos y Configuración de Supabase Free — NAK MUAY

## 1. Tablas Principales (`0001_initial_schema.sql`)

| Tabla | Propósito | Notas de integridad |
| --- | --- | --- |
| `organizations` | Datos de la academia, moneda (`PEN`), zona horaria (`America/Lima`) y plantillas WhatsApp | Raíz multi-tenant |
| `profiles` | Perfil del usuario sincronizado con `auth.users` | Trigger `handle_new_user` NO asigna roles automáticamente |
| `organization_members` | Membresía de acceso y rol (`owner`, `admin`, `coach`, `staff`) | Único por `(organization_id, user_id)` |
| `organization_counters` | Correlativo atómico por academia para `NM-0001` | Sin acceso directo del cliente |
| `disciplines` | Disciplinas (`MMA`, `Brazilian Jiu-Jitsu`, `Muay Thai`) | Único por `(organization_id, slug)` |
| `students` | Alumnos sin fotos, con teléfono normalizado E.164 y estado `active`/`inactive` | Código autogenerado `NM-XXXX` |
| `memberships` | Matrícula + vigencia (`enrolled_at`, `start_date`, `duration_months`, `end_date`) | Trigger calcula `end_date` |
| `payments` | Pagos históricos inmutables vinculados a una membresía y disciplina | `idempotency_key` único por tenant |
| `membership_events` | Bitácora append-only de eventos críticos | Sin `UPDATE` ni `DELETE` |

Además, la vista `memberships_with_status` (`WITH (security_invoker = true)`) calcula `dynamic_status`, `days_remaining` y `days_overdue` usando `lima_today()`.

## 2. Cómo crear y conectar tu proyecto en Supabase Free

1. **Crear proyecto:**
   - Ingresa a [https://supabase.com](https://supabase.com) e inicia sesión (plan Free).
   - Crea un proyecto nuevo (por ejemplo `nak-muay-prod`), elige una contraseña fuerte para PostgreSQL y guárdala en un gestor de contraseñas.
   - Selecciona la región más cercana a Perú (por ejemplo `South America (São Paulo)`).

2. **Ejecutar migraciones y seed:**
   - En el panel de Supabase ve a **SQL Editor**.
   - Copia y ejecuta completo el contenido de `supabase/migrations/0001_initial_schema.sql`.
   - Luego copia y ejecuta completo `supabase/migrations/0002_rls_and_rpc.sql`.
   - Luego copia y ejecuta completo `supabase/migrations/0003_organization_socials.sql`.
   - Luego ejecuta `supabase/seed.sql` para registrar la academia **NAK MUAY** y las 3 disciplinas iniciales.
   - *(Opcional de auditoría)* Ejecuta `supabase/verify_rls.sql` para confirmar que todas las tablas tienen RLS activo y `anon` no tiene privilegios.

3. **Deshabilitar registros públicos y crear al profesor administrador:**
   - Ve a **Authentication -> Providers -> Email** (o **Authentication -> Sign In / Providers**) y desactiva **Allow new users to sign up** (o **Enable Signups**).
   - Ve a **Authentication -> Users -> Add user -> Create new user** y crea la cuenta del profesor con su correo y contraseña.
   - Regresa al **SQL Editor** y ejecuta el bloque comentado al final de `supabase/seed.sql` reemplazando `'profesor@nakmuay.pe'` por el correo real del profesor.

4. **Configurar variables de entorno locales:**
   - Ve a **Project Settings -> Data API / API Keys** en Supabase.
   - Copia el **Project URL** y la clave pública **`anon` / `publishable`**.
   - Crea `.env.local` en la raíz del proyecto a partir de `.env.example`:
     ```env
     VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
     VITE_SUPABASE_ANON_KEY=tu-clave-anon
     ```
   - **Nunca** copies ni uses la clave `service_role` en el frontend.
