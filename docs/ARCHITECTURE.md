# Arquitectura del Proyecto — NAK MUAY

## 1. Stack Tecnológico (100% Gratuito)

- **Frontend:** React 19 + Vite 8 + TypeScript 7 (modo estricto) + Tailwind CSS v4.
- **Formularios y validación:** React Hook Form + Zod + `@hookform/resolvers`.
- **Enrutamiento e iconografía:** React Router v7 + Lucide React.
- **Backend y Base de Datos:** Supabase Free (PostgreSQL, Auth, Row Level Security y RPCs transaccionales).
- **Pruebas unitarias:** Vitest.
- **Despliegue previsto:** Cloudflare Pages Free conectado a GitHub.

## 2. Arquitectura Multi-Tenant desde el Día 1

Aunque la primera versión opera exclusivamente para la academia **NAK MUAY**, toda la base de datos y la capa de cliente están diseñadas alrededor de `organization_id`:

- La entidad raíz es `organizations`.
- Los usuarios autenticados en `auth.users` solo acceden a una academia si poseen un registro activo en `organization_members` (`owner`, `admin`, `coach`, `staff`).
- Cada tabla de negocio (`disciplines`, `students`, `memberships`, `payments`, `membership_events`) incluye `organization_id` obligatorio, llaves foráneas compuestas `(organization_id, <fk_id>)` y triggers que impiden modificar `organization_id`.

## 3. Reglas de Dominio Implementadas en Fase 1

- **Matrículas unificadas en Membresías:** Cada registro de `memberships` almacena `enrolled_at` (fecha de inscripción/matrícula), `start_date` (seleccionada manualmente por el profesor) y `end_date` (calculada automáticamente).
- **Disciplinas independientes:** Cada membresía vincula exactamente a un alumno con una disciplina. Un alumno puede tener MMA activa, BJJ vencida y Muay Thai pendiente al mismo tiempo sin interferencia entre ellas.
- **Cálculo de fechas en `America/Lima`:** Tanto PostgreSQL (`calculate_membership_end_date`) como TypeScript (`calculateMembershipEndDate` en `src/utils/date.ts`) realizan aritmética de calendario pura ajustando fines de mes y años bisiestos (ej. `31/01/2027 + 1 mes = 28/02/2027`).
- **Estados dinámicos:** Calculados en tiempo real sobre `lima_today()` y con `end_date` como límite exclusivo (`pending`, `active`, `expiring_soon`, `expires_today`, `expired`, `canceled`).
- **Teléfonos normalizados:** Se guarda código de país (`+51` por defecto, editable para extranjeros), número local y formato internacional E.164 (`phone_e164`) para integrarse con enlaces oficiales `https://wa.me/...`.

## 4. Organización de Carpetas

```text
src/
  components/    # Componentes reutilizables por dominio y UI
  contexts/      # AuthContext (sesión y tenant activo)
  hooks/         # Hooks de consulta y mutación (desde Fase 2+)
  lib/           # Configuración de entorno y cliente Supabase
  pages/         # Páginas por módulo de navegación
  schemas/       # Esquemas Zod compartidos entre formularios
  services/      # Capa de acceso a Supabase (desde Fase 2+)
  types/         # Tipos de dominio y contrato Database de Supabase
  utils/         # Funciones puras testeadas (fechas, estados, teléfonos)
supabase/
  migrations/    # Migraciones SQL versionadas
  seed.sql       # Datos iniciales de producción (NAK MUAY + 3 disciplinas)
docs/            # Documentación técnica y operativa
```
