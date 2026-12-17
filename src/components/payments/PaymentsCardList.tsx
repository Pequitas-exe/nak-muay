import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { MembershipStatusBadge } from '@/components/ui/MembershipStatusBadge';
import { formatCurrency } from '@/utils/currency';
import { formatDatePE } from '@/utils/date';
import {
  PAYMENT_METHOD_LABELS,
  type EnrichedPayment,
} from '@/utils/paymentHelpers';

export function PaymentsCardList({
  items,
  currencySymbol = 'S/',
}: {
  items: EnrichedPayment[];
  currencySymbol?: string;
}) {
  return (
    <div className="md:hidden space-y-3">
      {items.map((item) => {
        const { payment } = item;
        return (
          <div
            key={payment.id}
            className="rounded-2xl border border-border bg-surface p-4 space-y-2.5 shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link
                  to={`/alumnos/${payment.student_id}`}
                  className="font-semibold text-text-primary truncate block"
                >
                  {item.studentName}
                </Link>
                <p className="text-xs text-text-secondary">
                  {item.disciplineName} · {formatDatePE(payment.payment_date)}
                </p>
              </div>
              <p className="text-base font-extrabold text-success shrink-0">
                {formatCurrency(Number(payment.amount), currencySymbol)}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/70">
              <Badge tone="neutral">
                {PAYMENT_METHOD_LABELS[payment.payment_method]}
              </Badge>
              {item.membershipStartDate && item.membershipEndDate && (
                <div className="flex items-center gap-2 text-[11px] text-text-secondary">
                  <span>
                    {formatDatePE(item.membershipStartDate)} →{' '}
                    {formatDatePE(item.membershipEndDate)}
                  </span>
                  {item.membershipDynamicStatus && (
                    <MembershipStatusBadge status={item.membershipDynamicStatus} />
                  )}
                </div>
              )}
            </div>

            {payment.notes && (
              <p className="text-xs text-text-secondary/90 pt-1">
                Nota: {payment.notes}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
