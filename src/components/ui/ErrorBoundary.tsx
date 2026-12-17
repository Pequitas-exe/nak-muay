import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertOctagon, Home, RefreshCw } from 'lucide-react';
import { Button } from './Button';

interface ErrorBoundaryProps {
  children: ReactNode;
  resetKey?: string;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    error: null,
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (
      this.state.error &&
      prevProps.resetKey !== undefined &&
      prevProps.resetKey !== this.props.resetKey
    ) {
      this.setState({ error: null });
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('NAK MUAY UI ErrorBoundary:', error, info.componentStack);
  }

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    return (
      <div className="min-h-[50vh] flex items-center justify-center p-4">
        <div className="w-full max-w-lg rounded-2xl border border-danger/40 bg-surface p-6 shadow-2xl space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger/15 text-danger">
              <AlertOctagon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold uppercase tracking-wide text-text-primary">
                Ocurrió un error al mostrar este módulo
              </h2>
              <p className="mt-1 text-xs text-text-secondary break-words">
                {this.state.error.message || 'Error inesperado en la interfaz'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <Button
              size="sm"
              onClick={() => this.setState({ error: null })}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reintentar
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                window.location.assign('/');
              }}
            >
              <Home className="h-3.5 w-3.5" />
              Ir al Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }
}
