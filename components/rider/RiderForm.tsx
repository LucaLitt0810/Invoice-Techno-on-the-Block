'use client';

import { useMemo } from 'react';
import { DJRiderTemplateSection, DJRiderTemplateField, DJRiderValue } from '@/types';
import RiderField from './RiderField';
import RiderChangelog from './RiderChangelog';

interface RiderFormProps {
  sections: DJRiderTemplateSection[];
  fields: DJRiderTemplateField[];
  values: DJRiderValue[];
  changelog: any[];
  messages: any[];
  isAgency: boolean;
  currentUserId?: string | null;
  fieldAssignments?: Record<string, string>;
  onChange: (fieldId: string, value: string | null) => void;
  onConfirm: (valueId: string) => void;
  onSendMessage: (content: string) => Promise<void>;
}

export default function RiderForm({
  sections,
  fields,
  values,
  changelog,
  messages,
  isAgency,
  currentUserId,
  fieldAssignments,
  onChange,
  onConfirm,
  onSendMessage,
}: RiderFormProps) {
  const fieldsBySection = useMemo(() => {
    const map: Record<string, DJRiderTemplateField[]> = {};
    sections.forEach((section) => {
      map[section.id] = fields
        .filter((f) => f.section_id === section.id)
        .sort((a, b) => a.sort_order - b.sort_order);
    });
    return map;
  }, [sections, fields]);

  const getValue = (fieldId: string) => values.find((v) => v.field_id === fieldId);

  const canEditField = (fieldId: string) => {
    const assignment = fieldAssignments?.[fieldId];
    if (!assignment || assignment === 'both') return true;
    if (assignment === 'agency' && isAgency) return true;
    if (assignment === 'customer' && !isAgency) return true;
    return false;
  };

  return (
    <div className="flex flex-col gap-6 lg:h-[calc(100vh-290px)] lg:min-h-[520px] lg:flex-row">
      {/* Form */}
      <div className="flex-1 space-y-5 overflow-y-auto pr-1 lg:pr-2">
        {sections
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((section) => {
            const sectionFields = fieldsBySection[section.id] || [];
            if (sectionFields.length === 0) return null;

            return (
              <div
                key={section.id}
                className="card-glass overflow-hidden rounded-2xl border-border/20 shadow-lg shadow-black/20"
              >
                <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-border/20 bg-card/90 px-5 py-4 backdrop-blur-xl">
                  <span className="h-1.5 w-1.5 rounded-full bg-signal-blue" />
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
                    {section.name}
                  </h3>
                </div>
                <div className="space-y-3 p-4 sm:p-5">
                  {sectionFields.map((field) => (
                    <RiderField
                      key={field.id}
                      field={field}
                      value={getValue(field.id)}
                      isAgency={isAgency}
                      canEdit={canEditField(field.id)}
                      onChange={onChange}
                      onConfirm={onConfirm}
                    />
                  ))}
                </div>
              </div>
            );
          })}
      </div>

      {/* Changelog */}
      <div className="w-full lg:w-[380px] flex-shrink-0 h-[500px] lg:h-auto">
        <RiderChangelog
          changelog={changelog}
          messages={messages}
          onSendMessage={onSendMessage}
          currentUserId={currentUserId}
        />
      </div>
    </div>
  );
}
