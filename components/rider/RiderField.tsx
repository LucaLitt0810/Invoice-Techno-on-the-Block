'use client';

import { useState, useCallback, useEffect } from 'react';
import { CheckCircleIcon } from '@heroicons/react/24/outline';
import { CheckCircleIcon as CheckCircleSolid } from '@heroicons/react/24/solid';
import { DJRiderTemplateField, DJRiderValue } from '@/types';

interface RiderFieldProps {
  field: DJRiderTemplateField;
  value: DJRiderValue | undefined;
  isAgency: boolean;
  canEdit: boolean;
  onChange: (fieldId: string, value: string | null) => void;
  onConfirm: (valueId: string) => void;
}

export default function RiderField({ field, value, isAgency, canEdit, onChange, onConfirm }: RiderFieldProps) {
  const [localValue, setLocalValue] = useState(value?.value || '');

  useEffect(() => {
    setLocalValue(value?.value || '');
  }, [value?.value]);

  const confirmedByMe = isAgency ? value?.confirmed_by_agency : value?.confirmed_by_customer;
  const confirmedByOther = isAgency ? value?.confirmed_by_customer : value?.confirmed_by_agency;
  const isFullyConfirmed = value?.confirmed_by_agency && value?.confirmed_by_customer;

  const needsMyConfirmation = !!value?.id && value.value !== null && value.value !== '' && !confirmedByMe;

  // Entire row green with pulse ring when fully confirmed
  const rowClass = isFullyConfirmed
    ? 'border-emerald-500/30 bg-emerald-500/[0.06] animate-pulse-ring'
    : 'border-border/20 bg-white/[0.025] hover:border-border/40';

  const handleBlur = useCallback(() => {
    if (!canEdit) return;
    if (localValue !== (value?.value || '')) {
      onChange(field.id, localValue || null);
    }
  }, [localValue, value, field.id, onChange, canEdit]);

  const renderInput = () => {
    const disabled = !canEdit;
    const baseClasses =
      'input disabled:cursor-not-allowed disabled:opacity-50';

    switch (field.field_type) {
      case 'textarea':
        return (
          <textarea
            className={`${baseClasses} min-h-[80px] resize-y`}
            placeholder={field.placeholder || ''}
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            onBlur={handleBlur}
            disabled={disabled}
          />
        );
      case 'boolean':
        return (
          <label className={`inline-flex items-center gap-2 ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
            <input
              type="checkbox"
              className="sr-only peer"
              checked={localValue === 'true'}
              onChange={(e) => {
                if (disabled) return;
                const newVal = e.target.checked ? 'true' : 'false';
                setLocalValue(newVal);
                onChange(field.id, newVal);
              }}
              disabled={disabled}
            />
            <div className="peer relative h-6 w-11 rounded-full bg-input after:absolute after:start-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-muted-foreground after:transition-all after:content-[''] peer-checked:bg-primary peer-checked:after:translate-x-full peer-checked:after:bg-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring" />
            <span className="text-xs font-medium text-muted-foreground">{localValue === 'true' ? 'Ja' : 'Nein'}</span>
          </label>
        );
      case 'datetime':
        return (
          <input
            type="datetime-local"
            className={baseClasses}
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            onBlur={handleBlur}
            disabled={disabled}
          />
        );
      case 'date':
        return (
          <input
            type="date"
            className={baseClasses}
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            onBlur={handleBlur}
            disabled={disabled}
          />
        );
      case 'time':
        return (
          <input
            type="time"
            className={baseClasses}
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            onBlur={handleBlur}
            disabled={disabled}
          />
        );
      case 'number':
        return (
          <input
            type="number"
            className={baseClasses}
            placeholder={field.placeholder || ''}
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            onBlur={handleBlur}
            disabled={disabled}
          />
        );
      case 'url':
        return (
          <input
            type="url"
            className={baseClasses}
            placeholder={field.placeholder || ''}
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            onBlur={handleBlur}
            disabled={disabled}
          />
        );
      default:
        return (
          <input
            type="text"
            className={baseClasses}
            placeholder={field.placeholder || ''}
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            onBlur={handleBlur}
            disabled={disabled}
          />
        );
    }
  };

  return (
    <div className={`flex items-start gap-3 rounded-xl border p-4 ${rowClass} transition-all duration-300`}>
      <div className="min-w-0 flex-1">
        <label className="mb-2 block text-[11px] font-bold uppercase tracking-[0.08em] text-foreground/80">
          {field.label}
          {field.required && <span className="ml-1 text-destructive">*</span>}
        </label>
        {field.placeholder && field.field_type !== 'textarea' && field.field_type !== 'text' && (
          <p className="text-xs text-muted-foreground/60 mb-1">{field.placeholder}</p>
        )}
        {renderInput()}
        {!canEdit && (
          <p className="text-xs text-muted-foreground/60 mt-1">Nur von Agency bearbeitbar</p>
        )}
      </div>
      <div className="flex-shrink-0 pt-6">
        {needsMyConfirmation ? (
          <button
            onClick={() => onConfirm(value!.id)}
            className="text-muted-foreground transition-colors hover:text-emerald-400"
            title="Bestätigen"
          >
            <CheckCircleIcon className="h-5 w-5" />
          </button>
        ) : confirmedByMe ? (
          <span className="text-emerald-400" title="Bestätigt">
            <CheckCircleSolid className="h-5 w-5" />
          </span>
        ) : (
          <span className="text-gray-700" title="Noch nicht bestätigt">
            <CheckCircleIcon className="h-6 w-6" />
          </span>
        )}
      </div>
    </div>
  );
}
