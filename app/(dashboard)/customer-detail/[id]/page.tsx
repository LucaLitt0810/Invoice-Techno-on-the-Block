'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { createClient } from '@/lib/supabase/client';
import { Customer, Invoice, Contract } from '@/types';
import { Booking } from '@/types/bookings';
import { AgencyLead } from '@/types';
import {
  ArrowLeftIcon,
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  BanknotesIcon,
  DocumentTextIcon,
  CalendarIcon,
  BriefcaseIcon,
  PlusIcon,
  ArrowTopRightOnSquareIcon,
  EyeIcon,
} from '@heroicons/react/24/outline';
import { CONTRACT_STATUS_LABELS } from '@/types/contracts';
import { BOOKING_STATUS_LABELS, BOOKING_STATUS_COLORS } from '@/types/bookings';

export default function CustomerDetailPage() {
  const router = useRouter();
  const params = useParams();
  const supabase = createClient();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [leads, setLeads] = useState<AgencyLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [defaultPassword, setDefaultPassword] = useState('');
  const [creatingLogin, setCreatingLogin] = useState(false);

  useEffect(() => {
    if (params.id) fetchAll();
  }, [params.id]);

  const fetchAll = async () => {
    try {
      // Customer
      const { data: cust, error: custErr } = await supabase
        .from('customers')
        .select('*')
        .eq('id', params.id)
        .single();
      if (custErr || !cust) {
        toast.error('Customer not found');
        router.push('/customers');
        return;
      }
      setCustomer(cust);

      // Invoices
      const { data: invData } = await supabase
        .from('invoices')
        .select('*')
        .eq('customer_id', params.id)
        .order('invoice_date', { ascending: false });
      setInvoices(invData || []);

      // Contracts
      const { data: contData } = await supabase
        .from('contracts')
        .select('*')
        .eq('customer_id', params.id)
        .order('created_at', { ascending: false });
      setContracts(contData || []);

      // Bookings
      const { data: bookData } = await supabase
        .from('bookings')
        .select('*')
        .eq('customer_id', params.id)
        .order('start_date', { ascending: false });
      setBookings(bookData || []);

      // Agency Leads
      const { data: leadData } = await supabase
        .from('agency_leads')
        .select('*')
        .eq('customer_id', params.id)
        .order('created_at', { ascending: false });
      setLeads(leadData || []);
    } catch (error) {
      console.error('Error fetching customer data:', error);
      toast.error('Failed to load customer data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">Customer not found.</p>
        <Link href="/customers" className="text-primary hover:text-accent mt-2 inline-block">
          Back to Customers
        </Link>
      </div>
    );
  }

  const totalInvoiced = invoices.reduce((sum, inv) => sum + (inv.total || 0), 0);
  const totalPaid = invoices
    .filter((inv) => inv.status === 'paid')
    .reduce((sum, inv) => sum + (inv.total || 0), 0);
  const totalOpen = totalInvoiced - totalPaid;

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <Link href="/customers" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-2">
          <ArrowLeftIcon className="mr-1 h-4 w-4" />
          Back to Customers
        </Link>
        <div className="md:flex md:items-center md:justify-between">
          <div className="flex-1 min-w-0">
            <h2 className="page-title text-3xl">{customer.company_name}</h2>
            <p className="text-sm text-muted-foreground mt-1">{customer.customer_number}</p>
          </div>
          <div className="mt-4 md:mt-0 flex gap-3">
            {customer.auth_user_id ? (
              <span className="inline-flex items-center px-3 py-2 bg-green-900/30 text-green-400 border border-green-800 rounded-lg text-xs font-medium uppercase tracking-wider">
                Login aktiv
              </span>
            ) : (
              <button
                onClick={() => setShowLoginModal(true)}
                className="inline-flex items-center px-3 py-2 bg-primary text-primary-foreground rounded-lg text-xs font-medium uppercase tracking-wider hover:bg-primary/90 transition-colors"
              >
                Create Login
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link
          href={`/invoices/new?customer_id=${customer.id}`}
          className="flex items-center justify-center px-4 py-3 border border-white/30 text-foreground hover:bg-white hover:text-black transition-colors text-xs font-medium uppercase tracking-wider"
        >
          <PlusIcon className="mr-1.5 h-4 w-4" />
          Invoice
        </Link>
        <Link
          href={`/contracts/new?customer_id=${customer.id}`}
          className="flex items-center justify-center px-4 py-3 border border-white/30 text-foreground hover:bg-white hover:text-black transition-colors text-xs font-medium uppercase tracking-wider"
        >
          <PlusIcon className="mr-1.5 h-4 w-4" />
          Contract
        </Link>
        <Link
          href={`/bookings?customer_id=${customer.id}`}
          className="flex items-center justify-center px-4 py-3 border border-white/30 text-foreground hover:bg-white hover:text-black transition-colors text-xs font-medium uppercase tracking-wider"
        >
          <PlusIcon className="mr-1.5 h-4 w-4" />
          Booking
        </Link>
        <Link
          href={`/agency/new?customer_id=${customer.id}`}
          className="flex items-center justify-center px-4 py-3 border border-white/30 text-foreground hover:bg-white hover:text-black transition-colors text-xs font-medium uppercase tracking-wider"
        >
          <PlusIcon className="mr-1.5 h-4 w-4" />
          Lead
        </Link>
      </div>

      {/* Customer Info + Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card bg-card md:col-span-2">
          <div className="card-body space-y-4">
            <h3 className="text-lg font-medium text-foreground">Contact Information</h3>
            <dl className="space-y-3">
              <div className="flex items-start gap-3">
                <EnvelopeIcon className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div>
                  <dt className="text-xs text-muted-foreground uppercase">Email</dt>
                  <dd className="text-foreground">
                    <a href={`mailto:${customer.email}`} className="hover:text-accent">{customer.email}</a>
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <PhoneIcon className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div>
                  <dt className="text-xs text-muted-foreground uppercase">Phone</dt>
                  <dd className="text-foreground">{customer.phone || '-'}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPinIcon className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div>
                  <dt className="text-xs text-muted-foreground uppercase">Address</dt>
                  <dd className="text-foreground">{customer.street}, {customer.postal_code} {customer.city}, {customer.country}</dd>
                </div>
              </div>
              {customer.contact_person && (
                <div className="flex items-start gap-3">
                  <EyeIcon className="h-4 w-4 text-muted-foreground mt-0.5" />
                  <div>
                    <dt className="text-xs text-muted-foreground uppercase">Contact Person</dt>
                    <dd className="text-foreground">{customer.contact_person}</dd>
                  </div>
                </div>
              )}
            </dl>
          </div>
        </div>

        <div className="card bg-card">
          <div className="card-body space-y-4">
            <h3 className="text-lg font-medium text-foreground">Finance Overview</h3>
            <div className="space-y-3">
              <div>
                <dt className="text-xs text-muted-foreground uppercase">Total Invoiced</dt>
                <dd className="text-xl font-bold text-foreground">{totalInvoiced.toFixed(2)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground uppercase">Total Paid</dt>
                <dd className="text-xl font-bold text-green-400">{totalPaid.toFixed(2)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground uppercase">Open Amount</dt>
                <dd className="text-xl font-bold text-yellow-400">{totalOpen.toFixed(2)}</dd>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Invoices */}
      <div className="card bg-card">
        <div className="card-body space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium text-foreground flex items-center gap-2">
              <DocumentTextIcon className="h-5 w-5" />
              Invoices ({invoices.length})
            </h3>
            <Link
              href={`/invoices/new?customer_id=${customer.id}`}
              className="inline-flex items-center px-3 py-1.5 border border-white/30 text-foreground hover:bg-white hover:text-black transition-colors text-xs font-medium uppercase tracking-wider"
            >
              <PlusIcon className="mr-1 h-3 w-3" />
              New
            </Link>
          </div>
          {invoices.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">No invoices yet.</p>
          ) : (
            <div className="space-y-2">
              {invoices.map((inv) => (
                <Link
                  key={inv.id}
                  href={`/invoices/${inv.id}`}
                  className="flex items-center justify-between p-3 border border-border/30 rounded-sm hover:border-white transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-medium text-foreground">{inv.invoice_number}</span>
                    <span className="text-xs text-muted-foreground">{new Date(inv.invoice_date).toLocaleDateString('de-DE')}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full border ${
                      inv.status === 'paid' ? 'bg-green-900/30 text-green-400 border-green-800' :
                      inv.status === 'overdue' ? 'bg-red-900/30 text-red-400 border-red-800' :
                      inv.status === 'sent' ? 'bg-blue-900/30 text-primary border-blue-800' :
                      'bg-gray-900/30 text-muted-foreground border-gray-800'
                    }`}>
                      {inv.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-foreground">{inv.total?.toFixed(2)} {inv.currency}</span>
                    <ArrowTopRightOnSquareIcon className="h-4 w-4 text-muted-foreground" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Contracts */}
      <div className="card bg-card">
        <div className="card-body space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium text-foreground flex items-center gap-2">
              <DocumentTextIcon className="h-5 w-5" />
              Contracts ({contracts.length})
            </h3>
            <Link
              href={`/contracts/new?customer_id=${customer.id}`}
              className="inline-flex items-center px-3 py-1.5 border border-white/30 text-foreground hover:bg-white hover:text-black transition-colors text-xs font-medium uppercase tracking-wider"
            >
              <PlusIcon className="mr-1 h-3 w-3" />
              New
            </Link>
          </div>
          {contracts.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">No contracts yet.</p>
          ) : (
            <div className="space-y-2">
              {contracts.map((cont) => (
                <Link
                  key={cont.id}
                  href={`/contracts/${cont.id}`}
                  className="flex items-center justify-between p-3 border border-border/30 rounded-sm hover:border-white transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-medium text-foreground">{cont.title}</span>
                    <span className="text-xs text-muted-foreground">{cont.contract_number}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full border ${
                      cont.status === 'accepted' ? 'bg-green-900/30 text-green-400 border-green-800' :
                      cont.status === 'sent' ? 'bg-blue-900/30 text-primary border-blue-800' :
                      cont.status === 'rejected' ? 'bg-red-900/30 text-red-400 border-red-800' :
                      'bg-gray-900/30 text-muted-foreground border-gray-800'
                    }`}>
                      {CONTRACT_STATUS_LABELS[cont.status]}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-foreground">{cont.fee?.toFixed(2)} {cont.currency}</span>
                    <ArrowTopRightOnSquareIcon className="h-4 w-4 text-muted-foreground" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bookings */}
      <div className="card bg-card">
        <div className="card-body space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium text-foreground flex items-center gap-2">
              <CalendarIcon className="h-5 w-5" />
              Bookings ({bookings.length})
            </h3>
            <Link
              href={`/bookings?customer_id=${customer.id}`}
              className="inline-flex items-center px-3 py-1.5 border border-white/30 text-foreground hover:bg-white hover:text-black transition-colors text-xs font-medium uppercase tracking-wider"
            >
              <PlusIcon className="mr-1 h-3 w-3" />
              New
            </Link>
          </div>
          {bookings.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">No bookings yet.</p>
          ) : (
            <div className="space-y-2">
              {bookings.map((book) => (
                <div
                  key={book.id}
                  className="flex items-center justify-between p-3 border border-border/30 rounded-sm"
                >
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-medium text-foreground">{book.event_name}</span>
                    <span className="text-xs text-muted-foreground">{new Date(book.start_date).toLocaleDateString('de-DE')}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full border" style={{ borderColor: BOOKING_STATUS_COLORS[book.status], color: BOOKING_STATUS_COLORS[book.status], backgroundColor: `${BOOKING_STATUS_COLORS[book.status]}20` }}>
                      {BOOKING_STATUS_LABELS[book.status]}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-foreground">{book.fee?.toFixed(2)}</span>
                    <span className="text-xs text-muted-foreground">{book.location}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Agency Leads */}
      <div className="card bg-card">
        <div className="card-body space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium text-foreground flex items-center gap-2">
              <BriefcaseIcon className="h-5 w-5" />
              Agency Leads ({leads.length})
            </h3>
            <Link
              href={`/agency/new?customer_id=${customer.id}`}
              className="inline-flex items-center px-3 py-1.5 border border-white/30 text-foreground hover:bg-white hover:text-black transition-colors text-xs font-medium uppercase tracking-wider"
            >
              <PlusIcon className="mr-1 h-3 w-3" />
              New
            </Link>
          </div>
          {leads.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">No agency leads yet.</p>
          ) : (
            <div className="space-y-2">
              {leads.map((lead) => (
                <Link
                  key={lead.id}
                  href={`/agency/${lead.id}`}
                  className="flex items-center justify-between p-3 border border-border/30 rounded-sm hover:border-white transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-medium text-foreground">{lead.company_name}</span>
                    <span className="text-xs text-muted-foreground">{lead.contact_person || '-'}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full border ${
                      lead.status === 'closed' ? 'bg-green-900/30 text-green-400 border-green-800' :
                      lead.status === 'negotiation' ? 'bg-orange-900/30 text-orange-400 border-orange-800' :
                      'bg-blue-900/30 text-primary border-blue-800'
                    }`}>
                      {lead.status}
                    </span>
                  </div>
                  <ArrowTopRightOnSquareIcon className="h-4 w-4 text-muted-foreground" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Login Modal */}
      {showLoginModal && customer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-xl bg-card border border-border/30 p-6">
            <h3 className="text-lg font-bold text-foreground uppercase tracking-tight mb-2">
              Login für {customer.company_name}
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              Erstelle ein Login für diesen Kunden. Ein Default-Passwort wird festgelegt und der Kunde erhält eine E-Mail mit Login-Link und Hinweis, das Passwort zu ändern.
            </p>
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-muted-foreground uppercase mb-1">E-Mail</label>
                <p className="text-sm text-foreground">{customer.email}</p>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground uppercase mb-1">Default-Passwort</label>
                <input
                  type="text"
                  value={defaultPassword}
                  onChange={(e) => setDefaultPassword(e.target.value)}
                  placeholder="z.B. ChangeMe123!"
                  className="w-full bg-background border border-border/30 rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => {
                  setShowLoginModal(false);
                  setDefaultPassword('');
                }}
                className="px-4 py-2 border border-border/30 text-foreground/80 hover:text-foreground text-sm rounded-lg"
              >
                Abbrechen
              </button>
              <button
                onClick={async () => {
                  if (!defaultPassword || defaultPassword.length < 6) {
                    toast.error('Passwort muss mindestens 6 Zeichen haben');
                    return;
                  }
                  setCreatingLogin(true);
                  try {
                    const res = await fetch(`/api/customers/${customer.id}/create-login`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ password: defaultPassword }),
                    });
                    const result = await res.json();
                    if (!res.ok) throw new Error(result.error || 'Failed');
                    toast.success('Login erstellt und E-Mail versendet');
                    setShowLoginModal(false);
                    setDefaultPassword('');
                    fetchAll();
                  } catch (error: any) {
                    toast.error(error.message || 'Fehler beim Erstellen');
                  } finally {
                    setCreatingLogin(false);
                  }
                }}
                disabled={creatingLogin}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
              >
                {creatingLogin ? 'Erstelle...' : 'Login erstellen'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
