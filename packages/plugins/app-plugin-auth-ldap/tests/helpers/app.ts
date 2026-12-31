import { SecretsProvider } from '@nocobase/app-server/secrets';
import { randomBytes } from 'node:crypto';
// A minimal application with the authentication, authorization, users and LDAP plugins, laid out the way a generated
// one is, with `ldap(runtime)` in its `auth.plugins` as an application composes it. Its database configuration names
// no connection of its own, so every database it opens is one a test provisioned; `configure` runs before the
// application starts, to bind a substitute directory. Audit events go to `auditEvents`.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import authentication, {
  defineAuthConfig,
  type AuthConfig,
} from '@nocobase/app-plugin-authentication/server';
import authorization from '@nocobase/app-plugin-authorization/server';
import concurrency from '@nocobase/app-plugin-concurrency/server';
import department from '@nocobase/app-plugin-department/server';
import userSync, {
  userSyncSourceTypesToken,
} from '@nocobase/app-plugin-user-sync/server';
import users from '@nocobase/app-plugin-users/server';
import type { Application } from '@nocobase/app-server/application';
import { CachingProvider } from '@nocobase/app-server/caching';
import type { TestApp } from '@nocobase/app-testing/server';
import { auditServiceToken, type AuditEvent } from '@nocobase/audit';
import { AuditProvider } from '@nocobase/audit/runtime';
import {
  AppConfig,
  defaultAppConfigs,
  defineAppConfig,
  type AppIdentityConfig,
} from '@nocobase/app-server/config';
import {
  DatabaseProvider,
  defineAppDatabaseConfig,
} from '@nocobase/app-server/database';
import { I18nProvider, i18nHttpMiddleware } from '@nocobase/app-server/i18n';
import { IdGeneratorProvider } from '@nocobase/app-server/id-generator';
import { JobExecutorServiceProvider } from '@nocobase/app-server/jobs';
import { LoggingProvider } from '@nocobase/app-server/logging';
import {
  MessageBrokerServiceProvider,
  type AppMessageBrokerConfig,
} from '@nocobase/app-server/message-broker';
import {
  defineStandaloneServer,
  type StandaloneServer,
  type StandaloneServerOptions,
} from '@nocobase/app-server/node';
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import {
  createAppFromRuntime,
  defineAppRuntime,
  resolveAppRuntime,
  startApplicationInScope,
  type AppRuntimeDefinition,
  type AppScope,
} from '@nocobase/app-server/runtime';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  joinBasePath,
  normalizeBasePath,
  resolveAppNameFromBasePath,
} from '@nocobase/app-server/support';

import authLdap, {
  defineLdapConfig,
  ldap,
  type LdapConfig,
  type LdapPluginRuntime,
} from '../../server/index.js';

/** Every audit event the test applications recorded, oldest first. */
export const auditEvents: AuditEvent[] = [];

// A restart of the same test installation must still open the saved connections.
const sourceKey = randomBytes(32).toString('hex');

/** How a test application composes LDAP sign-in; the default is what the README tells an application to do. */
export interface LdapTestAppOptions {
  /** The Better Auth plugins in `auth.plugins`, or `undefined` to leave the list out; `[ldap(runtime)]` by default. */
  readonly authPlugins?: (runtime: LdapPluginRuntime) => unknown[] | undefined;
  /** A Better Auth session hook that refuses to create the sessions of the users it answers `true` for. */
  readonly refuseSession?: (userId: string) => boolean | Promise<boolean>;
  /** A Better Auth account hook that declines, without throwing, the accounts of the providers it answers `true` for. */
  readonly refuseAccount?: (providerId: string) => boolean;
  /**
   * A Better Auth user hook on creating and updating users: `true` declines the write without throwing, `'throw'`
   * throws from the hook.
   */
  readonly refuseUser?: (
    user: { readonly name?: unknown; readonly email?: unknown },
    operation: 'create' | 'update',
  ) => boolean | 'throw';
  /**
   * Leaves `app.publicOrigin` out, as the default template does in development: Better Auth then derives its base
   * URL from each request and gives every request its own context.
   */
  readonly withoutPublicOrigin?: boolean;
  /** Leaves the LDAP server plugin out: only `auth.plugins` may then hold an `ldap(runtime)`. */
  readonly withoutLdapServerPlugin?: boolean;
  /** Lists the LDAP server plugin before the authentication plugin. */
  readonly ldapFirst?: boolean;
  /** Tells the ids of applications on one database apart, also when one starts right after another. */
  readonly workerId?: number;
  /** Adds the user sync plugin with departments; `withHr` also a source of another plugin, of the type `hr`. */
  readonly userSync?: boolean | 'withHr';
  /** Leaves the authorization plugin, and the users plugin that needs it, out. */
  readonly withoutAuthorization?: boolean;
}

const runtimeFor = (options: LdapTestAppOptions): AppRuntimeDefinition =>
  defineAppRuntime({
    createAppConfig: (context) => {
      const config = new AppConfig();
      const configPath =
        context.configPath ?? context.environment.APP_CONFIG_FILE;
      if (configPath) config.loadFile(context.paths.root(configPath));
      return config;
    },
    defaultConfigs: defaultAppConfigs({
      secrets: defineAppConfig({
        defaults: { keys: [{ version: 1, key: sourceKey }] },
      }),
      ldap: defineLdapConfig(),
      caching: defineAppConfig({
        defaults: {
          default: 'memory',
          providers: { memory: { driver: 'memory' } },
        },
      }),
      snowflake: defineAppConfig({
        defaults: { workerId: options.workerId ?? 0 },
      }),
      auth: defineAuthConfig({
        defaults: (runtime) => ({
          secret: 'auth-ldap-test-secret-of-at-least-32-characters',
          ...(options.authPlugins
            ? (() => {
                const plugins = options.authPlugins(runtime);
                return plugins
                  ? { plugins: plugins as AuthConfig['plugins'] }
                  : {};
              })()
            : { plugins: [ldap(runtime)] }),
          databaseHooks: {
            ...(options.refuseUser
              ? {
                  user: Object.fromEntries(
                    (['create', 'update'] as const).map((operation) => [
                      operation,
                      {
                        before: (user: { name?: unknown; email?: unknown }) => {
                          const verdict = options.refuseUser!(user, operation);
                          if (verdict === 'throw')
                            throw new Error('A user hook failed.');
                          return verdict ? false : undefined;
                        },
                      },
                    ]),
                  ),
                }
              : {}),
            ...(options.refuseSession
              ? {
                  session: {
                    create: {
                      before: async (session: { userId: string }) =>
                        !(await options.refuseSession!(session.userId)) &&
                        undefined,
                    },
                  },
                }
              : {}),
            ...(options.refuseAccount
              ? {
                  account: {
                    create: {
                      before: async (account: { providerId: string }) =>
                        !options.refuseAccount!(account.providerId) &&
                        undefined,
                    },
                  },
                }
              : {}),
          },
          emailAndPassword: { enabled: true },
          session: { storeSessionInDatabase: true },
        }),
      }),
      audit: defineAppConfig({
        defaults: {
          enabled: true,
          autoDetect: true,
          transports: { capture: { driver: 'memory' } },
        },
      }),
      users: defineAppConfig({ defaults: { permissionSets: true } }),
      ...(options.userSync
        ? {
            config: defineAppConfig({
              defaults: { store: { type: 'memory' } },
            }),
            logging: defineAppConfig({
              defaults: {
                level: 'error',
                file: { enabled: false },
                console: { enabled: false },
              },
            }),
            messageBroker: defineAppConfig<AppMessageBrokerConfig>({
              defaults: {
                default: 'memory',
                backends: { memory: { adapter: 'inMemory' } },
              },
            }),
            notification: defineAppConfig({
              defaults: { channels: { inbox: { type: 'in-app' } } },
            }),
          }
        : {}),
      app: defineAppConfig({
        defaults: ({ routing }): AppIdentityConfig => {
          const publicBasePath = normalizeBasePath(
            routing.publicBasePath || '/main',
          );
          return {
            ...(options.withoutPublicOrigin
              ? {}
              : { publicOrigin: 'http://localhost' }),
            name:
              routing.name ||
              resolveAppNameFromBasePath(publicBasePath, 'main'),
            publicBasePath,
            internalBasePath: routing.internalBasePath,
            publicApiUrl: joinBasePath(publicBasePath, '/api'),
          };
        },
      }),
      database: defineAppDatabaseConfig(() => ({
        default: 'main',
        connections: {},
      })),
    }),
    plugins: defineServerPlugins([
      ...(options.withoutAuthorization
        ? [authentication, authLdap]
        : options.withoutLdapServerPlugin
          ? [authentication, authorization, users]
          : options.ldapFirst
            ? [authLdap, authentication, authorization, users]
            : [authentication, authorization, users, authLdap]),
      ...(options.userSync ? [concurrency, department, userSync] : []),
    ]),
    serviceProviders: [],
    routes: [],
    locales: {
      'en-US': async () => ({ default: {} }),
    },
  });

/** A source type that is there in some of the applications only, next to the one for LDAP. */
class HrSource extends ServiceProvider<Application> {
  public readonly name: string = 'hr-source';

  public override boot(): Promise<void> {
    this.app.container.resolve(userSyncSourceTypesToken).register({
      type: 'hr',
      label: { ns: 'hr-source', key: 'title', defaultValue: 'HR system' },
      connectionFields: ['baseUrl', 'apiKey'].map((path) => ({
        path,
        type: 'string',
        label: { ns: 'hr-source', key: path, defaultValue: path },
        required: true,
        secret: path === 'apiKey',
      })),
      optionFields: [],
      read: () => Promise.resolve({ issues: [] }),
    });
    return Promise.resolve();
  }
}

function createApp(
  runtime: Awaited<ReturnType<typeof resolveAppRuntime>>,
  options: LdapTestAppOptions,
) {
  const app = createAppFromRuntime(runtime);
  app.addServiceProvider(SecretsProvider);
  app.addServiceProvider(DatabaseProvider);
  app.addServiceProvider(I18nProvider);
  app.addServiceProvider(CachingProvider);
  app.addServiceProvider(IdGeneratorProvider);
  app.addServiceProvider(AuditProvider);
  if (options.userSync) {
    app.addServiceProvider(LoggingProvider);
    app.addServiceProvider(MessageBrokerServiceProvider);
    app.addServiceProvider(JobExecutorServiceProvider, {
      nodeEnv: 'development',
    });
  }
  app.container.resolve(auditServiceToken).registerDriver({
    name: 'memory',
    createTransport: () => ({
      write(event) {
        auditEvents.push(event);
      },
    }),
  });
  app.addHttpMiddleware(i18nHttpMiddleware);
  app.addRuntimeContributions(runtime);
  if (options.userSync === 'withHr') app.addServiceProvider(HrSource);
  return app;
}

/** A server factory for `createTestApp({ createServer })`; `configure` runs on the application before it starts. */
export function createLdapTestServer(
  configure?: (app: Application) => void,
  options: LdapTestAppOptions = {},
): (options?: StandaloneServerOptions) => Promise<StandaloneServer> {
  const appRuntime = runtimeFor(options);
  return defineStandaloneServer({
    rootDir: path.resolve(import.meta.dirname, '../fixtures/app'),
    appRuntime,
    async createServer(scope: AppScope): Promise<Application> {
      const runtime = await resolveAppRuntime(appRuntime, scope);
      const app = createApp(runtime, options);
      configure?.(app);
      return startApplicationInScope(scope, app);
    },
  }).create;
}

/**
 * The origin test requests are addressed to. It matches `app.publicOrigin`, which Better Auth trusts; an application
 * without one (`withoutPublicOrigin`) trusts the origin of each request, which this one also is.
 */
export const ORIGIN = 'http://localhost';

/** `POST /api/auth/sign-in/ldap` with the headers a browser sends. */
export function ldapSignIn(
  app: { request(path: string, init?: RequestInit): Promise<Response> },
  body: Record<string, unknown>,
): Promise<Response> {
  return app.request('/auth/sign-in/ldap', {
    method: 'POST',
    headers: { origin: ORIGIN, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

/** The `cookie` header that carries the session a response set. */
export function sessionCookie(response: Response): string {
  return response.headers
    .getSetCookie()
    .map((header) => header.split(';')[0])
    .join('; ');
}

/**
 * Writes `ldap` into the test application's configuration file and reloads it, the way an administrator changes a
 * running application; `undefined` removes the section from the file, leaving the code defaults.
 */
export async function setLdapConfig(
  testApp: Pick<TestApp, 'config' | 'application'>,
  ldap: LdapConfig | undefined,
): Promise<void> {
  const file = testApp.config.path;
  const values = JSON.parse(await readFile(file, 'utf8')) as Record<
    string,
    unknown
  >;
  if (ldap === undefined) delete values.ldap;
  else values.ldap = ldap;
  await writeFile(file, JSON.stringify(values, null, 2));
  await testApp.application.config.reload();
}

/** Runs `work` with `change` merged over the code defaults of `ldap`, and removes it afterwards. */
export async function withLdapConfig(
  testApp: Pick<TestApp, 'config' | 'application'>,
  change: LdapConfig,
  work: () => Promise<void>,
): Promise<void> {
  await setLdapConfig(testApp, change);
  try {
    await work();
  } finally {
    await setLdapConfig(testApp, undefined);
  }
}
