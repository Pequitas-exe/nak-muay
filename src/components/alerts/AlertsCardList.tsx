import { Eye, MessageCircle, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MembershipStatusBadge } from '@/components/ui/MembershipStatusBadge';
import { formatCurrency } from '@/utils/currency';
import { formatDatePE } from '@/utils/date';
import {
  buildAlertWhatsAppLink,
  type ExpirationAlertRow,
  type ExpirationTab,
} from '@/utils/expirationAlerts';
import { PAYMENT_METHOD_LABELS } from '@/utils/paymentHelpers';

interface AlertsCardListProps {
  rows: ExpirationAlertRow[];
  tab: ExpirationTab;
  organizationName: string;
  templateExpired: string;
  templateExpiring: string;
  currencySymbol?: string;
  onPreviewWhatsApp: (row: ExpirationAlertRow, message: string) => void;
  onRenew: (row: ExpirationAlertRow) => void;
}

export function AlertsCardList({
  rows,
  tab,
  organizationName,
  templateExpired,
  templateExpiring,
  currencySymbol = 'S/',
  onPreviewWhatsApp,
  onRenew,
}: AlertsCardListProps) {
  return (
    <div className="md:hidden space-y-3">
      {rows.map((row) => {
        const { message, url } = buildAlertWhatsAppLink({
          row,
          organizationName,
          templateExpired,
          templateExpiring,
        });

        return (
          <div
            key={row.membershipId}
            className="rounded-2xl border border-border bg-surface p-4 space-y-3 shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link
                  to={`/alumnos/${row.studentId}`}
                  className="font-semibold text-text-primary truncate block"
                >
                  {row.studentName}
                </Link>
                <p className="text-xs text-text-secondary">
                  {row.disciplineName} · {row.phoneE164 || 'Sin teléfono'}
                </p>
              </div>
              <MembershipStatusBadge status={row.dynamicStatus} />
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-xl border border-border/80 bg-surface-secondary/40 p-3 text-xs">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-text-secondary">
                  Inicio → Vencimiento
                </p>
                <p className="mt-0.5 font-semibold text-text-primary">
                  {formatDatePE(row.startDate)} → {formatDatePE(row.endDate)}
                </p>
                <p className="mt-0.5 text-[11px] text-text-secondary">
                  {tab === 'expiring_soon' && `Faltan ${row.daysRemaining} días`}
                  {tab === 'expires_today' && 'Vence hoy'}
                  {tab === 'expired' && `${row.daysOverdue} días de retraso`}
                  {tab === 'pending' && `Comienza en ${row.daysUntilStart} días`}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-wider text-text-secondary">
                  Último pago
                </p>
                {row.lastPaymentDate && row.lastPaymentAmount !== null ? (
                  <>
                    <p className="mt-0.5 font-semibold text-text-primary">
                      {formatCurrency(row.lastPaymentAmount, currencySymbol)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-text-secondary">
                      {formatDatePE(row.lastPaymentDate)} ·{' '}
                      {row.lastPaymentMethod
                        ? PAYMENT_METHOD_LABELS[row.lastPaymentMethod]
                        : ''}
                    </p>
                  </>
                ) : (
                  <p className="mt-0.5 text-text-secondary">Sin pago</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {url && (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[140px] flex items-center justify-center gap-1.5 rounded-xl border border-success/30 bg-success/15 py-2.5 text-xs font-semibold text-success"
                >
                  <MessageCircle className="h-4 w-4" />
                  Enviar WhatsApp
                </a>
              )}
              <button
                type="button"
                onClick={() => onPreviewWhatsApp(row, message)}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-secondary px-3 py-2.5 text-xs font-medium text-text-primary cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" />
                Mensaje
              </button>
              <button
                type="button"
                onClick={() => onRenew(row)}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-primary-red/30 bg-primary-red/15 px-3 py-2.5 text-xs font-semibold text-primary-red cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Renovar
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
