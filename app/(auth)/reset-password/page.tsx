'use client';

import { useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { createClient } from '@/lib/supabase/client';

export default function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password/update`,
      });

      if (error) throw error;

      setSent(true);
      toast.success('Password reset instructions sent to your email!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to send reset instructions');
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="card-glass animate-fade-in-up">
        <div className="border-b border-border/20 p-6 sm:p-8">
          <p className="eyebrow"><span className="text-accent">03</span> / Recovery status</p>
          <div className="mt-8 flex h-14 w-14 items-center justify-center border border-accent/40 bg-accent/10">
            <svg className="h-6 w-6 text-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth={1.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="auth-title mt-7 text-3xl sm:text-4xl">Check your email</h1>
        </div>
        <div className="p-6 sm:p-8">
          <p className="text-sm leading-7 text-muted-foreground">
            We&apos;ve sent password reset instructions to{' '}
            <span className="break-all font-medium text-foreground">{email}</span>.
          </p>
          <Link href="/login" className="btn-primary mt-8 w-full">
            Return to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in-up">
      <div className="card-glass">
        <div className="border-b border-border/20 p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <p className="eyebrow"><span className="text-accent">03</span> / Account recovery</p>
            <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">Reset</span>
          </div>
          <h1 className="auth-title mt-6 text-3xl sm:text-4xl">Reset password</h1>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            Enter your email address and we&apos;ll send you instructions to reset your password.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 p-6 sm:p-8">
          <div>
            <label htmlFor="email" className="label">Email Address</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary group w-full"
          >
            <span>{loading ? 'Sending...' : 'Send reset instructions'}</span>
            {!loading && <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">↗</span>}
          </button>

          <div className="border-t border-border/20 pt-5 text-center">
            <Link
              href="/login"
              className="text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              Back to sign in
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
