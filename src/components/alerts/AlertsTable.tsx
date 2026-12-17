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

interface AlertsTableProps {
  rows: ExpirationAlertRow[];
  tab: ExpirationTab;
  organizationName: string;
  templateExpired: string;
  templateExpiring: string;
  currencySymbol?: string;
  onPreviewWhatsApp: (row: ExpirationAlertRow, message: string) => void;
  onRenew: (row: ExpirationAlertRow) => void;
}

export function AlertsTable({
  rows,
  tab,
  organizationName,
  templateExpired,
  templateExpiring,
  currencySymbol = 'S/',
  onPreviewWhatsApp,
  onRenew,
}: AlertsTableProps) {
  return (
    <div className="hidden md:block overflow-hidden rounded-2xl nm-card">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border bg-table-head text-[11px] font-semibold uppercase tracking-[0.08em] text-text-secondary">
              <th className="px-4 py-3.5">Alumno</th>
              <th className="px-4 py-3.5">Teléfono</th>
              <th className="px-4 py-3.5">Disciplina</th>
              <th className="px-4 py-3.5">Inicio → Vencimiento</th>
              <th className="px-4 py-3.5">Tiempo</th>
              <th className="px-4 py-3.5">Último Pago</th>
              <th className="px-4 py-3.5 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm nm-tabular">
            {rows.map((row) => {
              const { message, url } = buildAlertWhatsAppLink({
                row,
                organizationName,
                templateExpired,
                templateExpiring,
              });

              return (
                <tr
                  key={row.membershipId}
                  className="hover:bg-surface-secondary/40 transition-colors"
                >
                  <td className="px-4 py-3.5">
                    <Link
                      to={`/alumnos/${row.studentId}`}
                      className="font-semibold text-text-primary hover:text-primary-red transition-colors block"
                    >
                      {row.studentName}
                    </Link>
                    <span className="text-xs text-text-secondary">
                      {row.studentCode}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap text-xs font-medium text-text-primary">
                    {row.phoneE164 || '—'}
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-secondary px-2.5 py-1 text-xs font-medium text-text-primary">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: row.disciplineColor }}
                      />
                      {row.disciplineName}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap text-xs text-text-secondary">
                    <span className="text-text-primary font-medium">
                      {formatDatePE(row.startDate)}
                    </span>{' '}
                    →{' '}
                    <span className="text-text-primary font-medium">
                      {formatDatePE(row.endDate)}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <MembershipStatusBadge status={row.dynamicStatus} />
                      <span className="text-xs text-text-secondary">
                        {tab === 'expiring_soon' && `En ${row.daysRemaining} d`}
                        {tab === 'expires_today' && 'Hoy'}
                        {tab === 'expired' && `${row.daysOverdue} d retraso`}
                        {tab === 'pending' && `Inicia en ${row.daysUntilStart} d`}
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap text-xs">
                    {row.lastPaymentDate && row.lastPaymentAmount !== null ? (
                      <div>
                        <p className="font-semibold text-text-primary">
                          {formatCurrency(row.lastPaymentAmount, currencySymbol)}
                        </p>
                        <p className="text-[11px] text-text-secondary">
                          {formatDatePE(row.lastPaymentDate)} ·{' '}
                          {row.lastPaymentMethod
                            ? PAYMENT_METHOD_LABELS[row.lastPaymentMethod]
                            : ''}
                        </p>
                      </div>
                    ) : (
                      <span className="text-text-secondary">Sin pago registrado</span>
                    )}
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {url && (
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-success/30 bg-success/15 px-2.5 py-1.5 text-xs font-semibold text-success hover:bg-success/25 transition-colors"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          Enviar WhatsApp
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => onPreviewWhatsApp(row, message)}
                        title="Revisar o editar mensaje antes de abrir WhatsApp"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-secondary text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRenew(row)}
                        title="Registrar renovación / pago"
                        className="inline-flex items-center gap-1 rounded-lg border border-primary-red/30 bg-primary-red/15 px-2.5 py-1.5 text-xs font-semibold text-primary-red hover:bg-primary-red/25 transition-colors cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Renovar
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
