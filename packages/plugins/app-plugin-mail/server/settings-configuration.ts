import type { AuthSession } from '@nocobase/app-plugin-authentication';
import type { AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import type {
  AppConfigAccessor,
  AppIdentityConfig,
} from '@nocobase/app-server/config';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ApiError } from '@nocobase/app-server/router';
import type { ConfigChange, ConfigMap, ConfigValue } from '@nocobase/config';

import {
  DEFAULT_GMAIL_QUOTA_UNITS_PER_PROJECT_PER_MINUTE,
  DEFAULT_GMAIL_QUOTA_UNITS_PER_USER_PER_MINUTE,
  resolveMailOAuthOrigin,
  type MailConfig,
} from './config.js';
import {
  acceptsSetting,
  BUILT_IN_PROVIDER_TYPES,
  providerDisplayName,
  settingValue,
} from './provider-settings.js';
import {
  MailError,
  mailFailedPrecondition,
  mailInvalidArgument,
} from './services/errors.js';
import { buildMailSettingsOverview } from './settings-overview.js';
import {
  mailAssemblyInfoToken,
  mailProviderRegistryToken,
  mailServiceToken,
} from './tokens.js';
import { MAIL_ACCESS } from '../shared/access.js';
import type {
  MailCreateCustomProviderInput,
  MailCreateSettingsProviderInput,
  MailSettingsOverview,
  MailSettingsProviderType,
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
    providerTypes: configurableTypes(container),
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

/** Saves a new Provider and returns the name it is saved under. One in use, or a title another has, is refused. */
export async function createMailSettingsProvider(
  app: SettingsApplication,
  {
    name: requestedName,
    title,
    type,
    enabled,
    ...rest
  }: MailCreateSettingsProviderInput,
  actor: string,
): Promise<string> {
  const providers = providersOf(app);
  const name = requestedName ?? generatedName(type, providers);
  const settings =
    'settings' in rest
      ? nestedSettings(customSettings(app, type, rest.settings))
      : rest;
  if (Object.hasOwn(providers, name)) throw providerNameTaken('name');
  assertTitleFree(providers, title);
  const config = requireWritable(app.config);
  await config.update(
    [
      {
        op: 'set',
        path: providerPath(name),
        value: {
          type,
          ...(title === undefined ? {} : { title }),
          ...(enabled === undefined ? {} : { enabled }),
          ...withoutEmpty(settings),
        },
      },
    ],
    { expectedRevision: config.revisions().store, actor },
  );
  return name;
}

/**
 * Changes the given fields of a Provider, leaving every other one as it is. The changes to one from config.yml are
 * saved over it, so its file stays as the deployment wrote it.
 */
export async function updateMailSettingsProvider(
  app: SettingsApplication,
  name: string,
  { revision, settings, ...fields }: MailUpdateSettingsProviderInput,
  actor: string,
): Promise<void> {
  const { type } = requireProvider(app, name);
  assertTitleFree(providersOf(app), fields.title, name);
  const config = requireWritable(app.config);
  const changes = leafChanges(config, providerPath(name), {
    ...fields,
    ...(settings ? customSettings(app, type, settings) : {}),
  });
  if (changes.length)
    await config.update(changes, { expectedRevision: revision, actor });
}

/**
 * Removes a Provider added at runtime that no account uses; its accounts could otherwise neither work nor be removed.
 * One the deployment configures would come back, so it can only be disabled.
 */
export async function deleteMailSettingsProvider(
  app: SettingsApplication,
  name: string,
  context: { readonly actorId: string },
): Promise<void> {
  requireProvider(app, name);
  const config = requireWritable(app.config);
  if (deployedValue(config, providerPath(name)) !== undefined)
    throw mailFailedPrecondition(
      'MAIL_PROVIDER_NOT_DELETABLE',
      `"${name}" is configured by the deployment; disable it instead.`,
    );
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
    oauthReturnUrl,
    ...settings
  }: MailUpdateRuntimeSettingsInput,
  actor: string,
): Promise<void> {
  const config = requireWritable(app.config);
  const changes = leafChanges(config, 'mail', {
    ...settings,
    automaticSyncIntervalMs: minutes ? minutes * 60_000 : minutes,
    // The page shows the path with the base path, which the configuration adds by itself.
    oauthReturnUrl:
      oauthReturnUrl &&
      app.publicBasePath &&
      oauthReturnUrl.startsWith(`${app.publicBasePath}/`)
        ? oauthReturnUrl.slice(app.publicBasePath.length)
        : oauthReturnUrl,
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

const providerNameTaken = (field: 'name' | 'title'): MailError =>
  new MailError({
    status: 'ALREADY_EXISTS',
    reason: 'MAIL_PROVIDER_NAME_TAKEN',
    message: 'Another mail Provider already has this name.',
    field,
  });

/** Two Providers people cannot tell apart are refused, whichever way they got their names. */
function assertTitleFree(
  providers: MailConfig['providers'],
  title: string | undefined,
  self?: string,
): void {
  if (title === undefined) return;
  const wanted = title.toLowerCase();
  for (const [name, entry] of Object.entries(providers))
    if (
      name !== self &&
      providerDisplayName(name, entry).toLowerCase() === wanted
    )
      throw providerNameTaken('title');
}

/** An unused entry name after the type, such as `gmail` or `gmail-2`. */
function generatedName(
  type: string,
  providers: MailConfig['providers'],
): string {
  const base =
    type.replace(/[^A-Za-z0-9_-]/gu, '-').replace(/^[^A-Za-z]+/u, '') || 'mail';
  let name = base;
  for (let index = 2; Object.hasOwn(providers, name); index += 1)
    name = `${base}-${index}`;
  return name;
}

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

function requireProvider(
  app: SettingsApplication,
  name: string,
): MailConfig['providers'][string] {
  const providers = providersOf(app);
  if (!Object.hasOwn(providers, name)) throw providerNotFound(name);
  return providers[name];
}

/** The types the page can add: the built-in ones first, then registered ones that declare their settings. */
function configurableTypes(
  container: SettingsApplication['container'],
): readonly MailSettingsProviderType[] {
  if (!container.has(mailProviderRegistryToken)) return [];
  const registry = container.resolve(mailProviderRegistryToken);
  return [
    ...[...BUILT_IN_PROVIDER_TYPES].flatMap((name) => {
      const definition = registry.definition(name);
      return definition ? [{ type: name, label: definition.label }] : [];
    }),
    ...registry
      .definitions()
      .flatMap(({ type, label, settings }) =>
        settings && !BUILT_IN_PROVIDER_TYPES.has(type)
          ? [{ type, label, fields: settings }]
          : [],
      ),
  ];
}

/** The given settings of a registered type, checked against what it declares. */
function customSettings(
  { container }: SettingsApplication,
  type: string,
  settings: MailCreateCustomProviderInput['settings'],
): MailCreateCustomProviderInput['settings'] {
  const fields = configurableTypes(container).find(
    (item) => item.type === type,
  )?.fields;
  if (!fields)
    throw mailInvalidArgument(
      `Providers of type "${type}" declare no settings.`,
      'type',
    );
  for (const [name, value] of Object.entries(settings)) {
    const field = fields.find((item) => item.name === name);
    if (
      !field ||
      (value === null ? field.required : !acceptsSetting(field, value))
    )
      throw mailInvalidArgument(
        field ? 'This value is not allowed.' : 'This setting is not declared.',
        `settings.${name}`,
      );
  }
  return settings;
}

/** `{ 'server.host': 'a' }` as `{ server: { host: 'a' } }`, without the settings left empty. */
function nestedSettings(
  settings: MailCreateCustomProviderInput['settings'],
): object {
  const root: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(settings)) {
    if (value === null || value === '') continue;
    const keys = name.split('.');
    const last = keys.pop()!;
    let target = root;
    for (const key of keys)
      target = (target[key] ??= {}) as Record<string, unknown>;
    target[last] = value;
  }
  return root;
}

/** What config.yml or the environment gives a path, without the saved values over it. */
const deployedValue = (config: WritableConfig, path: string): unknown =>
  settingValue(config.layers?.().overrides, path);

/** What clearing a numeric setting returns to where config.yml sets it. */
const NUMERIC_DEFAULTS: Readonly<Record<string, number>> = {
  unitsPerUserPerMinute: DEFAULT_GMAIL_QUOTA_UNITS_PER_USER_PER_MINUTE,
  unitsPerProjectPerMinute: DEFAULT_GMAIL_QUOTA_UNITS_PER_PROJECT_PER_MINUTE,
};

/**
 * One change per given leaf that differs from the value in use. A value equal to the deployment's is not kept as a copy
 * of it, so the setting follows config.yml again. `null` clears: it removes the saved value, or saves an empty one over
 * a value from config.yml.
 */
function leafChanges(
  config: WritableConfig,
  path: string,
  values: object,
): ConfigChange[] {
  return Object.entries(values).flatMap(([key, value]): ConfigChange[] => {
    const child = `${path}.${key}`;
    if (value === undefined) return [];
    if (typeof value === 'object' && value !== null)
      return leafChanges(config, child, value as object);
    const deployed = deployedValue(config, child);
    const next =
      value === null &&
      (child.startsWith('mail.providers.') || typeof deployed === 'string')
        ? clearedValue(key, deployed)
        : (value as string | number | boolean | null);
    if (next === null || next === deployed)
      return config.isStored(child) ? [{ op: 'unset', path: child }] : [];
    return next === config.get(child)
      ? []
      : [{ op: 'set', path: child, value: next }];
  });
}

/** What to save for a cleared setting: nothing unless the deployment sets one, and an empty text over its text. */
function clearedValue(
  key: string,
  deployed: unknown,
): string | number | boolean | null {
  if (deployed === undefined) return null;
  if (typeof deployed === 'string') return '';
  if (typeof deployed === 'number' && key in NUMERIC_DEFAULTS)
    return NUMERIC_DEFAULTS[key];
  throw mailInvalidArgument('This setting cannot be cleared.', key);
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
