import { Ban, Eye, FileText, Pencil } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MembershipStatusBadge } from '@/components/ui/MembershipStatusBadge';
import { formatCurrency } from '@/utils/currency';
import { formatDatePE } from '@/utils/date';
import type { EnrichedMembership } from '@/utils/membershipHelpers';

interface MembershipsCardListProps {
  items: EnrichedMembership[];
  currencySymbol?: string;
  onEdit: (item: EnrichedMembership) => void;
  onCancel: (item: EnrichedMembership) => void;
  onOpenReceipt: (item: EnrichedMembership) => void;
}

export function MembershipsCardList({
  items,
  currencySymbol = 'S/',
  onEdit,
  onCancel,
  onOpenReceipt,
}: MembershipsCardListProps) {
  return (
    <div className="md:hidden space-y-3">
      {items.map((item) => {
        const { membership } = item;
        const isCanceled = item.dynamicStatus === 'canceled';

        return (
          <div
            key={membership.id}
            className="rounded-2xl border border-border bg-surface p-4 space-y-3 shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link
                  to={`/alumnos/${membership.student_id}`}
                  className="font-semibold text-text-primary truncate block"
                >
                  {item.studentName}
                </Link>
                <div className="mt-1 flex items-center gap-2 text-xs text-text-secondary">
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: item.disciplineColor }}
                  />
                  <span className="font-medium text-text-primary">{item.disciplineName}</span>
                  <span>· {item.studentCode}</span>
                </div>
              </div>
              <MembershipStatusBadge status={item.dynamicStatus} />
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-xl border border-border/80 bg-surface-secondary/40 p-3 text-xs">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-text-secondary">
                  Inicio → Vencimiento
                </p>
                <p className="mt-0.5 font-semibold text-text-primary">
                  {formatDatePE(membership.start_date)} → {formatDatePE(membership.end_date)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-wider text-text-secondary">
                  Duración / Precio
                </p>
                <p className="mt-0.5 font-semibold text-text-primary">
                  {membership.duration_months}{' '}
                  {membership.duration_months === 1 ? 'mes' : 'meses'} ·{' '}
                  {formatCurrency(Number(membership.agreed_price), currencySymbol)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              <Link
                to={`/alumnos/${membership.student_id}`}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-secondary py-2 text-xs font-medium text-text-primary"
              >
                <Eye className="h-3.5 w-3.5" />
                Alumno
              </Link>
              {!isCanceled && (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenReceipt(item)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-brand-blue/35 bg-brand-blue/12 py-2 text-xs font-semibold text-tone-info cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Nota de venta
                  </button>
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
                    onClick={() => onCancel(item)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-danger/30 bg-danger/10 py-2 text-xs font-medium text-danger cursor-pointer"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    Cancelar
                  </button>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
