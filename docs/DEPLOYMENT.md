# Despliegue Gratuito en Cloudflare Pages + GitHub — NAK MUAY

Esta guía explica cómo publicar **NAK MUAY** en producción usando exclusivamente servicios gratuitos (**GitHub Free** + **Cloudflare Pages Free** + **Supabase Free**) con HTTPS activo para instalar la PWA en iPhone Safari y Android Chrome.

---

## 1. Subir el código a GitHub

1. Verifica que `.env.local` **no** aparece en el listado de cambios (`git status`).
2. Crea un repositorio privado o público en GitHub (por ejemplo `nak-muay-app`).
3. En la carpeta `E:\projectos\Nak_Muay`, ejecuta:
   ```bash
   git add .
   git commit -m "feat: NAK MUAY v1.0 completo"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/nak-muay-app.git
   git push -u origin main
   ```

---

## 2. Publicar en Cloudflare Pages Free

1. Ingresa a [https://dash.cloudflare.com](https://dash.cloudflare.com) (cuenta gratuita).
2. Ve a **Workers & Pages -> Create -> Pages -> Connect to Git**.
3. Selecciona tu repositorio `nak-muay-app`.
4. Configura el build:
   - **Production branch:** `main`
   - **Framework preset:** `Vite` (o `None`)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
5. En **Environment variables (Production y Preview)** agrega:
   - `NODE_VERSION` = `22`
   - `VITE_SUPABASE_URL` = `https://oxqulxribvuootfvdwgl.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = tu clave pública (`publishable` / `anon`).
   - *(Nunca agregues `service_role` aquí.)*
6. Haz clic en **Save and Deploy**.
7. Cloudflare publicará tu app en `https://nak-muay-app.pages.dev` (el nombre exacto aparecerá en el panel).

> Las rutas SPA (`/* /index.html 200`) y las cabeceras de seguridad ya están configuradas automáticamente en `public/_redirects` y `public/_headers`.

---

## 3. Configurar URLs de redirección en Supabase Auth

1. Entra a tu proyecto en **Supabase -> Authentication -> URL Configuration**.
2. En **Site URL**, coloca tu URL de producción: `https://tu-proyecto.pages.dev`.
3. En **Redirect URLs**, agrega:
   - `https://tu-proyecto.pages.dev/**`
   - `http://localhost:5173/**` (para seguir probando en local si deseas).
4. Guarda los cambios. Esto permite que los enlaces de recuperación de contraseña funcionen en producción.

---

## 4. Instalar la PWA en iPhone y Android

### iPhone (Safari)
1. Abre `https://tu-proyecto.pages.dev` en **Safari** (no en Chrome ni en navegador interno de WhatsApp/Instagram).
2. Inicia sesión como administrador.
3. Toca el botón **Compartir** (cuadrado con flecha hacia arriba) en la barra inferior.
4. Selecciona **Agregar a inicio** y confirma **Agregar**.
5. Abre **NAK MUAY** desde la pantalla de inicio en modo pantalla completa.

### Android (Chrome)
1. Abre `https://tu-proyecto.pages.dev` en **Google Chrome**.
2. Toca **Instalar app** en el banner superior de la aplicación (o en el menú `⋮ -> Instalar aplicación`).
