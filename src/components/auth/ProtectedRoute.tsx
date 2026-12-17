import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { LogOut, ShieldAlert, Wrench } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function ProtectedRoute() {
  const { accessStatus, user, authError, signOut } = useAuth();
  const location = useLocation();

  if (accessStatus === 'unconfigured') {
    return (
      <div className="min-h-screen bg-bg text-text-primary flex items-center justify-center p-6">
        <div className="w-full max-w-xl rounded-2xl border border-border bg-surface p-8 shadow-2xl">
          <div className="flex items-center gap-4 mb-6">
            <img
              src="/logo-nak-muay.jpg"
              alt="Logo NAK MUAY"
              className="h-14 w-14 rounded-full object-cover border border-border"
            />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-red">
                Configuración pendiente
              </p>
              <h1 className="font-display text-3xl font-bold tracking-wide">
                NAK MUAY — Conectar Supabase
              </h1>
            </div>
          </div>

          <div className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-text-primary mb-6 flex gap-3">
            <Wrench className="h-5 w-5 text-warning shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold mb-1">Faltan variables de entorno de Supabase</p>
              <p className="text-text-secondary">
                No se detectaron <code className="text-text-primary">VITE_SUPABASE_URL</code> y{' '}
                <code className="text-text-primary">VITE_SUPABASE_ANON_KEY</code> válidas. La
                aplicación no usa datos simulados en producción.
              </p>
            </div>
          </div>

          <ol className="space-y-3 text-sm text-text-secondary list-decimal list-inside">
            <li>
              Crea un proyecto gratuito en Supabase y ejecuta las migraciones en{' '}
              <code className="text-text-primary">supabase/migrations/</code> y{' '}
              <code className="text-text-primary">supabase/seed.sql</code>.
            </li>
            <li>
              Copia <code className="text-text-primary">.env.example</code> a{' '}
              <code className="text-text-primary">.env.local</code> y coloca tu URL y clave{' '}
              <code className="text-text-primary">anon</code>.
            </li>
            <li>
              Consulta <code className="text-text-primary">docs/DATABASE.md</code> para crear tu usuario
              administrador y asignarlo como <code className="text-text-primary">owner</code>.
            </li>
            <li>Reinicia el servidor de desarrollo de Vite.</li>
          </ol>
        </div>
      </div>
    );
  }

  if (accessStatus === 'loading') {
    return (
      <div className="min-h-screen bg-bg text-text-primary flex flex-col items-center justify-center gap-4">
        <div className="h-10 w-10 rounded-full border-2 border-border border-t-primary-red animate-spin" />
        <p className="text-sm text-text-secondary tracking-wide">
          Verificando sesión en NAK MUAY...
        </p>
      </div>
    );
  }

  if (accessStatus === 'unauthenticated') {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (accessStatus === 'unauthorized_member') {
    return (
      <div className="min-h-screen bg-bg text-text-primary flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center shadow-2xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-danger/15 border border-danger/30">
            <ShieldAlert className="h-7 w-7 text-danger" />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-wide mb-2">
            Acceso Restringido
          </h1>
          <p className="text-sm text-text-secondary mb-4">
            La cuenta <span className="text-text-primary font-medium">{user?.email}</span> inició sesión,
            pero no está autorizada como miembro activo de ninguna academia en{' '}
            <code className="text-text-primary">organization_members</code>.
          </p>
          {authError && (
            <p className="mb-4 rounded-lg border border-danger/30 bg-danger/10 p-3 text-xs text-danger">
              {authError}
            </p>
          )}
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-red px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-red-hover transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Cerrar sesión
          </button>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
