import { useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useId, useState, type FormEvent, type ReactElement } from 'react';

import { Button } from '../../components/ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog.js';
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '../../components/ui/field.js';
import { Input } from '../../components/ui/input.js';
import { useMailDiscardConfirm } from '../../hooks/use-mail-discard-confirm.js';
import {
  mailErrorMessage,
  type MailSettingsOverview,
} from '../../mail-client.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';
import { useMailClient } from '../../runtime.js';
import { RUNTIME_FORM_FIELDS } from './model.js';
import { wholeNumber } from './provider-form.js';

type FieldKey = (typeof RUNTIME_FORM_FIELDS)[number]['key'];

/** Changes the synchronization interval, batch size and log retention; one set by the environment is shown locked. */
export function RuntimeFormDialog({
  runtime,
  revision,
  onClose,
  onSaved,
}: {
  readonly runtime: MailSettingsOverview['runtime'];
  readonly revision: string;
  readonly onClose: () => void;
  readonly onSaved: () => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const mail = useMailClient();
  const toaster = useToaster();
  const formId = useId();
  const [form, setForm] = useState(() => {
    const start = Object.fromEntries(
      RUNTIME_FORM_FIELDS.map(({ key }) => [key, String(runtime[key].value)]),
    ) as Record<FieldKey, string>;
    return { initial: start, values: start };
  });
  const { initial, values } = form;
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const changed = RUNTIME_FORM_FIELDS.filter(
    ({ key }) => values[key] !== initial[key],
  );
  const discard = useMailDiscardConfirm(changed.length > 0);
  const close = () => {
    if (!saving) discard.confirm(onClose);
  };
  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    event.stopPropagation();
    if (saving) return;
    setSubmitted(true);
    setError(undefined);
    const changes: Partial<Record<FieldKey, number>> = {};
    for (const { key, min, max } of changed) {
      const value = wholeNumber(values[key], min, max);
      if (value === undefined) return;
      changes[key] = value;
    }
    if (!changed.length) {
      onClose();
      return;
    }
    setSaving(true);
    try {
      await mail.updateRuntimeSettings({ revision, ...changes });
      toaster.show({
        type: 'success',
        title: t('pages.settings.runtime.saved', {
          defaultValue: 'Settings saved',
        }),
      });
      onSaved();
    } catch (cause) {
      setError(
        mailErrorMessage(
          cause,
          t('errors.requestFailed', { defaultValue: 'Mail request failed.' }),
        ),
      );
    } finally {
      setSaving(false);
    }
  };
  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) close();
      }}
      open
    >
      <DialogContent
        closeLabel={t('pages.settings.close', { defaultValue: 'Close' })}
      >
        <DialogHeader className='pr-10'>
          <DialogTitle>
            {t('pages.settings.runtime.groups.sync', {
              defaultValue: 'Synchronization and logs',
            })}
          </DialogTitle>
        </DialogHeader>
        <form
          className='mt-5'
          id={formId}
          noValidate
          onSubmit={(event) => void submit(event)}
        >
          <FieldGroup className='gap-4'>
            {error ? (
              <p
                className='rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive'
                role='alert'
              >
                {error}
              </p>
            ) : null}
            {RUNTIME_FORM_FIELDS.map(({ key, label, min, max }) => {
              const invalid =
                submitted && wholeNumber(values[key], min, max) === undefined;
              return (
                <Field data-invalid={invalid || undefined} key={key}>
                  <FieldLabel htmlFor={`${formId}-${key}`}>
                    {t(`pages.settings.runtime.${label}`, {
                      defaultValue: label,
                    })}
                  </FieldLabel>
                  <Input
                    aria-invalid={invalid || undefined}
                    disabled={!runtime[key].editable}
                    id={`${formId}-${key}`}
                    inputMode='numeric'
                    name={key}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        values: {
                          ...current.values,
                          [key]: event.target.value,
                        },
                      }))
                    }
                    value={values[key]}
                  />
                  {invalid ? (
                    <FieldError>
                      {t('pages.settings.form.errors.range', {
                        defaultValue:
                          'Enter a whole number from {{min}} to {{max}}.',
                        min,
                        max,
                      })}
                    </FieldError>
                  ) : null}
                </Field>
              );
            })}
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button disabled={saving} onClick={close} variant='outline'>
            {t('pages.settings.form.cancel', { defaultValue: 'Cancel' })}
          </Button>
          <Button disabled={saving} form={formId} type='submit'>
            {t('pages.settings.form.save', { defaultValue: 'Save' })}
          </Button>
        </DialogFooter>
        {discard.dialog}
      </DialogContent>
    </Dialog>
  );
}
