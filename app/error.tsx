'use client';

import { useEffect } from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="grid-bg flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-destructive/30 bg-card p-8 text-center shadow-2xl shadow-black/40">
        <p className="mb-4 text-[10px] font-bold uppercase tracking-[0.25em] text-destructive">System interruption</p>
        <h2 className="text-2xl font-black uppercase tracking-[0.08em] text-foreground">
          Something went wrong
        </h2>
        <p className="mb-8 mt-3 text-sm leading-relaxed text-muted-foreground">
          We apologize for the inconvenience. Please try again.
        </p>
        <button onClick={reset} className="btn-primary">
          Try Again
        </button>
      </div>
    </div>
  );
}
