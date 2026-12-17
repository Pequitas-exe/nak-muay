import { Dumbbell } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import type { DisciplineMetric } from '@/utils/dashboardMetrics';

export function DisciplineDistributionChart({
  data,
}: {
  data: DisciplineMetric[];
}) {
  const hasAny = data.some((d) => d.activeStudentsCount > 0);

  return (
    <Card className="h-full">
      <CardHeader>
        <div>
          <CardTitle>Alumnos por Disciplina</CardTitle>
          <CardDescription>
            Membresías activas o por vencer (independientes por disciplina)
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <EmptyState
            icon={Dumbbell}
            title="Sin disciplinas registradas"
            description="Ejecuta el seed inicial o configura tus disciplinas en Configuración."
          />
        ) : (
          <div className="space-y-5">
            {data.map((item) => (
              <div key={item.disciplineId} className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 rounded-full shrink-0 ring-2 ring-border"
                      style={{ backgroundColor: item.colorHex }}
                    />
                    <span className="font-semibold text-text-primary truncate">
                      {item.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 nm-tabular">
                    <span className="font-bold text-text-primary">
                      {item.activeStudentsCount}{' '}
                      <span className="font-normal text-text-secondary">
                        {item.activeStudentsCount === 1 ? 'alumno' : 'alumnos'}
                      </span>
                    </span>
                    <span className="rounded-md border border-border bg-surface-secondary px-1.5 py-0.5 font-mono text-[10px] font-semibold text-text-secondary">
                      {item.percentageOfTotal}%
                    </span>
                  </div>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-secondary border border-border">
                  <div
                    className="h-full rounded-full transition-colors duration-300"
                    style={{
                      width: `${
                        hasAny
                          ? Math.max(
                              item.percentageOfTotal,
                              item.activeStudentsCount > 0 ? 5 : 0,
                            )
                          : 0
                      }%`,
                      backgroundColor: item.colorHex,
                    }}
                  />
                </div>
              </div>
            ))}

            {!hasAny && (
              <p className="pt-2 text-xs text-text-secondary">
                Aún no hay alumnos con membresías activas registradas en estas disciplinas.
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
