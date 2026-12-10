import { createRequire } from 'node:module';

import type { AppIdentityConfig } from '@nocobase/app-server/config';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { ServiceResolver } from '@nocobase/service-provider';
import { z } from 'zod';

import { gmailMailProviderDefinition } from './adapters/gmail/definition.js';
import { validateConfig as validateImapSmtpConfig } from './adapters/imap-smtp/connection.js';
import type { ImapSmtpMailProviderConfig } from './adapters/imap-smtp/config.js';
import { microsoftMailProviderDefinition } from './adapters/microsoft/definition.js';
import {
  resolveMailOAuthCallbackUrl,
  resolveMailOAuthOrigin,
  type MailConfig,
} from './config.js';
import { MAIL_INTEGRATION_CARDS } from '../shared/integrations.js';
import type { MailProviderAccountCount } from './contracts/persistence.js';
import { mailStoreToken } from './tokens.js';

/** Where Mail keeps its services in the application configuration; each is one named entry under it. */
export const MAIL_PROVIDERS_PATH = 'mail.providers';

/** One problem with a service's configuration value, at its path within the value. */
interface Issue {
  readonly path: string;
  readonly message: string;
}

/**
 * What Mail registers with `@nocobase/app-plugin-integrations` for each kind of service, kept as structural types so
 * this plugin builds and runs in an application without that optional plugin.
 */
export interface MailIntegrationDefinition {
  readonly id: string;
  /** The external service's card it is on: Google, Microsoft, or IMAP/SMTP, which no vendor owns. */
  readonly family: string;
  readonly secretFields: readonly string[];
  readonly settingsSchema: z.ZodType<Record<string, unknown>>;
  readonly config: {
    readonly path: string;
    readonly entries: 'named';
    readonly defaultName: string;
    readonly fixed: { readonly type: string };
  };
  validateConfig(value: Readonly<Record<string, unknown>>): readonly Issue[];
  usage(names: readonly string[]): Promise<Readonly<Record<string, number>>>;
  clientContext(request: {
    readonly origin: string;
  }): Readonly<Record<string, unknown>>;
}

const text = z.string().trim().min(1);
const positiveInteger = z
  .number()
  .int()
  .positive()
  .max(Number.MAX_SAFE_INTEGER);
const port = z.number().int().min(1).max(65_535);
const endpoint = z.strictObject({
  host: text,
  port,
  secure: z.boolean(),
  rejectUnauthorized: z.boolean().optional(),
});

/** The non-secret settings of each kind, as `mail.providers` documents them; the client secret is a secret field. */
const settingsSchemas = {
  gmail: z.strictObject({
    clientId: text,
    quota: z
      .strictObject({
        projectId: text.optional(),
        unitsPerUserPerMinute: positiveInteger.optional(),
        unitsPerProjectPerMinute: positiveInteger.optional(),
      })
      .optional(),
    pushTopicName: text.optional(),
    pushLabelIds: z.array(text).optional(),
  }),
  microsoft: z.strictObject({ clientId: text, tenant: text.optional() }),
  'imap-smtp': z.strictObject({
    imap: endpoint,
    smtp: endpoint,
    sentCopyMode: z.enum(['server', 'client']).optional(),
    sentFolder: text.optional(),
    trashFolder: text.optional(),
    draftsFolder: text.optional(),
  }),
} as const;

/** The adapter's own check of a whole service value, its refusal as one problem. */
function adapterIssues(check: () => void): Issue[] {
  try {
    check();
    return [];
  } catch (error) {
    return [
      {
        path: '',
        message: error instanceof Error ? error.message : String(error),
      },
    ];
  }
}

function oauthIssues(
  value: Readonly<Record<string, unknown>>,
  check: (value: never) => void,
): Issue[] {
  if (typeof value.clientSecret !== 'string' || !value.clientSecret)
    return [
      { path: 'clientSecret', message: 'The client secret is required.' },
    ];
  return adapterIssues(() => check(value as never));
}

/**
 * Each kind of mail service, on the card of the service its credentials come from. The ids and configuration entries
 * are what saved connections refer to, so they never change; only the card a kind is on may.
 */
const KINDS = [
  {
    id: 'mail-gmail',
    family: MAIL_INTEGRATION_CARDS['gmail'],
    type: 'gmail',
    defaultName: 'google',
    secretFields: ['clientSecret'],
    callback: true,
    validate: (value: Readonly<Record<string, unknown>>) =>
      oauthIssues(value, (config) =>
        gmailMailProviderDefinition.validateConfig?.(config),
      ),
  },
  {
    id: 'mail-microsoft',
    family: MAIL_INTEGRATION_CARDS['microsoft'],
    type: 'microsoft',
    defaultName: 'microsoft-365',
    secretFields: ['clientSecret'],
    callback: true,
    validate: (value: Readonly<Record<string, unknown>>) =>
      oauthIssues(value, (config) =>
        microsoftMailProviderDefinition.validateConfig?.(config),
      ),
  },
  {
    id: 'mail-imap-smtp',
    family: MAIL_INTEGRATION_CARDS['imap-smtp'],
    type: 'imap-smtp',
    defaultName: 'imap-smtp',
    secretFields: [],
    callback: false,
    validate: (value: Readonly<Record<string, unknown>>) =>
      adapterIssues(() =>
        validateImapSmtpConfig(value as unknown as ImapSmtpMailProviderConfig),
      ),
  },
] as const;

/** Accounts that still use a service: every status but one being removed. */
export function countAccountsUsing(
  counts: readonly MailProviderAccountCount[],
  type: string,
  names: readonly string[],
): Record<string, number> {
  const usage: Record<string, number> = Object.fromEntries(
    names.map((name) => [name, 0]),
  );
  for (const count of counts)
    if (
      count.providerType === type &&
      count.status !== 'removing' &&
      Object.hasOwn(usage, count.providerName)
    )
      usage[count.providerName] =
        (usage[count.providerName] ?? 0) + count.count;
  return usage;
}

/**
 * The three kinds of mail service as integrations, each on its service's card (`google`, `microsoft`, `imap-smtp`) and
 * each a named entry under `mail.providers` carrying its `type`, so a service saved on the Integrations page is read by
 * Mail exactly as one in `config.yml`.
 */
export function mailIntegrationDefinitions(
  app: Pick<AppPluginApplication, 'config' | 'publicBasePath'>,
  container: ServiceResolver,
): readonly MailIntegrationDefinition[] {
  return KINDS.map((kind) => ({
    id: kind.id,
    family: kind.family,
    secretFields: kind.secretFields,
    settingsSchema: settingsSchemas[kind.type] as z.ZodType<
      Record<string, unknown>
    >,
    config: {
      path: MAIL_PROVIDERS_PATH,
      entries: 'named',
      defaultName: kind.defaultName,
      fixed: { type: kind.type },
    },
    validateConfig: kind.validate,
    usage: async (names) =>
      countAccountsUsing(
        (await container.resolve(mailStoreToken).countAccountsByProvider?.()) ??
          [],
        kind.type,
        names,
      ),
    // The address to enter in the provider's console, as the authorization route builds it.
    clientContext: ({ origin }) =>
      kind.callback
        ? {
            oauthCallbackUrl: resolveMailOAuthCallbackUrl(
              app.config.get<MailConfig>('mail')?.oauthCallbackUrl,
              resolveMailOAuthOrigin(
                app.config.get<AppIdentityConfig>('app')?.publicOrigin,
                origin,
              ),
              app.publicBasePath,
            ),
          }
        : {},
  }));
}

/** The integrations registry, when the optional Integrations plugin is installed and registered; undefined otherwise. */
export async function resolveIntegrationsRegistry(
  container: ServiceResolver,
): Promise<
  { register(definition: MailIntegrationDefinition): void } | undefined
> {
  try {
    createRequire(import.meta.url).resolve(
      '@nocobase/app-plugin-integrations/package.json',
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'MODULE_NOT_FOUND')
      return undefined;
    throw error;
  }
  const { integrationsToken } =
    await import('@nocobase/app-plugin-integrations/server/tokens');
  return container.has(integrationsToken)
    ? container.resolve(integrationsToken)
    : undefined;
}
