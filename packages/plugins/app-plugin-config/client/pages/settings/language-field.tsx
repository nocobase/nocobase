import { useId, type ReactElement } from 'react';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';

import type { Translate } from '../../lib/format.js';
import { fieldsOf, type SettingsFormProps } from './fields.js';
import { FieldHeader, RefusedNote } from './setting-field.js';
import type { SettingsView } from './api.js';

/** The language people who chose none of their own see; nothing where the application declares no such setting. */
export function LanguageField({
  form,
  locales,
  t,
}: {
  readonly form: Omit<SettingsFormProps, 'section'>;
  readonly locales: SettingsView['locales'];
  readonly t: Translate;
}): ReactElement | null {
  const id = useId();
  const field = fieldsOf({ section: 'i18n', ...form })('defaultLocale');
  if (!field.item) return null;
  const label = t('catalog.defaultLocale.title');
  const options = locales.map((entry) => ({
    value: entry.locale,
    label: entry.label,
  }));
  return (
    <div className='min-w-0 space-y-1.5' data-path={field.path}>
      <FieldHeader field={field} label={label} htmlFor={id} t={t} />
      <Select
        items={options}
        value={typeof field.value === 'string' ? field.value : null}
        disabled={!field.editable}
        onValueChange={(next) => next !== null && field.set(next)}
      >
        <SelectTrigger
          id={id}
          className='w-full'
          aria-invalid={field.refused || undefined}
          aria-describedby={field.refused ? `${id}-error` : undefined}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <RefusedNote field={field} id={`${id}-error`} t={t} />
    </div>
  );
}
