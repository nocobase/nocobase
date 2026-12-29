import { withProviderLock } from './provider-lock.js';
import type { AuthSession } from '@nocobase/app-plugin-authentication';
import type { AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import {
  commitNamedEntryChanges,
  namedEntryConfig,
  planLeafPatch,
  previewNamedEntries,
  type AppConfigAccessor,
  type AppIdentityConfig,
} from '@nocobase/app-server/config';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ApiError } from '@nocobase/app-server/router';

import {
  resolveMailConfig,
  resolveMailOAuthOrigin,
  type MailConfig,
} from './config.js';
import {
  BUILT_IN_PROVIDER_TYPES,
  providerDisplayName,
} from './provider-settings.js';
import { MailError, mailFailedPrecondition } from './services/errors.js';
import { buildMailSettingsOverview } from './settings-overview.js';
import {
  mailAssemblyInfoToken,
  mailProviderRegistryToken,
  mailServiceToken,
} from './tokens.js';
import { MAIL_ACCESS } from '../shared/access.js';
import type {
  MailCreateSettingsProviderInput,
  MailSettingsChange,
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
    Pick<
      AppConfigAccessor,
      | 'isStored'
      | 'items'
      | 'layers'
      | 'namedEntries'
      | 'provenance'
      | 'revisions'
      | 'status'
      | 'update'
    >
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
    context.get('authz').can(MAIL_ACCESS.settingsConfigure),
  ]);
  const writable = isWritable(config) ? config : undefined;
  return buildMailSettingsOverview({
    config: resolveMailConfig(config.get('mail')),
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
    items: config.items?.(),
    ...(writable
      ? {
          configuration: {
            revision: writable.revisions().store,
            storeEnabled: writable.status().store.name !== 'none',
            canManage,
          },
          providerInspections: namedEntryConfig(
            writable,
            'mail.providers',
          ).inspect(),
          providerTypes: addableTypes(writable, container),
        }
      : {}),
  });
}

/** Saves a new Provider, and tells the name it is saved under. One in use, or a title another has, is refused. */
export async function createMailSettingsProvider(
  app: SettingsApplication,
  { name: requestedName, revision, ...entry }: MailCreateSettingsProviderInput,
  actor: string,
): Promise<{ readonly name: string; readonly change: MailSettingsChange }> {
  const providers = providersOf(app);
  const { type, title } = entry;
  const name = requestedName ?? generatedName(type, providers);
  if (Object.hasOwn(providers, name)) throw providerNameTaken('name');
  // Without a title, people see the name.
  assertDisplayNameFree(
    providers,
    title ?? name,
    title === undefined ? 'name' : 'title',
  );
  const config = requireWritable(app.config);
  const entries = namedEntryConfig(config, 'mail.providers');
  const plan = entries.planCreate(name, entry);
  const result = await entries.commit(plan, {
    expectedRevision: revision,
    actor,
  });
  return { name, change: mailSettingsChange(result) };
}

/**
 * Changes the given fields of a Provider, leaving every other one as it is. The changes to one from config.yml are
 * saved over it, so its file stays as the deployment wrote it.
 */
export async function updateMailSettingsProvider(
  app: SettingsApplication,
  name: string,
  { revision, ...fields }: MailUpdateSettingsProviderInput,
  actor: string,
): Promise<MailSettingsChange> {
  return withProviderLock(app, name, async () => {
    requireProvider(app, name);
    if (fields.title !== undefined)
      assertDisplayNameFree(providersOf(app), fields.title, 'title', name);
    const config = requireWritable(app.config);
    const entries = namedEntryConfig(config, 'mail.providers');
    const plan = entries.planPatch(name, fields);
    const current = providersOf(app)[name];
    if (current.type === 'imap-smtp' && (fields.imap || fields.smtp)) {
      const next = previewNamedEntries(config, 'mail.providers', plan)[
        name
      ] as Record<string, unknown>;
      const changed = ['imap', 'smtp'].some((protocol) => {
        const before = current[protocol] as Record<string, unknown>;
        const after = next[protocol] as Record<string, unknown>;
        return (
          before?.host !== after?.host ||
          before?.port !== after?.port ||
          before?.secure !== after?.secure ||
          (before?.rejectUnauthorized ?? true) !==
            (after?.rejectUnauthorized ?? true)
        );
      });
      if (changed) await requireUnusedProvider(app, name, { actorId: actor });
    }
    return mailSettingsChange(
      await entries.commit(plan, { expectedRevision: revision, actor }),
    );
  });
}

async function requireUnusedProvider(
  app: SettingsApplication,
  name: string,
  context: { readonly actorId: string },
): Promise<void> {
  const counts = await app.container
    .resolve(mailServiceToken)
    .countAccountsByProvider(context);
  if (counts.some((count) => count.providerName === name && count.count > 0))
    throw mailFailedPrecondition(
      'MAIL_PROVIDER_IN_USE',
      `Accounts are still connected through "${name}".`,
    );
}

/**
 * Removes a Provider added at runtime that no account uses; its accounts could otherwise neither work nor be removed.
 * One the deployment configures would come back, so it can only be disabled.
 */
export async function deleteMailSettingsProvider(
  app: SettingsApplication,
  name: string,
  context: { readonly actorId: string },
  revision: string,
): Promise<void> {
  return withProviderLock(app, name, async () => {
    requireProvider(app, name);
    const config = requireWritable(app.config);
    const entries = namedEntryConfig(config, 'mail.providers');
    const plan = entries.planDelete(name);
    if (!plan.ok) {
      if (plan.reason === 'notFound') throw providerNotFound(name);
      if (plan.reason === 'inDeployment' || plan.reason === 'protected')
        throw mailFailedPrecondition(
          'MAIL_PROVIDER_NOT_DELETABLE',
          `"${name}" is configured by the deployment; disable it instead.`,
        );
    }
    await requireUnusedProvider(app, name, context);
    // Let the configuration service report a disabled store or locked path in its own terms.
    await entries.commit(
      plan.ok
        ? plan
        : {
            changes: [{ op: 'unset', path: `mail.providers.${name}` }],
            shadowed: [],
          },
      { expectedRevision: revision, actor: context.actorId },
    );
  });
}

/** Changes the runtime settings the page edits; `null` returns one to what the deployment or the defaults give. */
export async function updateMailRuntimeSettings(
  app: SettingsApplication,
  {
    revision,
    automaticSyncIntervalMinutes: minutes,
    oauthReturnUrl,
    ...settings
  }: MailUpdateRuntimeSettingsInput,
  actor: string,
): Promise<MailSettingsChange> {
  const config = requireWritable(app.config);
  const plan = planLeafPatch(config, 'mail', {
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
  return mailSettingsChange(
    await commitNamedEntryChanges(config, plan, {
      expectedRevision: revision,
      actor,
    }),
  );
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

function mailSettingsChange({
  takesEffect,
  hint,
  shadowed,
}: MailSettingsChange): MailSettingsChange {
  return { takesEffect, hint, shadowed };
}

const providersOf = (app: SettingsApplication): MailConfig['providers'] =>
  app.config.get<MailConfig>('mail')?.providers ?? {};

const providerNameTaken = (field: 'name' | 'title'): MailError =>
  new MailError({
    status: 'ALREADY_EXISTS',
    reason: 'MAIL_PROVIDER_NAME_TAKEN',
    message: 'Another mail Provider already has this name.',
    field,
  });

/** Whether people already see a Provider other than `self` under this name. */
function isDisplayNameTaken(
  providers: MailConfig['providers'],
  displayName: string,
  self?: string,
): boolean {
  const wanted = displayName.toLowerCase();
  return Object.entries(providers).some(
    ([name, entry]) =>
      name !== self &&
      providerDisplayName(name, entry).toLowerCase() === wanted,
  );
}

/** Two Providers people cannot tell apart are refused, whichever way they got their names. */
function assertDisplayNameFree(
  providers: MailConfig['providers'],
  displayName: string,
  field: 'name' | 'title',
  self?: string,
): void {
  if (isDisplayNameTaken(providers, displayName, self))
    throw providerNameTaken(field);
}

/** An entry name after the type that is neither used nor shown for another Provider, such as `gmail` or `gmail-2`. */
function generatedName(
  type: string,
  providers: MailConfig['providers'],
): string {
  const base =
    type.replace(/[^A-Za-z0-9_-]/gu, '-').replace(/^[^A-Za-z]+/u, '') || 'mail';
  let name = base;
  for (
    let index = 2;
    Object.hasOwn(providers, name) || isDisplayNameTaken(providers, name);
    index += 1
  )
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
    'isStored' in config &&
    'items' in config &&
    'layers' in config &&
    'namedEntries' in config &&
    'provenance' in config
  );
}

function requireWritable(config: AppConfigAccessor): WritableConfig {
  if (isWritable(config)) return config;
  throw mailFailedPrecondition(
    'MAIL_SETTINGS_READ_ONLY',
    'This application cannot change its configuration at runtime.',
  );
}

function requireProvider(app: SettingsApplication, name: string): void {
  if (!Object.hasOwn(providersOf(app), name)) throw providerNotFound(name);
}

const providerGroup = (config: WritableConfig) =>
  config.namedEntries().find(({ path }) => path === 'mail.providers');

/** The built-in types, when a Provider can be added at all: the deployment can lock `mail.providers`. */
function addableTypes(
  config: WritableConfig,
  container: SettingsApplication['container'],
): readonly MailSettingsProviderType[] {
  const group = providerGroup(config);
  if (!group?.writable || !container.has(mailProviderRegistryToken)) return [];
  const registry = container.resolve(mailProviderRegistryToken);
  return [...BUILT_IN_PROVIDER_TYPES].flatMap((type) => {
    const definition = registry.definition(type);
    return definition && Object.hasOwn(group.variants, type)
      ? [{ type, label: definition.label }]
      : [];
  });
}
