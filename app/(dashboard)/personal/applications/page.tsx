'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { createClient } from '@/lib/supabase/client';
import { Applicant, Department, APPLICANT_STATUS_OPTIONS, ApplicantStatus } from '@/types';
import { PlusIcon, MagnifyingGlassIcon, TrashIcon, DocumentTextIcon, ArrowRightIcon } from '@heroicons/react/24/outline';

export default function ApplicationsPage() {
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeStatus, setActiveStatus] = useState<ApplicantStatus | 'all'>('all');
  const supabase = createClient();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const { data: depts, error: deptError } = await supabase.from('departments').select('*').order('name');
      if (deptError) throw deptError;
      setDepartments(depts || []);

      const { data: apps, error: appError } = await (supabase
        .from('applicants') as any)
        .select('*, desired_department:departments(*)')
        .order('created_at', { ascending: false });

      if (appError) throw appError;
      setApplicants(apps || []);
    } catch (error) {
      console.error('Error fetching applicants:', error);
      toast.error('Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Diese Bewerbung wirklich löschen?')) return;
    try {
      const { error } = await (supabase.from('applicants') as any).delete().eq('id', id);
      if (error) throw error;
      setApplicants((prev) => prev.filter((a) => a.id !== id));
      toast.success('Bewerbung gelöscht');
    } catch (error) {
      console.error('Error deleting applicant:', error);
      toast.error('Failed to delete application');
    }
  };

  const getStatusOption = (status: ApplicantStatus) => APPLICANT_STATUS_OPTIONS.find((o) => o.value === status);

  const getStatusColor = (status: ApplicantStatus) => {
    const color = getStatusOption(status)?.color || 'blue';
    const map: Record<string, string> = {
      green: 'bg-green-900/30 text-green-400 border-green-800',
      red: 'bg-red-900/30 text-red-400 border-red-800',
      orange: 'bg-orange-900/30 text-orange-400 border-orange-800',
      blue: 'bg-blue-900/30 text-primary border-blue-800',
      purple: 'bg-purple-900/30 text-purple-400 border-purple-800',
      yellow: 'bg-yellow-900/30 text-yellow-400 border-yellow-800',
    };
    return map[color] || map.blue;
  };

  const filtered = applicants.filter((app) => {
    const matchesSearch =
      app.first_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.last_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = activeStatus === 'all' || app.status === activeStatus;
    return matchesSearch && matchesStatus;
  });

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
          <h2 className="page-title text-3xl">Bewerbungen</h2>
          <p className="mt-1 text-sm text-muted-foreground">Bewerbungsverfahren verwalten und Mitarbeiter übernehmen.</p>
        </div>
        <div className="mt-4 flex md:mt-0 md:ml-4 gap-3 flex-wrap">
          <Link
            href="/personal"
            className="inline-flex items-center px-4 py-2 border border-white/30 text-foreground hover:bg-white hover:text-black transition-colors text-sm font-medium uppercase tracking-wider"
          >
            Zurück zu Personal
          </Link>
          <Link
            href="/personal/applications/new"
            className="inline-flex items-center px-4 py-2 border border-white bg-white text-black hover:bg-transparent hover:text-foreground transition-colors text-sm font-medium uppercase tracking-wider"
          >
            <PlusIcon className="-ml-1 mr-2 h-5 w-5" />
            Neue Bewerbung
          </Link>
        </div>
      </div>

      <div className="relative max-w-md">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <MagnifyingGlassIcon className="h-5 w-5 text-muted-foreground" />
        </div>
        <input
          type="text"
          className="input block w-full pl-10"
          placeholder="Suche nach Name oder E-Mail..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={() => setActiveStatus('all')}
          className={`px-4 py-2 text-sm font-medium uppercase tracking-wider border transition-colors ${
            activeStatus === 'all'
              ? 'border-white bg-white text-black'
              : 'border-border/30 text-muted-foreground hover:text-foreground hover:border-white'
          }`}
        >
          Alle
        </button>
        {APPLICANT_STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => setActiveStatus(opt.value)}
            className={`px-4 py-2 text-sm font-medium uppercase tracking-wider border transition-colors ${
              activeStatus === opt.value
                ? 'border-white bg-white text-black'
                : 'border-border/30 text-muted-foreground hover:text-foreground hover:border-white'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          {searchQuery || activeStatus !== 'all' ? 'Keine Bewerbungen gefunden.' : 'Noch keine Bewerbungen vorhanden.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtered.map((app) => (
            <div key={app.id} className="card bg-card border-border/30 flex flex-col">
              <div className="p-6 pb-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-foreground">
                      {app.first_name} {app.last_name}
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1">{app.email}</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {app.desired_department?.name || 'Keine Wunschabteilung'}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDelete(app.id)}
                    className="text-muted-foreground/60 hover:text-red-400 transition-colors"
                    title="Bewerbung löschen"
                  >
                    <TrashIcon className="h-5 w-5" />
                  </button>
                </div>
                <div className="mt-3">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(app.status)}`}>
                    {getStatusOption(app.status)?.label}
                  </span>
                </div>
              </div>

              <div className="px-6 py-2 space-y-3 flex-1">
                <div className="flex items-center text-sm text-foreground/80">
                  <DocumentTextIcon className="h-4 w-4 text-muted-foreground mr-3 flex-shrink-0" />
                  <span>
                    NDA: {app.signature_vertragsnehmer ? 'Unterschrieben' : 'Offen'} | Einverständnis:{' '}
                    {app.consent_signature_vertragsnehmer ? 'Unterschrieben' : 'Offen'}
                  </span>
                </div>
              </div>

              <div className="p-6 pt-4">
                <Link
                  href={`/personal/applications/${app.id}`}
                  className="flex items-center justify-center w-full px-4 py-3 border border-white/30 text-foreground hover:bg-white hover:text-black transition-colors text-sm font-medium uppercase tracking-wider"
                >
                  Details
                  <ArrowRightIcon className="ml-2 h-4 w-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
