export function LoadingSpinner({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
      <div className="h-9 w-9 rounded-full border-2 border-border border-t-brand-blue border-r-primary-red animate-spin" />
      <p className="text-xs font-medium tracking-wide text-text-secondary">{label}</p>
    </div>
  );
}
