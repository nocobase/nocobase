import { ApiClientError } from '@nocobase/app-client';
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
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '../../components/ui/field.js';
import { Input } from '../../components/ui/input.js';
import {
  useMailDiscardConfirm,
  useMailLeaveGuard,
} from '../../hooks/use-mail-discard-confirm.js';
import { mailProviderPresetName } from '../../lib/mail-provider-label.js';
import { cn } from '../../lib/utils.js';
import { MAIL_PROVIDER_PRESETS } from '../../../shared/provider-presets.js';
import {
  mailErrorMessage,
  type MailSettingsProviderType,
} from '../../mail-client.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';
import { useMailClient } from '../../runtime.js';
import { useProviderTitle, useSavedToast } from './hooks.js';
import { OUTLOOK_NOTE, type MailSettingsProvider } from './model.js';
import { FormField } from './form-field.js';
import {
  choosePreset,
  createProviderInput,
  CUSTOM_PRESET,
  defaultProviderTitle,
  keepsEmptied,
  PROVIDER_TEXT_MAX_LENGTH,
  PROVIDER_TITLE_MAX_LENGTH,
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
  keys,
  revision,
  callbackUrl,
  onClose,
  onSaved,
  onConflict,
}: {
  readonly provider?: MailSettingsProvider;
  /** The types the server offers. */
  readonly types: readonly MailSettingsProviderType[];
  /** The names of every other Provider, which this one cannot take. */
  readonly names: readonly string[];
  /** The configuration keys in use. */
  readonly keys: readonly string[];
  readonly revision: string;
  readonly callbackUrl: string;
  readonly onClose: () => void;
  readonly onSaved: () => void;
  /** Loads the configuration again after someone else changed it first, so saving again goes over theirs. */
  readonly onConflict: () => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const mail = useMailClient();
  const showSaved = useSavedToast();
  const typeTitle = useProviderTitle();
  const formId = useId();
  const newTitle = (type: { readonly type: string; readonly label?: string }) =>
    defaultProviderTitle(typeTitle(type), names);
  const presetTitle = (preset: string) =>
    defaultProviderTitle(mailProviderPresetName(preset, t), names);
  /** What a new Provider is first called: its preset's name or, without one, its type's. */
  const suggestedTitle = (type: MailSettingsProviderType, preset: string) =>
    type.type === 'imap-smtp' && preset !== CUSTOM_PRESET
      ? presetTitle(preset)
      : newTitle(type);
  const [form, setForm] = useState(() => {
    const start = providerFormValues(provider, types, newTitle, t);
    return { initial: start, values: start };
  });
  const { initial, values } = form;
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const dirty = JSON.stringify(values) !== JSON.stringify(initial);
  const discard = useMailDiscardConfirm(dirty);
  const leaveDialog = useMailLeaveGuard(dirty);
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
  const lockedHint = t('pages.settings.locked', {
    defaultValue:
      'Set by the deployment, so it can only be changed in its configuration.',
  });
  // Without a saved secret nobody can connect, so it has to be entered.
  const secretMissing = provider?.settings.secrets.clientSecret === false;
  const oauth = values.type === 'gmail' || values.type === 'microsoft';

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    // A dialog's form would otherwise also submit a form it is rendered in.
    event.stopPropagation();
    if (saving || !dirty) return;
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
            updateProviderInput(
              values,
              initial,
              revision,
              provider.readonlyFields,
            ),
          )
        : await mail.createSettingsProvider(
            createProviderInput(values, revision, {
              taken: [...keys, ...names],
              presetTitle: (preset) => mailProviderPresetName(preset, t),
            }),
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
            providerFormValues(change, types, newTitle, t),
          ),
      );
      onSaved();
    } catch (cause) {
      // Another Provider took this key or name meanwhile, which only the newest configuration tells.
      if (
        cause instanceof ApiClientError &&
        cause.reason === 'MAIL_PROVIDER_NAME_TAKEN'
      )
        onConflict();
      // Somebody else saved first: load theirs and keep the form, so saving again goes over the newest configuration.
      if (
        cause instanceof ApiClientError &&
        cause.reason === 'CONFIG_REVISION_CONFLICT'
      ) {
        setError(
          t('pages.settings.form.conflict', {
            defaultValue:
              'Someone else changed the configuration first. It has been loaded again; save once more to apply your changes.',
          }),
        );
        onConflict();
      } else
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
    key: Exclude<
      keyof ProviderFormValues,
      'imap' | 'smtp' | 'verify' | 'type' | 'preset'
    >,
    title: string,
    options: {
      readonly required?: boolean;
      readonly placeholder?: string;
      readonly secret?: boolean;
      readonly numeric?: boolean;
      readonly description?: string;
    } = {},
  ): ReactElement => (
    <FormField
      description={
        isReadonly(CONFIG_FIELDS[key]) ? lockedHint : options.description
      }
      error={errors[key]}
      id={`${formId}-${key}`}
      label={title}
      maxLength={
        key === 'title' ? PROVIDER_TITLE_MAX_LENGTH : PROVIDER_TEXT_MAX_LENGTH
      }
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

  /** A name nobody typed follows the type and the preset. */
  const retitled = (
    nextType: string,
    nextPreset: string,
  ): Partial<ProviderFormValues> => {
    const previous = types.find((item) => item.type === values.type);
    const next = types.find((item) => item.type === nextType);
    return previous &&
      next &&
      values.title === suggestedTitle(previous, values.preset)
      ? { title: suggestedTitle(next, nextPreset) }
      : {};
  };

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
                    set({ type, ...retitled(type, values.preset) });
                    setSubmitted(false);
                  }}
                  options={types.map((item) => ({
                    value: item.type,
                    label: typeTitle(item),
                  }))}
                  value={values.type}
                />
                {provider ? (
                  <FieldDescription>
                    {t('pages.settings.form.typeFixed', {
                      defaultValue: 'The type cannot be changed once added.',
                    })}
                  </FieldDescription>
                ) : null}
              </Field>
              {text(
                'title',
                t('pages.settings.provider.name', { defaultValue: 'Name' }),
                { required: true },
              )}
            </div>
            {!provider && values.type === 'imap-smtp' ? (
              <PresetField
                id={`${formId}-preset`}
                onChange={(preset) => {
                  set({
                    ...choosePreset(values, preset),
                    ...retitled(values.type, preset),
                  });
                  setSubmitted(false);
                }}
                value={values.preset}
              />
            ) : null}
            {oauth ? (
              <>
                {text('clientId', label('clientId', 'Client ID'), {
                  required: true,
                })}
                {text('clientSecret', label('clientSecret', 'Client Secret'), {
                  required: !provider || secretMissing,
                  secret: true,
                  description: secretMissing
                    ? t('pages.settings.form.errors.secretMissing', {
                        defaultValue:
                          'No Client Secret is saved, so members cannot connect. Enter one.',
                      })
                    : undefined,
                  placeholder:
                    provider && !secretMissing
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
                  lockedHint={lockedHint}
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
                          {isReadonly('sentCopyMode') ? (
                            <FieldDescription>{lockedHint}</FieldDescription>
                          ) : null}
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
                      {isReadonly('imap.rejectUnauthorized') ||
                      isReadonly('smtp.rejectUnauthorized') ? (
                        <FieldDescription>{lockedHint}</FieldDescription>
                      ) : null}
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
          <Button disabled={saving || !dirty} form={formId} type='submit'>
            {t('pages.settings.form.save', { defaultValue: 'Save' })}
          </Button>
        </DialogFooter>
        {discard.dialog}
        {leaveDialog}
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

/** The common mail services to start from, and below them what the chosen one needs from its members. */
function PresetField({
  id,
  value,
  onChange,
}: {
  readonly id: string;
  readonly value: string;
  readonly onChange: (preset: string) => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  return (
    <Field>
      <FieldLabel id={id}>
        {t('pages.settings.form.preset', { defaultValue: 'Preset' })}
      </FieldLabel>
      <MailSelect
        aria-describedby={`${id}-hint`}
        aria-labelledby={id}
        onValueChange={onChange}
        options={[
          ...MAIL_PROVIDER_PRESETS.map(({ key }) => ({
            value: key as string,
            label: mailProviderPresetName(key, t),
          })),
          {
            value: CUSTOM_PRESET,
            label: t('pages.settings.form.presetCustom', {
              defaultValue: 'Custom',
            }),
          },
        ]}
        value={value}
      />
      <div
        className='grid gap-1 rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground'
        id={`${id}-hint`}
        role='note'
      >
        <p className='text-foreground'>
          {t(`pages.settings.form.presetHints.${value}`, { defaultValue: '' })}
        </p>
        {/* Only somebody filling in the servers may be about to enter Outlook.com's. */}
        {value === CUSTOM_PRESET ? (
          <p>
            {t('pages.settings.outlookNote', { defaultValue: OUTLOOK_NOTE })}
          </p>
        ) : null}
      </div>
    </Field>
  );
}

/** One server's host, port and encryption; a default port follows the encryption. */
function ServerFields({
  id,
  protocol,
  title,
  value,
  errors,
  isReadonly,
  lockedHint,
  onChange,
}: {
  readonly id: string;
  readonly protocol: 'imap' | 'smtp';
  readonly title: string;
  readonly value: ProviderServerValues;
  readonly errors: ProviderFormErrors;
  readonly isReadonly: (field: string) => boolean;
  readonly lockedHint: string;
  readonly onChange: (value: ProviderServerValues) => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const ports = DEFAULT_PORTS[protocol];
  return (
    <div className='grid items-start gap-4 sm:grid-cols-2'>
      <FormField
        description={isReadonly(`${protocol}.host`) ? lockedHint : undefined}
        error={errors[`${protocol}.host`]}
        id={`${id}-host`}
        label={title}
        maxLength={PROVIDER_TEXT_MAX_LENGTH}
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
          description={isReadonly(`${protocol}.port`) ? lockedHint : undefined}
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
          {isReadonly(`${protocol}.secure`) ? (
            <FieldDescription>{lockedHint}</FieldDescription>
          ) : null}
        </Field>
      </div>
    </div>
  );
}
