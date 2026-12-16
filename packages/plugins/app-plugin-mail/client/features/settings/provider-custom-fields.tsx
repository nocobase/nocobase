import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { MailSelect } from '../../components/mail-select.js';
import { Checkbox } from '../../components/ui/checkbox.js';
import { Input } from '../../components/ui/input.js';
import type { MailProviderSettingField } from '../../mail-client.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';
import { FormField } from './form-field.js';
import { useSettingText } from './hooks.js';
import type {
  ProviderFormErrors,
  ProviderFormValues,
} from './provider-form.js';

/** The form of a registered Provider type, built from the settings its definition declares. */
export function ProviderCustomFields({
  fields,
  values,
  secrets = {},
  errors,
  id,
  onChange,
}: {
  readonly fields: readonly MailProviderSettingField[];
  readonly values: ProviderFormValues['custom'];
  /** Which secrets are already saved, so leaving them empty keeps them. */
  readonly secrets?: Readonly<Record<string, boolean>>;
  readonly errors: ProviderFormErrors;
  readonly id: string;
  readonly onChange: (values: ProviderFormValues['custom']) => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const text = useSettingText();
  return (
    <>
      {fields.map((field) => {
        const fieldId = `${id}-custom-${field.name}`;
        const value = values[field.name];
        const set = (next: string | boolean) =>
          onChange({ ...values, [field.name]: next });
        if (field.type === 'boolean')
          return (
            <label
              className='flex w-fit items-center gap-2 text-sm'
              key={field.name}
            >
              <Checkbox checked={value === true} onCheckedChange={set} />
              {text(field.label)}
            </label>
          );
        const error = errors[`custom.${field.name}`];
        const kept = field.type === 'secret' && secrets[field.name] === true;
        return (
          <FormField
            error={error}
            id={fieldId}
            key={field.name}
            label={text(field.label)}
            required={field.required && !kept}
          >
            {field.type === 'select' ? (
              <MailSelect
                aria-label={text(field.label)}
                onValueChange={set}
                options={[
                  ...(field.required
                    ? []
                    : [
                        {
                          value: '',
                          label: t('pages.settings.notSet', {
                            defaultValue: 'Not set',
                          }),
                        },
                      ]),
                  ...(field.options ?? []).map((option) => ({
                    value: option.value,
                    label: text(option.label),
                  })),
                ]}
                value={String(value ?? '')}
              />
            ) : (
              <Input
                aria-invalid={error ? true : undefined}
                autoComplete={field.type === 'secret' ? 'new-password' : 'off'}
                id={fieldId}
                inputMode={field.type === 'number' ? 'decimal' : undefined}
                name={field.name}
                onChange={(event) => set(event.target.value)}
                placeholder={
                  kept
                    ? t('pages.settings.form.keepSecret', {
                        defaultValue: 'Unchanged',
                      })
                    : field.placeholder
                }
                type={field.type === 'secret' ? 'password' : 'text'}
                value={String(value ?? '')}
              />
            )}
          </FormField>
        );
      })}
    </>
  );
}
