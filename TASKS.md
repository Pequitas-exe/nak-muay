# TASKS.md — Plan de Ejecución NAK MUAY

## FASE 1 — Fundación (COMPLETADA)
- [x] Analizar entorno, dependencias estables y compatibilidad (React 19.3, Vite 8.4, TypeScript 7.0, Tailwind CSS v4.3, Supabase JS 2.120, Zod 4.6, Vitest 5.1)
- [x] Inicializar repositorio Git y `.gitignore`
- [x] Copiar logo oficial de NAK MUAY a `public/logo-nak-muay.jpg`
- [x] Crear `.env.example` sin credenciales inventadas
- [x] Configurar Vite, TypeScript estricto (`tsc -b`), Tailwind v4 con paleta NAK MUAY y fuentes
- [x] Crear estructura modular de carpetas (`src/`, `supabase/`, `docs/`, `public/`)
- [x] Diseñar migración `supabase/migrations/0001_initial_schema.sql` (tablas multi-tenant con `organization_id`, FKs compuestas, secuencia atómica `NM-XXXX`, cálculos de fecha en `America/Lima`, vista `memberships_with_status`)
- [x] Diseñar migración `supabase/migrations/0002_rls_and_rpc.sql` (RLS estricto por tenant, revocación de `anon`, RPCs atómicas `record_payment_and_membership` y `cancel_membership`)
- [x] Crear `supabase/seed.sql` (organización NAK MUAY + disciplinas MMA, Brazilian Jiu-Jitsu, Muay Thai + instrucciones de alta de administrador)
- [x] Implementar tipos (`src/types/`), cliente Supabase (`src/lib/`), utilidades puras (`date.ts`, `membershipStatus.ts`, `phone.ts`) y esquemas Zod (`src/schemas/`)
- [x] Implementar base de autenticación (`AuthContext`, `ProtectedRoute`, `LoginPage`, `ResetPasswordPage`) sin registro público
- [x] Crear y ejecutar pruebas unitarias (`date.test.ts`, `membershipStatus.test.ts`, `phone.test.ts`)
- [x] Verificar `typecheck`, `test` y `build` en verde
- [x] Documentar `ARCHITECTURE.md`, `DATABASE.md`, `SECURITY.md` y `README.md`

## FASE 2 — Interfaz (COMPLETADA)
- [x] Agregar campos de redes sociales (`instagram_url`, `facebook_url`) en migración `0003_organization_socials.sql` y `seed.sql`
- [x] Layout principal responsive: sidebar en escritorio y barra de navegación inferior en móvil con soporte `safe-area` y cajón secundario
- [x] Cabecera (`TopBar`) con perfil del administrador, cierre de sesión, buscador global (`Ctrl+K`) y panel de notificaciones internas
- [x] Sistema de componentes UI reutilizables (`Card`, `Button`, `Badge`, `MembershipStatusBadge`, `StatCard`, `EmptyState`, `ErrorAlert`, `LoadingSpinner`, `SocialLinks`)
- [x] Dashboard conectado a estadísticas reales desde Supabase (KPIs, gráficos SVG/CSS de ingresos mensuales, evolución de matrículas, alumnos por disciplina, alertas y actividad reciente)
- [x] Pruebas unitarias de `dashboardMetrics` y `currency` (`dashboardMetrics.test.ts`)

## FASE 3 — Alumnos (COMPLETADA)
- [x] Servicio (`studentsService.ts`) y hooks (`useStudents.ts`, `useStudentDetail.ts`) conectados a Supabase
- [x] Listado responsive: tabla profesional en escritorio (`StudentsTable`) y tarjetas táctiles en móvil (`StudentsCardList`)
- [x] Búsqueda por nombre, apellido, código (`NM-XXXX`) o teléfono; filtros por disciplina y estado
- [x] Selector de código de país (por defecto `+51`, editable para extranjeros con soporte internacional)
- [x] Ficha individual del alumno (`StudentDetailPage`) con historial de disciplinas, membresías, pagos y bitácora de eventos
- [x] Archivado y reactivación de alumnos conservando historial completo (`student_archived` / `student_restored`)
- [x] Pruebas unitarias de filtros y resumen por disciplina (`studentFilters.test.ts`)

## FASE 4 — Membresías (COMPLETADA)
- [x] Esquema Zod y utilidades puras de membresías (`membershipHelpers.ts` con detección de cruces, sugerencia de renovación y filtros)
- [x] Servicio (`membershipsService.ts`) y hook (`useMemberships.ts`) conectados a Supabase y RPCs atómicas
- [x] Registro y edición de membresías independientes por disciplina con fecha de inicio manual (pasada, actual o futura) y duración flexible en meses enteros
- [x] Previsualización en vivo del vencimiento, estado dinámico y advertencia no bloqueante por cruce de fechas
- [x] Opción integrada de pago inmediato en transacción atómica (`record_payment_and_membership`) y cancelación manual (`cancel_membership`)
- [x] Módulo `/membresias` responsive (tabla escritorio + tarjetas móvil) e integración directa en `StudentDetailPage`
- [x] Pruebas unitarias en `membershipHelpers.test.ts`

## FASE 5 — Pagos (COMPLETADA)
- [x] Esquema Zod, utilidades de pagos (`paymentHelpers.ts`), reportes (`reportMetrics.ts`) y exportación CSV compatible con Excel (`csvExport.ts` con BOM UTF-8)
- [x] Servicios (`paymentsService.ts`, `reportsService.ts`) y hooks (`usePayments.ts`, `useReportsData.ts`) conectados a Supabase
- [x] Formulario dedicado de registro de pagos y renovaciones (`PaymentFormModal`) con `record_payment_and_membership` atómica, `idempotency_key` y soporte para Efectivo, Yape, Plin, Transferencia y Otro
- [x] Módulo `/pagos` responsive con filtros por fecha, disciplina, método y exportación CSV; integrado también en `StudentDetailPage`
- [x] Módulo `/reportes` con alumnos registrados/activos, alumnos por disciplina, renovaciones, vencidas, ingresos mensuales y respaldos CSV de Alumnos, Membresías y Pagos
- [x] Pruebas unitarias en `paymentsAndReports.test.ts`

## FASE 6 — WhatsApp, Alertas y Configuración (COMPLETADA)
- [x] Utilidad pura `expirationAlerts.ts` con clasificación en 4 pestañas (*Próximos a vencer*, *Vencen hoy*, *Vencidos*, *Próximos a comenzar*), último pago y enlaces `wa.me`
- [x] Servicio (`expirationsService.ts`) y hook (`useExpirations.ts`) actualizados según fecha de `America/Lima`
- [x] Módulo `/vencimientos` responsive (`AlertsTable`, `AlertsCardList`, `WhatsAppPreviewModal`, renovación directa en 1 clic) con envío manual vía `wa.me`
- [x] Esquemas Zod (`settings.ts`) y servicio (`settingsService.ts`) para configuración
- [x] Módulo `/configuracion` completo (datos de la academia, redes sociales, gestión de disciplinas, plantillas editables de WhatsApp con vista previa y perfil administrador)
- [x] Pruebas unitarias en `expirationAlerts.test.ts`

## FASE 7 — PWA y Experiencia Móvil (COMPLETADA)
- [x] Íconos oficiales generados desde `public/logo-nak-muay.jpg` en `public/icons/` (`favicon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`)
- [x] `public/manifest.webmanifest` y metatags iOS Safari / Android Chrome en `index.html`
- [x] Service Worker seguro (`public/sw.js`) que cachea solo assets estáticos (jamás respuestas de Supabase ni datos de alumnos)
- [x] Aviso claro de pérdida de conexión (`OfflineBanner` + `useOnlineStatus`) sin simular guardado offline
- [x] Banner e instrucciones de instalación PWA para Android/Desktop e iPhone Safari (`PwaInstallBanner` + `usePwaInstall`)
- [x] Code-splitting por rutas (`React.lazy` + `Suspense`) y pruebas unitarias en `pwa.test.ts`

## FASE 8 — QA y Publicación (COMPLETADA — Lista para despliegue externo)
- [x] Configuración de Cloudflare Pages (`public/_redirects` para SPA y `public/_headers` de seguridad)
- [x] Suite integral de QA automatizado (`src/utils/__tests__/qaMandatoryFlows.test.ts`) cubriendo flujos obligatorios de negocio
- [x] Script de auditoría SQL (`supabase/verify_rls.sql`) para verificar RLS, `security_invoker` y aislamiento multi-tenant
- [x] Auditoría estática de seguridad (cero `service_role` en frontend, cero `localStorage` como BD, `.env.local` ignorado por Git)
- [x] Documentación completa: `docs/DEPLOYMENT.md`, `docs/BACKUPS.md`, `docs/DATABASE.md` y `README.md`
- [x] Verificación final `typecheck`, `test` y `build` en verde

## MEJORAS DE DISEÑO Y ESTABILIDAD (COMPLETADA)
- [x] Rediseño visual "Ring de Combate" (`design-system/nak-muay/MASTER.md`, paleta azul cobalto + rojo carmesí + pizarra medianoche)
- [x] Selector **Día (claro) / Noche (oscuro)** (`ThemeToggle`, `ThemeContext`, `src/utils/theme.ts`, contraste WCAG AA en ambos modos y pruebas `theme.test.ts`)
- [x] Blindaje de estabilidad (`ErrorBoundary`, `generateUuid()` compatible con LAN HTTP, `<Suspense>` dentro de `AppLayout`, pruebas `uuidAndModals.test.ts`)
- [x] Simplificación post-despliegue: Modo Día por defecto, Dashboard limpio (Ingresos Mensuales, Alumnos por Disciplina y Alertas), unificación de cobro dentro de **Membresías** (ocultando `/pagos` del menú), eliminación de fecha redundante en formulario y generación de **Boleta electrónica PDF** descargable y compartible por WhatsApp (`receipt.ts`, `receiptPdf.ts`, `ReceiptModal.tsx`)
- [x] Migración `0004_documents_receipts_and_emergency.sql`: DNI/CE/Pasaporte único en Alumnos, contacto de emergencia opcional, dirección de sede (`Av. Nicolás Ayllón 232, Chaclacayo 15472`) y RUC en Configuración/comprobante PDF, correlativo automático en pagos + N° de operación, y recordatorio de cumpleaños con saludo por WhatsApp en Dashboard (`birthdays.ts`, `birthdays.test.ts`)
- [x] Migración `0005_receipt_series_nv01.sql`: cambio de denominación a **Nota de Venta** con serie formal `NV01-000001`, formato PDF tipo comprobante electrónico peruano manteniendo el logo oficial y monto en letras (`formatAmountInWordsPE`)
- [x] Commit limpio en rama `main` listo para actualizar Cloudflare Pages vía GitHub

### Pendientes externos (en cuentas del usuario cuando desee publicar):
- [ ] Subir el repositorio a GitHub y conectar **Cloudflare Pages Free** siguiendo `docs/DEPLOYMENT.md`
- [ ] Ejecutar prueba de aislamiento multi-tenant (`supabase/verify_rls.sql`) si se agregan otras academias
- [ ] Instalar la PWA en iPhone Safari y Android Chrome sobre la URL HTTPS de Cloudflare Pages
