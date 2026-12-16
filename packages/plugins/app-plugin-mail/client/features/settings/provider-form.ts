import type {
  MailCreateSettingsProviderInput,
  MailProviderServerInput,
  MailProviderSettingField,
  MailProviderSettingValue,
  MailSettingsProviderType,
  MailUpdateSettingsProviderInput,
} from '../../mail-client.js';
import { mailProviderName } from '../../lib/mail-provider-label.js';
import type { MailSettingsProvider } from './model.js';

export interface ProviderServerValues {
  readonly host: string;
  readonly port: string;
  readonly security: 'tls' | 'starttls';
}

/** What the Provider form holds, as typed; only the fields of the chosen type are shown, checked and sent. */
export interface ProviderFormValues {
  readonly type: string;
  /** What people see it as. */
  readonly title: string;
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
  /** The fields a registered type declares, by name. */
  readonly custom: Readonly<Record<string, string | boolean>>;
}

/** The locale key below `pages.settings.form.errors` of each field's problem. */
export type ProviderFormErrors = Readonly<Record<string, string>>;

/** What a new Provider is first called: its type, numbered when another has that name: `Gmail`, then `Gmail 2`. */
export function defaultProviderTitle(
  typeTitle: string,
  names: readonly string[],
): string {
  let title = typeTitle;
  for (let index = 2; isNameTaken(title, names); index += 1)
    title = `${typeTitle} ${index}`;
  return title;
}

const isNameTaken = (title: string, names: readonly string[]): boolean =>
  names.some((name) => name.toLowerCase() === title.toLowerCase());

export function providerFormValues(
  provider: MailSettingsProvider | undefined,
  types: readonly MailSettingsProviderType[],
  /** What a new Provider of a type is first called. */
  newTitle: (type: MailSettingsProviderType) => string,
): ProviderFormValues {
  const settings = provider?.settings;
  const type = provider?.type ?? types[0]?.type ?? 'imap-smtp';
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
    title: provider
      ? mailProviderName(provider)
      : types[0]
        ? newTitle(types[0])
        : '',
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
    custom: customValues(
      types.find((item) => item.type === type)?.fields,
      settings?.values,
      !provider,
    ),
  };
}

/** What a registered type's fields start with: the saved values, or the declared defaults for a new Provider. */
export function customValues(
  fields: readonly MailProviderSettingField[] = [],
  saved: Readonly<Record<string, MailProviderSettingValue>> = {},
  useDefaults = true,
): ProviderFormValues['custom'] {
  return Object.fromEntries(
    fields.map((field) => {
      const value =
        saved[field.name] ?? (useDefaults ? field.default : undefined);
      return [
        field.name,
        field.type === 'boolean'
          ? value === true
          : value === undefined
            ? ''
            : String(value),
      ];
    }),
  );
}

export function providerFormErrors(
  values: ProviderFormValues,
  {
    provider,
    names,
    fields,
  }: {
    readonly provider?: MailSettingsProvider;
    readonly names: readonly string[];
    readonly fields?: readonly MailProviderSettingField[];
  },
): ProviderFormErrors {
  const errors: Record<string, string> = {};
  const editing = provider !== undefined;
  const required = (key: string, value: string) => {
    if (!value.trim()) errors[key] = 'required';
  };
  const positive = (key: string, value: string) => {
    if (value.trim() && wholeNumber(value, 1) === undefined)
      errors[key] = 'positiveInteger';
  };
  const title = values.title.trim();
  if (!title) errors.title = 'required';
  else if (isNameTaken(title, names)) errors.title = 'nameTaken';
  if (fields) {
    for (const field of fields) {
      const value = values.custom[field.name];
      if (typeof value !== 'string') continue;
      const kept =
        field.type === 'secret' && provider?.settings.secrets[field.name];
      if (!value.trim()) {
        if (field.required && !kept)
          errors[`custom.${field.name}`] = 'required';
      } else if (field.type === 'number' && !Number.isFinite(Number(value)))
        errors[`custom.${field.name}`] = 'number';
    }
    return errors;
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

/** The declared fields as the server takes them; an empty secret is left out, so a saved one is kept. */
function customSettings(
  values: ProviderFormValues,
  fields: readonly MailProviderSettingField[],
): Record<string, MailProviderSettingValue | null> {
  const settings: Record<string, MailProviderSettingValue | null> = {};
  for (const field of fields) {
    const value = values.custom[field.name];
    if (typeof value === 'boolean') settings[field.name] = value;
    else if (field.type === 'secret') {
      if (value) settings[field.name] = value;
    } else {
      const text = value.trim();
      settings[field.name] = !text
        ? null
        : field.type === 'number'
          ? Number(text)
          : text;
    }
  }
  return settings;
}

export function createProviderInput(
  values: ProviderFormValues,
  fields?: readonly MailProviderSettingField[],
): MailCreateSettingsProviderInput {
  const title = values.title.trim();
  if (fields)
    return {
      title,
      type: values.type,
      settings: customSettings(values, fields),
    };
  switch (values.type) {
    case 'gmail':
      return {
        title,
        type: 'gmail',
        clientSecret: values.clientSecret,
        ...gmailFields(values),
      };
    case 'microsoft':
      return {
        title,
        type: 'microsoft',
        clientSecret: values.clientSecret,
        ...microsoftFields(values),
      };
    default:
      return { title, type: 'imap-smtp', ...imapSmtpFields(values) };
  }
}

/** Every field of the type, so an emptied optional one is cleared; an empty secret is left out and kept. */
export function updateProviderInput(
  values: ProviderFormValues,
  revision: string,
  fields?: readonly MailProviderSettingField[],
): MailUpdateSettingsProviderInput {
  const title = values.title.trim();
  if (fields)
    return { revision, title, settings: customSettings(values, fields) };
  if (values.type === 'imap-smtp')
    return { revision, title, ...imapSmtpFields(values) };
  return {
    revision,
    title,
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
