import { ApiClientError } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useId, useState, type FormEvent, type ReactElement } from 'react';

import { Button } from '../../components/ui/button.js';
import { FieldError } from '../../components/ui/field.js';
import { Input } from '../../components/ui/input.js';
import { Switch } from '../../components/ui/switch.js';
import { useMailLeaveGuard } from '../../hooks/use-mail-discard-confirm.js';
import { mailProviderName } from '../../lib/mail-provider-label.js';
import {
  mailErrorMessage,
  type MailSettingsOverview,
} from '../../mail-client.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';
import { useMailClient } from '../../runtime.js';
import { useSavedToast } from './hooks.js';
import {
  canSwitchPush,
  RUNTIME_NUMBER_FIELDS,
  type MailSettingsProvider,
} from './model.js';
import {
  generatePushSecret,
  MAX_URL_LENGTH,
  RUNTIME_INPUTS,
  runtimeForm,
  savedRuntimeValues,
  type RuntimeDraft,
  type RuntimeInput,
} from './runtime-form.js';
import { RuntimeRow, RuntimeSection } from './runtime-rows.js';
import { CopyField } from './shared.js';

/**
 * The runtime settings as one form, saved together from a bar that appears once something changed. Only the changes are
 * kept here, over whatever the server last answered, so a refresh updates the other settings and keeps the changed ones.
 */
export function RuntimeEditor({
  overview,
  reload,
  reloading,
}: {
  readonly overview: MailSettingsOverview;
  readonly reload: () => void;
  readonly reloading: boolean;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const mail = useMailClient();
  const showSaved = useSavedToast();
  const id = useId();
  const [draft, setDraft] = useState<RuntimeDraft>({});
  // What the last save answered, shown until the overview it was made over is loaded again.
  const [answer, setAnswer] = useState<{
    readonly over: MailSettingsOverview;
    readonly runtime: MailSettingsOverview['runtime'];
  }>();
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const runtime = answer?.over === overview ? answer.runtime : overview.runtime;
  const form = runtimeForm(runtime, draft);
  // Only what somebody changed is worth asking about; an address saved without being typed is not.
  const leaveDialog = useMailLeaveGuard(Object.keys(draft).length > 0);

  const set = (changes: RuntimeDraft) => {
    setError(undefined);
    const saved = savedRuntimeValues(runtime);
    setDraft((current) => withoutValues({ ...current, ...changes }, saved));
  };
  const discard = () => {
    setDraft({});
    setSubmitted(false);
    setError(undefined);
  };
  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    event.stopPropagation();
    if (!form.dirty || saving || reloading) return;
    setSubmitted(true);
    setError(undefined);
    const wrong = RUNTIME_INPUTS.find((name) => form.invalid.has(name));
    if (wrong) {
      const input = event.currentTarget.elements.namedItem(wrong);
      if (input instanceof HTMLElement) input.focus();
      return;
    }
    setSaving(true);
    try {
      const saved = await mail.updateRuntimeSettings({
        revision: overview.configuration?.revision ?? '',
        ...form.changes,
      });
      showSaved(
        t('pages.settings.runtime.saved', { defaultValue: 'Settings saved' }),
        saved,
        form.changes.oauthReturnUrl === null &&
          saved.oauthReturnUrl.source === 'config',
      );
      setAnswer({ over: overview, runtime: saved });
      // Anything changed again while saving stays.
      setDraft((current) => withoutValues(current, draft));
      setSubmitted(false);
      reload();
    } catch (cause) {
      setError(
        mailErrorMessage(
          cause,
          t('errors.requestFailed', { defaultValue: 'Mail request failed.' }),
        ),
      );
      // Somebody else saved first: load theirs, so saving again goes over the settings as they are now.
      if (cause instanceof ApiClientError && cause.status === 409) reload();
    } finally {
      setSaving(false);
    }
  };

  const wrong = (name: RuntimeInput) => submitted && form.invalid.has(name);
  const tooLong = (value: string) => value.trim().length > MAX_URL_LENGTH;
  const tooLongMessage = t('pages.settings.form.errors.tooLong', {
    defaultValue: 'Enter at most {{max}} characters.',
    max: MAX_URL_LENGTH,
  });
  const inputProps = (name: RuntimeInput) => ({
    'aria-describedby': wrong(name)
      ? `${id}-${name}-error`
      : name === 'pushWebhookUrl'
        ? undefined
        : `${id}-${name}-effect`,
    'aria-invalid': wrong(name) || undefined,
    autoComplete: 'off',
    disabled: !runtime[name].editable,
    id: `${id}-${name}`,
    name,
  });
  const gmail = overview.providers.filter(
    (provider) => provider.type === 'gmail' && provider.source === 'config',
  );
  const secret = runtime.pushWebhookSecretConfigured;
  const tokenVerified = runtime.gmailPushTokenVerified.value;
  const generate = (
    <Button
      disabled={!secret.editable}
      onClick={() => set({ pushWebhookSecret: generatePushSecret() })}
      variant='outline'
    >
      {t('pages.settings.runtime.pushRegenerate', {
        defaultValue: 'Generate a new address',
      })}
    </Button>
  );

  return (
    <>
      <form
        className='space-y-4'
        noValidate
        onSubmit={(event) => void submit(event)}
      >
        <RuntimeSection group='sync'>
          {RUNTIME_NUMBER_FIELDS.map(({ key, label, unit, min, max }) => (
            <RuntimeRow
              htmlFor={`${id}-${key}`}
              key={key}
              label={label}
              locked={!runtime[key].editable}
              setting={runtime[key]}
              settingKey={key}
            >
              <span className='flex items-center gap-2'>
                <Input
                  {...inputProps(key)}
                  className='w-24 tabular-nums'
                  inputMode='numeric'
                  onChange={(event) => set({ [key]: event.target.value })}
                  value={form.numbers[key]}
                />
                <span className='text-muted-foreground'>
                  {key === 'logRetentionDays' &&
                  /^\s*0+\s*$/u.test(form.numbers[key])
                    ? t('pages.settings.runtime.keepForever', {
                        defaultValue: 'Kept forever',
                      })
                    : t(`pages.settings.runtime.${unit}`, { defaultValue: '' })}
                </span>
              </span>
              {wrong(key) ? (
                <FieldError id={`${id}-${key}-error`}>
                  {t('pages.settings.form.errors.range', {
                    defaultValue:
                      'Enter a whole number from {{min}} to {{max}}.',
                    min,
                    max,
                  })}
                </FieldError>
              ) : null}
            </RuntimeRow>
          ))}
        </RuntimeSection>

        <RuntimeSection group='push'>
          <RuntimeRow
            htmlFor={`${id}-push`}
            label='push'
            locked={!canSwitchPush(runtime)}
            setting={runtime.pushEnabled}
            settingKey='pushEnabled'
          >
            <Switch
              aria-describedby={`${id}-push-effect`}
              checked={form.pushEnabled}
              disabled={!canSwitchPush(runtime)}
              id={`${id}-push`}
              onCheckedChange={(pushEnabled) =>
                set({
                  pushEnabled,
                  // The first time push is turned on it needs a secret; one generated before stays, as it may be copied.
                  ...(pushEnabled && !secret.value && !draft.pushWebhookSecret
                    ? { pushWebhookSecret: generatePushSecret() }
                    : {}),
                })
              }
            />
          </RuntimeRow>
          {form.pushEnabled ? (
            <>
              <RuntimeRow
                explained={false}
                htmlFor={`${id}-pushWebhookUrl`}
                label='pushAddress'
                locked={!runtime.pushWebhookUrl.editable}
                setting={runtime.pushWebhookUrl}
                settingKey='pushWebhookUrl'
              >
                <Input
                  {...inputProps('pushWebhookUrl')}
                  onChange={(event) =>
                    set({ pushWebhookUrl: event.target.value })
                  }
                  placeholder='https://app.example.com/main/mail/webhooks'
                  value={form.pushAddress}
                />
                {wrong('pushWebhookUrl') ? (
                  <FieldError id={`${id}-pushWebhookUrl-error`}>
                    {tooLong(form.pushAddress)
                      ? tooLongMessage
                      : t('pages.settings.form.errors.https', {
                          defaultValue:
                            'Enter a public address starting with https://.',
                        })}
                  </FieldError>
                ) : null}
                {/* Push the deployment keeps on still needs a secret. Gmail's address row offers it unless tokens
                    verify Gmail push, whose address carries no secret but whose webhook still requires one. */}
                {(!gmail.length || tokenVerified) &&
                !secret.value &&
                !form.pushSecret
                  ? generate
                  : null}
              </RuntimeRow>
              {/* With token verification the address carries no secret, so it is shown whenever it is valid. */}
              {gmail.length && tokenVerified && form.pushUrl ? (
                <RuntimeRow
                  explained={false}
                  label='pushGmailAddress'
                  setting={runtime.gmailPushTokenVerified}
                  settingKey='gmailPushTokenVerified'
                >
                  <GmailPushAddresses
                    address={(provider) =>
                      `${form.pushUrl}/gmail/${encodeURIComponent(provider.name)}`
                    }
                    providers={gmail}
                  />
                  <p className='text-muted-foreground'>
                    {t('pages.settings.runtime.pushGmailTokenHint', {
                      defaultValue:
                        'Use it as the endpoint of an authenticated Pub/Sub push subscription that signs as the configured service account.',
                    })}
                  </p>
                </RuntimeRow>
              ) : null}
              {gmail.length && !tokenVerified ? (
                <RuntimeRow
                  explained={false}
                  label='pushGmailAddress'
                  setting={secret}
                  settingKey='pushWebhookSecretConfigured'
                >
                  {/* There is nothing to copy before the address above is a valid one. */}
                  {form.pushSecret && !form.pushUrl ? (
                    <p className='text-muted-foreground'>
                      {t('pages.settings.runtime.pushGmailNeedsAddress', {
                        defaultValue:
                          'Enter a valid address above to get the address for Google Cloud.',
                      })}
                    </p>
                  ) : form.pushSecret ? (
                    <>
                      <GmailPushAddresses
                        address={(provider) =>
                          `${form.pushUrl}/gmail/${encodeURIComponent(provider.name)}/${form.pushSecret}`
                        }
                        providers={gmail}
                      />
                      <p className='text-muted-foreground'>
                        {t('pages.settings.runtime.pushGmailHint', {
                          defaultValue:
                            'Copy it into your Pub/Sub push subscription before saving; it is not shown again.',
                        })}
                      </p>
                      {gmail
                        .filter((provider) => !provider.settings.pushTopicName)
                        .map((provider) => (
                          <p
                            className='text-muted-foreground'
                            key={provider.name}
                          >
                            {t('pages.settings.runtime.pushGmailTopic', {
                              defaultValue:
                                '{{name}} also needs a push topic, under Advanced when you edit it.',
                              name: mailProviderName(provider, t),
                            })}
                          </p>
                        ))}
                    </>
                  ) : (
                    generate
                  )}
                </RuntimeRow>
              ) : null}
            </>
          ) : null}
        </RuntimeSection>

        <RuntimeSection group='oauth'>
          <RuntimeRow
            label='oauthCallbackUrl'
            setting={runtime.oauthCallbackUrl}
            settingKey='oauthCallbackUrl'
          >
            <CopyField
              label={t('pages.settings.copyCallbackUrl', {
                defaultValue: 'Copy the OAuth redirect URL',
              })}
              value={runtime.oauthCallbackUrl.value}
            />
          </RuntimeRow>
          <RuntimeRow
            htmlFor={`${id}-oauthReturnUrl`}
            label='oauthReturnUrl'
            locked={!runtime.oauthReturnUrl.editable}
            setting={runtime.oauthReturnUrl}
            settingKey='oauthReturnUrl'
          >
            <Input
              {...inputProps('oauthReturnUrl')}
              onChange={(event) => set({ oauthReturnUrl: event.target.value })}
              value={form.returnPage}
            />
            {wrong('oauthReturnUrl') ? (
              <FieldError id={`${id}-oauthReturnUrl-error`}>
                {tooLong(form.returnPage)
                  ? tooLongMessage
                  : t('pages.settings.form.errors.returnPage', {
                      defaultValue:
                        'Enter a path such as /main/mailboxes/accounts, or a full address.',
                    })}
              </FieldError>
            ) : null}
          </RuntimeRow>
        </RuntimeSection>

        {form.dirty ? (
          <div
            className='sticky bottom-3 z-10 grid gap-2 rounded-lg border bg-card px-4 py-2.5 text-sm text-card-foreground shadow-sm'
            data-slot='mail-runtime-save-bar'
          >
            {error ? (
              <p className='text-destructive' role='alert'>
                {error}
              </p>
            ) : null}
            <div className='flex min-w-0 flex-wrap items-center gap-2'>
              <span
                className='mr-auto inline-flex items-center gap-1.5 text-muted-foreground'
                role='status'
              >
                <span
                  aria-hidden='true'
                  className='size-1.5 rounded-full bg-(--status-warning)'
                />
                {t('pages.settings.form.unsaved', {
                  defaultValue: 'Unsaved changes',
                })}
              </span>
              <Button disabled={saving} onClick={discard} variant='ghost'>
                {t('pages.settings.form.discard', {
                  defaultValue: 'Discard changes',
                })}
              </Button>
              <Button disabled={saving || reloading} type='submit'>
                {t('pages.settings.form.save', { defaultValue: 'Save' })}
              </Button>
            </div>
          </div>
        ) : null}
      </form>
      {leaveDialog}
    </>
  );
}

/** Each Gmail Provider's push address under its name, as more than one can be configured. */
function GmailPushAddresses({
  providers,
  address,
}: {
  readonly providers: readonly MailSettingsProvider[];
  readonly address: (provider: MailSettingsProvider) => string;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  return (
    <>
      {providers.map((provider) => {
        const name = mailProviderName(provider, t);
        return (
          <span
            className='grid max-w-full gap-1'
            data-slot='mail-gmail-push-address'
            key={provider.name}
          >
            <span className='font-medium'>{name}</span>
            <CopyField
              label={t('pages.settings.runtime.copyPushGmailAddress', {
                defaultValue: 'Copy the address for {{name}}',
                name,
              })}
              value={address(provider)}
            />
          </span>
        );
      })}
    </>
  );
}

/** The draft without what it holds just as `values` does. */
function withoutValues(
  draft: RuntimeDraft,
  values: RuntimeDraft,
): RuntimeDraft {
  return Object.fromEntries(
    Object.entries(draft).filter(
      ([key, value]) => value !== values[key as keyof RuntimeDraft],
    ),
  );
}
