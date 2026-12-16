import type {
  MailCreateSettingsProviderInput,
  MailProviderServerInput,
  MailUpdateSettingsProviderInput,
} from '../../mail-client.js';
import type { BUILT_IN_PROVIDER_TYPES, MailSettingsProvider } from './model.js';

type ProviderType = (typeof BUILT_IN_PROVIDER_TYPES)[number];

export interface ProviderServerValues {
  readonly host: string;
  readonly port: string;
  readonly security: 'tls' | 'starttls';
}

/** What the Provider form holds, as typed; only the fields of the chosen type are shown, checked and sent. */
export interface ProviderFormValues {
  readonly type: ProviderType;
  readonly name: string;
  readonly clientId: string;
  readonly clientSecret: string;
  readonly tenant: string;
  readonly pushTopicName: string;
  readonly quotaProjectId: string;
  readonly quotaPerUser: string;
  readonly quotaPerProject: string;
  readonly imap: ProviderServerValues;
  readonly smtp: ProviderServerValues;
  /** `server` or `client`. */
  readonly sentCopyMode: string;
  readonly sentFolder: string;
  readonly verify: boolean;
}

/** The locale key below `pages.settings.form.errors` of each field's problem. */
export type ProviderFormErrors = Readonly<Record<string, string>>;

const NAME = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;

const DEFAULT_NAMES: Readonly<Record<ProviderType, string>> = {
  'imap-smtp': 'imap',
  gmail: 'gmail',
  microsoft: 'microsoft',
};

/** The type's usual name, numbered when it is taken: `gmail`, then `gmail-2`. */
export function defaultProviderName(
  type: ProviderType,
  names: readonly string[],
): string {
  const base = DEFAULT_NAMES[type];
  let name = base;
  for (let index = 2; names.includes(name); index += 1)
    name = `${base}-${index}`;
  return name;
}

export function providerFormValues(
  provider: MailSettingsProvider | undefined,
  names: readonly string[],
): ProviderFormValues {
  const settings = provider?.settings;
  const type = (provider?.type ?? 'imap-smtp') as ProviderType;
  const server = (
    protocol: 'imap' | 'smtp',
    defaultPort: number,
  ): ProviderServerValues => ({
    host: settings?.[protocol]?.host ?? '',
    port: String(settings?.[protocol]?.port ?? defaultPort),
    security: settings?.[protocol]?.secure === false ? 'starttls' : 'tls',
  });
  const count = (value: number | undefined) =>
    value === undefined ? '' : String(value);
  return {
    type,
    name: provider?.name ?? defaultProviderName(type, names),
    clientId: settings?.clientId ?? '',
    clientSecret: '',
    tenant: settings?.tenant ?? '',
    pushTopicName: settings?.pushTopicName ?? '',
    quotaProjectId: settings?.quota?.projectId ?? '',
    quotaPerUser: count(settings?.quota?.unitsPerUserPerMinute),
    quotaPerProject: count(settings?.quota?.unitsPerProjectPerMinute),
    imap: server('imap', 993),
    smtp: server('smtp', 465),
    sentCopyMode: settings?.sentCopyMode === 'client' ? 'client' : 'server',
    sentFolder: settings?.sentFolder ?? '',
    verify:
      settings?.imap?.rejectUnauthorized !== false &&
      settings?.smtp?.rejectUnauthorized !== false,
  };
}

export function providerFormErrors(
  values: ProviderFormValues,
  {
    editing,
    names,
  }: { readonly editing: boolean; readonly names: readonly string[] },
): ProviderFormErrors {
  const errors: Record<string, string> = {};
  const required = (key: string, value: string) => {
    if (!value.trim()) errors[key] = 'required';
  };
  const positive = (key: string, value: string) => {
    if (value.trim() && wholeNumber(value, 1) === undefined)
      errors[key] = 'positiveInteger';
  };
  if (!editing) {
    const name = values.name.trim();
    if (!name) errors.name = 'required';
    else if (!NAME.test(name)) errors.name = 'name';
    else if (names.includes(name)) errors.name = 'nameTaken';
  }
  if (values.type === 'imap-smtp') {
    for (const protocol of ['imap', 'smtp'] as const) {
      required(`${protocol}.host`, values[protocol].host);
      if (wholeNumber(values[protocol].port, 1, 65_535) === undefined)
        errors[`${protocol}.port`] = 'port';
    }
    return errors;
  }
  required('clientId', values.clientId);
  if (!editing) required('clientSecret', values.clientSecret);
  if (values.type === 'gmail') {
    positive('quotaPerUser', values.quotaPerUser);
    positive('quotaPerProject', values.quotaPerProject);
  }
  return errors;
}

/** A whole number within the bounds, or `undefined` for anything else typed. */
export function wholeNumber(
  value: string,
  min: number,
  max: number = Number.MAX_SAFE_INTEGER,
): number | undefined {
  const text = value.trim();
  if (!/^\d+$/u.test(text)) return undefined;
  const number = Number(text);
  return number >= min && number <= max ? number : undefined;
}

export function createProviderInput(
  values: ProviderFormValues,
): MailCreateSettingsProviderInput {
  const name = values.name.trim();
  switch (values.type) {
    case 'gmail':
      return {
        name,
        type: 'gmail',
        clientSecret: values.clientSecret,
        ...gmailFields(values),
      };
    case 'microsoft':
      return {
        name,
        type: 'microsoft',
        clientSecret: values.clientSecret,
        ...microsoftFields(values),
      };
    case 'imap-smtp':
      return { name, type: 'imap-smtp', ...imapSmtpFields(values) };
  }
}

/** Every field of the type, so an emptied optional one is cleared; an empty secret is left out and kept. */
export function updateProviderInput(
  values: ProviderFormValues,
  revision: string,
): MailUpdateSettingsProviderInput {
  if (values.type === 'imap-smtp')
    return { revision, ...imapSmtpFields(values) };
  return {
    revision,
    ...(values.clientSecret ? { clientSecret: values.clientSecret } : {}),
    ...(values.type === 'gmail'
      ? gmailFields(values)
      : microsoftFields(values)),
  };
}

const optional = (value: string): string | null => value.trim() || null;

const microsoftFields = (values: ProviderFormValues) => ({
  clientId: values.clientId.trim(),
  tenant: optional(values.tenant),
});

const gmailFields = (values: ProviderFormValues) => ({
  clientId: values.clientId.trim(),
  pushTopicName: optional(values.pushTopicName),
  quota: {
    projectId: optional(values.quotaProjectId),
    unitsPerUserPerMinute: wholeNumber(values.quotaPerUser, 1) ?? null,
    unitsPerProjectPerMinute: wholeNumber(values.quotaPerProject, 1) ?? null,
  },
});

const imapSmtpFields = (values: ProviderFormValues) => {
  const server = (value: ProviderServerValues): MailProviderServerInput => ({
    host: value.host.trim(),
    port: Number(value.port),
    secure: value.security === 'tls',
    rejectUnauthorized: values.verify,
  });
  return {
    imap: server(values.imap),
    smtp: server(values.smtp),
    sentCopyMode: values.sentCopyMode === 'client' ? 'client' : 'server',
    sentFolder:
      values.sentCopyMode === 'client' ? optional(values.sentFolder) : null,
  } as const;
};
