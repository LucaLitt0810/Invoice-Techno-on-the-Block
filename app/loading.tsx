export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="h-10 w-10 animate-spin rounded-full border border-border border-t-primary" />
        <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-muted-foreground">Loading TOTB Workspace</p>
      </div>
    </div>
  );
}
