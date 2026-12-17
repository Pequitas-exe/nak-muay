import type { ReactNode } from 'react';

type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'red';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-surface-secondary text-text-secondary border-border',
  success: 'bg-emerald-500/12 text-tone-success border-emerald-500/30',
  warning: 'bg-amber-500/12 text-tone-warning border-amber-500/30',
  danger: 'bg-red-500/12 text-tone-danger border-red-500/30',
  info: 'bg-brand-blue/15 text-tone-info border-brand-blue/35',
  red: 'bg-primary-red/15 text-tone-red border-primary-red/35',
};

export function Badge({
  tone = 'neutral',
  className = '',
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
