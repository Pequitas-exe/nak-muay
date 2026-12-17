import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { MembershipStatusBadge } from '@/components/ui/MembershipStatusBadge';
import { formatCurrency } from '@/utils/currency';
import { formatDatePE } from '@/utils/date';
import {
  PAYMENT_METHOD_LABELS,
  type EnrichedPayment,
} from '@/utils/paymentHelpers';

export function PaymentsTable({
  items,
  currencySymbol = 'S/',
}: {
  items: EnrichedPayment[];
  currencySymbol?: string;
}) {
  return (
    <div className="hidden md:block overflow-hidden rounded-2xl nm-card">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border bg-table-head text-[11px] font-semibold uppercase tracking-[0.08em] text-text-secondary">
              <th className="px-4 py-3.5">Fecha Pago</th>
              <th className="px-4 py-3.5">Alumno</th>
              <th className="px-4 py-3.5">Disciplina</th>
              <th className="px-4 py-3.5">Período Generado</th>
              <th className="px-4 py-3.5">Método</th>
              <th className="px-4 py-3.5 text-right">Monto</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm nm-tabular">
            {items.map((item) => {
              const { payment } = item;
              return (
                <tr
                  key={payment.id}
                  className="hover:bg-surface-secondary/40 transition-colors"
                >
                  <td className="px-4 py-3.5 whitespace-nowrap text-xs font-medium text-text-primary">
                    {formatDatePE(payment.payment_date)}
                  </td>

                  <td className="px-4 py-3.5">
                    <Link
                      to={`/alumnos/${payment.student_id}`}
                      className="font-semibold text-text-primary hover:text-primary-red transition-colors block"
                    >
                      {item.studentName}
                    </Link>
                    <span className="text-xs text-text-secondary">
                      {item.studentCode}
                      {payment.notes ? ` · ${payment.notes}` : ''}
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
                    {item.membershipStartDate && item.membershipEndDate ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-text-secondary">
                          {formatDatePE(item.membershipStartDate)} →{' '}
                          {formatDatePE(item.membershipEndDate)}
                        </span>
                        {item.membershipDynamicStatus && (
                          <MembershipStatusBadge
                            status={item.membershipDynamicStatus}
                          />
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-text-secondary">—</span>
                    )}
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <Badge tone="neutral">
                      {PAYMENT_METHOD_LABELS[payment.payment_method]}
                    </Badge>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap text-right font-bold text-success">
                    {formatCurrency(Number(payment.amount), currencySymbol)}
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
