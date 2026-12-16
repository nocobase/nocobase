import { useId, type ReactElement } from 'react';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';

import type { Translate } from '../../lib/format.js';
import { fieldsOf, type SettingsFormProps } from '../config/fields.js';
import { LockNote, ResetButton, Unsaved } from '../config/setting-field.js';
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
      <div className='flex flex-wrap items-center gap-1.5'>
        <label htmlFor={id} className='text-xs font-medium'>
          {label}
        </label>
        <Unsaved field={field} t={t} />
        <LockNote field={field} t={t} />
      </div>
      <div className='flex items-center gap-2'>
        <Select
          items={options}
          value={typeof field.value === 'string' ? field.value : null}
          disabled={!field.editable}
          onValueChange={(next) => next !== null && field.set(next)}
        >
          <SelectTrigger id={id} className='w-full'>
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
        <ResetButton field={field} label={label} t={t} />
      </div>
    </div>
  );
}
