/** An application with user sync, departments, a configuration store in memory and an authenticator type. */
import { randomUUID } from 'node:crypto';
import path from 'node:path';

import authentication, {
  authenticatorTypesToken,
  defineAuthConfig,
  defineAuthenticatorVariant,
} from '@nocobase/app-plugin-authentication/server';
import authorization from '@nocobase/app-plugin-authorization/server';
import concurrency from '@nocobase/app-plugin-concurrency/server';
import department from '@nocobase/app-plugin-department/server';
import users from '@nocobase/app-plugin-users/server';
import { CachingProvider } from '@nocobase/app-server/caching';
import {
  AppConfig,
  configStoreRegistryToken,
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
import { defineStandaloneServer } from '@nocobase/app-server/node';
import {
  defineServerPlugin,
  defineServerPlugins,
  type AppPluginApplication,
} from '@nocobase/app-server/plugins';
import {
  createAppFromRuntime,
  defineAppRuntime,
  resolveAppRuntime,
  startApplicationInScope,
} from '@nocobase/app-server/runtime';
import type { TestAppServerFactory } from '@nocobase/app-testing/server';
import {
  ConfigRevisionConflictError,
  type ConfigChange,
  type ConfigStore,
} from '@nocobase/config';
import { ServiceProvider } from '@nocobase/service-provider';

import userSync, {
  UserSyncSourceError,
  userSyncSourceTypesToken,
  type UserSyncReadContext,
  type UserSyncSettings,
  type UserSyncSnapshot,
  type UserSyncSourceType,
} from '../../server/index.js';

const text = (key: string, defaultValue: string) => ({
  ns: 'test-sources',
  key,
  defaultValue,
});

/** What the sources were asked to connect to, by the tests that ran. */
export const received: UserSyncSettings[] = [];

/** What the directory answers when it is read. A test replaces it. */
export const directoryAnswer: {
  read: (
    connection: UserSyncSettings,
    context: UserSyncReadContext,
  ) => Promise<UserSyncSnapshot>;
} = { read: () => Promise.resolve({ users: [], issues: [] }) };

/** Makes the application refuse a write, as a hook of its own can. */
export const refuses: {
  createUser?: boolean;
  linkAccount?: boolean;
  updateUser?: boolean;
} = {};

/** Only a connection of its own, as the smallest source plugin has. */
export const hr: UserSyncSourceType = {
  type: 'hr',
  label: text('hr', 'HR system'),
  connectionFields: [
    {
      path: 'baseUrl',
      type: 'string',
      label: text('baseUrl', 'API URL'),
      required: true,
    },
    {
      path: 'apiKey',
      type: 'string',
      label: text('apiKey', 'API key'),
      required: true,
      secret: true,
    },
  ],
  optionFields: [],
  test: (connection) => {
    received.push(connection);
    if (connection.apiKey === 'crash')
      return Promise.reject(new Error(`boom ${connection.apiKey}`));
    return connection.apiKey === 'right-key'
      ? Promise.resolve()
      : Promise.reject(
          new UserSyncSourceError(
            'ACCESS_DENIED',
            text('denied', 'The HR system refused the key.'),
          ),
        );
  },
  read: () => Promise.resolve({ issues: [] }),
};

/** A directory: linked to an authenticator or connected on its own, with an external ID attribute and options. */
export const directory: UserSyncSourceType = {
  type: 'directory',
  label: text('directory', 'Directory'),
  connectionFields: [
    {
      path: 'urls',
      type: 'array',
      label: text('urls', 'Servers'),
      required: true,
    },
    {
      path: 'bind.password',
      type: 'string',
      label: text('password', 'Password'),
      required: true,
      secret: true,
    },
    {
      path: 'idAttribute',
      type: 'string',
      label: text('idAttribute', 'External ID attribute'),
      required: true,
      options: ['objectGUID', 'entryUUID'],
    },
  ],
  identityFields: ['idAttribute'],
  optionFields: [
    {
      path: 'baseDn',
      type: 'string',
      label: text('baseDn', 'Base DN'),
      required: true,
      validate: (value) =>
        String(value).includes('=')
          ? null
          : text('badDn', '{{label}} must be a DN.'),
    },
  ],
  authenticator: {
    type: 'corp',
    // Only what the connection needs. `startTls` is on no form of a source.
    toConnection: ({ urls, bind, startTls, idAttribute, baseDn }) => ({
      urls,
      bind,
      startTls,
      idAttribute,
      baseDn,
    }),
    accountPolicy: ({ updateEmail, permissionSets }) => ({
      updateEmail: updateEmail === true,
      permissionSets: Array.isArray(permissionSets)
        ? permissionSets.map(String)
        : [],
    }),
  },
  defaultOptions: ({ baseDn }) => ({ ...(baseDn ? { baseDn } : {}) }),
  test: (connection) => {
    received.push(connection);
    return Promise.resolve();
  },
  read: (connection, context) => directoryAnswer.read(connection, context),
};

/** Only linked to an authenticator, and without anything that says which of its settings are secret. */
export const gateway: UserSyncSourceType = {
  type: 'gateway',
  label: text('gateway', 'Gateway'),
  optionFields: [],
  authenticator: { type: 'corp', toConnection: ({ bind }) => ({ bind }) },
  read: (connection, context) => directoryAnswer.read(connection, context),
};

/** A store several applications can share, as two processes share the database. */
export function memoryStore(): ConfigStore & {
  /** Runs before the next write, to let another change win. */
  beforeWrite?: () => Promise<void>;
} {
  let snapshot: Awaited<ReturnType<ConfigStore['read']>> = {
    revision: '1',
    entries: {},
  };
  return {
    name: 'memory',
    shared: true,
    supportsSecrets: true,
    read: () => Promise.resolve(snapshot),
    async write(changes: readonly ConfigChange[], options) {
      const hook = this.beforeWrite;
      this.beforeWrite = undefined;
      await hook?.();
      if (options.expectedRevision !== snapshot.revision)
        throw new ConfigRevisionConflictError();
      const entries = { ...snapshot.entries };
      for (const change of changes)
        if (change.op === 'set') entries[change.path] = change.value;
        else delete entries[change.path];
      snapshot = { revision: String(Number(snapshot.revision) + 1), entries };
      return snapshot;
    },
  };
}

export function userSyncServer(
  store: ConfigStore,
  options: {
    readonly departments?: boolean;
    /** Only registers the providers and attaches the store, as the `config` commands do. Nothing boots or starts. */
    readonly command?: boolean;
    /** Registered while booting, as the plugin of a source does. */
    readonly sources?: readonly UserSyncSourceType[];
  } = {},
): TestAppServerFactory {
  class TestSources extends ServiceProvider<AppPluginApplication> {
    public readonly name: string = 'test-sources';
    private release?: () => void;

    public override register(): void {
      this.app.container
        .resolve(configStoreRegistryToken)
        .register('memory', () => store);
    }

    public override boot(): Promise<void> {
      this.release = this.app.container
        .resolve(authenticatorTypesToken)
        .register({ type: 'corp', multiple: true, build: () => ({}) });
      for (const source of options.sources ?? [])
        this.app.container.resolve(userSyncSourceTypesToken).register(source);
      return Promise.resolve();
    }

    public override shutdown(): Promise<void> {
      this.release?.();
      return Promise.resolve();
    }
  }
  const appRuntime = defineAppRuntime({
    createAppConfig(context) {
      const config = new AppConfig();
      if (context.configPath)
        config.loadFile(context.paths.root(context.configPath));
      return config;
    },
    defaultConfigs: defaultAppConfigs({
      app: defineAppConfig<AppIdentityConfig>({
        defaults: {
          name: 'main',
          publicBasePath: '/main',
          internalBasePath: '',
          publicApiUrl: '/main/api',
          publicOrigin: 'http://localhost',
        },
      }),
      auth: defineAuthConfig({
        defaults: {
          secret: randomUUID(),
          trustedOrigins: ['http://localhost'],
          emailAndPassword: { enabled: true, autoSignIn: false },
          databaseHooks: {
            user: {
              create: {
                before: () => Promise.resolve(!refuses.createUser),
              },
              update: {
                before: () => Promise.resolve(!refuses.updateUser),
              },
            },
            account: {
              create: {
                before: () => Promise.resolve(!refuses.linkAccount),
              },
            },
          },
        },
      }),
      logging: defineAppConfig({
        defaults: {
          level: 'error',
          file: { enabled: false },
          console: { enabled: false },
        },
      }),
      caching: defineAppConfig({
        defaults: {
          default: 'memory',
          providers: { memory: { driver: 'memory' } },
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
      snowflake: defineAppConfig({ defaults: { workerId: 1 } }),
      database: defineAppDatabaseConfig(() => ({
        default: 'main',
        connections: {},
      })),
      config: defineAppConfig({ defaults: { store: { type: 'memory' } } }),
    }),
    routes: [],
    locales: {
      'en-US': () => Promise.resolve({}),
      'zh-CN': () => Promise.resolve({}),
    },
    serviceProviders: [],
    plugins: defineServerPlugins([
      authentication,
      authorization,
      concurrency,
      users,
      ...(options.departments === false ? [] : [department]),
      userSync,
      defineServerPlugin({
        baseDir: path.resolve(import.meta.dirname, '../fixtures/test-sources'),
        packageName: '@nocobase/app-plugin-test-sources',
        configVariants: [
          defineAuthenticatorVariant({
            type: 'corp',
            multiple: true,
            fields: {
              label: { type: 'string', writable: true },
              baseDn: { type: 'string', writable: true },
              idAttribute: { type: 'string', writable: true },
              'bind.password': { type: 'string', secret: true, writable: true },
              startTls: { type: 'boolean', writable: true },
              updateEmail: { type: 'boolean', writable: true },
              permissionSets: { type: 'array', writable: true },
            },
          }),
        ],
        serviceProviders: [TestSources],
      }),
    ]),
  });
  return defineStandaloneServer({
    rootDir: import.meta.dirname,
    appRuntime,
    async createServer(scope) {
      const runtime = await resolveAppRuntime(appRuntime, scope);
      const app = createAppFromRuntime(runtime);
      app.addServiceProvider(DatabaseProvider);
      app.addServiceProvider(CachingProvider);
      app.addServiceProvider(IdGeneratorProvider);
      app.addServiceProvider(I18nProvider);
      app.addHttpMiddleware(i18nHttpMiddleware);
      app.addServiceProvider(LoggingProvider);
      app.addServiceProvider(MessageBrokerServiceProvider);
      app.addServiceProvider(JobExecutorServiceProvider, {
        nodeEnv: 'development',
      });
      app.addRuntimeContributions(runtime);
      if (options.command) {
        scope.registerDisposer('application', () => app.shutdown());
        app.registerProviders();
        await app.attachConfigStore({ allowInvalid: true });
        return app;
      }
      return startApplicationInScope(scope, app);
    },
  }).create;
}
