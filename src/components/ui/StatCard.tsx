import { ArrowUpRight, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

type StatAccent = 'red' | 'blue' | 'success' | 'warning' | 'danger' | 'neutral';

const ACCENT_ICON_CLASSES: Record<StatAccent, string> = {
  red: 'bg-primary-red/15 text-tone-red border-primary-red/35',
  blue: 'bg-brand-blue/15 text-tone-info border-brand-blue/35',
  success: 'bg-emerald-500/12 text-tone-success border-emerald-500/30',
  warning: 'bg-amber-500/12 text-tone-warning border-amber-500/30',
  danger: 'bg-red-500/12 text-tone-danger border-red-500/30',
  neutral: 'bg-surface-secondary text-text-secondary border-border',
};

const ACCENT_TOP_BAR: Record<StatAccent, string> = {
  red: 'bg-primary-red',
  blue: 'bg-brand-blue',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  neutral: 'bg-border',
};

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  accent?: StatAccent;
  to?: string;
  featured?: boolean;
}

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'neutral',
  to,
  featured = false,
}: StatCardProps) {
  const cardSurface = featured ? 'nm-card-featured' : 'nm-card';

  const content = (
    <div
      className={`group relative overflow-hidden rounded-2xl border p-5 transition-colors duration-150 ${cardSurface} ${
        to ? 'hover:border-brand-blue-soft/45' : ''
      }`}
    >
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${
          featured ? 'nm-ring-accent' : ACCENT_TOP_BAR[accent]
        }`}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="text-xs font-medium text-text-secondary truncate">
              {title}
            </p>
            {to && (
              <ArrowUpRight
                aria-hidden="true"
                className="h-3.5 w-3.5 text-text-secondary/50 opacity-0 group-hover:opacity-100 group-hover:text-text-primary transition-opacity shrink-0"
              />
            )}
          </div>
          <p className="mt-2 font-display text-[32px] leading-none font-extrabold tracking-tight text-text-primary nm-tabular">
            {value}
          </p>
          {subtitle && (
            <p className="mt-2 text-xs text-text-secondary truncate">{subtitle}</p>
          )}
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${ACCENT_ICON_CLASSES[accent]}`}
        >
          <Icon aria-hidden="true" className="h-5 w-5" />
        </div>
      </div>
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="block focus:outline-none">
        {content}
      </Link>
    );
  }

  return content;
}
