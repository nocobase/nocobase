import { copyText, useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { CopyIcon, KeyRoundIcon } from 'lucide-react';
import { type ReactElement, useState } from 'react';

import { IntegrationRequiredMark } from './required-mark.js';
import { Badge } from './ui/badge.js';
import { Button } from './ui/button.js';
import { Field, FieldDescription, FieldError, FieldLabel } from './ui/field.js';
import { Input } from './ui/input.js';

import { INTEGRATIONS_NS } from '../constants.js';
import type { IntegrationSecretsDraft } from '../registry.js';

export interface IntegrationSecretInputProps {
  /** The secret field's name, as the integration registers it. */
  readonly field: string;
  readonly label: string;
  readonly description?: string;
  readonly id?: string;
  readonly secrets: IntegrationSecretsDraft;
  readonly secretsSet: readonly string[];
  readonly onSecretsChange: (secrets: IntegrationSecretsDraft) => void;
  readonly disabled?: boolean;
  /**
   * The connection does not work without it: the label is marked, a new value is asked for until one is saved, and a
   * saved one cannot be cleared, only replaced.
   */
  readonly required?: boolean;
  /**
   * The person chooses the value and enters it on the integration too, such as a webhook's signing secret: Generate fills
   * in a random one, shown with Copy until it is saved, after which it is write-only like any other.
   */
  readonly generate?: boolean;
}

/** 32 random bytes as hex: long enough for any signing secret, and safe to paste anywhere. */
const randomSecret = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');

/**
 * A write-only secret field for an integration's connection form: it shows whether a value is saved, never the value. Left
 * empty, the saved value stays; Clear removes it on save.
 */
export function IntegrationSecretInput({
  field,
  label,
  description,
  id = `connection-secret-${field}`,
  secrets,
  secretsSet,
  onSecretsChange,
  disabled = false,
  required = false,
  generate = false,
}: IntegrationSecretInputProps): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const toaster = useToaster();
  // Set when Save finds it empty (the form's `invalid` event), and cleared by typing.
  const [missing, setMissing] = useState(false);
  const saved = secretsSet.includes(field);
  const draft = secrets[field];
  const cleared = draft === null;
  // The value Generate filled in; shown, not masked, while it is still the field's draft.
  const [generated, setGenerated] = useState<string | null>(null);
  const showing = generated !== null && draft === generated;
  const change = (value: string | null | undefined) => {
    const next: Record<string, string | null> = { ...secrets };
    if (value === undefined || value === '') delete next[field];
    else next[field] = value;
    setMissing(false);
    onSecretsChange(next);
  };
  return (
    <Field data-invalid={missing || undefined}>
      <div className='flex items-center gap-2'>
        <FieldLabel htmlFor={id}>
          {label}
          {required ? <IntegrationRequiredMark /> : null}
        </FieldLabel>
        {/* A saved value is told by the placeholder; only a pending clear needs a mark of its own. */}
        {cleared ? (
          <Badge variant='outline'>{t('secret.cleared')}</Badge>
        ) : null}
      </div>
      <div className='flex gap-2'>
        <Input
          id={id}
          type={showing ? 'text' : 'password'}
          className={showing ? 'font-mono' : undefined}
          autoComplete='new-password'
          disabled={disabled}
          value={typeof draft === 'string' ? draft : ''}
          placeholder={saved ? t('secret.keepPlaceholder') : undefined}
          // Empty keeps a saved value, so only a value never saved is asked for.
          required={required && !saved}
          aria-invalid={missing || undefined}
          onInvalid={() => setMissing(true)}
          onChange={(event) => change(event.target.value)}
        />
        {generate && !disabled ? (
          <Button
            type='button'
            variant='outline'
            onClick={() => {
              const value = randomSecret();
              setGenerated(value);
              change(value);
            }}
          >
            <KeyRoundIcon data-icon='inline-start' />
            {t('secret.generate')}
          </Button>
        ) : null}
        {showing ? (
          <Button
            type='button'
            variant='outline'
            aria-label={`${t('copyField.copy')} ${label}`}
            onClick={() =>
              void copyText(generated).then((copied) => {
                if (copied)
                  toaster.show({
                    type: 'success',
                    title: t('copyField.copied'),
                  });
              })
            }
          >
            <CopyIcon data-icon='inline-start' />
            {t('copyField.copy')}
          </Button>
        ) : null}
        {saved && !disabled && !required ? (
          <Button
            type='button'
            variant='ghost'
            onClick={() => change(cleared ? undefined : null)}
          >
            {cleared ? t('secret.undoClear') : t('secret.clear')}
          </Button>
        ) : null}
      </div>
      {/* Shown with a saved value too: it still says what the field is, and keeps a row of two fields level. */}
      {showing ? (
        <FieldDescription>{t('secret.generated')}</FieldDescription>
      ) : description ? (
        <FieldDescription>{description}</FieldDescription>
      ) : null}
      {missing ? (
        <FieldError errors={[{ message: t('secret.required') }]} />
      ) : null}
    </Field>
  );
}
