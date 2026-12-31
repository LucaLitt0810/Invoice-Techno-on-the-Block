'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { createClient } from '@/lib/supabase/client';
import { Applicant, Department, APPLICANT_STATUS_OPTIONS } from '@/types';
import { COUNTRIES } from '@/lib/utils/helpers';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';

export default function EditApplicantPage() {
  const router = useRouter();
  const params = useParams();
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);

  const [formData, setFormData] = useState({
    status: 'new' as Applicant['status'],
    desired_department_id: '',
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    street: '',
    postal_code: '',
    city: '',
    country: 'DE',
    birth_date: '',
    entry_date: '',
    nda_link: '',
    job_desc_link: '',
    data_storage_link: '',
    bank_name: '',
    iban: '',
    bic: '',
    notes: '',
    hobbies: '',
    drugs: '',
    rave_change: '',
    motivation: '',
    availability: '',
    other_info: '',
  });

  useEffect(() => {
    fetchDepartments();
    if (params.id) fetchApplicant();
  }, [params.id]);

  const fetchDepartments = async () => {
    const { data } = await supabase.from('departments').select('*').order('name');
    setDepartments(data || []);
  };

  const fetchApplicant = async () => {
    try {
      const { data, error } = await (supabase.from('applicants') as any).select('*').eq('id', params.id).single();
      if (error) throw error;
      if (!data) {
        toast.error('Bewerbung nicht gefunden');
        router.push('/personal/applications');
        return;
      }

      const app = data as Applicant;
      setFormData({
        status: app.status,
        desired_department_id: app.desired_department_id || '',
        first_name: app.first_name,
        last_name: app.last_name,
        email: app.email,
        phone: app.phone || '',
        street: app.street,
        postal_code: app.postal_code,
        city: app.city,
        country: app.country || 'DE',
        birth_date: app.birth_date || '',
        entry_date: app.entry_date,
        nda_link: app.nda_link || '',
        job_desc_link: app.job_desc_link || '',
        data_storage_link: app.data_storage_link || '',
        bank_name: app.bank_name || '',
        iban: app.iban || '',
        bic: app.bic || '',
        notes: app.notes || '',
        hobbies: app.hobbies || '',
        drugs: app.drugs || '',
        rave_change: app.rave_change || '',
        motivation: app.motivation || '',
        availability: app.availability || '',
        other_info: app.other_info || '',
      });
    } catch (error) {
      console.error('Error fetching applicant:', error);
      toast.error('Failed to load applicant');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const updateData = {
        ...formData,
        desired_department_id: formData.desired_department_id || null,
        phone: formData.phone || null,
        nda_link: formData.nda_link || null,
        job_desc_link: formData.job_desc_link || null,
        data_storage_link: formData.data_storage_link || null,
        bank_name: formData.bank_name || null,
        iban: formData.iban || null,
        bic: formData.bic || null,
        notes: formData.notes || null,
        birth_date: formData.birth_date || null,
        hobbies: formData.hobbies || null,
        drugs: formData.drugs || null,
        rave_change: formData.rave_change || null,
        motivation: formData.motivation || null,
        availability: formData.availability || null,
        other_info: formData.other_info || null,
      };

      const { error } = await (supabase.from('applicants') as any).update(updateData).eq('id', params.id);
      if (error) throw error;

      toast.success('Bewerbung aktualisiert');
      router.push(`/personal/applications/${params.id}`);
    } catch (error: any) {
      console.error('Error updating applicant:', error);
      toast.error(error.message || 'Failed to update application');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="md:flex md:items-center md:justify-between">
        <div className="flex-1 min-w-0">
          <Link href={`/personal/applications/${params.id}`} className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-2">
            <ArrowLeftIcon className="mr-1 h-4 w-4" />
            Zurück zur Bewerbung
          </Link>
          <h2 className="page-title text-3xl">Bewerbung bearbeiten</h2>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card bg-card space-y-8">
        <div className="card-body space-y-8">
          <div className="space-y-6">
            <h3 className="text-lg font-medium text-foreground">Persönliche Informationen</h3>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="label">Vorname *</label>
                <input type="text" className="input" value={formData.first_name} onChange={(e) => handleChange('first_name', e.target.value)} required />
              </div>
              <div>
                <label className="label">Nachname *</label>
                <input type="text" className="input" value={formData.last_name} onChange={(e) => handleChange('last_name', e.target.value)} required />
              </div>
              <div>
                <label className="label">E-Mail *</label>
                <input type="email" className="input" value={formData.email} onChange={(e) => handleChange('email', e.target.value)} required />
              </div>
              <div>
                <label className="label">Telefon</label>
                <input type="tel" className="input" value={formData.phone} onChange={(e) => handleChange('phone', e.target.value)} />
              </div>
              <div>
                <label className="label">Gewünschte Abteilung</label>
                <select className="input" value={formData.desired_department_id} onChange={(e) => handleChange('desired_department_id', e.target.value)}>
                  <option value="" className="bg-card">Abteilung wählen...</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id} className="bg-card">{d.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Eintrittsdatum / Verfügbar ab *</label>
                <input type="date" className="input" value={formData.entry_date} onChange={(e) => handleChange('entry_date', e.target.value)} required />
              </div>
              <div>
                <label className="label">Status</label>
                <select className="input" value={formData.status} onChange={(e) => handleChange('status', e.target.value)}>
                  {APPLICANT_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-card">{opt.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Geburtsdatum</label>
                <input type="date" className="input" value={formData.birth_date} onChange={(e) => handleChange('birth_date', e.target.value)} />
              </div>
            </div>
          </div>

          <div className="space-y-6 pt-6 border-t border-border/30">
            <h3 className="text-lg font-medium text-foreground">Adresse</h3>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label">Strasse *</label>
                <input type="text" className="input" value={formData.street} onChange={(e) => handleChange('street', e.target.value)} required />
              </div>
              <div>
                <label className="label">PLZ *</label>
                <input type="text" className="input" value={formData.postal_code} onChange={(e) => handleChange('postal_code', e.target.value)} required />
              </div>
              <div>
                <label className="label">Ort *</label>
                <input type="text" className="input" value={formData.city} onChange={(e) => handleChange('city', e.target.value)} required />
              </div>
              <div>
                <label className="label">Land</label>
                <select className="input" value={formData.country} onChange={(e) => handleChange('country', e.target.value)}>
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code} className="bg-card">{c.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-6 pt-6 border-t border-border/30">
            <h3 className="text-lg font-medium text-foreground">Google Drive Links</h3>
            <div className="grid grid-cols-1 gap-6">
              <div>
                <label className="label">NDA / Verschwiegenheitsvertrag</label>
                <input type="url" className="input" value={formData.nda_link} onChange={(e) => handleChange('nda_link', e.target.value)} placeholder="https://drive.google.com/..." />
              </div>
              <div>
                <label className="label">Stellenbeschreibung</label>
                <input type="url" className="input" value={formData.job_desc_link} onChange={(e) => handleChange('job_desc_link', e.target.value)} placeholder="https://drive.google.com/..." />
              </div>
              <div>
                <label className="label">Speicherung Persönlicher Daten</label>
                <input type="url" className="input" value={formData.data_storage_link} onChange={(e) => handleChange('data_storage_link', e.target.value)} placeholder="https://drive.google.com/..." />
              </div>
            </div>
          </div>

          <div className="space-y-6 pt-6 border-t border-border/30">
            <h3 className="text-lg font-medium text-foreground">Bankdaten</h3>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
              <div>
                <label className="label">Bank Name</label>
                <input type="text" className="input" value={formData.bank_name} onChange={(e) => handleChange('bank_name', e.target.value)} />
              </div>
              <div>
                <label className="label">IBAN</label>
                <input type="text" className="input" value={formData.iban} onChange={(e) => handleChange('iban', e.target.value)} />
              </div>
              <div>
                <label className="label">BIC</label>
                <input type="text" className="input" value={formData.bic} onChange={(e) => handleChange('bic', e.target.value)} />
              </div>
            </div>
          </div>

          <div className="space-y-6 pt-6 border-t border-border/30">
            <h3 className="text-lg font-medium text-foreground">Sonstige Daten</h3>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="label">Hobbies</label>
                <textarea className="input min-h-[80px]" value={formData.hobbies} onChange={(e) => handleChange('hobbies', e.target.value)} />
              </div>
              <div>
                <label className="label">Drogen</label>
                <textarea className="input min-h-[80px]" value={formData.drugs} onChange={(e) => handleChange('drugs', e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Was würdest du in der aktuellen Rave-Szene ändern?</label>
                <textarea className="input min-h-[80px]" value={formData.rave_change} onChange={(e) => handleChange('rave_change', e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Motivation</label>
                <textarea className="input min-h-[80px]" value={formData.motivation} onChange={(e) => handleChange('motivation', e.target.value)} />
              </div>
              <div>
                <label className="label">Verfügbarkeiten</label>
                <textarea className="input min-h-[80px]" value={formData.availability} onChange={(e) => handleChange('availability', e.target.value)} />
              </div>
              <div>
                <label className="label">Sonstige Infos</label>
                <textarea className="input min-h-[80px]" value={formData.other_info} onChange={(e) => handleChange('other_info', e.target.value)} />
              </div>
            </div>
          </div>

          <div className="space-y-6 pt-6 border-t border-border/30">
            <h3 className="text-lg font-medium text-foreground">Notizen</h3>
            <textarea
              className="input min-h-[100px]"
              value={formData.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              placeholder="Interne Notizen zur Bewerbung..."
            />
          </div>
        </div>

        <div className="px-8 py-5 border-t border-border/30 flex justify-end space-x-4">
          <Link href={`/personal/applications/${params.id}`} className="px-6 py-3 border border-border/30 text-foreground/80 hover:text-foreground hover:border-white transition-colors text-sm font-medium uppercase tracking-wider">
            Abbrechen
          </Link>
          <button type="submit" disabled={saving} className="px-6 py-3 border border-white bg-white text-black hover:bg-transparent hover:text-foreground transition-colors text-sm font-medium uppercase tracking-wider disabled:opacity-50">
            {saving ? 'Speichern...' : 'Bewerbung aktualisieren'}
          </button>
        </div>
      </form>
    </div>
  );
}
