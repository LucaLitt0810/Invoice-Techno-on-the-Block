'use client';

import { useRef, useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { createClient } from '@/lib/supabase/client';
import { Applicant } from '@/types';
import { ArrowLeftIcon, TrashIcon } from '@heroicons/react/24/outline';

interface SignatureCanvasProps {
  label: string;
  onChange: (dataUrl: string | null) => void;
  initialData?: string | null;
}

function SignatureCanvas({ label, onChange, initialData }: SignatureCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawing, setHasDrawing] = useState(false);

  useEffect(() => {
    if (initialData && canvasRef.current) {
      const img = new Image();
      img.onload = () => {
        const ctx = canvasRef.current!.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          setHasDrawing(true);
        }
      };
      img.src = initialData;
    }
  }, [initialData]);

  const getPos = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    setIsDrawing(true);
    const { x, y } = getPos(e);
    const ctx = canvasRef.current!.getContext('2d');
    if (ctx) {
      ctx.beginPath();
      ctx.moveTo(x, y);
    }
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    e.preventDefault();
    const { x, y } = getPos(e);
    const ctx = canvasRef.current!.getContext('2d');
    if (ctx) {
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    setHasDrawing(true);
    const ctx = canvasRef.current!.getContext('2d');
    if (ctx) ctx.closePath();
    onChange(canvasRef.current!.toDataURL('image/png'));
  };

  const clear = () => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasDrawing(false);
    onChange(null);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#000000';
    }
  }, []);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="label mb-0">{label}</label>
        <button
          type="button"
          onClick={clear}
          className="inline-flex items-center px-3 py-1.5 border border-red-500/50 text-red-400 hover:bg-red-500 hover:text-foreground transition-colors text-xs font-medium uppercase tracking-wider"
        >
          <TrashIcon className="mr-1 h-3 w-3" />
          Löschen
        </button>
      </div>
      <div
        className="relative border-2 border-border/30 rounded-sm bg-white cursor-crosshair touch-none"
        style={{ height: '180px' }}
      >
        <canvas
          ref={canvasRef}
          width={800}
          height={360}
          className="w-full h-full"
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
        />
        {!hasDrawing && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="text-muted-foreground text-sm">Unterschreiben Sie hier</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ApplicantConsentSignPage() {
  const router = useRouter();
  const params = useParams();
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [applicant, setApplicant] = useState<Applicant | null>(null);

  const [formData, setFormData] = useState({
    consent_signature_ort: '',
    consent_signature_datum: new Date().toISOString().split('T')[0],
    consent_signature_verein: null as string | null,
    consent_signature_vertragsnehmer: null as string | null,
  });

  useEffect(() => {
    if (params.id) fetchApplicant();
  }, [params.id]);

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
      setApplicant(app);
      setFormData({
        consent_signature_ort: app.consent_signature_ort || 'Pratteln',
        consent_signature_datum: app.consent_signature_datum || new Date().toISOString().split('T')[0],
        consent_signature_verein: app.consent_signature_verein,
        consent_signature_vertragsnehmer: app.consent_signature_vertragsnehmer,
      });
    } catch (error) {
      console.error('Error fetching applicant:', error);
      toast.error('Failed to load applicant');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const updateData: any = {
        consent_signature_ort: formData.consent_signature_ort || null,
        consent_signature_datum: formData.consent_signature_datum || null,
        consent_signature_verein: formData.consent_signature_verein,
        consent_signature_vertragsnehmer: formData.consent_signature_vertragsnehmer,
      };

      const { error } = await (supabase.from('applicants') as any).update(updateData).eq('id', params.id);
      if (error) throw error;

      toast.success('Einverständnis-Unterschriften gespeichert');
      router.push(`/personal/applications/${params.id}`);
    } catch (error: any) {
      console.error('Error saving signatures:', error);
      toast.error(error.message || 'Failed to save signatures');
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

  if (!applicant) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">Bewerbung nicht gefunden.</p>
        <Link href="/personal/applications" className="text-primary hover:text-accent mt-2 inline-block">Zurück</Link>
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
          <h2 className="page-title text-3xl">Einverständniserklärung</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {applicant.first_name} {applicant.last_name}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="card bg-card">
          <div className="card-body space-y-4">
            <h3 className="text-lg font-medium text-foreground">Einverständniserklärung zur Speicherung persönlicher Daten</h3>
            <div className="text-sm text-muted-foreground space-y-2 max-h-48 overflow-y-auto pr-2">
              <p>Zwischen Verein Techno on the Block und {applicant.first_name} {applicant.last_name}.</p>
              <p>Der Vertragsnehmer erklärt sich damit einverstanden, dass seine persönlichen und geschäftlichen Daten gemäß dem Schweizer Datenschutzgesetz durch den Verein gespeichert und verarbeitet werden.</p>
            </div>
          </div>
        </div>

        <div className="card bg-card">
          <div className="card-body">
            <h3 className="text-lg font-medium text-foreground mb-4">Ort & Datum</h3>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="label">Ort</label>
                <input
                  type="text"
                  className="input"
                  value={formData.consent_signature_ort}
                  onChange={(e) => setFormData((p) => ({ ...p, consent_signature_ort: e.target.value }))}
                  placeholder="z.B. Pratteln"
                />
              </div>
              <div>
                <label className="label">Datum</label>
                <input
                  type="date"
                  className="input"
                  value={formData.consent_signature_datum}
                  onChange={(e) => setFormData((p) => ({ ...p, consent_signature_datum: e.target.value }))}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="card bg-card">
          <div className="card-body space-y-8">
            <h3 className="text-lg font-medium text-foreground">Unterschriften</h3>
            <SignatureCanvas
              label="Unterschrift Verein (Ben Littmann & Alina Littmann)"
              onChange={(data) => setFormData((p) => ({ ...p, consent_signature_verein: data }))}
              initialData={formData.consent_signature_verein}
            />
            <SignatureCanvas
              label={`Unterschrift Vertragsnehmer (${applicant.first_name} ${applicant.last_name})`}
              onChange={(data) => setFormData((p) => ({ ...p, consent_signature_vertragsnehmer: data }))}
              initialData={formData.consent_signature_vertragsnehmer}
            />
          </div>
        </div>

        <div className="flex justify-end space-x-4">
          <Link
            href={`/personal/applications/${params.id}`}
            className="px-6 py-3 border border-border/30 text-foreground/80 hover:text-foreground hover:border-white transition-colors text-sm font-medium uppercase tracking-wider"
          >
            Abbrechen
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 border border-white bg-white text-black hover:bg-transparent hover:text-foreground transition-colors text-sm font-medium uppercase tracking-wider disabled:opacity-50"
          >
            {saving ? 'Speichern...' : 'Unterschriften speichern'}
          </button>
        </div>
      </form>
    </div>
  );
}
