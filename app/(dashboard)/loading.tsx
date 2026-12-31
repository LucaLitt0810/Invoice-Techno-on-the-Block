export default function DashboardLoading() {
  return (
    <div className="flex h-64 flex-col items-center justify-center gap-4">
      <div className="h-10 w-10 animate-spin rounded-full border border-border border-t-primary" />
      <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-muted-foreground">Daten werden geladen</p>
    </div>
  );
}
