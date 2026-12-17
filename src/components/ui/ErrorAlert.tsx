import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export function ErrorAlert({
  title = 'Error al cargar datos',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-danger/30 bg-danger/10 p-4 text-sm">
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-danger shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-text-primary">{title}</p>
          <p className="text-xs text-danger/90 mt-0.5">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" />
          Reintentar
        </Button>
      )}
    </div>
  );
}
