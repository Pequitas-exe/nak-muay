import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

export function OfflineBanner({ className = '' }: { className?: string }) {
  const { isOnline } = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="alert"
      className={`flex items-start gap-2.5 rounded-xl border border-danger/40 bg-danger/15 px-4 py-3 text-xs text-text-primary ${className}`}
    >
      <WifiOff className="h-4 w-4 text-danger shrink-0 mt-0.5" />
      <div>
        <p className="font-semibold text-danger">Sin conexión a internet</p>
        <p className="mt-0.5 text-text-secondary">
          No se pueden registrar pagos, alumnos ni cambios hasta recuperar la conexión.
          Ninguna operación se simulará offline.
        </p>
      </div>
    </div>
  );
}
