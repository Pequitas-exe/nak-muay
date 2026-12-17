import { Archive, Eye, MessageCircle, Pencil, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { MembershipStatusBadge } from '@/components/ui/MembershipStatusBadge';
import { formatDatePE } from '@/utils/date';
import { buildWhatsAppUrl } from '@/utils/phone';
import type { StudentWithDisciplines } from '@/utils/studentFilters';

interface StudentsTableProps {
  items: StudentWithDisciplines[];
  onEdit: (item: StudentWithDisciplines) => void;
  onToggleArchive: (item: StudentWithDisciplines) => void;
}

export function StudentsTable({
  items,
  onEdit,
  onToggleArchive,
}: StudentsTableProps) {
  return (
    <div className="hidden md:block overflow-hidden rounded-2xl nm-card">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border bg-table-head text-[11px] font-semibold uppercase tracking-[0.08em] text-text-secondary">
              <th className="px-4 py-3.5">Alumno</th>
              <th className="px-4 py-3.5">Teléfono / WhatsApp</th>
              <th className="px-4 py-3.5">Disciplinas</th>
              <th className="px-4 py-3.5">Estado</th>
              <th className="px-4 py-3.5">Registro</th>
              <th className="px-4 py-3.5 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm nm-tabular">
            {items.map((item) => {
              const { student, fullName, initials, disciplines } = item;
              const isActive = student.status === 'active';
              const waUrl = buildWhatsAppUrl(
                student.phone_e164,
                `Hola ${student.first_name} 👋, te escribimos de NAK MUAY.`,
              );

              return (
                <tr
                  key={student.id}
                  className="hover:bg-surface-secondary/40 transition-colors"
                >
                  <td className="px-4 py-3.5">
                    <Link
                      to={`/alumnos/${student.id}`}
                      className="flex items-center gap-3 group"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-primary-red/30 bg-primary-red/12 font-display text-sm font-bold text-text-primary">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-text-primary group-hover:text-primary-red transition-colors truncate">
                          {fullName}
                        </p>
                        <p className="text-xs text-text-secondary">
                          {student.student_code}
                          {student.document_number
                            ? ` · ${student.document_type ?? 'DNI'} ${student.document_number}`
                            : ''}
                          {student.email ? ` · ${student.email}` : ''}
                        </p>
                      </div>
                    </Link>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-text-primary">
                        {student.phone_e164}
                      </span>
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Abrir WhatsApp"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-success/30 bg-success/10 text-success hover:bg-success/20 transition-colors"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </td>

                  <td className="px-4 py-3.5">
                    {disciplines.length === 0 ? (
                      <span className="text-xs text-text-secondary">Sin membresías</span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {disciplines.map((d) => (
                          <div
                            key={d.disciplineId}
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-secondary px-2 py-0.5 text-[11px]"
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
                    )}
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <Badge tone={isActive ? 'success' : 'neutral'}>
                      {isActive ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap text-xs text-text-secondary">
                    {formatDatePE(student.registered_at)}
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        to={`/alumnos/${student.id}`}
                        title="Ver ficha"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-secondary text-text-secondary hover:text-text-primary hover:border-border-strong transition-colors"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        title="Editar alumno"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-secondary text-text-secondary hover:text-text-primary hover:border-border-strong transition-colors cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleArchive(item)}
                        title={isActive ? 'Archivar alumno' : 'Reactivar alumno'}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-secondary transition-colors cursor-pointer ${
                          isActive
                            ? 'text-text-secondary hover:text-warning hover:border-warning/40'
                            : 'text-success hover:border-success/40'
                        }`}
                      >
                        {isActive ? (
                          <Archive className="h-4 w-4" />
                        ) : (
                          <RotateCcw className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
