import { useTranslation } from '@nocobase/i18n/client';
import { useId, useState, type ReactElement } from 'react';

import { Button } from '../../components/ui/button.js';
import { Checkbox } from '../../components/ui/checkbox.js';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '../../components/ui/field.js';
import { Input } from '../../components/ui/input.js';
import type { MailSettingsOverview } from '../../mail-client.js';
import { mailProviderName } from '../../lib/mail-provider-label.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';
import { useMailClient } from '../../runtime.js';
import { FormField } from './form-field.js';
import { isPushOn, RUNTIME_FORM_FIELDS, type RuntimeGroup } from './model.js';
import { wholeNumber } from './provider-form.js';
import { RuntimeDialog } from './runtime-dialog.js';
import {
  generatePushSecret,
  isReturnPage,
  isWebhookAddress,
  suggestedWebhookAddress,
} from './runtime-form.js';
import { CopyField } from './shared.js';

interface RuntimeFormProps {
  readonly overview: MailSettingsOverview;
  readonly onClose: () => void;
  readonly onSaved: () => void;
}

/** Changes one group of the runtime settings. A setting the environment sets is shown locked. */
export function RuntimeFormDialog({
  group,
  ...props
}: RuntimeFormProps & { readonly group: RuntimeGroup }): ReactElement {
  return group === 'sync' ? (
    <SyncForm {...props} />
  ) : group === 'push' ? (
    <PushForm {...props} />
  ) : (
    <AuthorizationForm {...props} />
  );
}

type SyncKey = (typeof RUNTIME_FORM_FIELDS)[number]['key'];

function SyncForm({ overview, ...dialog }: RuntimeFormProps): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const mail = useMailClient();
  const id = useId();
  const { runtime } = overview;
  const [form, setForm] = useState(() => {
    const start = Object.fromEntries(
      RUNTIME_FORM_FIELDS.map(({ key }) => [key, String(runtime[key].value)]),
    ) as Record<SyncKey, string>;
    return { initial: start, values: start };
  });
  const { initial, values } = form;
  const [submitted, setSubmitted] = useState(false);
  const changed = RUNTIME_FORM_FIELDS.filter(
    ({ key }) => values[key] !== initial[key],
  );
  return (
    <RuntimeDialog
      {...dialog}
      dirty={changed.length > 0}
      id={id}
      save={() => {
        setSubmitted(true);
        const changes: Partial<Record<SyncKey, number>> = {};
        for (const { key, min, max } of changed) {
          const value = wholeNumber(values[key], min, max);
          if (value === undefined) return false;
          changes[key] = value;
        }
        return mail.updateRuntimeSettings({
          revision: overview.configuration?.revision ?? '',
          ...changes,
        });
      }}
      title={t('pages.settings.runtime.groups.sync', {
        defaultValue: 'Synchronization and logs',
      })}
    >
      {RUNTIME_FORM_FIELDS.map(({ key, label, min, max }) => {
        const invalid =
          submitted && wholeNumber(values[key], min, max) === undefined;
        return (
          <Field data-invalid={invalid || undefined} key={key}>
            <FieldLabel htmlFor={`${id}-${key}`}>
              {t(`pages.settings.runtime.${label}`, { defaultValue: label })}
            </FieldLabel>
            <Input
              aria-invalid={invalid || undefined}
              disabled={!runtime[key].editable}
              id={`${id}-${key}`}
              inputMode='numeric'
              name={key}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  values: { ...current.values, [key]: event.target.value },
                }))
              }
              value={values[key]}
            />
            {invalid ? (
              <FieldError>
                {t('pages.settings.form.errors.range', {
                  defaultValue: 'Enter a whole number from {{min}} to {{max}}.',
                  min,
                  max,
                })}
              </FieldError>
            ) : null}
          </Field>
        );
      })}
    </RuntimeDialog>
  );
}

/**
 * Turns push on or off. The secret is generated here and never read back, so the complete address Gmail needs is shown
 * only while a new one is in the form.
 */
function PushForm({ overview, ...dialog }: RuntimeFormProps): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const mail = useMailClient();
  const id = useId();
  const { runtime } = overview;
  const saved = runtime.pushWebhookSecretConfigured.value;
  const canSwitch = runtime.pushEnabled.editable === true;
  const initial = {
    enabled: canSwitch ? isPushOn(runtime) : runtime.pushEnabled.value,
    address:
      runtime.pushWebhookUrl.value ??
      (runtime.pushWebhookUrl.editable
        ? suggestedWebhookAddress(runtime.oauthCallbackUrl.value)
        : ''),
  };
  const [enabled, setEnabled] = useState(initial.enabled);
  const [address, setAddress] = useState(initial.address);
  const [secret, setSecret] = useState(() =>
    saved || !runtime.pushWebhookSecretConfigured.editable
      ? ''
      : generatePushSecret(),
  );
  const [submitted, setSubmitted] = useState(false);
  // An address nobody touched stays as it is written, whoever set it.
  const keepsAddress =
    !runtime.pushWebhookUrl.editable ||
    (runtime.pushWebhookUrl.value !== null && address === initial.address);
  const url = address.trim().replace(/\/+$/u, '');
  const invalidAddress = !keepsAddress && !isWebhookAddress(url);
  const gmail = overview.providers.filter(
    (provider) => provider.type === 'gmail' && provider.source === 'config',
  );
  return (
    <RuntimeDialog
      {...dialog}
      dirty={
        enabled !== initial.enabled ||
        (enabled && (address !== initial.address || (saved && secret !== '')))
      }
      pending={enabled && (!keepsAddress || secret !== '')}
      id={id}
      save={() => {
        setSubmitted(true);
        if (enabled && invalidAddress) return false;
        return mail.updateRuntimeSettings({
          revision: overview.configuration?.revision ?? '',
          ...(canSwitch ? { pushEnabled: enabled } : {}),
          ...(enabled && !keepsAddress ? { pushWebhookUrl: url } : {}),
          ...(enabled && secret ? { pushWebhookSecret: secret } : {}),
        });
      }}
      title={t('pages.settings.runtime.groups.push', {
        defaultValue: 'Instant new mail',
      })}
    >
      <label className='flex w-fit items-center gap-2 text-sm font-medium'>
        <Checkbox
          checked={enabled}
          disabled={!canSwitch}
          onCheckedChange={setEnabled}
        />
        {t('pages.settings.runtime.pushEnable', {
          defaultValue: 'Receive new mail instantly',
        })}
      </label>
      {enabled ? (
        <>
          <FormField
            error={submitted && invalidAddress ? 'https' : undefined}
            id={`${id}-address`}
            label={t('pages.settings.runtime.pushAddress', {
              defaultValue: 'Address that receives the notifications',
            })}
            required
          >
            <Input
              autoComplete='off'
              disabled={!runtime.pushWebhookUrl.editable}
              id={`${id}-address`}
              name='pushWebhookUrl'
              onChange={(event) => setAddress(event.target.value)}
              placeholder='https://app.example.com/main/mail/webhooks'
              value={address}
            />
          </FormField>
          {gmail.length ? (
            <Field>
              <span className='text-sm font-medium'>
                {t('pages.settings.runtime.pushGmailAddress', {
                  defaultValue: 'Address to enter in Google Cloud',
                })}
              </span>
              {secret ? (
                <>
                  {gmail.map((provider) => (
                    <CopyField
                      key={provider.name}
                      value={`${url || 'https://…'}/gmail/${encodeURIComponent(provider.name)}/${secret}`}
                    />
                  ))}
                  <FieldDescription>
                    {t('pages.settings.runtime.pushGmailHint', {
                      defaultValue:
                        'Copy it into your Pub/Sub push subscription before saving; it is not shown again.',
                    })}
                  </FieldDescription>
                  {gmail
                    .filter((provider) => !provider.settings.pushTopicName)
                    .map((provider) => (
                      <FieldDescription key={provider.name}>
                        {t('pages.settings.runtime.pushGmailTopic', {
                          defaultValue:
                            '{{name}} also needs a push topic, under Advanced when you edit it.',
                          name: mailProviderName(provider),
                        })}
                      </FieldDescription>
                    ))}
                </>
              ) : (
                <div>
                  <Button
                    disabled={!runtime.pushWebhookSecretConfigured.editable}
                    onClick={() => setSecret(generatePushSecret())}
                    size='sm'
                    variant='outline'
                  >
                    {t('pages.settings.runtime.pushRegenerate', {
                      defaultValue: 'Generate a new address',
                    })}
                  </Button>
                </div>
              )}
            </Field>
          ) : null}
        </>
      ) : null}
    </RuntimeDialog>
  );
}

function AuthorizationForm({
  overview,
  ...dialog
}: RuntimeFormProps): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const mail = useMailClient();
  const id = useId();
  const current = overview.runtime.oauthReturnUrl.value;
  const [page, setPage] = useState(current);
  const [submitted, setSubmitted] = useState(false);
  const value = page.trim();
  return (
    <RuntimeDialog
      {...dialog}
      dirty={value !== current}
      isReverted={(saved) => !value && saved.oauthReturnUrl.source === 'config'}
      id={id}
      save={() => {
        setSubmitted(true);
        if (value && !isReturnPage(value)) return false;
        return mail.updateRuntimeSettings({
          revision: overview.configuration?.revision ?? '',
          oauthReturnUrl: value || null,
        });
      }}
      title={t('pages.settings.runtime.groups.oauth', {
        defaultValue: 'Connecting Gmail and Microsoft 365',
      })}
    >
      <FormField
        error={
          submitted && value && !isReturnPage(value) ? 'returnPage' : undefined
        }
        id={`${id}-page`}
        label={t('pages.settings.runtime.oauthReturnUrl', {
          defaultValue: 'Page after connecting',
        })}
      >
        <Input
          autoComplete='off'
          disabled={!overview.runtime.oauthReturnUrl.editable}
          id={`${id}-page`}
          name='oauthReturnUrl'
          onChange={(event) => setPage(event.target.value)}
          value={page}
        />
      </FormField>
    </RuntimeDialog>
  );
}
