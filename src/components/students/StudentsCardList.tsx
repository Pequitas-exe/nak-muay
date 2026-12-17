import { Archive, Eye, MessageCircle, Pencil, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { MembershipStatusBadge } from '@/components/ui/MembershipStatusBadge';
import { formatDatePE } from '@/utils/date';
import { buildWhatsAppUrl } from '@/utils/phone';
import type { StudentWithDisciplines } from '@/utils/studentFilters';

interface StudentsCardListProps {
  items: StudentWithDisciplines[];
  onEdit: (item: StudentWithDisciplines) => void;
  onToggleArchive: (item: StudentWithDisciplines) => void;
}

export function StudentsCardList({
  items,
  onEdit,
  onToggleArchive,
}: StudentsCardListProps) {
  return (
    <div className="md:hidden space-y-3">
      {items.map((item) => {
        const { student, fullName, initials, disciplines } = item;
        const isActive = student.status === 'active';
        const waUrl = buildWhatsAppUrl(
          student.phone_e164,
          `Hola ${student.first_name} 👋, te escribimos de NAK MUAY.`,
        );

        return (
          <div
            key={student.id}
            className="rounded-2xl border border-border bg-surface p-4 space-y-3 shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <Link
                to={`/alumnos/${student.id}`}
                className="flex items-center gap-3 min-w-0"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-primary-red/30 bg-primary-red/12 font-display text-sm font-bold text-text-primary">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-text-primary truncate">{fullName}</p>
                  <p className="text-xs text-text-secondary">
                    {student.student_code}
                    {student.document_number
                      ? ` · ${student.document_type ?? 'DNI'} ${student.document_number}`
                      : ''}{' '}
                    · {student.phone_e164}
                  </p>
                </div>
              </Link>

              <Badge tone={isActive ? 'success' : 'neutral'}>
                {isActive ? 'Activo' : 'Inactivo'}
              </Badge>
            </div>

            {disciplines.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {disciplines.map((d) => (
                  <div
                    key={d.disciplineId}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-secondary px-2.5 py-0.5 text-[11px]"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: d.colorHex }}
                    />
                    <span className="text-text-primary font-medium">{d.disciplineName}</span>
                    <MembershipStatusBadge status={d.dynamicStatus} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-text-secondary">
                Sin membresías registradas · Ingreso {formatDatePE(student.registered_at)}
              </p>
            )}

            <div className="grid grid-cols-4 gap-2 pt-2 border-t border-border/70">
              <Link
                to={`/alumnos/${student.id}`}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-secondary py-2 text-xs font-medium text-text-primary"
              >
                <Eye className="h-3.5 w-3.5" />
                Ficha
              </Link>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl border border-success/30 bg-success/10 py-2 text-xs font-medium text-success"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WSP
              </a>
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-secondary py-2 text-xs font-medium text-text-primary cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
                Editar
              </button>
              <button
                type="button"
                onClick={() => onToggleArchive(item)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium cursor-pointer ${
                  isActive
                    ? 'border-border bg-surface-secondary text-text-secondary'
                    : 'border-success/30 bg-success/10 text-success'
                }`}
              >
                {isActive ? (
                  <>
                    <Archive className="h-3.5 w-3.5" />
                    Archivar
                  </>
                ) : (
                  <>
                    <RotateCcw className="h-3.5 w-3.5" />
                    Activar
                  </>
                )}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
