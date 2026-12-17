import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { OfflineBanner } from '@/components/layout/OfflineBanner';
import { Button } from '@/components/ui/Button';
import { SocialLinks } from '@/components/ui/SocialLinks';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAuth } from '@/contexts/AuthContext';
import { env } from '@/lib/env';
import {
  forgotPasswordSchema,
  loginSchema,
  type ForgotPasswordFormValues,
  type LoginFormValues,
} from '@/schemas/auth';

export function LoginPage() {
  const { accessStatus, signIn, requestPasswordReset } = useAuth();
  const location = useLocation();
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [serverError, setServerError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const forgotForm = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  if (accessStatus === 'authorized') {
    const redirectTo =
      (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/';
    return <Navigate to={redirectTo} replace />;
  }

  const handleLoginSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    const { error } = await signIn(values.email, values.password);
    if (error) {
      setServerError(error);
    }
  };

  const handleForgotSubmit = async (values: ForgotPasswordFormValues) => {
    setServerError(null);
    setResetSuccess(null);
    const { error } = await requestPasswordReset(values.email);
    if (error) {
      setServerError(error);
      return;
    }
    setResetSuccess(
      'Si el correo pertenece a un administrador registrado, recibirás un enlace para restablecer tu contraseña.',
    );
  };

  return (
    <div className="relative min-h-screen bg-bg text-text-primary flex items-center justify-center p-4 sm:p-6 lg:p-10 overflow-hidden">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle showLabels />
      </div>
      {/* Iluminación de esquina azul (arriba izq) y esquina roja (abajo der) como el logo oficial */}
      <div className="pointer-events-none fixed -top-36 -left-24 h-96 w-[520px] rounded-full bg-brand-blue/14 blur-3xl" />
      <div className="pointer-events-none fixed -bottom-36 -right-24 h-96 w-[520px] rounded-full bg-primary-red/14 blur-3xl" />

      <div className="relative w-full max-w-5xl grid lg:grid-cols-12 rounded-3xl overflow-hidden nm-card">
        {/* Panel editorial izquierdo (escritorio) */}
        <section className="hidden lg:flex lg:col-span-7 flex-col justify-between p-10 nm-hero-grid border-0 border-r border-border">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-blue/35 bg-brand-blue/12 px-3 py-1 text-xs font-semibold text-tone-info">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-brand-blue-soft" />
              Academia en Perú
            </span>
            <span className="text-xs font-medium text-text-secondary">
              Gestión administrativa
            </span>
          </div>

          <div className="my-10 space-y-6">
            <div className="flex items-center gap-5">
              <div className="rounded-full p-1 bg-gradient-to-b from-brand-blue via-slate-500/40 to-primary-red shadow-[0_0_40px_-10px_rgba(37,99,235,0.55)]">
                <img
                  src="/logo-nak-muay.jpg"
                  alt="Logo oficial de NAK MUAY Perú"
                  width={96}
                  height={96}
                  className="h-24 w-24 rounded-full object-cover bg-bg"
                />
              </div>
              <div>
                <h1
                  translate="no"
                  className="font-display text-5xl font-extrabold uppercase tracking-[0.06em] text-text-primary leading-none text-balance"
                >
                  NAK MUAY
                </h1>
                <p className="mt-2.5 text-sm text-text-secondary max-w-sm leading-relaxed">
                  Control de alumnos, membresías por disciplina, cobros y alertas de vencimiento desde un solo lugar.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              {[
                { name: 'MMA', dot: '#DC2626' },
                { name: 'Brazilian Jiu-Jitsu', dot: '#2563EB' },
                { name: 'Muay Thai', dot: '#F59E0B' },
              ].map((d) => (
                <span
                  key={d.name}
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-bg/60 px-3.5 py-2 text-xs font-semibold text-text-primary"
                >
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: d.dot }}
                  />
                  {d.name}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-6 border-t border-border">
            <SocialLinks />
            <span className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
              <ShieldCheck className="h-4 w-4 text-brand-blue-soft" aria-hidden="true" />
              Acceso privado autorizado
            </span>
          </div>
        </section>

        {/* Panel derecho de acceso */}
        <section className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-center bg-surface">
          <div className="h-[2px] w-16 nm-ring-accent rounded-full mb-5 hidden lg:block" />

          {/* Cabecera compacta móvil */}
          <div className="lg:hidden flex flex-col items-center text-center mb-7">
            <div className="mb-3 rounded-full p-1 bg-gradient-to-b from-brand-blue to-primary-red">
              <img
                src="/logo-nak-muay.jpg"
                alt="Logo oficial de NAK MUAY Perú"
                width={80}
                height={80}
                className="h-20 w-20 rounded-full object-cover bg-bg"
              />
            </div>
            <h1
              translate="no"
              className="font-display text-3xl font-extrabold tracking-[0.06em] uppercase text-text-primary"
            >
              NAK MUAY
            </h1>
            <p className="mt-1 text-xs text-text-secondary">
              MMA, Brazilian Jiu-Jitsu y Muay Thai
            </p>
          </div>

          <div className="mb-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-text-primary text-balance">
              {mode === 'login' ? 'Iniciar Sesión' : 'Restablecer Contraseña'}
            </h2>
            <p className="mt-1 text-xs text-text-secondary">
              {mode === 'login'
                ? 'Ingresa con tu cuenta de administrador.'
                : 'Te enviaremos un enlace a tu correo autorizado.'}
            </p>
          </div>

          {!env.isSupabaseConfigured && (
            <div className="mb-5 rounded-xl border border-warning/30 bg-warning/10 p-3.5 text-xs text-tone-warning">
              Modo sin conexión a Supabase: configura{' '}
              <code className="text-text-primary">.env.local</code> con{' '}
              <code className="text-text-primary">VITE_SUPABASE_URL</code> y{' '}
              <code className="text-text-primary">VITE_SUPABASE_ANON_KEY</code>.
            </div>
          )}

          <OfflineBanner className="mb-5" />

          {serverError && (
            <div
              role="alert"
              aria-live="polite"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-danger/35 bg-danger/10 p-3.5 text-sm text-tone-danger"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          )}

          {resetSuccess && (
            <div
              aria-live="polite"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-success/35 bg-success/10 p-3.5 text-sm text-tone-success"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{resetSuccess}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={loginForm.handleSubmit(handleLoginSubmit)} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-semibold text-text-secondary mb-1.5"
                >
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary"
                  />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    spellCheck={false}
                    placeholder="profesor@nakmuay.pe…"
                    {...loginForm.register('email')}
                    className="w-full rounded-xl border border-border bg-surface-secondary pl-10 pr-4 py-3 text-sm text-text-primary placeholder:text-text-secondary/50 focus:border-brand-blue-soft focus:outline-none transition-colors"
                  />
                </div>
                {loginForm.formState.errors.email && (
                  <p className="mt-1 text-xs text-tone-danger">
                    {loginForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold text-text-secondary mb-1.5"
                >
                  Contraseña
                </label>
                <div className="relative">
                  <Lock
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary"
                  />
                  <input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    {...loginForm.register('password')}
                    className="w-full rounded-xl border border-border bg-surface-secondary pl-10 pr-4 py-3 text-sm text-text-primary placeholder:text-text-secondary/50 focus:border-brand-blue-soft focus:outline-none transition-colors"
                  />
                </div>
                {loginForm.formState.errors.password && (
                  <p className="mt-1 text-xs text-tone-danger">
                    {loginForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setServerError(null);
                    setResetSuccess(null);
                    setMode('forgot');
                  }}
                  className="text-xs font-medium text-brand-blue-soft hover:text-text-primary transition-colors cursor-pointer"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={loginForm.formState.isSubmitting || !env.isSupabaseConfigured}
                className="w-full"
              >
                {loginForm.formState.isSubmitting ? 'Ingresando…' : 'Ingresar a la Academia'}
              </Button>
            </form>
          ) : (
            <form onSubmit={forgotForm.handleSubmit(handleForgotSubmit)} className="space-y-4">
              <div className="rounded-xl border border-border bg-surface-secondary/70 p-3.5 text-xs text-text-secondary flex items-start gap-2.5">
                <KeyRound className="h-4 w-4 text-brand-blue-soft shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Ingresa el correo del administrador autorizado para recibir un enlace de recuperación.
                </span>
              </div>

              <div>
                <label
                  htmlFor="reset-email"
                  className="block text-xs font-semibold text-text-secondary mb-1.5"
                >
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary"
                  />
                  <input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    spellCheck={false}
                    placeholder="profesor@nakmuay.pe…"
                    {...forgotForm.register('email')}
                    className="w-full rounded-xl border border-border bg-surface-secondary pl-10 pr-4 py-3 text-sm text-text-primary placeholder:text-text-secondary/50 focus:border-brand-blue-soft focus:outline-none transition-colors"
                  />
                </div>
                {forgotForm.formState.errors.email && (
                  <p className="mt-1 text-xs text-tone-danger">
                    {forgotForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={forgotForm.formState.isSubmitting || !env.isSupabaseConfigured}
                className="w-full"
              >
                {forgotForm.formState.isSubmitting
                  ? 'Enviando enlace…'
                  : 'Enviar enlace de recuperación'}
              </Button>

              <Button
                variant="secondary"
                className="w-full"
                onClick={() => {
                  setServerError(null);
                  setResetSuccess(null);
                  setMode('login');
                }}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Volver al inicio de sesión
              </Button>
            </form>
          )}

          <div className="lg:hidden mt-7 pt-5 border-t border-border flex flex-col items-center gap-3">
            <SocialLinks />
            <p className="text-center text-xs text-text-secondary">
              Acceso exclusivo para administradores de NAK MUAY.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
