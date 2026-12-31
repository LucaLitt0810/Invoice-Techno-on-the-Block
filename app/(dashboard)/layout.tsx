'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import toast from 'react-hot-toast';
import { AuthProvider, useAuth } from './AuthContext';
import { createClient } from '@/lib/supabase/client';
import { useCompany } from '@/hooks/useCompany';
import { Company } from '@/types';
import { 
  HomeIcon, 
  UsersIcon, 
  DocumentTextIcon, 
  ShoppingBagIcon, 
  BuildingOfficeIcon, 
  ShieldCheckIcon,
  BriefcaseIcon,
  UserGroupIcon,
  CalendarDaysIcon,
  ArrowRightOnRectangleIcon,
  ChevronDownIcon,
  PlusIcon,
  Bars3Icon,
  DocumentCheckIcon,
  CalendarIcon,
  ClockIcon,
  BanknotesIcon,
  Cog6ToothIcon
} from '@heroicons/react/24/outline';

// Navigation based on role
const getNavigation = (role: string | undefined) => {
  // DJ role: only see bookings calendar and unavailability
  if (role === 'dj') {
    return [
      { name: 'DJ-Dashboard', href: '/dashboard', icon: HomeIcon },
      { name: 'Bookings', href: '/bookings', icon: CalendarIcon },
      { name: 'My Unavailability', href: '/bookings/unavailability', icon: ClockIcon },
    ];
  }

  // User role: limited access
  if (role === 'user') {
    return [
      { name: 'Customers', href: '/customers', icon: UsersIcon },
      { name: 'Agency', href: '/agency', icon: BriefcaseIcon },
    ];
  }

  // Admin/Manager: see everything
  return [
    { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
    { name: 'Invoices', href: '/invoices', icon: DocumentTextIcon },
    { name: 'Contracts', href: '/contracts', icon: DocumentCheckIcon },
    { name: 'B2B', href: '/b2b', icon: BuildingOfficeIcon },
    { name: 'Agency', href: '/agency', icon: BriefcaseIcon },
    { name: 'DJ Riders', href: '/riders', icon: DocumentCheckIcon },
    { name: 'DJ Bookings', href: '/bookings', icon: CalendarIcon },
    { name: 'Bookkeeping', href: '/bookkeeping', icon: BanknotesIcon },
    { name: 'Personal', href: '/personal', icon: UserGroupIcon },
    { name: 'Meetings', href: '/meetings', icon: CalendarDaysIcon },
    { name: 'Admin', href: '/admin/users', icon: ShieldCheckIcon },
  ];
};

function DashboardLayoutInner({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [companyDropdownOpen, setCompanyDropdownOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();
  const { user, role: userRole, loading: authLoading } = useAuth();
  const { companies, selectedCompany, loading: companyLoading, selectCompany } = useCompany();

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [authLoading, user, router]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    toast.success('Signed out successfully');
    router.push('/login');
  };

  const handleCompanySelect = (company: Company) => {
    selectCompany(company);
    setCompanyDropdownOpen(false);
    toast.success(`Switched to ${company.name}`);
  };

  if (authLoading || companyLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border border-border border-t-primary" />
          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-muted-foreground">Workspace wird geladen</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div aria-hidden="true" className="grid-bg pointer-events-none fixed inset-0 opacity-25 [mask-image:linear-gradient(to_bottom,black,transparent_65%)]" />

      {/* Mobile sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative flex w-72 max-w-[85vw] flex-1 flex-col border-r border-border/30 bg-card shadow-2xl shadow-black">
            <div className="absolute right-0 top-0 -mr-12 pt-4">
              <button
                type="button"
                className="ml-1 flex h-10 w-10 items-center justify-center rounded-xl border border-border/40 bg-card text-muted-foreground transition-colors hover:text-foreground"
                onClick={() => setSidebarOpen(false)}
              >
                <span className="sr-only">Close sidebar</span>
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex h-20 shrink-0 items-center gap-3 border-b border-border/30 px-6">
              <Image src="/assets/logo/totb-mark.webp" alt="TOTB" width={34} height={34} className="opacity-90" />
              <div>
                <div className="text-[9px] font-bold uppercase tracking-[0.24em] text-muted-foreground">Techno on the Block</div>
                <div className="mt-1 text-base font-black uppercase tracking-[0.12em] text-foreground">Workspace</div>
              </div>
            </div>
            <div className="h-0 flex-1 overflow-y-auto py-5">
              <p className="mb-3 px-6 text-[9px] font-bold uppercase tracking-[0.25em] text-muted-foreground/60">Navigation</p>
              <nav className="space-y-1 px-3">
                {getNavigation(userRole).map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      className={`group relative flex items-center rounded-xl px-3 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] transition-all duration-300 ${
                        isActive
                          ? 'bg-primary/10 text-primary'
                          : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
                      }`}
                      onClick={() => setSidebarOpen(false)}
                    >
                      {isActive && <span className="absolute bottom-2 left-0 top-2 w-0.5 bg-signal-blue" />}
                      <item.icon className={`mr-3 h-4 w-4 flex-shrink-0 transition-colors ${isActive ? 'text-primary' : 'text-muted-foreground/70 group-hover:text-foreground'}`} />
                      {item.name}
                    </Link>
                  );
                })}
              </nav>
            </div>
            <div className="flex shrink-0 gap-2 border-t border-border/30 p-4">
              <Link
                href="/settings"
                className={`flex flex-1 items-center justify-center rounded-xl px-3 py-2.5 text-sm transition-all ${
                  pathname === '/settings'
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
                }`}
                onClick={() => setSidebarOpen(false)}
                title="Settings"
              >
                <Cog6ToothIcon className="h-4 w-4" />
              </Link>
              <button
                onClick={() => { setSidebarOpen(false); handleSignOut(); }}
                className="flex flex-1 items-center justify-center rounded-xl px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                title="Sign out"
              >
                <ArrowRightOnRectangleIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Static sidebar for desktop */}
      <div className={`hidden transition-[width] duration-300 md:fixed md:inset-y-0 md:z-40 md:flex md:flex-col ${sidebarCollapsed ? 'md:w-20' : 'md:w-64'}`}>
        <div className="flex min-h-0 flex-1 flex-col border-r border-border/30 bg-card">
          <div className={`flex h-20 shrink-0 items-center border-b border-border/30 ${sidebarCollapsed ? 'justify-center px-3' : 'px-6'}`}>
            <Link href="/" className={`group flex items-center ${sidebarCollapsed ? '' : 'gap-3'}`}>
              <Image src="/assets/logo/totb-mark.webp" alt="TOTB" width={sidebarCollapsed ? 30 : 34} height={sidebarCollapsed ? 30 : 34} className="opacity-90 transition-opacity group-hover:opacity-60" />
              {!sidebarCollapsed && (
                <div>
                  <div className="text-xs font-black uppercase tracking-[0.2em] text-foreground">TOTB</div>
                  <div className="mt-1 text-[9px] font-bold uppercase tracking-[0.24em] text-muted-foreground">Workspace</div>
                </div>
              )}
            </Link>
          </div>
          <div className="flex-1 overflow-y-auto py-5">
            {!sidebarCollapsed && <p className="mb-3 px-6 text-[9px] font-bold uppercase tracking-[0.25em] text-muted-foreground/60">Navigation</p>}
            <nav className="space-y-1 px-3">
              {getNavigation(userRole).map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    title={sidebarCollapsed ? item.name : undefined}
                    className={`group relative flex items-center rounded-xl px-3 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] transition-all duration-300 ${
                      sidebarCollapsed ? 'justify-center' : ''
                    } ${
                      isActive
                        ? 'bg-primary/10 text-primary'
                        : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
                    }`}
                  >
                    {isActive && <span className="absolute bottom-2 left-0 top-2 w-0.5 bg-signal-blue" />}
                    <item.icon className={`h-4 w-4 flex-shrink-0 transition-colors ${isActive ? 'text-primary' : 'text-muted-foreground/70 group-hover:text-foreground'} ${sidebarCollapsed ? '' : 'mr-3'}`} />
                    {!sidebarCollapsed && item.name}
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="shrink-0 border-t border-border/30 p-3">
            {!sidebarCollapsed && (
              <div className="mb-3 rounded-xl bg-white/[0.03] px-3 py-2.5">
                <p className="truncate text-xs font-semibold text-foreground">{user?.email}</p>
                <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.18em] text-signal-blue">{userRole || 'Member'}</p>
              </div>
            )}
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="mb-1 flex w-full items-center justify-center rounded-xl px-3 py-2.5 text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground"
              title={sidebarCollapsed ? 'Expand' : 'Collapse'}
            >
              <svg className={`h-4 w-4 transition-transform duration-300 ${sidebarCollapsed ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
              </svg>
            </button>
            <div className="flex gap-1">
              <Link
                href="/settings"
                title="Settings"
                className={`flex flex-1 items-center justify-center rounded-xl px-3 py-2.5 transition-colors ${
                  pathname === '/settings'
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
                }`}
              >
                <Cog6ToothIcon className="h-4 w-4" />
              </Link>
              <button
                onClick={handleSignOut}
                className="flex flex-1 items-center justify-center rounded-xl px-3 py-2.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                title="Sign out"
              >
                <ArrowRightOnRectangleIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className={`relative flex flex-1 flex-col transition-[padding] duration-300 ${sidebarCollapsed ? 'md:pl-20' : 'md:pl-64'}`}>
        {/* Top header */}
        <div className="sticky top-0 z-30 flex h-16 shrink-0 border-b border-border/30 bg-background/80 backdrop-blur-xl">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-signal-blue/70 to-transparent" />
          <button
            type="button"
            className="border-r border-border/30 px-4 text-muted-foreground transition-colors hover:text-foreground focus:outline-none md:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <span className="sr-only">Open sidebar</span>
            <Bars3Icon className="h-5 w-5" />
          </button>

          <div className="flex flex-1 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="hidden items-center gap-2 sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-signal-blue shadow-[0_0_12px_rgba(0,0,255,0.8)]" />
              <span className="text-[9px] font-bold uppercase tracking-[0.25em] text-muted-foreground">TOTB / Operations</span>
            </div>
            <div className="ml-auto flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="max-w-[240px] truncate text-xs font-medium text-foreground">{user?.email}</p>
                <p className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{userRole || 'Member'} account</p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-primary/20 bg-primary/10">
                <span className="text-xs font-black text-primary">{user?.email?.charAt(0).toUpperCase()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Page content */}
        <main className="relative flex-1">
          <div className="py-8 md:py-10">
            <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <DashboardLayoutInner>{children}</DashboardLayoutInner>
    </AuthProvider>
  );
}
