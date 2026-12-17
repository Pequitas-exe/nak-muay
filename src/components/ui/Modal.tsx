import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  maxWidthClass?: string;
  children: ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  maxWidthClass = 'max-w-xl',
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className="fixed inset-0 bg-backdrop backdrop-blur-md"
        onClick={onClose}
      />

      <div
        className={`relative z-10 w-full ${maxWidthClass} max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-2xl nm-card overflow-hidden`}
      >
        <div className="h-[2px] w-full nm-ring-accent shrink-0" />
        <div className="flex items-start justify-between gap-4 border-b border-border/80 bg-surface-secondary/40 px-5 py-4">
          <div className="min-w-0">
            <h2
              id="modal-title"
              className="font-display text-xl font-bold uppercase tracking-[0.05em] text-text-primary text-balance"
            >
              {title}
            </h2>
            {description && (
              <p className="mt-0.5 text-xs text-text-secondary leading-relaxed">
                {description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface-secondary text-text-secondary hover:text-text-primary hover:border-border-strong transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto overscroll-contain p-5">{children}</div>
      </div>
    </div>
  );
}
