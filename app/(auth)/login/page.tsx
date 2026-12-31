'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      toast.success('Successfully logged in!');
      router.push('/dashboard');
      router.refresh();
    } catch (error: any) {
      toast.error(error.message || 'Failed to log in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in-up">
      <div className="card-glass">
        <div className="border-b border-border/20 p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <p className="eyebrow"><span className="text-accent">01</span> / Account access</p>
            <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">Auth</span>
          </div>
          <h1 className="auth-title mt-6 text-3xl sm:text-4xl">Sign in</h1>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            Enter your credentials to continue to the collective workspace.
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

          <div>
            <label htmlFor="password" className="label">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                className="h-4 w-4 rounded-none border-input bg-background text-primary focus:ring-0 focus:ring-offset-0"
              />
              <span className="text-xs text-muted-foreground">Remember me</span>
            </label>
            <Link
              href="/reset-password"
              className="text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary group w-full"
          >
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
            {!loading && <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">↗</span>}
          </button>
        </form>
      </div>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        No workspace account?{' '}
        <Link href="/register" className="font-semibold text-foreground underline-offset-4 hover:underline">
          Create account
        </Link>
      </p>
    </div>
  );
}
