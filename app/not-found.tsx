import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="grid-bg flex min-h-screen items-center justify-center bg-background px-4">
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-border/30 bg-card px-8 py-12 text-center shadow-2xl shadow-black/40">
        <div className="absolute inset-x-0 top-0 h-0.5 bg-signal-blue" />
        <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-muted-foreground">TOTB / Workspace</p>
        <h1 className="mt-5 text-7xl font-black tracking-tight text-foreground">404</h1>
        <h2 className="mt-3 text-xl font-black uppercase tracking-[0.08em] text-foreground">Page Not Found</h2>
        <p className="mx-auto mb-8 mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <Link href="/" className="btn-primary">
          Go Home
        </Link>
      </div>
    </div>
  );
}
