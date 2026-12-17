import { BarChart3 } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatCurrency } from '@/utils/currency';
import type { MonthlyRevenuePoint } from '@/utils/dashboardMetrics';

export function MonthlyRevenueChart({
  data,
  currencySymbol = 'S/',
}: {
  data: MonthlyRevenuePoint[];
  currencySymbol?: string;
}) {
  const maxAmount = Math.max(...data.map((d) => d.amount), 0);
  const total6Months = data.reduce((sum, d) => sum + d.amount, 0);

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Ingresos Mensuales</CardTitle>
          <CardDescription>Últimos 6 meses en America/Lima</CardDescription>
        </div>
        <span className="rounded-lg border border-border bg-surface-secondary px-3 py-1 font-mono text-xs font-semibold text-text-primary nm-tabular">
          {formatCurrency(total6Months, currencySymbol)}
        </span>
      </CardHeader>
      <CardContent>
        {maxAmount === 0 ? (
          <EmptyState
            icon={BarChart3}
            title="Sin ingresos registrados aún"
            description="Los pagos registrados aparecerán automáticamente en este gráfico mensual."
          />
        ) : (
          <div className="grid grid-cols-6 gap-2 sm:gap-4 items-end h-52 pt-4">
            {data.map((point, index) => {
              const heightPct =
                maxAmount > 0 ? Math.round((point.amount / maxAmount) * 100) : 0;
              const isCurrentMonth = index === data.length - 1;

              return (
                <div
                  key={point.monthKey}
                  className="flex flex-col items-center justify-end h-full gap-2 group"
                >
                  <span className="font-mono text-[10px] font-medium text-text-secondary group-hover:text-text-primary transition-colors truncate max-w-full nm-tabular">
                    {point.amount > 0 ? formatCurrency(point.amount, currencySymbol) : '—'}
                  </span>
                  <div className="w-full max-w-[46px] flex-1 flex items-end rounded-xl bg-surface-secondary/70 border border-border/70 p-1">
                    <div
                      className={`w-full rounded-lg transition-colors duration-300 ${
                        isCurrentMonth
                          ? 'bg-gradient-to-t from-[#B91C1C] to-[#EF4444]'
                          : 'bg-gradient-to-t from-[#1D4ED8] to-[#60A5FA] opacity-80 group-hover:opacity-100'
                      }`}
                      style={{
                        height: `${point.amount > 0 ? Math.max(heightPct, 8) : 0}%`,
                      }}
                    />
                  </div>
                  <span
                    className={`text-[11px] font-semibold ${
                      isCurrentMonth ? 'text-text-primary' : 'text-text-secondary'
                    }`}
                  >
                    {point.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
