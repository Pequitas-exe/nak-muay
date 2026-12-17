# Respaldos Manuales de Base de Datos — NAK MUAY

> **Importante:** El plan **Supabase Free** no incluye respaldos automáticos diarios descargables ni Point-in-Time Recovery (PITR). Es responsabilidad de la academia realizar respaldos periódicos manuales.

---

## 1. Respaldo Semanal Rápido desde la App (Excel / CSV)

Cada semana (por ejemplo, todos los domingos al cierre):
1. Entra al módulo **Reportes** (`/reportes`) de NAK MUAY.
2. En la tarjeta **Exportación CSV / Respaldo Excel**, descarga:
   - **Respaldo Alumnos** (`nak-muay-respaldo-alumnos-YYYY-MM-DD.csv`)
   - **Respaldo Membresías** (`nak-muay-respaldo-membresias-YYYY-MM-DD.csv`)
   - **Historial de pagos** con rango *Histórico completo* (`nak-muay-reporte-pagos-YYYY-MM-DD.csv`)
3. Guarda estos 3 archivos en una carpeta segura en Google Drive / OneDrive / disco externo (nunca los subas al repositorio Git).

---

## 2. Respaldo Técnico Completo de PostgreSQL (`pg_dump`)

Una vez al mes (o antes de aplicar nuevas migraciones SQL), realiza un volcado completo de PostgreSQL:

### Requisitos
- Tener instalado PostgreSQL client tools (`pg_dump` / `psql`) o Docker (`postgres:16`).
- La cadena de conexión directa (**Direct connection** o **Session pooler**) obtenida en **Supabase -> Connect**.

### Comando de respaldo (esquema + datos de `public` y `auth`)
```bash
pg_dump "postgresql://postgres:<PASSWORD>@db.<PROJECT_REF>.supabase.co:5432/postgres" \
  --format=custom \
  --no-owner \
  --no-acl \
  --file="nak-muay-backup-$(date +%Y-%m-%d).dump"
```

### Alternativa en SQL plano legible
```bash
pg_dump "postgresql://postgres:<PASSWORD>@db.<PROJECT_REF>.supabase.co:5432/postgres" \
  --schema=public \
  --no-owner \
  --no-acl \
  --file="nak-muay-public-$(date +%Y-%m-%d).sql"
```

### Restauración en caso de emergencia
1. Crea un proyecto nuevo en Supabase y ejecuta las migraciones de `supabase/migrations/`.
2. Restaura los datos de `public`:
   ```bash
   pg_restore --data-only --no-owner --no-acl --schema=public \
     -d "postgresql://postgres:<PASSWORD>@db.<NEW_REF>.supabase.co:5432/postgres" \
     nak-muay-backup-YYYY-MM-DD.dump
   ```
3. Recrea las cuentas de usuario en Supabase Auth y re-vincula `organization_members` con `seed.sql`.
