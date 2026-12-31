'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { createClient } from '@/lib/supabase/client';
import { Employee, EventList, MaterialAssignment, MaterialListEntry } from '@/types';
import { ArrowLeftIcon, DocumentArrowDownIcon } from '@heroicons/react/24/outline';

type EntryDraft = {
  items: string;
  issue_signature: string;
  return_signature: string;
  notes: string;
};

const emptyEntry: EntryDraft = {
  items: '',
  issue_signature: '',
  return_signature: '',
  notes: '',
};

const inputClass = 'w-full rounded-lg border border-border/30 bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none';

export default function MaterialListPage() {
  const params = useParams();
  const listId = params.id as string;
  const supabase = createClient();
  const [list, setList] = useState<EventList | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [entries, setEntries] = useState<Record<string, EntryDraft>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (listId) fetchList();
  }, [listId]);

  const fetchList = async () => {
    try {
      const [{ data: listData, error: listError }, { data: employeeData, error: employeeError }, { data: entryData, error: entryError }, { data: assignmentData, error: assignmentError }] = await Promise.all([
        (supabase.from('material_lists') as any).select('*').eq('id', listId).single(),
        supabase.from('employees').select('*').order('last_name').order('first_name'),
        (supabase.from('material_list_entries') as any).select('*').eq('list_id', listId),
        supabase.from('material_assignments').select('*, material:materials(*)').is('returned_at', null),
      ]);
      if (listError) throw listError;
      if (employeeError) throw employeeError;
      if (entryError) throw entryError;
      if (assignmentError) throw assignmentError;

      const allEmployees = (employeeData || []) as Employee[];
      setList(listData);
      setEmployees(allEmployees);
      const drafts: Record<string, EntryDraft> = {};
      for (const employee of allEmployees) {
        const entry = (entryData || []).find((item: MaterialListEntry) => item.employee_id === employee.id);
        const assignedItems = (assignmentData || [])
          .filter((assignment: MaterialAssignment) => assignment.employee_id === employee.id)
          .map((assignment: MaterialAssignment) => `${assignment.material?.name || 'Material'} (${assignment.quantity})`)
          .join(', ');
        drafts[employee.id] = entry ? {
          items: entry.items || '',
          issue_signature: entry.issue_signature || '',
          return_signature: entry.return_signature || '',
          notes: entry.notes || '',
        } : { ...emptyEntry, items: assignedItems };
      }
      setEntries(drafts);
    } catch (error) {
      console.error('Error loading material list:', error);
      toast.error('Materialliste konnte nicht geladen werden');
    } finally {
      setLoading(false);
    }
  };

  const updateEntry = (employeeId: string, update: Partial<EntryDraft>) => {
    setEntries((prev) => ({
      ...prev,
      [employeeId]: { ...(prev[employeeId] || emptyEntry), ...update },
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!list || !list.event_name.trim() || !list.event_date) return;

    setSaving(true);
    try {
      const { error: listError } = await (supabase.from('material_lists') as any)
        .update({ event_name: list.event_name.trim(), event_date: list.event_date, updated_at: new Date().toISOString() })
        .eq('id', listId);
      if (listError) throw listError;

      const payload = employees.map((employee) => {
        const entry = entries[employee.id] || emptyEntry;
        return {
          list_id: listId,
          employee_id: employee.id,
          items: entry.items.trim(),
          issue_signature: entry.issue_signature.trim() || null,
          return_signature: entry.return_signature.trim() || null,
          notes: entry.notes.trim() || null,
          updated_at: new Date().toISOString(),
        };
      });
      if (payload.length > 0) {
        const { error } = await (supabase.from('material_list_entries') as any)
          .upsert(payload, { onConflict: 'list_id,employee_id' });
        if (error) throw error;
      }
      toast.success('Materialliste gespeichert');
    } catch (error: any) {
      console.error('Error saving material list:', error);
      toast.error(error.message || 'Fehler beim Speichern');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!list) {
    return <div className="py-16 text-center text-muted-foreground">Materialliste nicht gefunden.</div>;
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/personal/material" className="mb-3 inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeftIcon className="mr-2 h-4 w-4" /> Zurück zur Materialverwaltung
          </Link>
          <h1 className="page-title text-3xl">Materialliste</h1>
          <p className="mt-1 text-sm text-muted-foreground">Gegenstände, Unterschriften und Notizen digital erfassen.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <a href={`/api/personal/material-list/pdf?list=${listId}`} target="_blank" rel="noreferrer"
            className="flex items-center gap-2 rounded-lg border border-white/20 px-4 py-2 text-sm font-medium text-foreground hover:bg-white hover:text-black">
            <DocumentArrowDownIcon className="h-4 w-4" /> PDF
          </a>
          <button type="submit" disabled={saving}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-black hover:opacity-90 disabled:opacity-50">
            {saving ? 'Speichern...' : 'Speichern'}
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-border/30 bg-card p-4">
        <div className="flex flex-wrap gap-4">
          <div className="min-w-56 flex-1">
            <label className="mb-1 block text-xs text-muted-foreground">Event Name</label>
            <input className={inputClass} value={list.event_name} required
              onChange={(e) => setList({ ...list, event_name: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Datum</label>
            <input type="date" className={inputClass} value={list.event_date} required
              onChange={(e) => setList({ ...list, event_date: e.target.value })} />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border/30">
        {employees.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">Keine Mitarbeiter vorhanden.</div>
        ) : (
          <table className="w-full min-w-[1100px]">
            <thead>
              <tr className="border-b border-border/30 bg-white/[0.02] text-left text-xs text-muted-foreground">
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Gegenstände</th>
                <th className="px-4 py-3 font-medium">Unterschrift Ausgabe</th>
                <th className="px-4 py-3 font-medium">Unterschrift Rückgabe</th>
                <th className="px-4 py-3 font-medium">Notizen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {employees.map((employee) => {
                const entry = entries[employee.id] || emptyEntry;
                return (
                  <tr key={employee.id} className="align-top hover:bg-white/[0.02]">
                    <td className="px-4 py-3 text-sm font-medium text-foreground">{employee.last_name}, {employee.first_name}</td>
                    <td className="px-4 py-3">
                      <textarea rows={2} value={entry.items} onChange={(e) => updateEntry(employee.id, { items: e.target.value })}
                        placeholder="z.B. Funkgerät (2)" className={`${inputClass} min-w-52 resize-y`} />
                    </td>
                    <td className="px-4 py-3">
                      <input value={entry.issue_signature} onChange={(e) => updateEntry(employee.id, { issue_signature: e.target.value })}
                        placeholder="Name / Kürzel" className={`${inputClass} min-w-40`} />
                    </td>
                    <td className="px-4 py-3">
                      <input value={entry.return_signature} onChange={(e) => updateEntry(employee.id, { return_signature: e.target.value })}
                        placeholder="Name / Kürzel" className={`${inputClass} min-w-40`} />
                    </td>
                    <td className="px-4 py-3">
                      <textarea rows={2} value={entry.notes} onChange={(e) => updateEntry(employee.id, { notes: e.target.value })}
                        placeholder="Notizen..." className={`${inputClass} min-w-48 resize-y`} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </form>
  );
}
