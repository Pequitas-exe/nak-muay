import { ArrowRight, CreditCard, IdCard } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { MembershipStatusBadge } from '@/components/ui/MembershipStatusBadge';
import { formatCurrency } from '@/utils/currency';
import { formatDatePE } from '@/utils/date';
import type {
  RecentMembershipItem,
  RecentPaymentItem,
} from '@/utils/dashboardMetrics';

const PAYMENT_METHOD_LABELS: Record<RecentPaymentItem['paymentMethod'], string> = {
  efectivo: 'Efectivo',
  yape: 'Yape',
  plin: 'Plin',
  transferencia: 'Transferencia',
  otro: 'Otro',
};

export function RecentActivityPanels({
  recentMemberships,
  recentPayments,
  currencySymbol = 'S/',
}: {
  recentMemberships: RecentMembershipItem[];
  recentPayments: RecentPaymentItem[];
  currencySymbol?: string;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Matrículas recientes */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Matrículas Recientes</CardTitle>
            <CardDescription>Últimas inscripciones y renovaciones</CardDescription>
          </div>
          <Link
            to="/membresias"
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue-soft hover:text-text-primary transition-colors"
          >
            Ver todas
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </CardHeader>
        <CardContent>
          {recentMemberships.length === 0 ? (
            <EmptyState
              icon={IdCard}
              title="Sin matrículas registradas"
              description="Aquí verás las últimas membresías inscritas en la academia."
            />
          ) : (
            <div className="divide-y divide-border">
              {recentMemberships.map((m) => (
                <Link
                  key={m.id}
                  to={`/alumnos/${m.studentId}`}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 hover:bg-surface-secondary/50 rounded-lg px-2 -mx-2 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-text-primary truncate">
                      {m.studentName}
                    </p>
                    <p className="text-xs text-text-secondary nm-tabular">
                      {m.disciplineName}, {m.durationMonths}{' '}
                      {m.durationMonths === 1 ? 'mes' : 'meses'} — Inicio{' '}
                      {formatDatePE(m.startDate)}
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <MembershipStatusBadge status={m.dynamicStatus} />
                    <p className="font-mono text-[11px] text-text-secondary nm-tabular">
                      {formatDatePE(m.enrolledAt)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagos recientes */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Pagos Recientes</CardTitle>
            <CardDescription>Últimos cobros registrados</CardDescription>
          </div>
          <Link
            to="/pagos"
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue-soft hover:text-text-primary transition-colors"
          >
            Ver historial
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </CardHeader>
        <CardContent>
          {recentPayments.length === 0 ? (
            <EmptyState
              icon={CreditCard}
              title="Sin pagos registrados"
              description="Los pagos registrados en Efectivo, Yape, Plin o Transferencia aparecerán aquí."
            />
          ) : (
            <div className="divide-y divide-border">
              {recentPayments.map((p) => (
                <Link
                  key={p.id}
                  to={`/alumnos/${p.studentId}`}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 hover:bg-surface-secondary/50 rounded-lg px-2 -mx-2 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-text-primary truncate">
                      {p.studentName}
                    </p>
                    <p className="text-xs text-text-secondary nm-tabular">
                      {p.disciplineName} — {PAYMENT_METHOD_LABELS[p.paymentMethod]},{' '}
                      {formatDatePE(p.paymentDate)}
                    </p>
                  </div>
                  <p className="font-mono text-sm font-bold text-tone-success shrink-0 nm-tabular">
                    {formatCurrency(p.amount, currencySymbol)}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
