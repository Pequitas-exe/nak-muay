import { TrendingUp } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import type { MonthlyEnrollmentPoint } from '@/utils/dashboardMetrics';

function buildSmoothSvgPath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;

  let path = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const midX = (p0.x + p1.x) / 2;
    path += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return path;
}

export function EnrollmentTrendChart({
  data,
}: {
  data: MonthlyEnrollmentPoint[];
}) {
  const maxCount = Math.max(...data.map((d) => d.count), 0);
  const totalEnrollments = data.reduce((sum, d) => sum + d.count, 0);

  const width = 420;
  const height = 154;
  const padX = 24;
  const padY = 22;
  const usableWidth = width - padX * 2;
  const usableHeight = height - padY * 2;

  const points = data.map((item, idx) => {
    const x =
      data.length > 1
        ? padX + (idx / (data.length - 1)) * usableWidth
        : width / 2;
    const y =
      maxCount > 0
        ? padY + usableHeight - (item.count / maxCount) * usableHeight
        : padY + usableHeight;
    return { ...item, x, y };
  });

  const linePath = buildSmoothSvgPath(points);
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${padY + usableHeight} L ${
          points[0].x
        } ${padY + usableHeight} Z`
      : '';

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Evolución de Matrículas</CardTitle>
          <CardDescription>Inscripciones y renovaciones por mes</CardDescription>
        </div>
        <span className="rounded-lg border border-border bg-surface-secondary px-3 py-1 font-mono text-xs font-semibold text-text-primary nm-tabular">
          {totalEnrollments} en 6m
        </span>
      </CardHeader>
      <CardContent>
        {totalEnrollments === 0 ? (
          <EmptyState
            icon={TrendingUp}
            title="Sin matrículas registradas"
            description="La curva de evolución se actualizará conforme registres membresías."
          />
        ) : (
          <div>
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-44 overflow-visible"
              role="img"
              aria-label="Evolución de matrículas últimos 6 meses"
            >
              <defs>
                <linearGradient id="nakMuayBlueArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#2563EB" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {[0, 0.5, 1].map((ratio) => {
                const y = padY + usableHeight * ratio;
                return (
                  <line
                    key={ratio}
                    x1={padX}
                    y1={y}
                    x2={width - padX}
                    y2={y}
                    stroke="var(--nm-border)"
                    strokeDasharray="4 4"
                  />
                );
              })}

              {areaPath && <path d={areaPath} fill="url(#nakMuayBlueArea)" />}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#3B82F6"
                  strokeWidth="2.75"
                  strokeLinecap="round"
                />
              )}

              {points.map((pt, idx) => {
                const isLast = idx === points.length - 1;
                return (
                  <g key={pt.monthKey}>
                    {isLast && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="8"
                        fill="rgba(220,38,38,0.22)"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="4.5"
                      fill="var(--nm-bg)"
                      stroke={isLast ? 'var(--nm-primary-red)' : 'var(--nm-brand-blue-soft)'}
                      strokeWidth="2.5"
                    />
                    <text
                      x={pt.x}
                      y={pt.y - 11}
                      textAnchor="middle"
                      className="fill-text-primary text-[10px] font-semibold font-mono"
                    >
                      {pt.count}
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="grid grid-cols-6 text-center mt-1">
              {points.map((pt, idx) => (
                <span
                  key={pt.monthKey}
                  className={`text-[11px] font-semibold ${
                    idx === points.length - 1 ? 'text-text-primary' : 'text-text-secondary'
                  }`}
                >
                  {pt.label}
                </span>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
