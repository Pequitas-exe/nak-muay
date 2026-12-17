# NAK MUAY — Design System (MASTER)

## 1. Identidad y Paleta Dual ("Ring de Combate": Noche / Día)
Inspirada directamente en el emblema oficial de **NAK MUAY PERÚ** (trazo azul cobalto en "NAK MUAY", trazo carmesí en "PERÚ", cuero negro y blanco tiza) y calibrada con `ui-ux-pro-max` para operar en **Modo Noche (oscuro)** y **Modo Día (blanco/claro)** manteniendo contraste WCAG AA en ambos temas.

| Token | Modo Noche (`html.dark`) | Modo Día (`html.light`) | Uso |
| --- | --- | --- | --- |
| `--color-bg` | `#080A0F` | `#F4F6FA` | Canvas principal |
| `--color-surface` | `#10141F` | `#FFFFFF` | Tarjetas, tablas, modales |
| `--color-surface-secondary` | `#181F2E` | `#EEF2F7` | Inputs, selects, chips, botones secundarios |
| `--color-sidebar` | `#0C101A` | `#FFFFFF` | Barra lateral y navegación inferior |
| `--color-table-head` | `#141A29` | `#F1F5F9` | Cabeceras de tabla |
| `--color-border` | `#242D42` | `#D5DEEC` | Bordes estructurales definidos |
| `--color-primary-red` | `#DC2626` | `#DC2626` | CTA principal, estado activo, esquina roja |
| `--color-primary-red-hover` | `#B91C1C` | `#B91C1C` | Hover de botón primario |
| `--color-brand-blue` | `#2563EB` | `#1D4ED8` | Acento secundario, gráficos, esquina azul |
| `--color-brand-blue-soft` | `#60A5FA` | `#1D4ED8` | Etiquetas e indicadores sobre superficie |
| `--color-text-primary` | `#F8FAFC` | `#0F172A` | Texto principal |
| `--color-text-secondary` | `#94A3B8` | `#475569` | Texto secundario y metadatos (contraste AA > 6.5:1) |
| `--color-success` | `#22C55E` | `#16A34A` | Estado activo, pagos confirmados |
| `--color-warning` | `#F59E0B` | `#D97706` | Por vencer (≤ 7 días) |
| `--color-danger` | `#EF4444` | `#DC2626` | Vencido, errores, cancelación |

## 2. Tipografía y Reglas de Interfaz
- **Display:** `Barlow Condensed` (títulos de sección, cifras KPI, marca).
- **UI / Cuerpo:** `Plus Jakarta Sans` (formularios, tablas, navegación).
- **Mono / Tabular:** `JetBrains Mono` + `tabular-nums` (códigos `NM-XXXX`, fechas, montos `S/`).
- **Selector Día / Noche:** Control segmentado (`ThemeToggle`) disponible en la barra superior (`TopBar`) y en `LoginPage` / `ResetPasswordPage`, con persistencia visual en `localStorage` (`nak_muay_theme`) y script anti-FOUC en `index.html`.
- **Reglas aplicadas (`frontend-design` + `web-design-guidelines`):**
  - Evitar ALL-CAPS eyebrows decorativos sobre cada título y cadenas `A · B · C`.
  - No usar `transition: all`; especificar `transition-colors` / `transition-transform`.
  - `touch-action: manipulation` en controles táctiles y `overscroll-behavior: contain` en modales/drawers.
  - Selects nativos con `background-color` y `color` vinculados a variables CSS de tema (`--nm-surface-secondary` y `--nm-text-primary`) para Windows.
  - Respetar `prefers-reduced-motion`.
