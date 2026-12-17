import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Plus,
  RefreshCw,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { StudentFormModal } from '@/components/students/StudentFormModal';
import { StudentsCardList } from '@/components/students/StudentsCardList';
import { StudentsTable } from '@/components/students/StudentsTable';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useAuth } from '@/contexts/AuthContext';
import { useStudents } from '@/hooks/useStudents';
import type { StudentFormValues } from '@/schemas/student';
import type { StudentStatus } from '@/types/domain';
import { filterStudents, type StudentWithDisciplines } from '@/utils/studentFilters';

export function StudentsPage() {
  const { organization } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    students,
    disciplines,
    loading,
    error,
    refresh,
    createStudent,
    updateStudent,
    archiveStudent,
    restoreStudent,
  } = useStudents();

  const [query, setQuery] = useState<string>(() => searchParams.get('q') ?? '');
  const [statusFilter, setStatusFilter] = useState<'all' | StudentStatus>('all');
  const [disciplineFilter, setDisciplineFilter] = useState<string>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<StudentWithDisciplines | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<StudentWithDisciplines | null>(null);
  const [archiving, setArchiving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const paramQ = searchParams.get('q') ?? '';
    if (paramQ !== query) {
      setQuery(paramQ);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleQueryChange = (next: string) => {
    setQuery(next);
    if (next.trim()) {
      setSearchParams({ q: next }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const filteredStudents = useMemo(
    () =>
      filterStudents(students, {
        query,
        status: statusFilter,
        disciplineId: disciplineFilter,
      }),
    [disciplineFilter, query, statusFilter, students],
  );

  const activeCount = useMemo(
    () => students.filter((s) => s.student.status === 'active').length,
    [students],
  );
  const inactiveCount = students.length - activeCount;

  const handleSaveStudent = async (values: StudentFormValues) => {
    setActionError(null);
    if (editingItem) {
      const updated = await updateStudent(editingItem.student.id, values);
      setFeedback(`Alumno ${updated.first_name} ${updated.last_name} actualizado.`);
    } else {
      const created = await createStudent(values);
      setFeedback(
        `Alumno ${created.first_name} ${created.last_name} (${created.student_code}) registrado.`,
      );
    }
  };

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    setActionError(null);

    try {
      if (archiveTarget.student.status === 'active') {
        await archiveStudent(archiveTarget.student.id);
        setFeedback(
          `${archiveTarget.fullName} fue archivado como inactivo conservando su historial.`,
        );
      } else {
        await restoreStudent(archiveTarget.student.id);
        setFeedback(`${archiveTarget.fullName} fue reactivado.`);
      }
      setArchiveTarget(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'No se pudo cambiar el estado del alumno.',
      );
    } finally {
      setArchiving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-text-primary">
            Directorio de Alumnos
          </h2>
          <p className="mt-0.5 text-sm text-text-secondary nm-tabular">
            {students.length} registrados, {activeCount} activos y {inactiveCount} inactivos
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void refresh()}
            disabled={loading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
          <Button
            onClick={() => {
              setEditingItem(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Registrar alumno
          </Button>
        </div>
      </div>

      {feedback && (
        <div
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-xs text-tone-success"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {feedback}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-success/80 hover:text-success cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {(error || actionError) && (
        <ErrorAlert
          message={actionError || error || ''}
          onRetry={() => void refresh()}
        />
      )}

      {/* Filtros y búsqueda */}
      <div className="rounded-2xl border border-border bg-surface p-4 space-y-3">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary" />
            <input
              type="search"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder="Buscar por nombre, apellido, DNI/CE, código (NM-...) o teléfono..."
              className="w-full rounded-xl border border-border bg-surface-secondary pl-10 pr-4 py-2.5 text-sm text-text-primary placeholder:text-text-secondary/50 focus:border-primary-red focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filtrar por disciplina"
              value={disciplineFilter}
              onChange={(e) => setDisciplineFilter(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            >
              <option value="all">Todas las disciplinas</option>
              {disciplines.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex rounded-xl border border-border bg-surface-secondary p-1">
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'active', label: 'Activos' },
                { id: 'inactive', label: 'Inactivos' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === opt.id
                    ? 'bg-primary-red text-white'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Lista responsive */}
      {loading && students.length === 0 ? (
        <LoadingSpinner label="Cargando alumnos..." />
      ) : filteredStudents.length === 0 ? (
        <EmptyState
          icon={students.length === 0 ? UserPlus : Users}
          title={
            students.length === 0
              ? 'Aún no hay alumnos registrados'
              : 'No hay coincidencias con los filtros actuales'
          }
          description={
            students.length === 0
              ? 'Registra el primer alumno de NAK MUAY para empezar a gestionar sus disciplinas y membresías.'
              : 'Prueba cambiando el término de búsqueda o limpiando los filtros.'
          }
          action={
            students.length === 0 ? (
              <Button
                onClick={() => {
                  setEditingItem(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Registrar primer alumno
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  handleQueryChange('');
                  setStatusFilter('all');
                  setDisciplineFilter('all');
                }}
              >
                Limpiar filtros
              </Button>
            )
          }
        />
      ) : (
        <>
          <StudentsTable
            items={filteredStudents}
            onEdit={(item) => {
              setEditingItem(item);
              setFormOpen(true);
            }}
            onToggleArchive={(item) => setArchiveTarget(item)}
          />
          <StudentsCardList
            items={filteredStudents}
            onEdit={(item) => {
              setEditingItem(item);
              setFormOpen(true);
            }}
            onToggleArchive={(item) => setArchiveTarget(item)}
          />
        </>
      )}

      {/* Modal crear / editar */}
      <StudentFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingItem(null);
        }}
        onSubmit={handleSaveStudent}
        student={editingItem?.student ?? null}
        defaultCountryCode={organization?.default_country_code ?? '+51'}
      />

      {/* Confirmación archivar / reactivar */}
      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
        loading={archiving}
        variant={archiveTarget?.student.status === 'active' ? 'danger' : 'primary'}
        title={
          archiveTarget?.student.status === 'active'
            ? 'Archivar Alumno'
            : 'Reactivar Alumno'
        }
        description={
          archiveTarget?.student.status === 'active'
            ? `¿Deseas archivar a ${archiveTarget.fullName} como inactivo? Su historial de membresías, pagos y eventos se conservará intacto.`
            : `¿Deseas reactivar la ficha de ${archiveTarget?.fullName ?? ''}?`
        }
        confirmLabel={
          archiveTarget?.student.status === 'active' ? 'Sí, archivar' : 'Sí, reactivar'
        }
      />
    </div>
  );
}
