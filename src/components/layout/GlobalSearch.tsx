import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Dumbbell, Search, User, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  searchGlobalEntities,
  type GlobalSearchResult,
} from '@/services/dashboardService';
import { NAV_ITEMS } from './navigation';

export function GlobalSearch() {
  const { organization } = useAuth();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [mobileModalOpen, setMobileModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<GlobalSearchResult>({
    students: [],
    disciplines: [],
  });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (window.innerWidth < 768) {
          setMobileModalOpen(true);
        } else {
          inputRef.current?.focus();
          setOpen(true);
        }
      } else if (event.key === 'Escape') {
        setOpen(false);
        setMobileModalOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!organization?.id || trimmed.length < 2) {
      setResults({ students: [], disciplines: [] });
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const timer = window.setTimeout(() => {
      void searchGlobalEntities(organization.id, trimmed)
        .then((data) => {
          if (!cancelled) {
            setResults(data);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setResults({ students: [], disciplines: [] });
          }
        })
        .finally(() => {
          if (!cancelled) {
            setLoading(false);
          }
        });
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [organization?.id, query]);

  const normalizedQuery = query.trim().toLowerCase();
  const matchingModules =
    normalizedQuery.length >= 1
      ? NAV_ITEMS.filter(
          (item) =>
            item.label.toLowerCase().includes(normalizedQuery) ||
            item.keywords.some((kw) => kw.includes(normalizedQuery)),
        ).slice(0, 3)
      : [];

  const goTo = (path: string) => {
    setOpen(false);
    setMobileModalOpen(false);
    setQuery('');
    navigate(path);
  };

  const renderResults = () => {
    if (query.trim().length === 0) {
      return (
        <div className="p-4 text-xs text-text-secondary">
          Escribe al menos 2 caracteres para buscar alumnos por nombre, código o teléfono, o ir a un módulo.
        </div>
      );
    }

    const hasAnyResult =
      matchingModules.length > 0 ||
      results.students.length > 0 ||
      results.disciplines.length > 0;

    return (
      <div className="max-h-80 overflow-y-auto divide-y divide-border/80">
        {loading && (
          <div className="px-4 py-3 text-xs text-text-secondary">Buscando...</div>
        )}

        {matchingModules.length > 0 && (
          <div className="p-2">
            <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-text-secondary">
              Módulos
            </p>
            {matchingModules.map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => goTo(mod.to)}
                  className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-text-primary hover:bg-surface-secondary transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-primary-red" />
                    <span>{mod.label}</span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-text-secondary" />
                </button>
              );
            })}
          </div>
        )}

        {results.students.length > 0 && (
          <div className="p-2">
            <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-text-secondary">
              Alumnos
            </p>
            {results.students.map((student) => (
              <button
                key={student.id}
                type="button"
                onClick={() => goTo(`/alumnos/${student.id}`)}
                className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-surface-secondary transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <User className="h-4 w-4 text-text-secondary shrink-0" />
                  <span className="truncate text-text-primary font-medium">
                    {student.first_name} {student.last_name}
                  </span>
                </span>
                <span className="ml-2 text-[11px] text-text-secondary shrink-0">
                  {student.student_code} · {student.phone_e164}
                </span>
              </button>
            ))}
          </div>
        )}

        {results.disciplines.length > 0 && (
          <div className="p-2">
            <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-text-secondary">
              Disciplinas
            </p>
            {results.disciplines.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => goTo('/membresias')}
                className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-text-primary hover:bg-surface-secondary transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Dumbbell className="h-4 w-4 shrink-0" style={{ color: d.color_hex }} />
                  <span>{d.name}</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-text-secondary" />
              </button>
            ))}
          </div>
        )}

        {!loading && !hasAnyResult && query.trim().length >= 2 && (
          <div className="p-4 text-center text-xs text-text-secondary">
            No se encontraron resultados para &ldquo;{query.trim()}&rdquo;.
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Botón móvil */}
      <button
        type="button"
        onClick={() => setMobileModalOpen(true)}
        aria-label="Abrir buscador global"
        className="md:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface-secondary text-text-secondary hover:text-text-primary cursor-pointer"
      >
        <Search className="h-4 w-4" />
      </button>

      {/* Buscador escritorio */}
      <div ref={containerRef} className="relative hidden md:block w-72 lg:w-80">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            placeholder="Buscar alumno, DNI, código o módulo…"
            aria-label="Buscador global"
            className="w-full rounded-xl border border-border bg-surface-secondary pl-9 pr-14 py-2 text-xs text-text-primary placeholder:text-text-secondary/60 focus:border-brand-blue-soft focus:outline-none"
          />
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-border bg-bg px-1.5 py-0.5 text-[10px] text-text-secondary">
            Ctrl K
          </kbd>
        </div>

        {open && (
          <div className="absolute left-0 right-0 mt-2 rounded-2xl nm-card z-50 overflow-hidden overscroll-contain">
            {renderResults()}
          </div>
        )}
      </div>

      {/* Modal móvil */}
      {mobileModalOpen && (
        <div className="fixed inset-0 z-50 bg-backdrop backdrop-blur-sm p-4 md:hidden">
          <div className="mx-auto mt-8 max-w-md rounded-2xl nm-card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-border px-3 py-2.5">
              <Search className="h-4 w-4 text-text-secondary shrink-0" aria-hidden="true" />
              <input
                autoFocus
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar alumno, teléfono o módulo…"
                className="w-full bg-transparent text-sm text-text-primary placeholder:text-text-secondary/60 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setMobileModalOpen(false)}
                aria-label="Cerrar búsqueda"
                className="p-1 text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderResults()}
          </div>
        </div>
      )}
    </>
  );
}
