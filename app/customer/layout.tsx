'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { ArrowRightOnRectangleIcon } from '@heroicons/react/24/outline';

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push('/login');
      return;
    }

    const onboardingComplete = user.user_metadata?.onboarding_complete === true;
    const isOnboardingPage = pathname === '/customer/onboarding';

    if (!onboardingComplete && !isOnboardingPage) {
      router.push('/customer/onboarding');
      return;
    }

    if (onboardingComplete && isOnboardingPage) {
      router.push('/customer/riders');
      return;
    }

    setChecked(true);
  }, [user, authLoading, pathname, router]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  if (authLoading || !checked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border border-border border-t-primary" />
          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-muted-foreground">Portal wird geladen</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div aria-hidden="true" className="grid-bg pointer-events-none fixed inset-0 opacity-25 [mask-image:linear-gradient(to_bottom,black,transparent_65%)]" />
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border/30 bg-background/80 backdrop-blur-xl">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-signal-blue/70 to-transparent" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-20 items-center justify-between gap-4">
            <Link href="/customer/riders" className="group flex items-center gap-3">
              <Image src="/assets/logo/totb-mark.webp" alt="TOTB" width={38} height={38} className="opacity-90 transition-opacity group-hover:opacity-60" />
              <span>
                <span className="block text-[9px] font-bold uppercase tracking-[0.25em] text-muted-foreground transition-colors group-hover:text-foreground">Techno on the Block</span>
                <span className="mt-1 block text-sm font-black uppercase tracking-[0.14em] text-foreground">Rider Portal</span>
              </span>
            </Link>
            <div className="flex items-center gap-3 sm:gap-5">
              <div className="hidden text-right sm:block">
                <p className="max-w-[240px] truncate text-xs font-medium text-foreground">{user?.email}</p>
                <p className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.18em] text-signal-blue">Customer access</p>
              </div>
              <div className="hidden h-8 w-px bg-border/40 sm:block" />
              <button
                onClick={handleSignOut}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-border/40 text-muted-foreground transition-all hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
                title="Abmelden"
              >
                <ArrowRightOnRectangleIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-10 lg:px-8">
        {children}
      </main>
    </div>
  );
}
