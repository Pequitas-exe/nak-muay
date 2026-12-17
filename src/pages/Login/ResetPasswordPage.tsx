import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2, Lock } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAuth } from '@/contexts/AuthContext';
import { resetPasswordSchema, type ResetPasswordFormValues } from '@/schemas/auth';

export function ResetPasswordPage() {
  const { updatePassword } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setServerError(null);
    const { error } = await updatePassword(values.password);
    if (error) {
      setServerError(error);
      return;
    }
    setDone(true);
    setTimeout(() => navigate('/', { replace: true }), 1500);
  };

  return (
    <div className="relative min-h-screen bg-bg text-text-primary flex items-center justify-center p-6">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle showLabels />
      </div>
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <img
            src="/logo-nak-muay.jpg"
            alt="NAK MUAY"
            className="h-12 w-12 rounded-full object-cover border border-border"
          />
          <div>
            <h1 className="font-display text-2xl font-bold tracking-wide uppercase">
              Nueva contraseña
            </h1>
            <p className="text-xs text-text-secondary">
              Define una contraseña segura para tu cuenta
            </p>
          </div>
        </div>

        {serverError && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        {done ? (
          <div className="flex items-center gap-2.5 rounded-xl border border-success/30 bg-success/10 p-4 text-sm text-success">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>Contraseña actualizada correctamente. Redirigiendo...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
                Nueva contraseña
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary" />
                <input
                  type="password"
                  autoComplete="new-password"
                  {...register('password')}
                  className="w-full rounded-xl border border-border bg-surface-secondary pl-10 pr-4 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
                />
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-danger">{errors.password.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
                Confirmar contraseña
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary" />
                <input
                  type="password"
                  autoComplete="new-password"
                  {...register('confirmPassword')}
                  className="w-full rounded-xl border border-border bg-surface-secondary pl-10 pr-4 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
                />
              </div>
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-danger">{errors.confirmPassword.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-primary-red py-3 text-sm font-semibold text-white hover:bg-primary-red-hover disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isSubmitting ? 'Guardando...' : 'Guardar nueva contraseña'}
            </button>

            <div className="text-center">
              <Link to="/login" className="text-xs text-text-secondary hover:text-text-primary">
                Volver al login
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
