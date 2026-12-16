import type { AuthSession } from '@nocobase/app-plugin-authentication';
import type { AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import type {
  AppConfigAccessor,
  AppIdentityConfig,
} from '@nocobase/app-server/config';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ApiError } from '@nocobase/app-server/router';
import type { ConfigChange, ConfigMap, ConfigValue } from '@nocobase/config';

import { resolveMailOAuthOrigin, type MailConfig } from './config.js';
import { MailError, mailFailedPrecondition } from './services/errors.js';
import { buildMailSettingsOverview } from './settings-overview.js';
import { mailAssemblyInfoToken, mailServiceToken } from './tokens.js';
import { MAIL_ACCESS } from '../shared/access.js';
import type {
  MailCreateSettingsProviderInput,
  MailSettingsOverview,
  MailSettingsProviderView,
  MailUpdateRuntimeSettingsInput,
  MailUpdateSettingsProviderInput,
} from '../shared/mail.js';

type SettingsApplication = Pick<
  AppPluginApplication,
  'config' | 'container' | 'publicBasePath'
>;

/** The parts of an authenticated request the settings are read for. */
interface SettingsRequestContext {
  get(key: 'auth'): NonNullable<AuthSession>;
  get(key: 'authz'): AuthorizationEnv['Variables']['authz'];
  readonly req: { readonly raw: Request; readonly url: string };
}

type WritableConfig = AppConfigAccessor &
  Required<
    Pick<AppConfigAccessor, 'isStored' | 'revisions' | 'status' | 'update'>
  >;

/** What the settings page shows and may change, as the caller of `context` sees it. */
export async function readMailSettingsOverview(
  { config, container, publicBasePath }: SettingsApplication,
  context: SettingsRequestContext,
): Promise<MailSettingsOverview> {
  const mail = container.resolve(mailServiceToken);
  const [providers, accountCounts, canManage] = await Promise.all([
    mail.listProviders({ includeDisabled: true }),
    mail.countAccountsByProvider({
      actorId: context.get('auth').user.id,
      signal: context.req.raw.signal,
    }),
    context.get('authz').can(MAIL_ACCESS.settingsManage),
  ]);
  const writable = isWritable(config) ? config : undefined;
  const editable = new Set(
    config.items?.().flatMap((item) => (item.editable ? [item.path] : [])),
  );
  return buildMailSettingsOverview({
    config: config.get<MailConfig>('mail')!,
    providers,
    accountCounts,
    origin: resolveMailOAuthOrigin(
      config.get<AppIdentityConfig>('app')?.publicOrigin,
      new URL(context.req.url).origin,
    ),
    publicBasePath,
    credentialVault: container.has(mailAssemblyInfoToken)
      ? container.resolve(mailAssemblyInfoToken).credentialVault
      : 'builtin',
    // The variables this application was loaded with, which are not the host process's own in an embedded one.
    env: config.loadedEnvironmentVariables
      ? Object.fromEntries(
          config.loadedEnvironmentVariables().map((name) => [name, 'set']),
        )
      : process.env,
    layers: config.layers?.(),
    ...(writable
      ? {
          configuration: {
            revision: writable.revisions().store,
            storeEnabled: writable.status().store.name !== 'none',
            canManage,
          },
          isStored: (path: string) => writable.isStored(`mail.${path}`),
          isEditable: (path: string) => editable.has(`mail.${path}`),
        }
      : {}),
  });
}

/** Saves a new Provider. A name the configuration already uses, in config.yml included, is refused. */
export async function createMailSettingsProvider(
  app: SettingsApplication,
  { name, type, enabled, ...settings }: MailCreateSettingsProviderInput,
  actor: string,
): Promise<void> {
  if (Object.hasOwn(providersOf(app), name))
    throw new MailError({
      status: 'ALREADY_EXISTS',
      reason: 'MAIL_PROVIDER_NAME_TAKEN',
      message: `A mail Provider named "${name}" already exists.`,
      field: 'name',
    });
  const config = requireWritable(app.config);
  await config.update(
    [
      {
        op: 'set',
        path: providerPath(name),
        value: {
          type,
          ...(enabled === undefined ? {} : { enabled }),
          ...withoutEmpty(settings),
        },
      },
    ],
    { expectedRevision: config.revisions().store, actor },
  );
}

/** Changes the given fields of a saved Provider, leaving every other one as it is stored. */
export async function updateMailSettingsProvider(
  app: SettingsApplication,
  name: string,
  { revision, ...fields }: MailUpdateSettingsProviderInput,
  actor: string,
): Promise<void> {
  const config = requireStoredProvider(app, name);
  const changes = leafChanges(config, providerPath(name), fields);
  if (changes.length)
    await config.update(changes, { expectedRevision: revision, actor });
}

/** Removes a saved Provider no account uses; its accounts could otherwise neither work nor be removed. */
export async function deleteMailSettingsProvider(
  app: SettingsApplication,
  name: string,
  context: { readonly actorId: string },
): Promise<void> {
  const config = requireStoredProvider(app, name);
  const counts = await app.container
    .resolve(mailServiceToken)
    .countAccountsByProvider(context);
  if (counts.some((count) => count.providerName === name && count.count > 0))
    throw mailFailedPrecondition(
      'MAIL_PROVIDER_IN_USE',
      `Accounts are still connected through "${name}".`,
    );
  await config.update([{ op: 'unset', path: providerPath(name) }], {
    expectedRevision: config.revisions().store,
    actor: context.actorId,
  });
}

/** Changes the runtime settings the page edits. */
export async function updateMailRuntimeSettings(
  app: SettingsApplication,
  {
    revision,
    automaticSyncIntervalMinutes: minutes,
    ...settings
  }: MailUpdateRuntimeSettingsInput,
  actor: string,
): Promise<void> {
  const config = requireWritable(app.config);
  const changes = leafChanges(config, 'mail', {
    ...settings,
    automaticSyncIntervalMs: minutes ? minutes * 60_000 : minutes,
  });
  if (changes.length)
    await config.update(changes, { expectedRevision: revision, actor });
}

/** The Provider a write just saved, as the overview shows it. */
export async function readMailSettingsProvider(
  app: SettingsApplication,
  context: SettingsRequestContext,
  name: string,
): Promise<MailSettingsProviderView> {
  const { providers } = await readMailSettingsOverview(app, context);
  const provider = providers.find(
    (item) => item.name === name && item.source === 'config',
  );
  if (!provider) throw providerNotFound(name);
  return provider;
}

/** The message shown for each configuration refusal a person can act on. */
const CONFIG_ERROR_LOCALES: Readonly<Record<string, string>> = {
  CONFIG_REVISION_CONFLICT: 'errors.settingsChanged',
  CONFIG_STORE_DISABLED: 'errors.settingsStoreDisabled',
  CONFIG_SECRET_REQUIRES_SEALED_STORE: 'errors.settingsSecretKeys',
};

/** A configuration error as the API answers it, with a message for the person; anything else unchanged. */
export async function toMailSettingsError(
  config: AppConfigAccessor,
  error: unknown,
  localize: (key: string) => Pick<ApiError, 'localizedMessage'> | object,
): Promise<unknown> {
  const translated = await config.toApiError?.(error);
  if (!translated) return error;
  return new ApiError({
    status: translated.status,
    reason: translated.reason,
    domain: translated.domain,
    message: translated.message,
    ...(translated.metadata ? { metadata: translated.metadata } : {}),
    ...localize(
      CONFIG_ERROR_LOCALES[translated.reason] ?? 'errors.settingsRejected',
    ),
    cause: error,
  });
}

const providerPath = (name: string): string => `mail.providers.${name}`;

const providersOf = (app: SettingsApplication): MailConfig['providers'] =>
  app.config.get<MailConfig>('mail')?.providers ?? {};

const providerNotFound = (name: string): MailError =>
  new MailError({
    status: 'NOT_FOUND',
    reason: 'MAIL_PROVIDER_NOT_FOUND',
    message: `Mail Provider "${name}" was not found.`,
    field: 'providerName',
  });

function isWritable(config: AppConfigAccessor): config is WritableConfig {
  return (
    'update' in config &&
    'revisions' in config &&
    'status' in config &&
    'isStored' in config
  );
}

function requireWritable(config: AppConfigAccessor): WritableConfig {
  if (isWritable(config)) return config;
  throw mailFailedPrecondition(
    'MAIL_SETTINGS_READ_ONLY',
    'This application cannot change its configuration at runtime.',
  );
}

function requireStoredProvider(
  app: SettingsApplication,
  name: string,
): WritableConfig {
  if (!Object.hasOwn(providersOf(app), name)) throw providerNotFound(name);
  const config = requireWritable(app.config);
  if (!config.isStored(providerPath(name)))
    throw mailFailedPrecondition(
      'MAIL_PROVIDER_READ_ONLY',
      `"${name}" is configured by the deployment and is read only here.`,
    );
  return config;
}

/** One change per given leaf; `null` removes a saved value and is skipped where none is saved. */
function leafChanges(
  config: WritableConfig,
  path: string,
  values: object,
): ConfigChange[] {
  return Object.entries(values).flatMap(([key, value]): ConfigChange[] => {
    const child = `${path}.${key}`;
    if (value === undefined) return [];
    if (value === null)
      return config.isStored(child) ? [{ op: 'unset', path: child }] : [];
    if (typeof value === 'object')
      return leafChanges(config, child, value as object);
    return [
      { op: 'set', path: child, value: value as string | number | boolean },
    ];
  });
}

/** A whole entry without the optional fields left empty, at any depth. */
function withoutEmpty(values: object): ConfigMap {
  const kept: Record<string, ConfigValue> = {};
  for (const [key, value] of Object.entries(values) as [
    string,
    string | number | boolean | object | null | undefined,
  ][]) {
    if (value === undefined || value === null) continue;
    const entry = typeof value === 'object' ? withoutEmpty(value) : value;
    if (typeof entry !== 'object' || Object.keys(entry).length)
      kept[key] = entry;
  }
  return kept;
}
