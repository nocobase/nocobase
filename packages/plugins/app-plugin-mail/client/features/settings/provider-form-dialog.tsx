import { useTranslation } from '@nocobase/i18n/client';
import { ChevronRight, TriangleAlert } from 'lucide-react';
import { useId, useState, type FormEvent, type ReactElement } from 'react';

import { MailSelect } from '../../components/mail-select.js';
import { Button } from '../../components/ui/button.js';
import { Checkbox } from '../../components/ui/checkbox.js';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../../components/ui/collapsible.js';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog.js';
import { Field, FieldGroup, FieldLabel } from '../../components/ui/field.js';
import { Input } from '../../components/ui/input.js';
import { useMailDiscardConfirm } from '../../hooks/use-mail-discard-confirm.js';
import { cn } from '../../lib/utils.js';
import {
  mailErrorMessage,
  type MailSettingsProviderType,
} from '../../mail-client.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';
import { useMailClient } from '../../runtime.js';
import { useProviderTitle, useSavedToast } from './hooks.js';
import type { MailSettingsProvider } from './model.js';
import { FormField } from './form-field.js';
import {
  createProviderInput,
  defaultProviderTitle,
  keepsEmptied,
  providerFormErrors,
  providerFormValues,
  updateProviderInput,
  type ProviderFormErrors,
  type ProviderFormValues,
  type ProviderServerValues,
} from './provider-form.js';
import { CopyField } from './shared.js';

/** Adds a Provider or, given a saved one, changes it. A saved secret is never shown: left empty, it is kept. */
export function ProviderFormDialog({
  provider,
  types,
  names,
  revision,
  callbackUrl,
  onClose,
  onSaved,
}: {
  readonly provider?: MailSettingsProvider;
  /** The types the server offers. */
  readonly types: readonly MailSettingsProviderType[];
  /** The names of every other Provider, which this one cannot take. */
  readonly names: readonly string[];
  readonly revision: string;
  readonly callbackUrl: string;
  readonly onClose: () => void;
  readonly onSaved: () => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const mail = useMailClient();
  const showSaved = useSavedToast();
  const typeTitle = useProviderTitle();
  const formId = useId();
  const newTitle = (type: { readonly type: string; readonly label?: string }) =>
    defaultProviderTitle(typeTitle(type), names);
  const [form, setForm] = useState(() => {
    const start = providerFormValues(provider, types, newTitle);
    return { initial: start, values: start };
  });
  const { initial, values } = form;
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const dirty = JSON.stringify(values) !== JSON.stringify(initial);
  const discard = useMailDiscardConfirm(dirty);
  const problems = providerFormErrors(values, { provider, names });
  const errors: ProviderFormErrors = submitted ? problems : {};
  const set = (changes: Partial<ProviderFormValues>) =>
    setForm((current) => ({
      ...current,
      values: { ...current.values, ...changes },
    }));
  const label = (key: string, defaultValue: string) =>
    t(`pages.settings.provider.fields.${key}`, { defaultValue });
  const isReadonly = (field: string) =>
    provider?.readonlyFields?.includes(field) ?? false;
  const oauth = values.type === 'gmail' || values.type === 'microsoft';

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    // A dialog's form would otherwise also submit a form it is rendered in.
    event.stopPropagation();
    if (saving) return;
    setSubmitted(true);
    setError(undefined);
    if (Object.keys(problems).length) {
      if (problems.quotaPerUser || problems.quotaPerProject)
        setAdvancedOpen(true);
      return;
    }
    setSaving(true);
    try {
      const change = provider
        ? await mail.updateSettingsProvider(
            provider.name,
            updateProviderInput(values, initial, revision),
          )
        : await mail.createSettingsProvider(
            createProviderInput(values, revision),
          );
      showSaved(
        t('pages.settings.providers.saved', {
          defaultValue: '{{name}} saved',
          name: values.title.trim(),
        }),
        change,
        provider !== undefined &&
          keepsEmptied(
            initial,
            values,
            providerFormValues(change, types, newTitle),
          ),
      );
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

  const text = (
    key: Exclude<keyof ProviderFormValues, 'imap' | 'smtp' | 'verify' | 'type'>,
    title: string,
    options: {
      readonly required?: boolean;
      readonly placeholder?: string;
      readonly secret?: boolean;
      readonly numeric?: boolean;
    } = {},
  ): ReactElement => (
    <FormField
      error={errors[key]}
      id={`${formId}-${key}`}
      label={title}
      required={options.required}
    >
      <Input
        aria-invalid={errors[key] ? true : undefined}
        autoComplete={options.secret ? 'new-password' : 'off'}
        disabled={isReadonly(CONFIG_FIELDS[key])}
        id={`${formId}-${key}`}
        inputMode={options.numeric ? 'numeric' : undefined}
        name={key}
        onChange={(event) => set({ [key]: event.target.value })}
        placeholder={options.placeholder}
        type={options.secret ? 'password' : 'text'}
        value={values[key]}
      />
    </FormField>
  );

  const close = () => {
    if (!saving) discard.confirm(onClose);
  };

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) close();
      }}
      open
    >
      <DialogContent
        className='flex flex-col sm:max-w-xl'
        closeLabel={t('pages.settings.close', { defaultValue: 'Close' })}
      >
        <DialogHeader>
          <DialogTitle>
            {provider
              ? t('pages.settings.form.editTitle', {
                  defaultValue: 'Edit Provider',
                })
              : t('pages.settings.form.addTitle', {
                  defaultValue: 'Add Provider',
                })}
          </DialogTitle>
        </DialogHeader>
        <form
          className='-mx-6 -mb-5 min-h-0 overflow-y-auto px-6 pb-5'
          id={formId}
          noValidate
          onSubmit={(event) => void submit(event)}
        >
          <FieldGroup className='gap-4'>
            {error ? (
              <p
                className='flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-2.5 text-sm text-destructive'
                role='alert'
              >
                <TriangleAlert
                  aria-hidden='true'
                  className='mt-0.5 size-4 shrink-0'
                />
                {error}
              </p>
            ) : null}
            <div className='grid items-start gap-4 sm:grid-cols-2'>
              <Field>
                <FieldLabel id={`${formId}-type`}>
                  {t('pages.settings.provider.type', { defaultValue: 'Type' })}
                </FieldLabel>
                <MailSelect
                  aria-labelledby={`${formId}-type`}
                  disabled={Boolean(provider)}
                  onValueChange={(type) => {
                    const next = types.find((item) => item.type === type)!;
                    const previous = types.find(
                      (item) => item.type === values.type,
                    );
                    set({
                      type,
                      // A name nobody typed follows the type.
                      ...(previous && values.title === newTitle(previous)
                        ? { title: newTitle(next) }
                        : {}),
                    });
                    setSubmitted(false);
                  }}
                  options={types.map((item) => ({
                    value: item.type,
                    label: typeTitle(item),
                  }))}
                  value={values.type}
                />
              </Field>
              {text(
                'title',
                t('pages.settings.provider.name', { defaultValue: 'Name' }),
                { required: true },
              )}
            </div>
            {oauth ? (
              <>
                {text('clientId', label('clientId', 'Client ID'), {
                  required: true,
                })}
                {text('clientSecret', label('clientSecret', 'Client Secret'), {
                  required: !provider,
                  secret: true,
                  placeholder: provider
                    ? t('pages.settings.form.keepSecret', {
                        defaultValue: 'Unchanged',
                      })
                    : undefined,
                })}
                {values.type === 'microsoft'
                  ? text('tenant', label('tenant', 'Tenant'), {
                      placeholder: 'common',
                    })
                  : null}
                <Field>
                  <span className='text-sm font-medium'>
                    {t('pages.settings.callbackUrl', {
                      defaultValue: 'OAuth redirect URL',
                    })}
                  </span>
                  <CopyField
                    label={t('pages.settings.copyCallbackUrl', {
                      defaultValue: 'Copy the OAuth redirect URL',
                    })}
                    value={callbackUrl}
                  />
                </Field>
              </>
            ) : (
              (['imap', 'smtp'] as const).map((protocol) => (
                <ServerFields
                  errors={errors}
                  id={`${formId}-${protocol}`}
                  isReadonly={isReadonly}
                  key={protocol}
                  onChange={(next) => set({ [protocol]: next })}
                  protocol={protocol}
                  title={label(protocol, `${protocol.toUpperCase()} server`)}
                  value={values[protocol]}
                />
              ))
            )}
            {values.type === 'microsoft' ? null : (
              <Collapsible onOpenChange={setAdvancedOpen} open={advancedOpen}>
                <CollapsibleTrigger className='flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground'>
                  <ChevronRight
                    aria-hidden='true'
                    className={cn(
                      'size-4 transition-transform',
                      advancedOpen && 'rotate-90',
                    )}
                  />
                  {t('pages.settings.form.advanced', {
                    defaultValue: 'Advanced',
                  })}
                </CollapsibleTrigger>
                <CollapsibleContent className='mt-4 grid gap-4'>
                  {values.type === 'gmail' ? (
                    <>
                      {text('pushTopicName', label('pushTopic', 'Push topic'), {
                        placeholder: 'projects/<project>/topics/<topic>',
                      })}
                      {text(
                        'quotaProjectId',
                        t('pages.settings.form.quotaProject', {
                          defaultValue: 'Quota project',
                        }),
                      )}
                      <div className='grid items-start gap-4 sm:grid-cols-2'>
                        {text(
                          'quotaPerUser',
                          t('pages.settings.form.quotaPerUser', {
                            defaultValue: 'Units per user per minute',
                          }),
                          { numeric: true, placeholder: '6000' },
                        )}
                        {text(
                          'quotaPerProject',
                          t('pages.settings.form.quotaPerProject', {
                            defaultValue: 'Units per project per minute',
                          }),
                          { numeric: true, placeholder: '1200000' },
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className='grid items-start gap-4 sm:grid-cols-2'>
                        <Field>
                          <FieldLabel id={`${formId}-sentCopyMode`}>
                            {label('sentCopy', 'Sent copies')}
                          </FieldLabel>
                          <MailSelect
                            aria-labelledby={`${formId}-sentCopyMode`}
                            disabled={isReadonly('sentCopyMode')}
                            onValueChange={(sentCopyMode) =>
                              set({ sentCopyMode })
                            }
                            options={[
                              {
                                value: 'server',
                                label: t('pages.settings.form.sentCopyServer', {
                                  defaultValue: 'Saved by the mail server',
                                }),
                              },
                              {
                                value: 'client',
                                label: t('pages.settings.form.sentCopyClient', {
                                  defaultValue: 'Saved by the application',
                                }),
                              },
                            ]}
                            value={values.sentCopyMode}
                          />
                        </Field>
                        {values.sentCopyMode === 'client'
                          ? text(
                              'sentFolder',
                              t('pages.settings.form.sentFolder', {
                                defaultValue: 'Sent folder',
                              }),
                              { placeholder: 'Sent' },
                            )
                          : null}
                      </div>
                      <label className='flex w-fit items-center gap-2 text-sm'>
                        <Checkbox
                          checked={values.verify}
                          disabled={
                            isReadonly('imap.rejectUnauthorized') ||
                            isReadonly('smtp.rejectUnauthorized')
                          }
                          onCheckedChange={(verify) => set({ verify })}
                        />
                        {t('pages.settings.form.verifyCertificate', {
                          defaultValue: 'Verify the server certificate',
                        })}
                      </label>
                    </>
                  )}
                </CollapsibleContent>
              </Collapsible>
            )}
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

/** The configuration field behind each text of the form. */
const CONFIG_FIELDS = {
  title: 'title',
  clientId: 'clientId',
  clientSecret: 'clientSecret',
  tenant: 'tenant',
  pushTopicName: 'pushTopicName',
  quotaProjectId: 'quota.projectId',
  quotaPerUser: 'quota.unitsPerUserPerMinute',
  quotaPerProject: 'quota.unitsPerProjectPerMinute',
  sentCopyMode: 'sentCopyMode',
  sentFolder: 'sentFolder',
} as const;

const DEFAULT_PORTS = {
  imap: { tls: '993', starttls: '143' },
  smtp: { tls: '465', starttls: '587' },
} as const;

/** One server's host, port and encryption; a default port follows the encryption. */
function ServerFields({
  id,
  protocol,
  title,
  value,
  errors,
  isReadonly,
  onChange,
}: {
  readonly id: string;
  readonly protocol: 'imap' | 'smtp';
  readonly title: string;
  readonly value: ProviderServerValues;
  readonly errors: ProviderFormErrors;
  readonly isReadonly: (field: string) => boolean;
  readonly onChange: (value: ProviderServerValues) => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const ports = DEFAULT_PORTS[protocol];
  return (
    <div className='grid items-start gap-4 sm:grid-cols-2'>
      <FormField
        error={errors[`${protocol}.host`]}
        id={`${id}-host`}
        label={title}
        required
      >
        <Input
          aria-invalid={errors[`${protocol}.host`] ? true : undefined}
          autoComplete='off'
          disabled={isReadonly(`${protocol}.host`)}
          id={`${id}-host`}
          name={`${protocol}.host`}
          onChange={(event) => onChange({ ...value, host: event.target.value })}
          placeholder={`${protocol}.example.com`}
          value={value.host}
        />
      </FormField>
      <div className='grid grid-cols-2 items-start gap-4'>
        <FormField
          error={errors[`${protocol}.port`]}
          id={`${id}-port`}
          label={t('pages.settings.form.port', { defaultValue: 'Port' })}
          required
        >
          <Input
            aria-invalid={errors[`${protocol}.port`] ? true : undefined}
            disabled={isReadonly(`${protocol}.port`)}
            id={`${id}-port`}
            inputMode='numeric'
            name={`${protocol}.port`}
            onChange={(event) =>
              onChange({ ...value, port: event.target.value })
            }
            value={value.port}
          />
        </FormField>
        <Field>
          <FieldLabel id={`${id}-security`}>
            {t('pages.settings.form.encryption', {
              defaultValue: 'Encryption',
            })}
          </FieldLabel>
          <MailSelect
            aria-labelledby={`${id}-security`}
            disabled={isReadonly(`${protocol}.secure`)}
            onValueChange={(next) => {
              const security = next as ProviderServerValues['security'];
              onChange({
                ...value,
                security,
                port:
                  value.port === ports[value.security] &&
                  !isReadonly(`${protocol}.port`)
                    ? ports[security]
                    : value.port,
              });
            }}
            options={[
              { value: 'tls', label: 'TLS' },
              { value: 'starttls', label: 'STARTTLS' },
            ]}
            value={value.security}
          />
        </Field>
      </div>
    </div>
  );
}
