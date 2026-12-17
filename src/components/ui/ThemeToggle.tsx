import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';

export function ThemeToggle({
  showLabels = false,
  className = '',
}: {
  showLabels?: boolean;
  className?: string;
}) {
  const { theme, setTheme } = useTheme();
  const labelVisibility = showLabels ? 'inline' : 'hidden sm:inline';

  return (
    <div
      role="group"
      aria-label="Tema de apariencia"
      className={`inline-flex items-center rounded-xl border border-border bg-surface-secondary p-0.5 ${className}`}
    >
      <button
        type="button"
        onClick={() => setTheme('light')}
        aria-pressed={theme === 'light'}
        aria-label="Modo Día (claro)"
        title="Modo Día (claro)"
        className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-[10px] px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
          theme === 'light'
            ? 'bg-surface text-text-primary border border-border shadow-sm'
            : 'border border-transparent text-text-secondary hover:text-text-primary'
        }`}
      >
        <Sun
          aria-hidden="true"
          className={`h-3.5 w-3.5 shrink-0 ${
            theme === 'light' ? 'text-amber-500' : 'text-current'
          }`}
        />
        <span className={labelVisibility}>Día</span>
      </button>

      <button
        type="button"
        onClick={() => setTheme('dark')}
        aria-pressed={theme === 'dark'}
        aria-label="Modo Noche (oscuro)"
        title="Modo Noche (oscuro)"
        className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-[10px] px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
          theme === 'dark'
            ? 'bg-surface text-text-primary border border-border shadow-sm'
            : 'border border-transparent text-text-secondary hover:text-text-primary'
        }`}
      >
        <Moon
          aria-hidden="true"
          className={`h-3.5 w-3.5 shrink-0 ${
            theme === 'dark' ? 'text-brand-blue-soft' : 'text-current'
          }`}
        />
        <span className={labelVisibility}>Noche</span>
      </button>
    </div>
  );
}
