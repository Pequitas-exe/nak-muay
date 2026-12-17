import { Ban, Eye, FileText, Pencil } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MembershipStatusBadge } from '@/components/ui/MembershipStatusBadge';
import { formatCurrency } from '@/utils/currency';
import { formatDatePE } from '@/utils/date';
import type { EnrichedMembership } from '@/utils/membershipHelpers';

interface MembershipsTableProps {
  items: EnrichedMembership[];
  currencySymbol?: string;
  onEdit: (item: EnrichedMembership) => void;
  onCancel: (item: EnrichedMembership) => void;
  onOpenReceipt: (item: EnrichedMembership) => void;
}

export function MembershipsTable({
  items,
  currencySymbol = 'S/',
  onEdit,
  onCancel,
  onOpenReceipt,
}: MembershipsTableProps) {
  return (
    <div className="hidden md:block overflow-hidden rounded-2xl nm-card">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border bg-table-head text-[11px] font-semibold uppercase tracking-[0.08em] text-text-secondary">
              <th className="px-4 py-3.5">Alumno</th>
              <th className="px-4 py-3.5">Disciplina</th>
              <th className="px-4 py-3.5">Vigencia</th>
              <th className="px-4 py-3.5">Matrícula</th>
              <th className="px-4 py-3.5">Precio</th>
              <th className="px-4 py-3.5">Estado</th>
              <th className="px-4 py-3.5 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm nm-tabular">
            {items.map((item) => {
              const { membership } = item;
              const isCanceled = item.dynamicStatus === 'canceled';

              return (
                <tr
                  key={membership.id}
                  className="hover:bg-surface-secondary/40 transition-colors"
                >
                  <td className="px-4 py-3.5">
                    <Link
                      to={`/alumnos/${membership.student_id}`}
                      className="font-semibold text-text-primary hover:text-primary-red transition-colors block"
                    >
                      {item.studentName}
                    </Link>
                    <span className="text-xs text-text-secondary">
                      {item.studentCode}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-secondary px-2.5 py-1 text-xs font-medium text-text-primary">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: item.disciplineColor }}
                      />
                      {item.disciplineName}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <p className="text-xs font-semibold text-text-primary">
                      {formatDatePE(membership.start_date)} →{' '}
                      {formatDatePE(membership.end_date)}
                    </p>
                    <p className="text-[11px] text-text-secondary">
                      {membership.duration_months}{' '}
                      {membership.duration_months === 1 ? 'mes' : 'meses'}
                      {item.dynamicStatus === 'expiring_soon' &&
                        ` · Quedan ${item.daysRemaining} d`}
                      {item.dynamicStatus === 'expired' &&
                        ` · Vencida hace ${item.daysOverdue} d`}
                    </p>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap text-xs text-text-secondary">
                    {formatDatePE(membership.enrolled_at)}
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap text-xs font-semibold text-text-primary">
                    {formatCurrency(Number(membership.agreed_price), currencySymbol)}
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <MembershipStatusBadge status={item.dynamicStatus} />
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        to={`/alumnos/${membership.student_id}`}
                        title="Ver ficha del alumno"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-secondary text-text-secondary hover:text-text-primary hover:border-border-strong transition-colors"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                      {!isCanceled && (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenReceipt(item)}
                            title="Ver y descargar Nota de Venta PDF"
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-brand-blue/35 bg-brand-blue/12 px-2.5 text-xs font-semibold text-tone-info hover:bg-brand-blue/20 transition-colors cursor-pointer"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            Nota de venta
                          </button>
                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            title="Editar membresía"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-secondary text-text-secondary hover:text-text-primary hover:border-border-strong transition-colors cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onCancel(item)}
                            title="Cancelar membresía"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-secondary text-text-secondary hover:text-danger hover:border-danger/40 transition-colors cursor-pointer"
                          >
                            <Ban className="h-4 w-4" />
                          </button>
                        </>
                      )}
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
