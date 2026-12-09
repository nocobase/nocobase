import {
  IntegrationCopyField,
  IntegrationRequiredMark,
  IntegrationSecretInput,
  type IntegrationFormProps,
} from '@nocobase/app-plugin-integrations/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useId, type ReactElement } from 'react';

import { Checkbox } from '../components/ui/checkbox.js';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '../components/ui/field.js';
import { Input } from '../components/ui/input.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';

type Settings = Readonly<Record<string, unknown>>;

/** The value at a dot-separated path of the settings, such as `imap.port`. */
function read(settings: Settings, path: string): unknown {
  let current: unknown = settings;
  for (const segment of path.split('.')) {
    if (typeof current !== 'object' || current === null) return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

/** The settings with the value at `path` set, or removed for `undefined`, dropping a map it leaves empty. */
function write(settings: Settings, path: string, value: unknown): Settings {
  const [head, ...rest] = path.split('.');
  if (!head) return settings;
  const next: Record<string, unknown> = { ...settings };
  if (rest.length === 0) {
    if (value === undefined) delete next[head];
    else next[head] = value;
    return next;
  }
  const child = write(
    (typeof next[head] === 'object' && next[head] !== null
      ? next[head]
      : {}) as Settings,
    rest.join('.'),
    value,
  );
  if (Object.keys(child).length === 0) delete next[head];
  else next[head] = child;
  return next;
}

/** One text or number setting, with the server's error and the environment variable that locks it. */
function SettingField({
  props,
  path,
  label,
  description,
  type = 'text',
  required = false,
  placeholder,
}: {
  readonly props: IntegrationFormProps;
  readonly path: string;
  readonly label: string;
  readonly description?: string;
  readonly type?: 'text' | 'number';
  readonly required?: boolean;
  readonly placeholder?: string;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const id = useId();
  const value = read(props.settings, path);
  const locked = props.lockedFields?.[path];
  const error = props.errors[`settings.${path}`];
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>
        {label}
        {required ? <IntegrationRequiredMark /> : null}
      </FieldLabel>
      <Input
        id={id}
        type={type}
        required={required}
        placeholder={placeholder}
        disabled={props.disabled || Boolean(locked)}
        aria-invalid={error ? true : undefined}
        value={
          typeof value === 'string' || typeof value === 'number'
            ? String(value)
            : ''
        }
        onChange={(event) => {
          const raw = event.target.value;
          props.onSettingsChange(
            write(
              props.settings,
              path,
              raw === '' ? undefined : type === 'number' ? Number(raw) : raw,
            ),
          );
        }}
      />
      {locked ? (
        <FieldDescription>
          {t('integrations.lockedBy', { variable: locked })}
        </FieldDescription>
      ) : description ? (
        <FieldDescription>{description}</FieldDescription>
      ) : null}
      {error ? <FieldError>{error}</FieldError> : null}
    </Field>
  );
}

/** The client secret, write-only, and the OAuth redirect address to enter in the provider's console. */
function OAuthFields({
  props,
}: {
  readonly props: IntegrationFormProps;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const callback = props.context?.oauthCallbackUrl;
  const error = props.errors['settings.clientSecret'];
  return (
    <>
      <SettingField
        props={props}
        path='clientId'
        label={t('integrations.clientId')}
        required
      />
      <div className='flex flex-col gap-2'>
        <IntegrationSecretInput
          field='clientSecret'
          label={t('integrations.clientSecret')}
          secrets={props.secrets}
          secretsSet={props.secretsSet}
          onSecretsChange={props.onSecretsChange}
          disabled={props.disabled}
          required
        />
        {error ? <FieldError>{error}</FieldError> : null}
      </div>
      {typeof callback === 'string' && callback ? (
        <Field className='col-span-full'>
          <FieldLabel>{t('integrations.callbackUrl')}</FieldLabel>
          <IntegrationCopyField
            value={callback}
            label={t('integrations.callbackUrl')}
          />
          <FieldDescription>{t('integrations.callbackHint')}</FieldDescription>
        </Field>
      ) : null}
    </>
  );
}

/** A Gmail service: the Google OAuth client, its redirect address, and the optional quota of its Cloud project. */
export function GmailForm(props: IntegrationFormProps): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  return (
    <FieldGroup>
      <OAuthFields props={props} />
      <SettingField
        props={props}
        path='quota.projectId'
        label={t('integrations.projectId')}
        description={t('integrations.quotaHint')}
      />
      <SettingField
        props={props}
        path='quota.unitsPerUserPerMinute'
        label={t('integrations.unitsPerUser')}
        type='number'
        placeholder='6000'
      />
      <SettingField
        props={props}
        path='quota.unitsPerProjectPerMinute'
        label={t('integrations.unitsPerProject')}
        type='number'
        placeholder='1200000'
      />
    </FieldGroup>
  );
}

/** A Microsoft 365 service: the Entra ID application, its tenant, and its redirect address. */
export function MicrosoftForm(props: IntegrationFormProps): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  return (
    <FieldGroup>
      <OAuthFields props={props} />
      <SettingField
        props={props}
        path='tenant'
        label={t('integrations.tenant')}
        description={t('integrations.tenantHint')}
        placeholder='common'
      />
    </FieldGroup>
  );
}

/** One of the two servers of an IMAP/SMTP service: its address, its port and whether it uses TLS from the start. */
function Endpoint({
  props,
  prefix,
  title,
}: {
  readonly props: IntegrationFormProps;
  readonly prefix: 'imap' | 'smtp';
  readonly title: string;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const id = useId();
  const secure = read(props.settings, `${prefix}.secure`) === true;
  return (
    <fieldset className='flex flex-col gap-4'>
      <legend className='mb-3 text-sm font-medium'>{title}</legend>
      <SettingField
        props={props}
        path={`${prefix}.host`}
        label={t('integrations.host')}
        required
      />
      <SettingField
        props={props}
        path={`${prefix}.port`}
        label={t('integrations.port')}
        type='number'
        required
      />
      <div className='flex items-center gap-2'>
        <Checkbox
          id={id}
          checked={secure}
          disabled={
            props.disabled || Boolean(props.lockedFields?.[`${prefix}.secure`])
          }
          onCheckedChange={(checked) =>
            props.onSettingsChange(
              write(props.settings, `${prefix}.secure`, checked === true),
            )
          }
        />
        <label htmlFor={id} className='text-sm'>
          {t('integrations.secure')}
        </label>
      </div>
    </fieldset>
  );
}

/** An IMAP/SMTP service: the incoming and the outgoing server. */
export function ImapSmtpForm(props: IntegrationFormProps): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  return (
    <FieldGroup>
      <Endpoint
        props={props}
        prefix='imap'
        title={t('integrations.incoming')}
      />
      <Endpoint
        props={props}
        prefix='smtp'
        title={t('integrations.outgoing')}
      />
    </FieldGroup>
  );
}
