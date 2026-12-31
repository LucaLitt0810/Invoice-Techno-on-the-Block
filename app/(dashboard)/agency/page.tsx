'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { createClient } from '@/lib/supabase/client';
import { AgencyLead, AGENCY_STATUS_OPTIONS, EmailTeamMember, Order, ORDER_STATUS_OPTIONS, OutreachCity } from '@/types';
import { Booking, BOOKING_STATUS_LABELS, BOOKING_STATUS_COLORS } from '@/types/bookings';
import {
  PlusIcon,
  MagnifyingGlassIcon,
  TrashIcon,
  ArrowTopRightOnSquareIcon,
  CalendarIcon,
  BriefcaseIcon,
  UserGroupIcon,
  XMarkIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  ClipboardDocumentListIcon,
  DocumentTextIcon,
  CurrencyDollarIcon,
  DocumentCheckIcon,
  MapPinIcon,
} from '@heroicons/react/24/outline';

const STATUS_COLORS: Record<string, string> = {
  blue: 'bg-blue-900/30 text-primary border-blue-800',
  yellow: 'bg-yellow-900/30 text-yellow-400 border-yellow-800',
  green: 'bg-green-900/30 text-green-400 border-green-800',
  red: 'bg-red-900/30 text-red-400 border-red-800',
  gray: 'bg-gray-900/30 text-muted-foreground border-gray-800',
};

const ORDER_STATUS_COLORS: Record<string, string> = {
  open: 'bg-blue-900/30 text-primary border-blue-800',
  in_progress: 'bg-yellow-900/30 text-yellow-400 border-yellow-800',
  completed: 'bg-green-900/30 text-green-400 border-green-800',
  cancelled: 'bg-red-900/30 text-red-400 border-red-800',
};

export default function AgencyPage() {
  const [activeTab, setActiveTab] = useState<'leads' | 'bookings' | 'orders'>('leads');
  const [leads, setLeads] = useState<AgencyLead[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const supabase = createClient();

  // Team modal state
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [teamMembers, setTeamMembers] = useState<EmailTeamMember[]>([]);
  const [teamLoading, setTeamLoading] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('Artist Management');

  // City state
  const [cities, setCities] = useState<OutreachCity[]>([]);
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [showCityModal, setShowCityModal] = useState(false);
  const [newCityName, setNewCityName] = useState('');
  const [cityLoading, setCityLoading] = useState(false);
  const [selectedMember, setSelectedMember] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab === 'leads') {
      fetchLeads();
      fetchCities();
    } else if (activeTab === 'bookings') fetchBookings();
    else fetchOrders();
  }, [activeTab]);

  useEffect(() => {
    const channel = supabase
      .channel('outreach_cities_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'outreach_cities' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setCities((prev) => [...prev, payload.new as OutreachCity].sort((a, b) => a.name.localeCompare(b.name)));
          } else if (payload.eventType === 'DELETE') {
            setCities((prev) => prev.filter((c) => c.id !== payload.old.id));
            if (selectedCity === (payload.old as OutreachCity).name) {
              setSelectedCity(null);
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, selectedCity]);

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('agency_leads')
        .select('*, customer:customers(*)')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setLeads(data || []);
    } catch (error) {
      console.error('Error fetching leads:', error);
      toast.error('Failed to load agency leads');
    } finally {
      setLoading(false);
    }
  };

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const { data: bookingsData, error: bookingsError } = await supabase
        .from('bookings')
        .select('*, dj:djs(*)')
        .order('start_date', { ascending: false });

      if (bookingsError) throw bookingsError;

      const { data: customersData } = await supabase.from('customers').select('id, company_name');
      const customerMap = new Map(customersData?.map((c: any) => [c.id, c]) || []);

      const merged = (bookingsData || []).map((b: any) => ({
        ...b,
        customer: b.customer_id ? customerMap.get(b.customer_id) || null : null,
      }));

      setBookings(merged);
    } catch (error) {
      console.error('Error fetching bookings:', error);
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*, customer:customers(*), dj:djs(id, name)')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (error) {
      console.error('Error fetching orders:', error);
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const fetchCities = async () => {
    try {
      const { data, error } = await (supabase.from('outreach_cities') as any)
        .select('*')
        .order('name', { ascending: true });

      if (error) throw error;
      setCities(data || []);
    } catch (error) {
      console.error('Error fetching cities:', error);
      toast.error('Failed to load cities');
    }
  };

  const handleAddCity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCityName.trim()) return;
    const normalized = newCityName.trim();
    if (cities.some((c) => c.name.toLowerCase() === normalized.toLowerCase())) {
      toast.error('City already exists');
      return;
    }
    setCityLoading(true);
    try {
      const { data, error } = await (supabase.from('outreach_cities') as any)
        .insert({ name: normalized })
        .select()
        .single();

      if (error) throw error;
      setCities((prev) => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
      setNewCityName('');
      setShowCityModal(false);
      toast.success('City added');
    } catch (error: any) {
      toast.error(error.message || 'Failed to add city');
    } finally {
      setCityLoading(false);
    }
  };

  const handleDeleteCity = async (id: string) => {
    if (!confirm('Remove this city?')) return;
    try {
      const city = cities.find((c) => c.id === id);
      const { error } = await (supabase.from('outreach_cities') as any).delete().eq('id', id);
      if (error) throw error;
      setCities((prev) => prev.filter((c) => c.id !== id));
      if (city && selectedCity === city.name) setSelectedCity(null);
      toast.success('City removed');
    } catch (error: any) {
      toast.error(error.message || 'Failed to remove city');
    }
  };

  const fetchTeam = async () => {
    setTeamLoading(true);
    try {
      const { data, error } = await supabase
        .from('email_team_members')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (error) throw error;
      setTeamMembers(data || []);
    } catch (error) {
      console.error('Error fetching team:', error);
      toast.error('Failed to load team members');
    } finally {
      setTeamLoading(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    try {
      const maxOrder = teamMembers.length > 0
        ? Math.max(...teamMembers.map((m) => m.sort_order ?? 0))
        : -1;
      const { data, error } = await (supabase.from('email_team_members') as any)
        .insert({
          name: newMemberName.trim(),
          email: newMemberEmail.trim() || null,
          role: newMemberRole.trim(),
          sort_order: maxOrder + 1,
        })
        .select()
        .single();

      if (error) throw error;
      setTeamMembers((prev) => [...prev, data].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)));
      setNewMemberName('');
      setNewMemberEmail('');
      setNewMemberRole('Artist Management');
      toast.success('Team member added');
    } catch (error: any) {
      toast.error(error.message || 'Failed to add member');
    }
  };

  const handleMoveMember = async (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= teamMembers.length) return;

    const updated = [...teamMembers];
    const temp = updated[index];
    updated[index] = updated[newIndex];
    updated[newIndex] = temp;

    const reordered = updated.map((m, i) => ({ ...m, sort_order: i }));
    setTeamMembers(reordered);

    try {
      const a = reordered[index];
      const b = reordered[newIndex];
      await (supabase.from('email_team_members') as any)
        .update({ sort_order: a.sort_order })
        .eq('id', a.id);
      await (supabase.from('email_team_members') as any)
        .update({ sort_order: b.sort_order })
        .eq('id', b.id);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update order');
    }
  };

  const handleDeleteMember = async (id: string) => {
    if (!confirm('Remove this team member?')) return;
    try {
      const { error } = await (supabase.from('email_team_members') as any)
        .update({ is_active: false })
        .eq('id', id);

      if (error) throw error;
      setTeamMembers((prev) => prev.filter((m) => m.id !== id));
      toast.success('Team member removed');
    } catch (error: any) {
      toast.error(error.message || 'Failed to remove member');
    }
  };

  const openTeamModal = () => {
    setShowTeamModal(true);
    fetchTeam();
  };

  const handleDeleteLead = async (id: string) => {
    if (!confirm('Are you sure you want to delete this lead?')) return;
    try {
      const { error } = await (supabase.from('agency_leads') as any).delete().eq('id', id);
      if (error) throw error;
      setLeads((prev) => prev.filter((l) => l.id !== id));
      toast.success('Lead deleted successfully');
    } catch (error) {
      console.error('Error deleting lead:', error);
      toast.error('Failed to delete lead');
    }
  };

  const handleDeleteOrder = async (id: string) => {
    if (!confirm('Are you sure you want to delete this order? All linked invoices, contracts and bookings will remain but be unlinked.')) return;
    try {
      const { error } = await (supabase.from('orders') as any).delete().eq('id', id);
      if (error) throw error;
      setOrders((prev) => prev.filter((o) => o.id !== id));
      toast.success('Order deleted successfully');
    } catch (error) {
      console.error('Error deleting order:', error);
      toast.error('Failed to delete order');
    }
  };

  const getStatusLabel = (status: string) =>
    AGENCY_STATUS_OPTIONS.find((o) => o.value === status)?.label || status;

  const getStatusColor = (status: string) => {
    const color = AGENCY_STATUS_OPTIONS.find((o) => o.value === status)?.color || 'blue';
    return STATUS_COLORS[color] || STATUS_COLORS.blue;
  };

  const getOrderStatusLabel = (status: string) =>
    ORDER_STATUS_OPTIONS.find((o) => o.value === status)?.label || status;

  const getOrderStatusColor = (status: string) => {
    return ORDER_STATUS_COLORS[status] || STATUS_COLORS.blue;
  };

  const filteredLeads = leads.filter((lead) => {
    const matchesSearch =
      lead.company_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.contact_person?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCity = !selectedCity || lead.city === selectedCity;
    const matchesMember = !selectedMember || lead.user_email === selectedMember;
    return matchesSearch && matchesCity && matchesMember;
  });

  const filteredBookings = bookings.filter(
    (b) =>
      b.event_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.location?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.client_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredOrders = orders.filter(
    (o) =>
      o.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.customer?.company_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getActionButton = () => {
    if (activeTab === 'leads') {
      return (
        <Link
          href="/agency/new"
          className="inline-flex items-center px-4 py-2 border border-white bg-white text-black hover:bg-transparent hover:text-foreground transition-colors text-sm font-medium uppercase tracking-wider"
        >
          <PlusIcon className="-ml-1 mr-2 h-5 w-5" />
          New Lead
        </Link>
      );
    }
    if (activeTab === 'bookings') {
      return (
        <Link
          href="/bookings"
          className="inline-flex items-center px-4 py-2 border border-white bg-white text-black hover:bg-transparent hover:text-foreground transition-colors text-sm font-medium uppercase tracking-wider"
        >
          <CalendarIcon className="-ml-1 mr-2 h-5 w-5" />
          Open Calendar
        </Link>
      );
    }
    return (
      <Link
        href="/agency/orders/new"
        className="inline-flex items-center px-4 py-2 border border-white bg-white text-black hover:bg-transparent hover:text-foreground transition-colors text-sm font-medium uppercase tracking-wider"
      >
        <PlusIcon className="-ml-1 mr-2 h-5 w-5" />
        New Order
      </Link>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="md:flex md:items-center md:justify-between">
        <div className="flex-1 min-w-0">
          <h2 className="page-title text-3xl">Agency</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage leads, bookings and orders in one place.
          </p>
        </div>
        <div className="mt-4 flex md:mt-0 md:ml-4 gap-3">
          <button
            onClick={openTeamModal}
            className="inline-flex items-center px-4 py-2 border border-white/30 text-foreground hover:bg-white hover:text-black transition-colors text-sm font-medium uppercase tracking-wider"
          >
            <UserGroupIcon className="-ml-1 mr-2 h-5 w-5" />
            Edit Team
          </button>
          {getActionButton()}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border/30">
        <button
          onClick={() => setActiveTab('leads')}
          className={`px-6 py-3 text-sm font-medium uppercase tracking-wider transition-colors flex items-center gap-2 ${
            activeTab === 'leads'
              ? 'text-foreground border-b-2 border-white'
              : 'text-muted-foreground hover:text-foreground/80'
          }`}
        >
          <BriefcaseIcon className="h-4 w-4" />
          Leads
        </button>
        <button
          onClick={() => setActiveTab('bookings')}
          className={`px-6 py-3 text-sm font-medium uppercase tracking-wider transition-colors flex items-center gap-2 ${
            activeTab === 'bookings'
              ? 'text-foreground border-b-2 border-white'
              : 'text-muted-foreground hover:text-foreground/80'
          }`}
        >
          <CalendarIcon className="h-4 w-4" />
          Bookings
        </button>
        <button
          onClick={() => setActiveTab('orders')}
          className={`px-6 py-3 text-sm font-medium uppercase tracking-wider transition-colors flex items-center gap-2 ${
            activeTab === 'orders'
              ? 'text-foreground border-b-2 border-white'
              : 'text-muted-foreground hover:text-foreground/80'
          }`}
        >
          <ClipboardDocumentListIcon className="h-4 w-4" />
          Auftragsservice
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <MagnifyingGlassIcon className="h-5 w-5 text-muted-foreground" />
        </div>
        <input
          type="text"
          className="input pl-10"
          placeholder={
            activeTab === 'leads'
              ? 'Search leads by company, email, or contact person...'
              : activeTab === 'bookings'
              ? 'Search bookings by event, location, or client...'
              : 'Search orders by title or customer...'
          }
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Cities */}
      {activeTab === 'leads' && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowCityModal(true)}
            className="inline-flex items-center px-3 py-1.5 border border-white/30 text-foreground hover:bg-white hover:text-black transition-colors text-xs font-medium uppercase tracking-wider"
          >
            <PlusIcon className="-ml-0.5 mr-1.5 h-4 w-4" />
            Stadt
          </button>
          {cities.map((city) => {
            const count = leads.filter((l) => l.city === city.name).length;
            const isActive = selectedCity === city.name;
            return (
              <button
                key={city.id}
                onClick={() => setSelectedCity(isActive ? null : city.name)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  isActive
                    ? 'bg-blue-900/30 text-primary border-blue-800'
                    : 'bg-card text-muted-foreground border-border/30 hover:border-white/30'
                }`}
              >
                <MapPinIcon className="h-3.5 w-3.5" />
                {city.name}
                <span className={isActive ? 'text-blue-300' : 'text-muted-foreground'}>({count})</span>
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteCity(city.id);
                  }}
                  className="ml-0.5 text-muted-foreground hover:text-red-400 cursor-pointer"
                >
                  <XMarkIcon className="h-3 w-3" />
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Members */}
      {activeTab === 'leads' && (
        <div className="flex flex-wrap items-center gap-2">
          {Array.from(new Set(leads.map((l) => l.user_email).filter((e): e is string => Boolean(e)))).map((email) => {
            const count = leads.filter((l) => l.user_email === email).length;
            const isActive = selectedMember === email;
            return (
              <button
                key={email}
                onClick={() => setSelectedMember(isActive ? null : email)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  isActive
                    ? 'bg-purple-900/30 text-purple-400 border-purple-800'
                    : 'bg-card text-muted-foreground border-border/30 hover:border-white/30'
                }`}
              >
                <UserGroupIcon className="h-3.5 w-3.5" />
                {email}
                <span className={isActive ? 'text-purple-300' : 'text-muted-foreground'}>({count})</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Leads Tab */}
      {activeTab === 'leads' && (
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-border/30">
                <th className="table-cell text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Company</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Contact</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Created By</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Customer</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Created</th>
                <th className="table-cell text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="table-cell text-center text-muted-foreground py-8">
                    {searchQuery ? 'No leads match your search.' : 'No leads yet. Create your first lead to get started.'}
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => (
                  <tr key={lead.id} className="border-b border-border/30 hover:bg-card/50">
                    <td className="table-cell">
                      <Link href={`/agency/${lead.id}`} className="text-foreground font-medium hover:underline">
                        {lead.company_name}
                      </Link>
                      <p className="text-sm text-muted-foreground">{lead.city}, {lead.country}</p>
                    </td>
                    <td className="table-cell">
                      <p className="text-foreground">{lead.contact_person || '-'}</p>
                      <p className="text-sm text-muted-foreground">{lead.email}</p>
                    </td>
                    <td className="table-cell">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(lead.status)}`}>
                        {getStatusLabel(lead.status)}
                      </span>
                    </td>
                    <td className="table-cell text-muted-foreground text-sm">
                      {lead.user_email || 'Unknown'}
                    </td>
                    <td className="table-cell">
                      {lead.customer ? (
                        <Link
                          href={`/customer-detail/${lead.customer_id}`}
                          className="inline-flex items-center text-sm text-primary hover:text-accent"
                        >
                          {lead.customer.company_name}
                          <ArrowTopRightOnSquareIcon className="ml-1 h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <span className="text-sm text-muted-foreground">-</span>
                      )}
                    </td>
                    <td className="table-cell text-muted-foreground">
                      {new Date(lead.created_at).toLocaleDateString('de-DE')}
                    </td>
                    <td className="table-cell text-right">
                      <button
                        onClick={() => handleDeleteLead(lead.id)}
                        className="text-red-400 hover:text-red-300 transition-colors"
                        title="Delete lead"
                      >
                        <TrashIcon className="h-5 w-5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Bookings Tab */}
      {activeTab === 'bookings' && (
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-border/30">
                <th className="table-cell text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Event</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Date</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Location</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">DJ</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</th>
                <th className="table-cell text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Fee</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="table-cell text-center text-muted-foreground py-8">
                    {searchQuery ? 'No bookings match your search.' : 'No bookings yet.'}
                  </td>
                </tr>
              ) : (
                filteredBookings.map((booking) => (
                  <tr key={booking.id} className="border-b border-border/30 hover:bg-card/50">
                    <td className="table-cell">
                      <p className="text-foreground font-medium">{booking.event_name}</p>
                      {booking.client_name && (
                        <p className="text-sm text-muted-foreground">{booking.client_name}</p>
                      )}
                    </td>
                    <td className="table-cell text-muted-foreground">
                      {new Date(booking.start_date).toLocaleDateString('de-DE')}
                    </td>
                    <td className="table-cell text-muted-foreground">
                      {booking.location || '-'}
                    </td>
                    <td className="table-cell text-muted-foreground">
                      {booking.dj?.name || '-'}
                    </td>
                    <td className="table-cell">
                      <span
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border"
                        style={{
                          borderColor: BOOKING_STATUS_COLORS[booking.status],
                          color: BOOKING_STATUS_COLORS[booking.status],
                          backgroundColor: `${BOOKING_STATUS_COLORS[booking.status]}20`,
                        }}
                      >
                        {BOOKING_STATUS_LABELS[booking.status]}
                      </span>
                    </td>
                    <td className="table-cell text-right text-foreground">
                      {booking.fee?.toFixed(2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Orders Tab */}
      {activeTab === 'orders' && (
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-border/30">
                <th className="table-cell text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Order</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Customer</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Budget</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Created</th>
                <th className="table-cell text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="table-cell text-center text-muted-foreground py-8">
                    {searchQuery ? 'No orders match your search.' : 'No orders yet. Create your first order to get started.'}
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="border-b border-border/30 hover:bg-card/50">
                    <td className="table-cell">
                      <Link href={`/agency/orders/${order.id}`} className="text-foreground font-medium hover:underline">
                        {order.title}
                      </Link>
                      {order.dj && (
                        <p className="text-sm text-muted-foreground">DJ: {order.dj.name}</p>
                      )}
                      {order.description && (
                        <p className="text-sm text-muted-foreground truncate max-w-[250px]">{order.description}</p>
                      )}
                    </td>
                    <td className="table-cell">
                      {order.customer ? (
                        <Link
                          href={`/customer-detail/${order.customer_id}`}
                          className="inline-flex items-center text-sm text-primary hover:text-accent"
                        >
                          {order.customer.company_name}
                          <ArrowTopRightOnSquareIcon className="ml-1 h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <span className="text-sm text-muted-foreground">-</span>
                      )}
                    </td>
                    <td className="table-cell">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getOrderStatusColor(order.status)}`}>
                        {getOrderStatusLabel(order.status)}
                      </span>
                    </td>
                    <td className="table-cell text-muted-foreground">
                      {order.total_budget ? `${order.total_budget.toFixed(2)}` : '-'}
                    </td>
                    <td className="table-cell text-muted-foreground">
                      {new Date(order.created_at).toLocaleDateString('de-DE')}
                    </td>
                    <td className="table-cell text-right">
                      <button
                        onClick={() => handleDeleteOrder(order.id)}
                        className="text-red-400 hover:text-red-300 transition-colors"
                        title="Delete order"
                      >
                        <TrashIcon className="h-5 w-5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Team Modal */}
      {showTeamModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-xl bg-card border border-border/30 overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-border/30">
              <h3 className="text-lg font-bold text-foreground uppercase tracking-tight">Email Team</h3>
              <button onClick={() => setShowTeamModal(false)} className="text-muted-foreground hover:text-foreground">
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-5 max-h-[60vh] overflow-y-auto">
              {/* Add Member */}
              <form onSubmit={handleAddMember} className="space-y-3">
                <p className="text-sm font-medium text-foreground/80">Add Team Member</p>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Name *"
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    required
                    className="input text-sm"
                  />
                  <input
                    type="email"
                    placeholder="Email"
                    value={newMemberEmail}
                    onChange={(e) => setNewMemberEmail(e.target.value)}
                    className="input text-sm"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Role"
                  value={newMemberRole}
                  onChange={(e) => setNewMemberRole(e.target.value)}
                  className="input text-sm w-full"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#2563eb] px-4 py-2 text-sm font-medium text-foreground hover:opacity-90"
                >
                  Add Member
                </button>
              </form>

              {/* Member List */}
              <div>
                <p className="text-sm font-medium text-foreground/80 mb-3">Active Members ({teamMembers.length})</p>
                {teamLoading ? (
                  <div className="flex justify-center py-4">
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#2563eb] border-t-transparent" />
                  </div>
                ) : teamMembers.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">No team members yet.</p>
                ) : (
                  <div className="space-y-2">
                    {teamMembers.map((m, idx) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between rounded-lg bg-background border border-white/5 px-4 py-3"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex flex-col gap-0.5">
                            <button
                              onClick={() => handleMoveMember(idx, 'up')}
                              disabled={idx === 0}
                              className="text-muted-foreground hover:text-foreground disabled:opacity-20 disabled:hover:text-muted-foreground transition-colors"
                              title="Move up"
                            >
                              <ChevronUpIcon className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleMoveMember(idx, 'down')}
                              disabled={idx === teamMembers.length - 1}
                              className="text-muted-foreground hover:text-foreground disabled:opacity-20 disabled:hover:text-muted-foreground transition-colors"
                              title="Move down"
                            >
                              <ChevronDownIcon className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-foreground">{m.name}</p>
                            <p className="text-xs text-muted-foreground">{m.role}{m.email ? ` · ${m.email}` : ''}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteMember(m.id)}
                          className="text-muted-foreground hover:text-red-400 transition-colors"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* City Modal */}
      {showCityModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-xl bg-card border border-border/30 overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-border/30">
              <h3 className="text-lg font-bold text-foreground uppercase tracking-tight">Stadt hinzufügen</h3>
              <button onClick={() => setShowCityModal(false)} className="text-muted-foreground hover:text-foreground">
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <form onSubmit={handleAddCity} className="space-y-3">
                <input
                  type="text"
                  placeholder="Stadtname"
                  value={newCityName}
                  onChange={(e) => setNewCityName(e.target.value)}
                  required
                  className="input text-sm w-full"
                />
                <button
                  type="submit"
                  disabled={cityLoading}
                  className="w-full rounded-lg bg-[#2563eb] px-4 py-2 text-sm font-medium text-foreground hover:opacity-90 disabled:opacity-50"
                >
                  {cityLoading ? 'Speichern...' : 'Hinzufügen'}
                </button>
              </form>

              <div>
                <p className="text-sm font-medium text-foreground/80 mb-2">Eingetragene Städte ({cities.length})</p>
                {cities.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">Noch keine Städte eingetragen.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {cities.map((city) => (
                      <span
                        key={city.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-background text-muted-foreground border border-white/5"
                      >
                        {city.name}
                        <button
                          onClick={() => handleDeleteCity(city.id)}
                          className="text-muted-foreground hover:text-red-400 transition-colors"
                        >
                          <XMarkIcon className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
