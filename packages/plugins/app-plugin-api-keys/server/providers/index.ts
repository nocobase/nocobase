import { auditServiceToken } from '@nocobase/audit';
import type { Context } from 'hono';
import type { AuthEnv } from '@nocobase/app-plugin-authentication/server';
import { isApiKeySession } from '../key-sessions.js';
import { apiKey } from '../api-keys.js';
import {
  authenticationToken,
  authenticatorTypesToken,
  signInMethodsToken,
  userAdministrationServiceToken,
} from '@nocobase/app-plugin-authentication/server';
import {
  notificationServiceToken,
  renderTemplateText,
} from '@nocobase/notification';
import locales from '../locales/index.js';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { ScheduleExecutor } from '@nocobase/jobs';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type {
  AppPluginApplication,
  AppPluginProviderConstructor,
} from '@nocobase/app-server/plugins';
import { loggingToken } from '@nocobase/app-server/logging';
import { apiDocsToken } from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';

import {
  createApiKeyApiDocsAccess,
  createApiKeySecurityFragment,
} from '../api-docs.js';
import {
  configuredKeyHeaders,
  connectOwnKeyPolicy,
  ScopedApiKeys,
  type ApiKeysConfig,
} from '../scoped-keys.js';
import { readConfiguredRules } from '../rules.js';
import { registerApiKeySettings } from '../settings.js';
import { apiKeyScopesToken, createApiKeyScopes } from '../scopes.js';
import { IdleKeys, type IdleReminder } from '../idle.js';
import { MemberKeys } from '../member-keys.js';
import { SystemApiKeys } from '../system-keys.js';
import {
  idleApiKeysToken,
  memberApiKeysToken,
  scopedApiKeysToken,
  systemApiKeysToken,
} from '../tokens.js';

const reminderIds = { idle: 'apiKeys.idle', expiry: 'apiKeys.expiring' };

/**
 * Binds the key-scope registry and the scoped-key service, and at boot teaches authentication and authorization to
 * recognize a scoped key: `auth.required()` refuses one unless the route opts in, and the authorization identity of a
 * request made with one carries its `keyScope`. Also lets a request carrying a valid API key read the application's API
 * documentation, and adds the API key header to the document as a security scheme.
 */
export class ApiKeysProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-plugin-api-keys';
  private readonly releases: (() => void)[] = [];
  private executor?: ScheduleExecutor;
  private booted = false;
  /**
   * What the `api-key` authenticator adds to Better Auth: one plugin for every time Better Auth is built again, because
   * the application's own-key policy is connected to it.
   */
  private readonly plugin = apiKey();
  private upgrade: Promise<void> | undefined;

  public override register(): void {
    const { container } = this.app;
    container.singleton(apiKeyScopesToken, () => createApiKeyScopes());
    container.singleton(
      scopedApiKeysToken,
      (resolver) =>
        new ScopedApiKeys({
          auth: resolver.resolve(authenticationToken),
          connection: () => resolver.resolve(databaseManagerToken).connection(),
          scopes: resolver.resolve(apiKeyScopesToken),
          authorization: () =>
            container.has(authorizationToken)
              ? resolver.resolve(authorizationToken)
              : undefined,
          config: () => this.app.config.get<ApiKeysConfig>('apiKeys'),
          rules: () => readConfiguredRules(this.app.config),
        }),
    );
    container.singleton(
      systemApiKeysToken,
      (resolver) =>
        new SystemApiKeys({
          connection: () => resolver.resolve(databaseManagerToken).connection(),
          keys: resolver.resolve(scopedApiKeysToken),
          users: () => resolver.resolve(userAdministrationServiceToken),
          authorization: () =>
            container.has(authorizationToken)
              ? resolver.resolve(authorizationToken)
              : undefined,
        }),
    );
    container.singleton(
      memberApiKeysToken,
      (resolver) =>
        new MemberKeys({
          connection: () => resolver.resolve(databaseManagerToken).connection(),
          keys: resolver.resolve(scopedApiKeysToken),
        }),
    );
    container.singleton(
      idleApiKeysToken,
      (resolver) =>
        new IdleKeys({
          connection: () => resolver.resolve(databaseManagerToken).connection(),
          config: () => this.app.config.get<ApiKeysConfig>('apiKeys'),
          systemKeys: resolver.resolve(systemApiKeysToken),
          remind: (reminder) => this.remind(reminder),
        }),
    );
  }

  /** Tells a key's person or owner, in the in-app inbox, that it is disabled soon unless used, or expires soon. */
  private async remind(reminder: IdleReminder): Promise<void> {
    const { container } = this.app;
    if (!container.has(notificationServiceToken)) return;
    const day = reminder.disableAt.toISOString().slice(0, 10);
    await container.resolve(notificationServiceToken).send({
      idempotencyKey: `api-keys:${reminder.kind}:${reminder.keyId}:${day}`,
      source: { type: 'api-keys', referenceId: reminder.keyId },
      to: { users: [reminder.userId] },
      template: reminderIds[reminder.kind],
      // Defer substitution until the template knows the recipient locale.
      data: {
        name: '{{name}}',
        date: '{{date}}',
        keyName: reminder.keyName,
        disableAt: day,
      },
      target: {
        type: 'route',
        path: reminder.system
          ? '/settings/api-keys'
          : '/me/api-keys/' + encodeURIComponent(reminder.keyId),
      },
    });
  }
  private async registerReminders(): Promise<void> {
    const { container } = this.app;
    if (!container.has(notificationServiceToken)) return;
    const { templates } = container.resolve(notificationServiceToken);
    const resources = await Promise.all(
      Object.entries(locales).map(async ([locale, load]) => ({
        locale,
        reminders: (await load()).default.reminders,
      })),
    );
    const text = (key: string, defaultValue: string) => ({
      ns: this.name,
      key,
      defaultValue,
    });
    for (const kind of ['expiry', 'idle'] as const) {
      const expiry = kind === 'expiry';
      this.releases.push(
        templates.register({
          id: reminderIds[kind],
          contributor: this.name,
          category: text('navigation.system', 'API keys'),
          categoryKey: 'apiKeys',
          name: expiry
            ? text('reminderTemplates.expiry', 'Expiring API key')
            : text('reminderTemplates.idle', 'Idle API key'),
          trigger: expiry
            ? text('reminderTemplates.expiring', 'A key is about to expire.')
            : text(
                'reminderTemplates.disabling',
                'An idle key is about to be disabled.',
              ),
          recipients: text('reminderTemplates.owner', 'The key owner.'),
          businessRule: text(
            'reminderTemplates.rule',
            'The owner always receives an in-app reminder.',
          ),
          languagePolicy: text(
            'reminderTemplates.language',
            'Uses the owner’s preferred language.',
          ),
          channels: { 'in-app': 'required' },
          variables: [
            {
              name: 'name',
              description: text('reminderTemplates.name', 'Key name'),
            },
            {
              name: 'date',
              description: expiry
                ? text('reminderTemplates.date', 'Expiration date')
                : text('reminderTemplates.disable', 'Disable date'),
            },
          ],
          defaults: Object.fromEntries(
            resources.map(({ locale, reminders }) => [locale, reminders[kind]]),
          ),
          sample: { name: 'Reporting', date: '2030-01-15' },
          content: ({ locale, data, template }) => {
            if (typeof data.disableAt !== 'string') return template!;
            const values = {
              name:
                data.keyName ??
                resources.find((r) => r.locale === locale)?.reminders
                  .unnamedKey,
              date: new Intl.DateTimeFormat(locale, {
                dateStyle: 'long',
                timeZone: 'UTC',
              }).format(new Date(data.disableAt)),
            };
            return {
              title: renderTemplateText(template!.title, values),
              body: renderTemplateText(template!.body, values),
            };
          },
        }),
      );
    }
  }

  public override async boot(): Promise<void> {
    const { container } = this.app;
    if (
      this.booted ||
      !container.has(authenticationToken) ||
      !container.has(databaseManagerToken)
    )
      return;
    this.booted = true;
    await this.registerReminders();
    if (container.has(authenticatorTypesToken))
      this.releases.push(
        container.resolve(authenticatorTypesToken).register({
          type: 'api-key',
          label: {
            key: 'authenticator.label',
            ns: '@nocobase/app-plugin-api-keys',
            defaultValue: 'API key',
          },
          build: () => ({ plugins: [this.plugin] }),
        }),
      );
    if (container.has(signInMethodsToken))
      this.releases.push(
        container.resolve(signInMethodsToken).add({
          id: 'api-key',
          title: {
            key: 'settings.methods.apiKey.title',
            ns: '@nocobase/app-plugin-authentication',
            defaultValue: 'API keys',
          },
          description: {
            key: 'settings.methods.apiKey.description',
            ns: '@nocobase/app-plugin-authentication',
            defaultValue: 'Programs call the API without the sign-in page',
          },
          config: 'auth.authenticators.api-key',
          authenticatorType: 'api-key',
          signInEntry: false,
          // Read each time the settings page asks, from the plugins Better Auth runs with, whether an authenticator or
          // the application's code added them.
          describe: () =>
            container.resolve(authenticationToken).plugin('api-key')
              ? { status: 'enabled', configPath: 'auth.authenticators' }
              : { status: 'notConfigured' },
        }),
      );
    if (container.has(apiDocsToken)) {
      const apiDocs = container.resolve(apiDocsToken);
      const resolveAuth = () => container.resolve(authenticationToken);
      apiDocs.addAccess(createApiKeyApiDocsAccess(resolveAuth));
      // Resolved on the first request for the document, like the access check, so starting the application builds nothing.
      apiDocs.addFragment(() => createApiKeySecurityFragment(resolveAuth));
    }
    const keys = container.resolve(scopedApiKeysToken);
    const auth = container.resolve(authenticationToken);
    if (container.has(auditServiceToken)) {
      container.resolve(auditServiceToken).registerActorResolver((context) => {
        const session = (context as Context<AuthEnv>).get('auth');
        return session &&
          isApiKeySession(
            session,
            context.req.raw.headers,
            configuredKeyHeaders(auth),
          )
          ? {
              type: 'apiKey',
              userId: session.user.id,
              apiKeyId: session.session.id,
            }
          : undefined;
      });
    }
    this.releases.push(await connectOwnKeyPolicy(auth, keys, this.plugin));
    this.releases.push(
      auth.addScopedCredentialCheck(
        async (session, request) =>
          (await keys.resolve(session, request)) !== null,
      ),
    );
    if (container.has(authorizationToken)) {
      registerApiKeySettings(container.resolve(authorizationToken));
      const systemKeys = container.resolve(systemApiKeysToken);
      // Sets an application had named in the reserved prefix before it was reserved keep working as they are: the
      // upgrade listed them once, so every process leaves out the same ones, whenever it starts.
      const logger = container.has(loggingToken)
        ? container.resolve(loggingToken).getLogger('api-keys')
        : undefined;
      let exempt: string[] = [];
      try {
        exempt = await systemKeys.exemptions();
        if (exempt.length)
          logger?.info(
            { permissionSets: exempt },
            'Permission sets named in the prefix reserved for system keys before it was reserved keep working as they are; no system key takes their names',
          );
      } catch (error) {
        logger?.error(
          { error: error instanceof Error ? error.message : String(error) },
          'Could not read the permission sets left out of the prefix reserved for system keys; every set in it is protected as a system key’s',
        );
      }
      systemKeys.protectAll(exempt);
      this.releases.push(() => systemKeys.release());
      // The permission inspector checks a key as a request made with it: `{ type: 'apiKey', id: <key id> }`.
      this.releases.push(
        container
          .resolve(authorizationToken)
          .inspector.identities.add('apiKey', (id) => keys.inspectKey(id)),
      );
    }
    if (container.has(jobExecutorServiceToken)) {
      const idle = container.resolve(idleApiKeysToken);
      this.executor = container
        .resolve(jobExecutorServiceToken)
        .getScheduleExecutor(this.name);
      await this.executor.addJob({
        name: 'idle',
        options: { cron: '0 3 * * *', tz: 'UTC' },
        meta: {
          visibility: 'system',
          overlap: 'skip',
          title: { key: 'scheduler.idle.title', ns: this.name },
          description: { key: 'scheduler.idle.description', ns: this.name },
        },
        payload: {},
        execute: async () => ({ ...(await idle.sweep()) }),
      });
    }
    if (container.has(authorizationToken))
      container.resolve(authorizationToken).use(async (request, next) => {
        // Every plugin has booted by the first request, so every deprecated scope group is registered: keys still in
        // format 1 convert then, in the background, as they are enforced today.
        this.upgrade ??= this.upgradeLegacyScopes(keys);
        const session: unknown = request.http.get('auth' as never);
        if (session && typeof session === 'object' && 'session' in session) {
          // Any key, with permissions or not, so that none takes an action a person's only.
          const scope = await keys.credentialScope(
            session as Parameters<typeof keys.resolve>[0],
            request.http.req.raw,
          );
          if (scope) request.keyScope = scope;
        }
        await next();
      });
  }

  /**
   * Converts the keys still in format 1, logging a summary when any is left behind: counts and key ids only, never
   * permissions or secrets. A key left in format 1 still works as before; the next start tries again.
   */
  private async upgradeLegacyScopes(keys: ScopedApiKeys): Promise<void> {
    const { container } = this.app;
    const logger = container.has(loggingToken)
      ? container.resolve(loggingToken).getLogger('api-keys')
      : undefined;
    try {
      const summary = await keys.upgradeLegacyScopes();
      if (summary.failed > 0 || summary.kept > 0)
        logger?.warn(
          { ...summary },
          'Some API keys stay in the deprecated permission format; they keep working and are tried again on the next start',
        );
      else if (summary.converted > 0)
        logger?.info(
          { converted: summary.converted },
          'Converted API keys to the current permission format',
        );
    } catch (error) {
      logger?.warn(
        { error: error instanceof Error ? error.name : 'unknown' },
        'Converting API keys to the current permission format failed; they keep working and are tried again on the next start',
      );
    }
  }

  public override async start(): Promise<void> {
    await this.executor?.setup();
  }

  public override async shutdown(): Promise<void> {
    await this.executor?.shutdown();
    for (const release of this.releases.splice(0)) release();
    await this.upgrade;
  }
}

export const serviceProviders: readonly AppPluginProviderConstructor[] = [
  ApiKeysProvider,
];

export default serviceProviders;
