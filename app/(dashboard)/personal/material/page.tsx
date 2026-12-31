'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { createClient } from '@/lib/supabase/client';
import { Material, MaterialAssignment, Employee, EventList } from '@/types';
import { PlusIcon, ArrowLeftIcon, TrashIcon, DocumentArrowDownIcon, CheckCircleIcon } from '@heroicons/react/24/outline';

export default function MaterialPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [assignments, setAssignments] = useState<MaterialAssignment[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'materials' | 'assignments'>('materials');
  const [showMaterialForm, setShowMaterialForm] = useState(false);
  const [showAssignForm, setShowAssignForm] = useState(false);
  const supabase = createClient();

  const [matName, setMatName] = useState('');
  const [matDesc, setMatDesc] = useState('');
  const [matQty, setMatQty] = useState(1);
  const [matUnit, setMatUnit] = useState('Stueck');
  const [assignMaterialId, setAssignMaterialId] = useState('');
  const [assignEmployeeId, setAssignEmployeeId] = useState('');
  const [assignQty, setAssignQty] = useState(1);
  const [assignNotes, setAssignNotes] = useState('');
  const [pdfEvent, setPdfEvent] = useState('');
  const [pdfDate, setPdfDate] = useState(new Date().toISOString().split('T')[0]);
  const [materialLists, setMaterialLists] = useState<EventList[]>([]);
  const [creatingList, setCreatingList] = useState(false);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [{ data: mats }, { data: assigns }, { data: emps }, { data: lists, error: listsError }] = await Promise.all([
        supabase.from('materials').select('*').order('name'),
        supabase.from('material_assignments').select('*, material:materials(*), employee:employees(*)').order('created_at', { ascending: false }),
        supabase.from('employees').select('*').order('last_name'),
        (supabase.from('material_lists') as any).select('*').order('event_date', { ascending: false }).order('created_at', { ascending: false }),
      ]);
      if (listsError) throw listsError;
      setMaterials(mats || []);
      setAssignments(assigns || []);
      setEmployees(emps || []);
      setMaterialLists(lists || []);
    } catch (error) {
      console.error(error);
      toast.error('Fehler beim Laden');
    } finally {
      setLoading(false);
    }
  };

  const handleAddMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matName.trim()) return;
    try {
      const { data, error } = await (supabase.from('materials') as any)
        .insert({ name: matName.trim(), description: matDesc.trim() || null, quantity: matQty, unit: matUnit.trim() })
        .select().single();
      if (error) throw error;
      setMaterials((prev) => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
      setMatName(''); setMatDesc(''); setMatQty(1); setMatUnit('Stueck');
      setShowMaterialForm(false);
      toast.success('Material hinzugefuegt');
    } catch (error: any) {
      toast.error(error.message || 'Fehler');
    }
  };

  const handleDeleteMaterial = async (id: string) => {
    if (!confirm('Material wirklich loeschen?')) return;
    try {
      const { error } = await (supabase.from('materials') as any).delete().eq('id', id);
      if (error) throw error;
      setMaterials((prev) => prev.filter((m) => m.id !== id));
      toast.success('Geloescht');
    } catch (error: any) {
      toast.error(error.message || 'Fehler');
    }
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignMaterialId || !assignEmployeeId) return;
    try {
      const { data, error } = await (supabase.from('material_assignments') as any)
        .insert({ material_id: assignMaterialId, employee_id: assignEmployeeId, quantity: assignQty, notes: assignNotes.trim() || null })
        .select('*, material:materials(*), employee:employees(*)').single();
      if (error) throw error;
      setAssignments((prev) => [data, ...prev]);
      setAssignMaterialId(''); setAssignEmployeeId(''); setAssignQty(1); setAssignNotes('');
      setShowAssignForm(false);
      toast.success('Ausgabe erfasst');
    } catch (error: any) {
      toast.error(error.message || 'Fehler');
    }
  };

  const handleReturn = async (id: string) => {
    try {
      const { error } = await (supabase.from('material_assignments') as any)
        .update({ returned_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
      setAssignments((prev) => prev.map((a) => a.id === id ? { ...a, returned_at: new Date().toISOString() } : a));
      toast.success('Rueckgabe erfasst');
    } catch (error: any) {
      toast.error(error.message || 'Fehler');
    }
  };

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pdfEvent.trim() || !pdfDate) return;

    setCreatingList(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await (supabase.from('material_lists') as any)
        .insert({ event_name: pdfEvent.trim(), event_date: pdfDate, created_by: user?.id || null })
        .select()
        .single();
      if (error) throw error;

      setMaterialLists((prev) => [data, ...prev]);
      setPdfEvent('');
      toast.success('Materialliste erstellt und unten hinzugefügt');
    } catch (error: any) {
      console.error('Error creating material list:', error);
      toast.error(error.message || 'Materialliste konnte nicht erstellt werden');
    } finally {
      setCreatingList(false);
    }
  };

  const downloadMaterialList = () => {
    const event = pdfEvent.trim() || 'Event';
    const date = pdfDate ? new Date(`${pdfDate}T12:00:00`).toLocaleDateString('de-DE') : new Date().toLocaleDateString('de-DE');
    window.open(`/api/personal/material-list/pdf?event=${encodeURIComponent(event)}&date=${encodeURIComponent(date)}`, '_blank');
  };

  const handleDeleteList = async (id: string) => {
    if (!confirm('Materialliste mit allen Einträgen löschen?')) return;
    try {
      const { error } = await (supabase.from('material_lists') as any).delete().eq('id', id);
      if (error) throw error;
      setMaterialLists((prev) => prev.filter((list) => list.id !== id));
      toast.success('Materialliste gelöscht');
    } catch (error: any) {
      toast.error(error.message || 'Fehler beim Löschen');
    }
  };

  const openAssignments = assignments.filter((a) => !a.returned_at);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/personal" className="rounded-lg bg-card p-2 text-muted-foreground hover:text-foreground">
            <ArrowLeftIcon className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="page-title text-3xl">Materialverwaltung</h1>
            <p className="text-sm text-muted-foreground">Materialien erfassen, ausgeben und verfolgen</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowAssignForm(true)}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-black hover:opacity-90">
            <PlusIcon className="h-4 w-4" /> Ausgabe erfassen
          </button>
          <button onClick={() => setShowMaterialForm(true)}
            className="flex items-center gap-2 rounded-lg border border-primary px-4 py-2 text-sm font-medium text-primary hover:bg-primary/10">
            <PlusIcon className="h-4 w-4" /> Material
          </button>
        </div>
      </div>

      {/* Digital List Generator */}
      <div className="rounded-xl bg-card p-4">
        <h3 className="text-sm font-medium text-foreground">Materialliste erstellen</h3>
        <p className="mb-3 mt-1 text-sm text-muted-foreground">Mitarbeiter und offene Materialausgaben werden automatisch übernommen.</p>
        <form onSubmit={handleCreateList} className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Event Name</label>
            <input type="text" value={pdfEvent} onChange={(e) => setPdfEvent(e.target.value)}
              placeholder="z.B. Outdoor Basel" required
              className="w-48 rounded-lg border border-border/30 bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Datum</label>
            <input type="date" value={pdfDate} onChange={(e) => setPdfDate(e.target.value)} required
              className="w-40 rounded-lg border border-border/30 bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none" />
          </div>
          <button type="submit" disabled={creatingList}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-black hover:opacity-90 disabled:opacity-50">
            <PlusIcon className="h-4 w-4" /> {creatingList ? 'Wird erstellt...' : 'Digitale Liste erstellen'}
          </button>
          <button type="button" onClick={downloadMaterialList}
            className="flex items-center gap-2 rounded-lg border border-white/20 px-4 py-2 text-sm font-medium text-foreground hover:bg-white hover:text-black">
            <DocumentArrowDownIcon className="h-4 w-4" /> Leere PDF
          </button>
        </form>
      </div>

      <section className="overflow-hidden rounded-xl border border-border/30 bg-card">
        <div className="flex items-center justify-between border-b border-border/30 px-4 py-3">
          <div>
            <h3 className="text-sm font-medium text-foreground">Angelegte Materiallisten</h3>
            <p className="mt-1 text-xs text-muted-foreground">Digitale Liste öffnen, ausfüllen und als PDF exportieren.</p>
          </div>
          <span className="text-sm text-muted-foreground">{materialLists.length}</span>
        </div>
        {materialLists.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">Noch keine Materialliste angelegt.</div>
        ) : (
          <div className="divide-y divide-white/5">
            {materialLists.map((list) => (
              <div key={list.id} className="flex flex-wrap items-center gap-3 px-4 py-3 hover:bg-white/5">
                <div className="min-w-0 flex-1">
                  <Link href={`/personal/material/${list.id}`} className="font-medium text-foreground hover:underline">{list.event_name}</Link>
                  <p className="mt-1 text-sm text-muted-foreground">{new Date(`${list.event_date}T12:00:00`).toLocaleDateString('de-DE')}</p>
                </div>
                <Link href={`/personal/material/${list.id}`}
                  className="rounded-lg border border-white/20 px-4 py-2 text-sm text-foreground hover:bg-white hover:text-black">Öffnen</Link>
                <a href={`/api/personal/material-list/pdf?list=${list.id}`} target="_blank" rel="noreferrer"
                  className="p-2 text-muted-foreground hover:text-foreground" title="PDF herunterladen">
                  <DocumentArrowDownIcon className="h-5 w-5" />
                </a>
                <button onClick={() => handleDeleteList(list.id)} className="p-2 text-muted-foreground/60 hover:text-red-400" title="Liste löschen">
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Tabs */}
      <div className="flex gap-1 rounded-lg bg-card p-1">
        <button onClick={() => setActiveTab('materials')}
          className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors ${activeTab === 'materials' ? 'bg-primary text-black' : 'text-muted-foreground hover:text-foreground'}`}>
          Materialien ({materials.length})
        </button>
        <button onClick={() => setActiveTab('assignments')}
          className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors ${activeTab === 'assignments' ? 'bg-primary text-black' : 'text-muted-foreground hover:text-foreground'}`}>
          Ausgaben ({openAssignments.length} offen)
        </button>
      </div>

      {/* Materials Tab */}
      {activeTab === 'materials' && (
        <div className="rounded-xl border border-white/5">
          {materials.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">Keine Materialien vorhanden</div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5 text-left text-xs text-muted-foreground">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Beschreibung</th>
                  <th className="px-4 py-3">Bestand</th>
                  <th className="px-4 py-3 text-right">Aktion</th>
                </tr>
              </thead>
              <tbody>
                {materials.map((m) => (
                  <tr key={m.id} className="border-b border-white/5 text-sm text-foreground hover:bg-white/5">
                    <td className="px-4 py-3 font-medium">{m.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{m.description || '-'}</td>
                    <td className="px-4 py-3">{m.quantity} {m.unit}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => handleDeleteMaterial(m.id)} className="text-muted-foreground hover:text-red-400">
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Assignments Tab */}
      {activeTab === 'assignments' && (
        <div className="rounded-xl border border-white/5">
          {assignments.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">Keine Ausgaben erfasst</div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5 text-left text-xs text-muted-foreground">
                  <th className="px-4 py-3">Mitarbeiter</th>
                  <th className="px-4 py-3">Material</th>
                  <th className="px-4 py-3">Menge</th>
                  <th className="px-4 py-3">Ausgabe</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aktion</th>
                </tr>
              </thead>
              <tbody>
                {assignments.map((a) => (
                  <tr key={a.id} className="border-b border-white/5 text-sm text-foreground hover:bg-white/5">
                    <td className="px-4 py-3">{a.employee?.last_name}, {a.employee?.first_name}</td>
                    <td className="px-4 py-3">{a.material?.name}</td>
                    <td className="px-4 py-3">{a.quantity} {a.material?.unit}</td>
                    <td className="px-4 py-3 text-muted-foreground">{new Date(a.issued_at).toLocaleDateString('de-DE')}</td>
                    <td className="px-4 py-3">
                      {a.returned_at ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2 py-0.5 text-xs text-green-400">
                          <CheckCircleIcon className="h-3 w-3" /> Zurueck
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-yellow-500/10 px-2 py-0.5 text-xs text-yellow-400">
                          Offen
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {!a.returned_at && (
                        <button onClick={() => handleReturn(a.id)}
                          className="rounded-lg bg-green-500/10 px-2 py-1 text-xs text-green-400 hover:bg-green-500/20">
                          Rueckgabe
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Add Material Modal */}
      {showMaterialForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-xl bg-card p-6">
            <h3 className="mb-4 text-lg font-medium text-foreground">Material hinzufuegen</h3>
            <form onSubmit={handleAddMaterial} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm text-muted-foreground">Name</label>
                <input type="text" value={matName} onChange={(e) => setMatName(e.target.value)} required
                  className="w-full rounded-lg border border-border/30 bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none" />
              </div>
              <div>
                <label className="mb-1 block text-sm text-muted-foreground">Beschreibung</label>
                <input type="text" value={matDesc} onChange={(e) => setMatDesc(e.target.value)}
                  className="w-full rounded-lg border border-border/30 bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none" />
              </div>
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="mb-1 block text-sm text-muted-foreground">Bestand</label>
                  <input type="number" min={0} value={matQty} onChange={(e) => setMatQty(parseInt(e.target.value) || 0)}
                    className="w-full rounded-lg border border-border/30 bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none" />
                </div>
                <div className="flex-1">
                  <label className="mb-1 block text-sm text-muted-foreground">Einheit</label>
                  <input type="text" value={matUnit} onChange={(e) => setMatUnit(e.target.value)}
                    className="w-full rounded-lg border border-border/30 bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none" />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowMaterialForm(false)}
                  className="rounded-lg px-4 py-2 text-sm text-muted-foreground hover:text-foreground">Abbrechen</button>
                <button type="submit"
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-black hover:opacity-90">Speichern</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Material Modal */}
      {showAssignForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-xl bg-card p-6">
            <h3 className="mb-4 text-lg font-medium text-foreground">Material ausgeben</h3>
            <form onSubmit={handleAssign} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm text-muted-foreground">Material</label>
                <select value={assignMaterialId} onChange={(e) => setAssignMaterialId(e.target.value)} required
                  className="w-full rounded-lg border border-border/30 bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none">
                  <option value="">Bitte waehlen</option>
                  {materials.map((m) => (
                    <option key={m.id} value={m.id}>{m.name} ({m.quantity} {m.unit})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm text-muted-foreground">Mitarbeiter</label>
                <select value={assignEmployeeId} onChange={(e) => setAssignEmployeeId(e.target.value)} required
                  className="w-full rounded-lg border border-border/30 bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none">
                  <option value="">Bitte waehlen</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>{e.last_name}, {e.first_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm text-muted-foreground">Menge</label>
                <input type="number" min={1} value={assignQty} onChange={(e) => setAssignQty(parseInt(e.target.value) || 1)}
                  className="w-full rounded-lg border border-border/30 bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none" />
              </div>
              <div>
                <label className="mb-1 block text-sm text-muted-foreground">Notizen</label>
                <input type="text" value={assignNotes} onChange={(e) => setAssignNotes(e.target.value)}
                  className="w-full rounded-lg border border-border/30 bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowAssignForm(false)}
                  className="rounded-lg px-4 py-2 text-sm text-muted-foreground hover:text-foreground">Abbrechen</button>
                <button type="submit"
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-black hover:opacity-90">Ausgeben</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
