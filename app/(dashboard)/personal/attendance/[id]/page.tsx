'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { createClient } from '@/lib/supabase/client';
import { AttendanceEntry, AttendanceStatus, Employee, EventList } from '@/types';
import { ArrowLeftIcon, CheckIcon, DocumentArrowDownIcon, XMarkIcon } from '@heroicons/react/24/outline';

type EntryDraft = {
  status: AttendanceStatus;
  notes: string;
};

export default function AttendanceListPage() {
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
      const [{ data: listData, error: listError }, { data: employeeData, error: employeeError }, { data: entryData, error: entryError }] = await Promise.all([
        (supabase.from('attendance_lists') as any).select('*').eq('id', listId).single(),
        supabase.from('employees').select('*').order('last_name').order('first_name'),
        (supabase.from('attendance_entries') as any).select('*').eq('list_id', listId),
      ]);
      if (listError) throw listError;
      if (employeeError) throw employeeError;
      if (entryError) throw entryError;

      const allEmployees = (employeeData || []) as Employee[];
      setList(listData);
      setEmployees(allEmployees);
      const drafts: Record<string, EntryDraft> = {};
      for (const employee of allEmployees) {
        const entry = (entryData || []).find((item: AttendanceEntry) => item.employee_id === employee.id);
        drafts[employee.id] = {
          status: entry?.status || 'unmarked',
          notes: entry?.notes || '',
        };
      }
      setEntries(drafts);
    } catch (error) {
      console.error('Error loading attendance list:', error);
      toast.error('Anwesenheitsliste konnte nicht geladen werden');
    } finally {
      setLoading(false);
    }
  };

  const updateEntry = (employeeId: string, update: Partial<EntryDraft>) => {
    setEntries((prev) => ({
      ...prev,
      [employeeId]: { ...prev[employeeId], ...update },
    }));
  };

  const setAllPresent = () => {
    setEntries((prev) => Object.fromEntries(
      Object.entries(prev).map(([employeeId, entry]) => [employeeId, { ...entry, status: 'present' as AttendanceStatus }])
    ));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!list || !list.event_name.trim() || !list.event_date) return;

    setSaving(true);
    try {
      const { error: listError } = await (supabase.from('attendance_lists') as any)
        .update({ event_name: list.event_name.trim(), event_date: list.event_date, updated_at: new Date().toISOString() })
        .eq('id', listId);
      if (listError) throw listError;

      const payload = employees.map((employee) => ({
        list_id: listId,
        employee_id: employee.id,
        status: entries[employee.id]?.status || 'unmarked',
        notes: entries[employee.id]?.notes.trim() || null,
        updated_at: new Date().toISOString(),
      }));
      if (payload.length > 0) {
        const { error } = await (supabase.from('attendance_entries') as any)
          .upsert(payload, { onConflict: 'list_id,employee_id' });
        if (error) throw error;
      }
      toast.success('Anwesenheitsliste gespeichert');
    } catch (error: any) {
      console.error('Error saving attendance list:', error);
      toast.error(error.message || 'Fehler beim Speichern');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-white border-t-transparent" />
      </div>
    );
  }

  if (!list) {
    return <div className="py-16 text-center text-muted-foreground">Anwesenheitsliste nicht gefunden.</div>;
  }

  const presentCount = Object.values(entries).filter((entry) => entry.status === 'present').length;
  const absentCount = Object.values(entries).filter((entry) => entry.status === 'absent').length;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/personal" className="mb-3 inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeftIcon className="mr-2 h-4 w-4" /> Zurück zum Personal
          </Link>
          <h1 className="page-title text-3xl">Anwesenheitsliste</h1>
          <p className="mt-1 text-sm text-muted-foreground">{presentCount} anwesend · {absentCount} abwesend · {employees.length - presentCount - absentCount} offen</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <a href={`/api/personal/attendance/pdf?list=${listId}`} target="_blank" rel="noreferrer"
            className="inline-flex items-center border border-white/30 px-4 py-2 text-sm font-medium uppercase tracking-wider text-foreground hover:bg-white hover:text-black">
            <DocumentArrowDownIcon className="mr-2 h-5 w-5" /> PDF
          </a>
          <button type="submit" disabled={saving}
            className="border border-white bg-white px-4 py-2 text-sm font-medium uppercase tracking-wider text-black hover:bg-transparent hover:text-foreground disabled:opacity-50">
            {saving ? 'Speichern...' : 'Speichern'}
          </button>
        </div>
      </div>

      <div className="card bg-card border-border/30">
        <div className="card-body flex flex-wrap gap-4">
          <div className="min-w-56 flex-1">
            <label className="label">Event Name</label>
            <input className="input" value={list.event_name} required
              onChange={(e) => setList({ ...list, event_name: e.target.value })} />
          </div>
          <div>
            <label className="label">Datum</label>
            <input type="date" className="input" value={list.event_date} required
              onChange={(e) => setList({ ...list, event_date: e.target.value })} />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button type="button" onClick={setAllPresent} className="text-sm text-muted-foreground underline hover:text-foreground">
          Alle als anwesend markieren
        </button>
      </div>

      <div className="table-container">
        {employees.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">Keine Mitarbeiter vorhanden.</div>
        ) : (
          <table className="table">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">Name</th>
                <th className="table-header-cell">Anwesend</th>
                <th className="table-header-cell">Abwesend</th>
                <th className="table-header-cell w-full">Bemerkung</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {employees.map((employee) => {
                const entry = entries[employee.id] || { status: 'unmarked', notes: '' };
                return (
                  <tr key={employee.id} className="table-row">
                    <td className="table-cell font-medium">{employee.last_name}, {employee.first_name}</td>
                    <td className="table-cell text-center">
                      <button type="button" title="Anwesend" aria-label={`${employee.first_name} ${employee.last_name} anwesend`}
                        onClick={() => updateEntry(employee.id, { status: entry.status === 'present' ? 'unmarked' : 'present' })}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${entry.status === 'present' ? 'border-green-400 bg-green-400 text-black' : 'border-white/20 text-transparent hover:border-green-400'}`}>
                        <CheckIcon className="h-5 w-5" />
                      </button>
                    </td>
                    <td className="table-cell text-center">
                      <button type="button" title="Abwesend" aria-label={`${employee.first_name} ${employee.last_name} abwesend`}
                        onClick={() => updateEntry(employee.id, { status: entry.status === 'absent' ? 'unmarked' : 'absent' })}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${entry.status === 'absent' ? 'border-red-400 bg-red-400 text-black' : 'border-white/20 text-transparent hover:border-red-400'}`}>
                        <XMarkIcon className="h-5 w-5" />
                      </button>
                    </td>
                    <td className="table-cell">
                      <input value={entry.notes} onChange={(e) => updateEntry(employee.id, { notes: e.target.value })}
                        placeholder="Bemerkung..." className="w-full min-w-56 rounded-lg border border-border/30 bg-black/20 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-white/40 focus:outline-none" />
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
