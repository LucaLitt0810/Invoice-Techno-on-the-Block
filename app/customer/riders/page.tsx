'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Order, DJRider } from '@/types';
import { CalendarIcon, ArrowRightIcon } from '@heroicons/react/24/outline';

interface RiderWithOrder {
  rider: DJRider;
  order: Order;
}

export default function CustomerRidersPage() {
  const { user } = useAuth();
  const supabase = createClient();
  const [riders, setRiders] = useState<RiderWithOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRiders = async () => {
      if (!user) return;
      setLoading(true);
      try {
        // Find customer by auth_user_id
        const { data: customer } = await (supabase as any)
          .from('customers')
          .select('id')
          .eq('auth_user_id', user.id)
          .single();

        if (!customer) {
          setRiders([]);
          return;
        }

        // Get accessible orders
        const { data: accesses } = await (supabase as any)
          .from('order_customer_access')
          .select('order_id')
          .eq('customer_id', customer.id)
          .eq('can_view_rider', true);

        if (!accesses || accesses.length === 0) {
          setRiders([]);
          return;
        }

        const orderIds = (accesses as any[]).map((a: any) => a.order_id);

        // Get riders for these orders
        const { data: ridersData } = await (supabase as any)
          .from('dj_riders')
          .select('*, order:orders(*, dj:djs(id, name), customer:customers(*))')
          .in('order_id', orderIds)
          .eq('status', 'active');

        const mapped = (ridersData || []).map((r: any) => ({
          rider: r as DJRider,
          order: r.order as Order,
        }));

        setRiders(mapped);
      } catch (error) {
        console.error('Error fetching riders:', error);
        toast.error('Failed to load riders');
      } finally {
        setLoading(false);
      }
    };

    fetchRiders();
  }, [user, supabase]);

  if (loading) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-4">
        <div className="h-10 w-10 animate-spin rounded-full border border-border border-t-primary" />
        <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-muted-foreground">Rider werden geladen</span>
      </div>
    );
  }

  if (riders.length === 0) {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-border/20 bg-card px-6 py-20 text-center shadow-lg shadow-black/20">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-signal-blue to-transparent" />
        <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-muted-foreground">Customer portal</p>
        <h1 className="mt-4 text-2xl font-black uppercase tracking-[0.08em] text-foreground">Meine DJ Rider</h1>
        <p className="mt-3 text-sm text-muted-foreground">Es sind aktuell keine Rider für Sie freigegeben.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-border/30 pb-7">
        <div className="mb-3 flex items-center gap-2">
          <span className="h-px w-6 bg-signal-blue" />
          <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-muted-foreground">Customer portal</span>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black uppercase tracking-[0.08em] text-foreground md:text-4xl">Meine DJ Rider</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Hier finden Sie alle für Sie freigegebenen Event-Rider</p>
          </div>
          <div className="rounded-full border border-border/30 bg-card px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
            {riders.length} {riders.length === 1 ? 'Rider' : 'Rider'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {riders.map(({ rider, order }, index) => (
          <Link
            key={rider.id}
            href={`/customer/riders/${rider.id}`}
            className="group relative block overflow-hidden rounded-2xl border border-border/20 bg-card p-5 shadow-lg shadow-black/20 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:bg-primary/[0.03]"
          >
            <div className="mb-8 flex items-center justify-between">
              <span className="text-[9px] font-bold uppercase tracking-[0.22em] text-muted-foreground/60">Rider / {String(index + 1).padStart(2, '0')}</span>
              <span className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Aktiv
              </span>
            </div>
            <div className="mb-6 flex items-start justify-between gap-4">
              <h2 className="text-lg font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                {order.title}
              </h2>
              <ArrowRightIcon className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-all group-hover:translate-x-1 group-hover:text-primary" />
            </div>
            <div className="space-y-2 border-t border-border/20 pt-4">
              {order.dj && (
                <p className="text-xs text-muted-foreground">Artist: <span className="font-medium text-foreground">{order.dj.name}</span></p>
              )}
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <CalendarIcon className="h-3.5 w-3.5" />
                <span>{new Date(order.created_at).toLocaleDateString('de-DE')}</span>
              </div>
            </div>
            <div className="absolute bottom-0 left-0 h-0.5 w-0 bg-primary transition-all duration-500 group-hover:w-full" />
          </Link>
        ))}
      </div>
    </div>
  );
}
