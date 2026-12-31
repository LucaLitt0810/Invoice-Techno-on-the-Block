'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import {
  BuildingOfficeIcon,
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  UserIcon,
  LockClosedIcon,
  ArrowRightIcon,
  ArrowLeftIcon,
  ShieldCheckIcon,
  EyeIcon,
  EyeSlashIcon,
} from '@heroicons/react/24/outline';

interface CustomerData {
  company_name: string;
  contact_person: string;
  email: string;
  phone: string;
  street: string;
  postal_code: string;
  city: string;
  country: string;
}

export default function CustomerOnboardingPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<1 | 2>(1);
  const [dataConfirmed, setDataConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState<CustomerData>({
    company_name: '',
    contact_person: '',
    email: '',
    phone: '',
    street: '',
    postal_code: '',
    city: '',
    country: '',
  });

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push('/login');
      return;
    }
    if (user.user_metadata?.onboarding_complete === true) {
      router.push('/customer/riders');
      return;
    }

    const fetchCustomer = async () => {
      try {
        const { data, error } = await (supabase as any)
          .from('customers')
          .select('company_name,contact_person,email,phone,street,postal_code,city,country')
          .eq('auth_user_id', user.id)
          .single();

        if (error || !data) {
          toast.error('Kundendaten konnten nicht geladen werden');
          return;
        }
        setFormData(data);
      } catch (error) {
        console.error('Error fetching customer:', error);
        toast.error('Fehler beim Laden der Kundendaten');
      } finally {
        setLoading(false);
      }
    };

    fetchCustomer();
  }, [user, authLoading, supabase, router]);

  const handleChange = (field: keyof CustomerData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleConfirmData = () => {
    if (!dataConfirmed) {
      toast.error('Bitte bestätigen Sie, dass Ihre Daten korrekt sind');
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error('Passwort muss mindestens 6 Zeichen haben');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Passwörter stimmen nicht überein');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/customer/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password,
          dataConfirmed: true,
          customerData: formData,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Onboarding fehlgeschlagen');

      toast.success('Onboarding abgeschlossen!');
      router.push('/customer/riders');
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <div className="h-10 w-10 animate-spin rounded-full border border-border border-t-primary" />
        <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-muted-foreground">Daten werden geladen</span>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-[calc(100vh-10rem)] items-center justify-center overflow-hidden py-4">
      {/* Background glow */}
      <div className="pointer-events-none absolute left-1/2 top-1/4 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-signal-blue/10 blur-[140px]" />

      <div className="relative z-10 w-full max-w-xl">
        {/* Header */}
        <div className="mb-9 text-center">
          <div className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10">
            <ShieldCheckIcon className="h-6 w-6 text-primary" />
          </div>
          <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.25em] text-signal-blue">Customer onboarding</p>
          <h1 className="text-3xl font-black uppercase tracking-[0.08em] text-foreground">Willkommen</h1>
          <p className="mt-3 text-sm text-muted-foreground">Schliessen Sie den Onboarding-Workflow ab</p>
        </div>

        {/* Steps */}
        <div className="mb-9 flex items-center justify-center">
          <StepCircle number={1} label="Daten" active={step >= 1} done={step > 1} />
          <div className={`mx-3 h-px w-16 transition-colors duration-500 ${step > 1 ? 'bg-primary' : 'bg-border/40'}`} />
          <StepCircle number={2} label="Passwort" active={step >= 2} done={false} />
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-border/20 bg-card p-6 shadow-2xl shadow-black/30 sm:p-8">
          {/* Step 1 */}
          {step === 1 && (
            <div className="space-y-5 animate-[fadeIn_0.3s_ease-out]">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Kundendaten überprüfen</h2>
                <p className="text-sm text-muted-foreground mt-1">Sie können die Daten direkt bearbeiten</p>
              </div>

              <div className="space-y-3.5">
                <Field icon={<BuildingOfficeIcon className="h-4 w-4" />} label="Firma">
                  <input
                    type="text"
                    value={formData.company_name}
                    onChange={(e) => handleChange('company_name', e.target.value)}
                    className="input"
                  />
                </Field>

                <Field icon={<EnvelopeIcon className="h-4 w-4" />} label="E-Mail">
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    className="input"
                  />
                </Field>

                <Field icon={<UserIcon className="h-4 w-4" />} label="Kontaktperson">
                  <input
                    type="text"
                    value={formData.contact_person}
                    onChange={(e) => handleChange('contact_person', e.target.value)}
                    className="input"
                  />
                </Field>

                <Field icon={<PhoneIcon className="h-4 w-4" />} label="Telefon">
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                    placeholder="-"
                    className="input"
                  />
                </Field>

                <Field icon={<MapPinIcon className="h-4 w-4" />} label="Strasse">
                  <input
                    type="text"
                    value={formData.street}
                    onChange={(e) => handleChange('street', e.target.value)}
                    className="input"
                  />
                </Field>

                <div className="grid grid-cols-3 gap-3">
                  <Field icon={null} label="PLZ">
                    <input
                      type="text"
                      value={formData.postal_code}
                      onChange={(e) => handleChange('postal_code', e.target.value)}
                      className="input"
                    />
                  </Field>
                  <Field icon={null} label="Stadt">
                    <input
                      type="text"
                      value={formData.city}
                      onChange={(e) => handleChange('city', e.target.value)}
                      className="input"
                    />
                  </Field>
                  <Field icon={null} label="Land">
                    <input
                      type="text"
                      value={formData.country}
                      onChange={(e) => handleChange('country', e.target.value)}
                      className="input"
                    />
                  </Field>
                </div>
              </div>

              <label className="flex items-start gap-3 cursor-pointer group pt-1">
                <div className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-all duration-200 ${dataConfirmed ? 'border-primary bg-primary' : 'border-border/60 bg-white/[0.03] group-hover:border-primary/50'}`}>
                  {dataConfirmed && (
                    <svg className="h-3 w-3 text-primary-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
                <input type="checkbox" checked={dataConfirmed} onChange={(e) => setDataConfirmed(e.target.checked)} className="sr-only" />
                <span className="text-sm text-muted-foreground group-hover:text-foreground/80 transition-colors leading-relaxed">
                  Ich bestätige, dass meine Kundendaten vollständig und korrekt sind.
                </span>
              </label>

              <button
                onClick={handleConfirmData}
                className="btn-primary w-full gap-2"
              >
                Weiter <ArrowRightIcon className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Step 2 */}
          {step === 2 && (
            <form onSubmit={handleSubmit} className="space-y-5 animate-[fadeIn_0.3s_ease-out]">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Passwort festlegen</h2>
                <p className="text-sm text-muted-foreground mt-1">Legen Sie ein sicheres Passwort für Ihr Konto fest</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs text-muted-foreground uppercase tracking-wider mb-1.5">Neues Passwort</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                      placeholder="Mindestens 6 Zeichen"
                      className="input pr-11"
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground/80">
                      {showPassword ? <EyeSlashIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
                    </button>
                  </div>
                  <PasswordStrength password={password} />
                </div>

                <div>
                  <label className="block text-xs text-muted-foreground uppercase tracking-wider mb-1.5">Passwort bestätigen</label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={6}
                      placeholder="Passwort wiederholen"
                      className="input pr-11"
                    />
                    <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground/80">
                      {showConfirmPassword ? <EyeSlashIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
                    </button>
                  </div>
                  {confirmPassword && password !== confirmPassword && (
                    <p className="text-xs text-red-400 mt-1.5">Passwörter stimmen nicht überein</p>
                  )}
                  {confirmPassword && password === confirmPassword && password.length >= 6 && (
                    <p className="text-xs text-green-400 mt-1.5">Passwörter stimmen überein</p>
                  )}
                </div>
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="btn-outline flex-1 gap-2"
                >
                  <ArrowLeftIcon className="h-4 w-4" /> Zurück
                </button>
                <button
                  type="submit"
                  disabled={submitting || password.length < 6 || password !== confirmPassword}
                  className="btn-primary flex-1 gap-2"
                >
                  {submitting ? (
                    <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Wird gespeichert...</>
                  ) : (
                    <>Abschliessen <ArrowRightIcon className="h-4 w-4" /></>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>

        <p className="text-center text-xs text-muted-foreground/60 mt-8">Techno on the Block · Workspace</p>
      </div>
    </div>
  );
}

function StepCircle({ number, label, active, done }: { number: number; label: string; active: boolean; done: boolean }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-black transition-all duration-500 ${done ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20' : active ? 'border border-primary/40 bg-primary/10 text-primary' : 'border border-border/40 bg-white/[0.03] text-muted-foreground/50'}`}>
        {done ? <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg> : number}
      </div>
      <span className={`text-[9px] font-bold uppercase tracking-[0.16em] transition-colors ${active ? 'text-primary' : 'text-muted-foreground/50'}`}>{label}</span>
    </div>
  );
}

function Field({ icon, label, children }: { icon: React.ReactNode | null; label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        {icon && <span className="text-muted-foreground">{icon}</span>}
        <label className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{label}</label>
      </div>
      {children}
    </div>
  );
}

function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^a-zA-Z0-9]/.test(password);
  const score = [hasLower, hasUpper, hasNumber, hasSpecial].filter(Boolean).length;
  const levels = [
    { label: 'Schwach', color: 'bg-red-500' },
    { label: 'Mittel', color: 'bg-yellow-500' },
    { label: 'Gut', color: 'bg-blue-500' },
    { label: 'Stark', color: 'bg-green-500' },
  ];
  const level = levels[Math.min(score, 3)];
  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex gap-1 h-1">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className={`flex-1 rounded-full transition-all ${i <= score + 1 ? level.color : 'bg-white/10'}`} />
        ))}
      </div>
      <p className={`text-xs ${score >= 2 ? 'text-muted-foreground' : 'text-red-400'}`}>{level.label}</p>
    </div>
  );
}
