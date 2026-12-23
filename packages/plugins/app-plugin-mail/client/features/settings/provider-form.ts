import type {
  MailCreateSettingsProviderInput,
  MailProviderServerInput,
  MailSettingsProviderType,
  MailUpdateSettingsProviderInput,
} from '../../mail-client.js';
import {
  mailProviderName,
  type MailTranslate,
} from '../../lib/mail-provider-label.js';
import {
  MAIL_PROVIDER_PRESETS,
  type MailProviderPresetServer,
} from '../../../shared/provider-presets.js';
import type { MailSettingsProvider } from './model.js';

export interface ProviderServerValues {
  readonly host: string;
  readonly port: string;
  readonly security: 'tls' | 'starttls';
}

/** What the Provider form holds, as typed; only the fields of the chosen type are shown, checked and sent. */
export interface ProviderFormValues {
  readonly type: string;
  /** The preset a new IMAP/SMTP Provider starts from, or `custom`. */
  readonly preset: string;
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
}

/** The choice of filling in the servers oneself. */
export const CUSTOM_PRESET = 'custom';

/** The longest name the server accepts. */
export const PROVIDER_TITLE_MAX_LENGTH = 64;
/** The longest text, such as a host or a Client ID, the server accepts. */
export const PROVIDER_TEXT_MAX_LENGTH = 2048;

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
  t: MailTranslate,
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
    preset: CUSTOM_PRESET,
    title: provider
      ? mailProviderName(provider, t)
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
  };
}

export function providerFormErrors(
  values: ProviderFormValues,
  {
    provider,
    names,
  }: {
    readonly provider?: MailSettingsProvider;
    readonly names: readonly string[];
  },
): ProviderFormErrors {
  const errors: Record<string, string> = {};
  const editing = provider !== undefined;
  const required = (key: string, value: string) => {
    if (!value.trim()) errors[key] = 'required';
  };
  const limited = (key: string, value: string) => {
    if (!errors[key] && value.trim().length > PROVIDER_TEXT_MAX_LENGTH)
      errors[key] = 'tooLong';
  };
  const positive = (key: string, value: string) => {
    if (value.trim() && wholeNumber(value, 1) === undefined)
      errors[key] = 'positiveInteger';
  };
  const title = values.title.trim();
  if (!title) errors.title = 'required';
  else if (title.length > PROVIDER_TITLE_MAX_LENGTH) errors.title = 'tooLong';
  else if (isNameTaken(title, names)) errors.title = 'nameTaken';
  if (values.type === 'imap-smtp') {
    for (const protocol of ['imap', 'smtp'] as const) {
      required(`${protocol}.host`, values[protocol].host);
      limited(`${protocol}.host`, values[protocol].host);
      if (wholeNumber(values[protocol].port, 1, 65_535) === undefined)
        errors[`${protocol}.port`] = 'port';
    }
    if (values.sentCopyMode === 'client')
      limited('sentFolder', values.sentFolder);
    return errors;
  }
  required('clientId', values.clientId);
  limited('clientId', values.clientId);
  if (!editing) required('clientSecret', values.clientSecret);
  // Spaces alone are not a new secret.
  else if (values.clientSecret && !values.clientSecret.trim())
    errors.clientSecret = 'required';
  // Without a saved secret nobody can connect, so the form asks for one.
  else if (
    !values.clientSecret &&
    provider.settings.secrets.clientSecret === false &&
    !provider.readonlyFields?.includes('clientSecret')
  )
    errors.clientSecret = 'secretMissing';
  limited('clientSecret', values.clientSecret);
  if (values.type === 'microsoft') limited('tenant', values.tenant);
  if (values.type === 'gmail') {
    limited('pushTopicName', values.pushTopicName);
    limited('quotaProjectId', values.quotaProjectId);
    positive('quotaPerUser', values.quotaPerUser);
    positive('quotaPerProject', values.quotaPerProject);
  }
  return errors;
}

type PresetFields = Pick<
  ProviderFormValues,
  'imap' | 'smtp' | 'sentCopyMode' | 'sentFolder'
>;

/** What a preset fills in; `custom` leaves the servers empty. */
function presetFields(key: string): PresetFields {
  const config = MAIL_PROVIDER_PRESETS.find(
    (preset) => preset.key === key,
  )?.config;
  const server = (
    value: MailProviderPresetServer | undefined,
    defaultPort: string,
  ): ProviderServerValues => ({
    host: value?.host ?? '',
    port: value ? String(value.port) : defaultPort,
    security: value?.secure === false ? 'starttls' : 'tls',
  });
  return {
    imap: server(config?.imap, '993'),
    smtp: server(config?.smtp, '465'),
    sentCopyMode: config?.sentCopyMode ?? 'server',
    sentFolder: '',
  };
}

/** The fields choosing a preset changes. Custom clears what a preset filled in, but keeps what was typed over it. */
export function choosePreset(
  values: ProviderFormValues,
  preset: string,
): Partial<ProviderFormValues> {
  const filled = presetFields(values.preset);
  const edited = (Object.keys(filled) as (keyof PresetFields)[]).some(
    (key) => JSON.stringify(values[key]) !== JSON.stringify(filled[key]),
  );
  return preset === CUSTOM_PRESET && edited
    ? { preset }
    : { preset, ...presetFields(preset) };
}

/** A preset's key, numbered when another Provider has it as its key or its name: `qq-mail`, then `qq-mail-2`. */
function presetProviderName(preset: string, taken: readonly string[]): string {
  let name = preset;
  for (let index = 2; isNameTaken(name, taken); index += 1)
    name = `${preset}-${index}`;
  return name;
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

/** Whether a text emptied in the form still has a value once saved: removing the saved one brought back another. */
export function keepsEmptied(
  initial: ProviderFormValues,
  submitted: ProviderFormValues,
  saved: ProviderFormValues,
): boolean {
  return (
    [
      'tenant',
      'pushTopicName',
      'quotaProjectId',
      'quotaPerUser',
      'quotaPerProject',
      'sentFolder',
    ] as const
  ).some(
    (key) => initial[key] && !submitted[key].trim() && Boolean(saved[key]),
  );
}

export function createProviderInput(
  values: ProviderFormValues,
  revision: string,
  {
    taken,
    presetTitle,
  }: {
    /** The configuration keys and names of every Provider. */
    readonly taken: readonly string[];
    /** A preset's name in the current language. */
    readonly presetTitle: (preset: string) => string;
  },
): MailCreateSettingsProviderInput {
  const title = values.title.trim();
  switch (values.type) {
    case 'gmail':
      return {
        revision,
        title,
        type: 'gmail',
        clientSecret: values.clientSecret.trim(),
        ...gmailFields(values),
      };
    case 'microsoft':
      return {
        revision,
        title,
        type: 'microsoft',
        clientSecret: values.clientSecret.trim(),
        ...microsoftFields(values),
      };
    default: {
      const fields = { type: 'imap-smtp', ...imapSmtpFields(values) } as const;
      if (values.preset === CUSTOM_PRESET)
        return { revision, title, ...fields };
      const name = presetProviderName(values.preset, taken);
      return {
        revision,
        name,
        // Left out, the preset's name follows each person's language.
        ...(name === values.preset && title === presetTitle(values.preset)
          ? {}
          : { title }),
        ...fields,
      };
    }
  }
}

/**
 * Only what was changed in the form, so the rest keeps following config.yml. An emptied optional field removes the saved
 * value, and an empty secret is left out and kept. A field the deployment locks is never sent, even when another
 * change empties it, as choosing who saves sent copies does to the Sent folder.
 */
export function updateProviderInput(
  values: ProviderFormValues,
  initial: ProviderFormValues,
  revision: string,
  locked: readonly string[] = [],
): MailUpdateSettingsProviderInput {
  const verifyChanged = values.verify !== initial.verify;
  const before = providerFields(initial, verifyChanged);
  const secret = values.clientSecret.trim();
  return {
    revision,
    ...Object.fromEntries(
      Object.entries(providerFields(values, verifyChanged)).filter(
        ([key, value]) =>
          !locked.includes(key) &&
          JSON.stringify(value) !==
            JSON.stringify(before[key as keyof typeof before]),
      ),
    ),
    ...(secret ? { clientSecret: secret } : {}),
  };
}

const providerFields = (
  values: ProviderFormValues,
  withVerify: boolean,
): Omit<MailUpdateSettingsProviderInput, 'revision'> => ({
  title: values.title.trim(),
  ...(values.type === 'imap-smtp'
    ? imapSmtpFields(values, withVerify)
    : values.type === 'gmail'
      ? gmailFields(values)
      : microsoftFields(values)),
});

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

const imapSmtpFields = (values: ProviderFormValues, withVerify = true) => {
  const server = (value: ProviderServerValues): MailProviderServerInput => ({
    host: value.host.trim(),
    port: Number(value.port),
    secure: value.security === 'tls',
    ...(withVerify ? { rejectUnauthorized: values.verify } : {}),
  });
  return {
    imap: server(values.imap),
    smtp: server(values.smtp),
    sentCopyMode: values.sentCopyMode === 'client' ? 'client' : 'server',
    sentFolder:
      values.sentCopyMode === 'client' ? optional(values.sentFolder) : null,
  } as const;
};
