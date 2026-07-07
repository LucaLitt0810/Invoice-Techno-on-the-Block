'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { createClient } from '@/lib/supabase/client';
import { Applicant, Department, APPLICANT_STATUS_OPTIONS, ApplicantStatus } from '@/types';
import { ArrowLeftIcon, TrashIcon, ArrowTopRightOnSquareIcon, PencilIcon, PencilSquareIcon, DocumentTextIcon, CloudArrowUpIcon, LinkIcon, XMarkIcon, CheckCircleIcon } from '@heroicons/react/24/outline';

export default function ApplicantDetailPage() {
  const router = useRouter();
  const params = useParams();
  const supabase = createClient();
  const [applicant, setApplicant] = useState<Applicant | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'documents'>('overview');
  const [linkInputs, setLinkInputs] = useState({ nda: '', jobDesc: '', dataStorage: '' });
  const [uploading, setUploading] = useState<string | null>(null);
  const [hiring, setHiring] = useState(false);

  useEffect(() => {
    if (params.id) fetchApplicant();
    fetchDepartments();
  }, [params.id]);

  const fetchDepartments = async () => {
    const { data } = await supabase.from('departments').select('*').order('name');
    setDepartments(data || []);
  };

  const fetchApplicant = async () => {
    try {
      const { data, error } = await (supabase
        .from('applicants') as any)
        .select('*, desired_department:departments(*)')
        .eq('id', params.id)
        .single();

      if (error) throw error;
      if (!data) {
        toast.error('Bewerbung nicht gefunden');
        router.push('/personal/applications');
        return;
      }

      setApplicant(data);
      setLinkInputs({
        nda: data.nda_link || '',
        jobDesc: data.job_desc_link || '',
        dataStorage: data.data_storage_link || '',
      });
    } catch (error) {
      console.error('Error fetching applicant:', error);
      toast.error('Failed to load applicant');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (status: ApplicantStatus) => {
    try {
      const { error } = await (supabase.from('applicants') as any)
        .update({ status })
        .eq('id', params.id);
      if (error) throw error;
      setApplicant((prev) => (prev ? { ...prev, status } : prev));
      toast.success('Status aktualisiert');
    } catch (error: any) {
      toast.error(error.message || 'Failed to update status');
    }
  };

  const handleUpdateLink = async (field: 'nda_link' | 'job_desc_link' | 'data_storage_link', value: string) => {
    try {
      const { error } = await (supabase.from('applicants') as any)
        .update({ [field]: value || null })
        .eq('id', params.id);
      if (error) throw error;
      toast.success('Link gespeichert');
      fetchApplicant();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save link');
    }
  };

  const handleUploadPdf = async (field: 'nda_pdf' | 'job_desc_pdf' | 'data_storage_pdf', file: File) => {
    if (file.type !== 'application/pdf') {
      toast.error('Bitte PDF hochladen');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('PDF muss kleiner als 5MB sein');
      return;
    }
    setUploading(field);
    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64 = e.target?.result as string;
        const { error } = await (supabase.from('applicants') as any)
          .update({ [field]: base64 })
          .eq('id', params.id);
        if (error) throw error;
        toast.success('PDF hochgeladen');
        fetchApplicant();
      };
      reader.readAsDataURL(file);
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload PDF');
    } finally {
      setUploading(null);
    }
  };

  const handleDeletePdf = async (field: 'nda_pdf' | 'job_desc_pdf' | 'data_storage_pdf') => {
    if (!confirm('PDF löschen?')) return;
    try {
      const { error } = await (supabase.from('applicants') as any)
        .update({ [field]: null })
        .eq('id', params.id);
      if (error) throw error;
      toast.success('PDF gelöscht');
      fetchApplicant();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete PDF');
    }
  };

  const handleDelete = async () => {
    if (!confirm('Bewerbung wirklich löschen?')) return;
    try {
      const { error } = await (supabase.from('applicants') as any).delete().eq('id', params.id);
      if (error) throw error;
      toast.success('Bewerbung gelöscht');
      router.push('/personal/applications');
    } catch (error) {
      console.error('Error deleting applicant:', error);
      toast.error('Failed to delete application');
    }
  };

  const handleHire = async () => {
    if (!applicant) return;
    if (!confirm(`${applicant.first_name} ${applicant.last_name} als Mitarbeiter übernehmen?\n\nNDA- und Einverständnis-Unterschriften werden mit übernommen.`)) return;

    setHiring(true);
    try {
      const employeePayload = {
        department_id: applicant.desired_department_id,
        secondary_department_ids: [] as string[],
        first_name: applicant.first_name,
        last_name: applicant.last_name,
        email: applicant.email,
        phone: applicant.phone,
        street: applicant.street,
        postal_code: applicant.postal_code,
        city: applicant.city,
        country: applicant.country,
        entry_date: applicant.entry_date,
        nda_link: applicant.nda_link,
        nda_pdf: applicant.nda_pdf,
        job_desc_link: applicant.job_desc_link,
        job_desc_pdf: applicant.job_desc_pdf,
        data_storage_link: applicant.data_storage_link,
        data_storage_pdf: applicant.data_storage_pdf,
        bank_name: applicant.bank_name,
        iban: applicant.iban,
        bic: applicant.bic,
        signature_verein: applicant.signature_verein,
        signature_vertragsnehmer: applicant.signature_vertragsnehmer,
        signature_ort: applicant.signature_ort,
        signature_datum: applicant.signature_datum,
        consent_signature_verein: applicant.consent_signature_verein,
        consent_signature_vertragsnehmer: applicant.consent_signature_vertragsnehmer,
        consent_signature_ort: applicant.consent_signature_ort,
        consent_signature_datum: applicant.consent_signature_datum,
      };

      const { data: employee, error: empError } = await (supabase.from('employees') as any).insert(employeePayload).select().single();
      if (empError) throw empError;

      const { error: delError } = await (supabase.from('applicants') as any).delete().eq('id', applicant.id);
      if (delError) throw delError;

      toast.success('Bewerber erfolgreich als Mitarbeiter übernommen');
      router.push(`/personal/${employee.id}`);
    } catch (error: any) {
      console.error('Error hiring applicant:', error);
      toast.error(error.message || 'Failed to hire applicant');
    } finally {
      setHiring(false);
    }
  };

  const getStatusOption = (status: ApplicantStatus) => APPLICANT_STATUS_OPTIONS.find((o) => o.value === status);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    );
  }

  if (!applicant) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-400">Bewerbung nicht gefunden.</p>
        <Link href="/personal/applications" className="text-blue-400 hover:text-blue-300 mt-2 inline-block">Zurück</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="md:flex md:items-center md:justify-between">
        <div className="flex-1 min-w-0">
          <Link href="/personal/applications" className="inline-flex items-center text-sm text-gray-400 hover:text-white mb-2">
            <ArrowLeftIcon className="mr-1 h-4 w-4" />
            Zurück zu Bewerbungen
          </Link>
          <h2 className="text-2xl font-bold text-white uppercase tracking-tight">
            {applicant.first_name} {applicant.last_name}
          </h2>
          <p className="text-sm text-gray-400">
            Status: <span className="text-white">{getStatusOption(applicant.status)?.label}</span>
            {' | '}
            {applicant.desired_department?.name || 'Keine Wunschabteilung'}
          </p>
        </div>
        <div className="mt-4 flex md:mt-0 md:ml-4 space-x-3 flex-wrap gap-y-2">
          <Link
            href={`/personal/applications/${applicant.id}/edit`}
            className="inline-flex items-center px-4 py-2 border border-white text-white hover:bg-white hover:text-black transition-colors text-sm font-medium uppercase tracking-wider"
          >
            <PencilIcon className="-ml-1 mr-2 h-5 w-5" />
            Bearbeiten
          </Link>
          <button
            onClick={handleHire}
            disabled={hiring}
            className="inline-flex items-center px-4 py-2 border border-green-500 text-green-400 hover:bg-green-500 hover:text-white transition-colors text-sm font-medium uppercase tracking-wider disabled:opacity-50"
          >
            <CheckCircleIcon className="-ml-1 mr-2 h-5 w-5" />
            {hiring ? 'Übernehmen...' : 'Übernehmen'}
          </button>
          <button
            onClick={handleDelete}
            className="inline-flex items-center px-4 py-2 border border-red-500 text-red-400 hover:bg-red-500 hover:text-white transition-colors text-sm font-medium uppercase tracking-wider"
          >
            <TrashIcon className="-ml-1 mr-2 h-5 w-5" />
            Löschen
          </button>
        </div>
      </div>

      <div className="flex border-b border-dark-500">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-6 py-3 text-sm font-medium uppercase tracking-wider transition-colors ${
            activeTab === 'overview' ? 'text-white border-b-2 border-white' : 'text-gray-500 hover:text-gray-300'
          }`}
        >
          Übersicht
        </button>
        <button
          onClick={() => setActiveTab('documents')}
          className={`px-6 py-3 text-sm font-medium uppercase tracking-wider transition-colors ${
            activeTab === 'documents' ? 'text-white border-b-2 border-white' : 'text-gray-500 hover:text-gray-300'
          }`}
        >
          Dokumente
        </button>
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="card bg-dark-800">
              <div className="card-body space-y-4">
                <h3 className="text-lg font-medium text-white">Persönliche Informationen</h3>
                <dl className="space-y-3">
                  <div><dt className="text-xs text-gray-500 uppercase">E-Mail</dt><dd className="text-white">{applicant.email}</dd></div>
                  <div><dt className="text-xs text-gray-500 uppercase">Telefon</dt><dd className="text-white">{applicant.phone || '-'}</dd></div>
                  <div><dt className="text-xs text-gray-500 uppercase">Adresse</dt><dd className="text-white">{applicant.street}, {applicant.postal_code} {applicant.city}, {applicant.country}</dd></div>
                  <div><dt className="text-xs text-gray-500 uppercase">Eintrittsdatum / Verfügbar ab</dt><dd className="text-white">{new Date(applicant.entry_date).toLocaleDateString('de-DE')}</dd></div>
                  <div><dt className="text-xs text-gray-500 uppercase">Geburtsdatum</dt><dd className="text-white">{applicant.birth_date ? new Date(applicant.birth_date).toLocaleDateString('de-DE') : '-'}</dd></div>
                </dl>
              </div>
            </div>

            <div className="card bg-dark-800">
              <div className="card-body space-y-4">
                <h3 className="text-lg font-medium text-white">Bankdaten</h3>
                <dl className="space-y-3">
                  <div><dt className="text-xs text-gray-500 uppercase">Bank</dt><dd className="text-white">{applicant.bank_name || '-'}</dd></div>
                  <div><dt className="text-xs text-gray-500 uppercase">IBAN</dt><dd className="text-white">{applicant.iban || '-'}</dd></div>
                  <div><dt className="text-xs text-gray-500 uppercase">BIC</dt><dd className="text-white">{applicant.bic || '-'}</dd></div>
                </dl>
              </div>
            </div>
          </div>

          <div className="card bg-dark-800">
            <div className="card-body space-y-4">
              <h3 className="text-lg font-medium text-white">Status</h3>
              <div className="flex flex-wrap gap-2">
                {APPLICANT_STATUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleUpdateStatus(opt.value)}
                    disabled={applicant.status === opt.value}
                    className={`px-4 py-2 text-sm font-medium uppercase tracking-wider border transition-colors ${
                      applicant.status === opt.value
                        ? 'border-white bg-white text-black'
                        : 'border-dark-500 text-gray-400 hover:text-white hover:border-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {(applicant.hobbies || applicant.drugs || applicant.rave_change || applicant.motivation || applicant.availability || applicant.other_info) && (
            <div className="card bg-dark-800">
              <div className="card-body space-y-4">
                <h3 className="text-lg font-medium text-white">Sonstige Daten</h3>
                <dl className="space-y-3">
                  {applicant.hobbies && <div><dt className="text-xs text-gray-500 uppercase">Hobbies</dt><dd className="text-gray-300 whitespace-pre-wrap">{applicant.hobbies}</dd></div>}
                  {applicant.drugs && <div><dt className="text-xs text-gray-500 uppercase">Drogen</dt><dd className="text-gray-300 whitespace-pre-wrap">{applicant.drugs}</dd></div>}
                  {applicant.rave_change && <div><dt className="text-xs text-gray-500 uppercase">Was würdest du in der aktuellen Rave-Szene ändern?</dt><dd className="text-gray-300 whitespace-pre-wrap">{applicant.rave_change}</dd></div>}
                  {applicant.motivation && <div><dt className="text-xs text-gray-500 uppercase">Motivation</dt><dd className="text-gray-300 whitespace-pre-wrap">{applicant.motivation}</dd></div>}
                  {applicant.availability && <div><dt className="text-xs text-gray-500 uppercase">Verfügbarkeiten</dt><dd className="text-gray-300 whitespace-pre-wrap">{applicant.availability}</dd></div>}
                  {applicant.other_info && <div><dt className="text-xs text-gray-500 uppercase">Sonstige Infos</dt><dd className="text-gray-300 whitespace-pre-wrap">{applicant.other_info}</dd></div>}
                </dl>
              </div>
            </div>
          )}

          {applicant.notes && (
            <div className="card bg-dark-800">
              <div className="card-body space-y-4">
                <h3 className="text-lg font-medium text-white">Notizen</h3>
                <p className="text-gray-400 whitespace-pre-wrap">{applicant.notes}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'documents' && (
        <div className="card bg-dark-800">
          <div className="card-body space-y-6">
            <h3 className="text-lg font-medium text-white">Dokumente & Verträge</h3>

            {/* NDA */}
            <div className="border border-dark-500 rounded-sm p-4 space-y-4">
              <h4 className="text-sm font-medium text-white uppercase tracking-wider">NDA / Verschwiegenheitsvertrag</h4>

              <div className="space-y-2">
                <label className="text-xs text-gray-500 uppercase flex items-center gap-1.5">
                  <LinkIcon className="h-3 w-3" /> Google Drive Link
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    className="input flex-1 text-sm"
                    placeholder="https://drive.google.com/..."
                    value={linkInputs.nda}
                    onChange={(e) => setLinkInputs((p) => ({ ...p, nda: e.target.value }))}
                  />
                  <button
                    onClick={() => handleUpdateLink('nda_link', linkInputs.nda)}
                    className="px-4 py-2 border border-white/30 text-white hover:bg-white hover:text-black transition-colors text-xs font-medium uppercase tracking-wider"
                  >
                    Speichern
                  </button>
                </div>
                {applicant.nda_link && (
                  <a href={applicant.nda_link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-xs text-blue-400 hover:text-blue-300">
                    <ArrowTopRightOnSquareIcon className="mr-1 h-3 w-3" />
                    Link öffnen
                  </a>
                )}
              </div>

              <div className="h-px bg-dark-500" />

              <div className="space-y-2">
                <label className="text-xs text-gray-500 uppercase flex items-center gap-1.5">
                  <CloudArrowUpIcon className="h-3 w-3" /> PDF Upload
                </label>
                {applicant.nda_pdf ? (
                  <div className="flex items-center justify-between p-3 border border-green-500/30 rounded-sm bg-green-900/10">
                    <a href={`/api/personal/applications/${applicant.id}/document?field=nda_pdf`} target="_blank" rel="noopener noreferrer" className="text-sm text-green-400 hover:text-green-300 flex items-center">
                      <DocumentTextIcon className="mr-2 h-4 w-4" />
                      PDF hochgeladen — Anzeigen
                    </a>
                    <button onClick={() => handleDeletePdf('nda_pdf')} className="text-red-400 hover:text-red-300 p-1" title="PDF löschen">
                      <XMarkIcon className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="file"
                      accept=".pdf"
                      id="nda-pdf-upload"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadPdf('nda_pdf', file);
                        e.target.value = '';
                      }}
                    />
                    <label
                      htmlFor="nda-pdf-upload"
                      className={`flex-1 flex items-center justify-center px-3 py-2 border border-dark-500 text-gray-400 hover:border-white hover:text-white transition-colors text-xs font-medium uppercase tracking-wider cursor-pointer ${uploading === 'nda_pdf' ? 'opacity-50 pointer-events-none' : ''}`}
                    >
                      {uploading === 'nda_pdf' ? 'Hochladen...' : 'PDF auswählen'}
                    </label>
                  </div>
                )}
              </div>

              <div className="h-px bg-dark-500" />

              <div className="flex gap-3">
                <Link
                  href={`/personal/applications/${applicant.id}/nda/sign`}
                  className="flex-1 flex items-center justify-center px-3 py-2 border border-blue-500/50 text-blue-400 hover:bg-blue-500 hover:text-white transition-colors text-xs font-medium uppercase tracking-wider"
                >
                  <PencilSquareIcon className="mr-1.5 h-4 w-4" />
                  {applicant.signature_verein && applicant.signature_vertragsnehmer ? 'Unterschriften bearbeiten' : 'NDA unterschreiben'}
                </Link>
                <Link
                  href={`/api/personal/applications/${applicant.id}/nda/pdf`}
                  target="_blank"
                  className="flex-1 flex items-center justify-center px-3 py-2 border border-yellow-500/50 text-yellow-400 hover:bg-yellow-500 hover:text-black transition-colors text-xs font-medium uppercase tracking-wider"
                >
                  <DocumentTextIcon className="mr-1.5 h-4 w-4" />
                  NDA PDF
                </Link>
              </div>
            </div>

            {/* Job Description */}
            <div className="border border-dark-500 rounded-sm p-4 space-y-4">
              <h4 className="text-sm font-medium text-white uppercase tracking-wider">Stellenbeschreibung</h4>
              <div className="space-y-2">
                <label className="text-xs text-gray-500 uppercase flex items-center gap-1.5">
                  <LinkIcon className="h-3 w-3" /> Google Drive Link
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    className="input flex-1 text-sm"
                    placeholder="https://drive.google.com/..."
                    value={linkInputs.jobDesc}
                    onChange={(e) => setLinkInputs((p) => ({ ...p, jobDesc: e.target.value }))}
                  />
                  <button
                    onClick={() => handleUpdateLink('job_desc_link', linkInputs.jobDesc)}
                    className="px-4 py-2 border border-white/30 text-white hover:bg-white hover:text-black transition-colors text-xs font-medium uppercase tracking-wider"
                  >
                    Speichern
                  </button>
                </div>
                {applicant.job_desc_link && (
                  <a href={applicant.job_desc_link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-xs text-blue-400 hover:text-blue-300">
                    <ArrowTopRightOnSquareIcon className="mr-1 h-3 w-3" />
                    Link öffnen
                  </a>
                )}
              </div>

              <div className="h-px bg-dark-500" />

              <div className="space-y-2">
                <label className="text-xs text-gray-500 uppercase flex items-center gap-1.5">
                  <CloudArrowUpIcon className="h-3 w-3" /> PDF Upload
                </label>
                {applicant.job_desc_pdf ? (
                  <div className="flex items-center justify-between p-3 border border-green-500/30 rounded-sm bg-green-900/10">
                    <a href={`/api/personal/applications/${applicant.id}/document?field=job_desc_pdf`} target="_blank" rel="noopener noreferrer" className="text-sm text-green-400 hover:text-green-300 flex items-center">
                      <DocumentTextIcon className="mr-2 h-4 w-4" />
                      PDF hochgeladen — Anzeigen
                    </a>
                    <button onClick={() => handleDeletePdf('job_desc_pdf')} className="text-red-400 hover:text-red-300 p-1" title="PDF löschen">
                      <XMarkIcon className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="file"
                      accept=".pdf"
                      id="job-desc-pdf-upload"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadPdf('job_desc_pdf', file);
                        e.target.value = '';
                      }}
                    />
                    <label
                      htmlFor="job-desc-pdf-upload"
                      className={`flex-1 flex items-center justify-center px-3 py-2 border border-dark-500 text-gray-400 hover:border-white hover:text-white transition-colors text-xs font-medium uppercase tracking-wider cursor-pointer ${uploading === 'job_desc_pdf' ? 'opacity-50 pointer-events-none' : ''}`}
                    >
                      {uploading === 'job_desc_pdf' ? 'Hochladen...' : 'PDF auswählen'}
                    </label>
                  </div>
                )}
              </div>
            </div>

            {/* Data Storage Consent */}
            <div className="border border-dark-500 rounded-sm p-4 space-y-4">
              <h4 className="text-sm font-medium text-white uppercase tracking-wider">Speicherung Pers. Daten</h4>
              <div className="space-y-2">
                <label className="text-xs text-gray-500 uppercase flex items-center gap-1.5">
                  <LinkIcon className="h-3 w-3" /> Google Drive Link
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    className="input flex-1 text-sm"
                    placeholder="https://drive.google.com/..."
                    value={linkInputs.dataStorage}
                    onChange={(e) => setLinkInputs((p) => ({ ...p, dataStorage: e.target.value }))}
                  />
                  <button
                    onClick={() => handleUpdateLink('data_storage_link', linkInputs.dataStorage)}
                    className="px-4 py-2 border border-white/30 text-white hover:bg-white hover:text-black transition-colors text-xs font-medium uppercase tracking-wider"
                  >
                    Speichern
                  </button>
                </div>
                {applicant.data_storage_link && (
                  <a href={applicant.data_storage_link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-xs text-blue-400 hover:text-blue-300">
                    <ArrowTopRightOnSquareIcon className="mr-1 h-3 w-3" />
                    Link öffnen
                  </a>
                )}
              </div>

              <div className="h-px bg-dark-500" />

              <div className="space-y-2">
                <label className="text-xs text-gray-500 uppercase flex items-center gap-1.5">
                  <CloudArrowUpIcon className="h-3 w-3" /> PDF Upload
                </label>
                {applicant.data_storage_pdf ? (
                  <div className="flex items-center justify-between p-3 border border-green-500/30 rounded-sm bg-green-900/10">
                    <a href={`/api/personal/applications/${applicant.id}/document?field=data_storage_pdf`} target="_blank" rel="noopener noreferrer" className="text-sm text-green-400 hover:text-green-300 flex items-center">
                      <DocumentTextIcon className="mr-2 h-4 w-4" />
                      PDF hochgeladen — Anzeigen
                    </a>
                    <button onClick={() => handleDeletePdf('data_storage_pdf')} className="text-red-400 hover:text-red-300 p-1" title="PDF löschen">
                      <XMarkIcon className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="file"
                      accept=".pdf"
                      id="data-storage-pdf-upload"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadPdf('data_storage_pdf', file);
                        e.target.value = '';
                      }}
                    />
                    <label
                      htmlFor="data-storage-pdf-upload"
                      className={`flex-1 flex items-center justify-center px-3 py-2 border border-dark-500 text-gray-400 hover:border-white hover:text-white transition-colors text-xs font-medium uppercase tracking-wider cursor-pointer ${uploading === 'data_storage_pdf' ? 'opacity-50 pointer-events-none' : ''}`}
                    >
                      {uploading === 'data_storage_pdf' ? 'Hochladen...' : 'PDF auswählen'}
                    </label>
                  </div>
                )}
              </div>

              <div className="h-px bg-dark-500" />

              <div className="flex gap-3">
                <Link
                  href={`/personal/applications/${applicant.id}/consent/sign`}
                  className="flex-1 flex items-center justify-center px-3 py-2 border border-blue-500/50 text-blue-400 hover:bg-blue-500 hover:text-white transition-colors text-xs font-medium uppercase tracking-wider"
                >
                  <PencilSquareIcon className="mr-1.5 h-4 w-4" />
                  {applicant.consent_signature_verein && applicant.consent_signature_vertragsnehmer ? 'Unterschriften bearbeiten' : 'Einverständnis unterschreiben'}
                </Link>
                <Link
                  href={`/api/personal/applications/${applicant.id}/consent/pdf`}
                  target="_blank"
                  className="flex-1 flex items-center justify-center px-3 py-2 border border-yellow-500/50 text-yellow-400 hover:bg-yellow-500 hover:text-black transition-colors text-xs font-medium uppercase tracking-wider"
                >
                  <DocumentTextIcon className="mr-1.5 h-4 w-4" />
                  Einverständnis PDF
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
