import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement, ReactNode } from 'react';

import { Field, FieldError, FieldLabel } from '../../components/ui/field.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';

/** A labelled control with its problem below, in words. */
export function FormField({
  id,
  label,
  required,
  error,
  children,
}: {
  readonly id: string;
  readonly label: string;
  readonly required?: boolean;
  readonly error?: string;
  readonly children: ReactNode;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>
        {label}
        {required ? (
          <span aria-hidden='true' className='text-destructive'>
            *
          </span>
        ) : null}
      </FieldLabel>
      {children}
      {error ? (
        <FieldError>
          {t(`pages.settings.form.errors.${error}`, { defaultValue: error })}
        </FieldError>
      ) : null}
    </Field>
  );
}
