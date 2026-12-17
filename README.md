# NAK MUAY — Sistema de Gestión de Academia de Artes Marciales

Aplicación web progresiva (PWA) para la administración profesional de academias de artes marciales (**MMA**, **Brazilian Jiu-Jitsu**, **Muay Thai**), construida 100% con tecnologías gratuitas y preparada desde el día 1 para operar como SaaS multi-tenant (`organization_id` + PostgreSQL RLS).

## Módulos Implementados

1. **Autenticación segura (`/login`, `/restablecer-contrasena`):** inicio de sesión por correo/contraseña en Supabase Auth, sin registro público y con verificación de membresía activa en `organization_members`.
2. **Dashboard (`/`):** KPIs reales desde Supabase, gráficos de ingresos mensuales, evolución de matrículas, alumnos por disciplina, alertas y actividad reciente.
3. **Alumnos (`/alumnos`, `/alumnos/:id`):** CRUD sin fotos, código automático `NM-XXXX`, teléfonos normalizados (`+51` por defecto con soporte para códigos extranjeros), búsqueda, filtros por disciplina/estado, ficha individual y archivado sin pérdida de historial.
4. **Membresías (`/membresias`):** matrículas independientes por disciplina con fecha de inicio manual (pasada, actual o futura), duración flexible en meses, cálculo exacto de vencimiento en `America/Lima` (incluyendo fines de mes y años bisiestos), estados dinámicos y cancelación con bitácora.
5. **Pagos (`/pagos`):** cobros y renovaciones atómicas (`record_payment_and_membership`) con prevención de duplicados (`idempotency_key`), métodos peruanos (`Efectivo`, `Yape`, `Plin`, `Transferencia`, `Otro`) e historial inmutable.
6. **Vencimientos y WhatsApp (`/vencimientos`):** pestañas (*Próximos a vencer*, *Vencen hoy*, *Vencidos*, *Próximos a comenzar*), filtros, último pago y enlaces oficiales `wa.me` para envío manual por el profesor.
7. **Reportes y Respaldos CSV (`/reportes`):** reportes filtrables por rango de fechas/disciplina y exportación CSV compatible con Excel (BOM UTF-8).
8. **Configuración (`/configuracion`):** datos de la academia, redes sociales, gestión de disciplinas, plantillas editables de WhatsApp y perfil del administrador.
9. **PWA Móvil:** `manifest.webmanifest`, íconos generados desde el logo oficial, Service Worker solo para assets estáticos y aviso claro sin conexión (`OfflineBanner`).

## Comandos Disponibles

```bash
npm install        # Instalar dependencias (en PowerShell usar npm.cmd install)
npm run dev        # Servidor local de desarrollo (http://localhost:5173)
npm run typecheck  # Verificación estricta de TypeScript
npm run test       # Suite de pruebas unitarias (Vitest)
npm run build      # Compilación de producción en dist/
```

## Documentación

- [Arquitectura](./docs/ARCHITECTURE.md)
- [Base de Datos y Supabase](./docs/DATABASE.md)
- [Seguridad](./docs/SECURITY.md)
- [Despliegue en Cloudflare Pages](./docs/DEPLOYMENT.md)
- [Respaldos Manuales de PostgreSQL](./docs/BACKUPS.md)
- [Seguimiento por Fases](./TASKS.md)
