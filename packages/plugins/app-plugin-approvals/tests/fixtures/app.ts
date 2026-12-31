// A standalone test application with only this plugin and the plugins it integrates with, avoiding unrelated
// template plugins and migrations on every test start.

import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import authentication, {
  defineAuthConfig,
} from '@nocobase/app-plugin-authentication/server';
import authorization, {
  type AuthorizationConfig,
} from '@nocobase/app-plugin-authorization/server';
import { defineConcurrencyConfig } from '@nocobase/app-plugin-concurrency/config';
import concurrency from '@nocobase/app-plugin-concurrency/server';
import file from '@nocobase/app-plugin-file/server';
import notification from '@nocobase/app-plugin-notification/server';
import notificationInApp from '@nocobase/app-plugin-notification-in-app/server';
import { defineMailChannelsConfig } from '@nocobase/app-plugin-notification-providers/config';
import notificationProviders from '@nocobase/app-plugin-notification-providers/server';
import webPush, {
  pushConfig,
} from '@nocobase/app-plugin-notification-web-push/server';
import users from '@nocobase/app-plugin-users/server';
import { defineUsersConfig } from '@nocobase/app-plugin-users/server/config';
import type { Application } from '@nocobase/app-server/application';
import { CachingProvider } from '@nocobase/app-server/caching';
import {
  AppConfig,
  defaultAppConfigs,
  defineAppConfig,
  type AppIdentityConfig,
} from '@nocobase/app-server/config';
import {
  DatabaseProvider,
  defineAppDatabaseConfig,
  type AppDatabaseConfig,
} from '@nocobase/app-server/database';
import { DriveProvider, defineDriveConfig } from '@nocobase/app-server/drive';
import { I18nProvider, i18nHttpMiddleware } from '@nocobase/app-server/i18n';
import { IdGeneratorProvider } from '@nocobase/app-server/id-generator';
import { JobExecutorServiceProvider } from '@nocobase/app-server/jobs';
import { LoggingProvider } from '@nocobase/app-server/logging';
import {
  MessageBrokerServiceProvider,
  type AppMessageBrokerConfig,
} from '@nocobase/app-server/message-broker';
import { defineStandaloneServer } from '@nocobase/app-server/node';
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import { QueueServiceProvider } from '@nocobase/app-server/queue';
import {
  defineApiConfig,
  repositoryIdempotencyToken,
} from '@nocobase/app-server/router';
import {
  createAppFromRuntime,
  defineAppRuntime,
  resolveAppRuntime,
  startApplicationInScope,
  type AppRuntimeDefinition,
} from '@nocobase/app-server/runtime';
import { SecretsProvider } from '@nocobase/app-server/secrets';
import { defineAuditConfig } from '@nocobase/audit';
import { AuditProvider } from '@nocobase/audit/runtime';
import { ServiceProvider } from '@nocobase/service-provider';
import type { Context } from 'hono';

import plugin, { defineApprovalsConfig } from '../../server/index.js';

class FixtureIdempotencyProvider extends ServiceProvider<Application> {
  public readonly name = 'fixture/idempotency';

  public override register(): void {
    this.app.container.singleton(repositoryIdempotencyToken, () => ({
      required: true,
      principal: async (context) => {
        const auth =
          (context as Context<AuthEnv>).get('auth') ??
          (await this.app.container
            .resolve(authenticationToken)
            .getSession(context.req.raw.headers, {
              disableRefresh: true,
              disableCookieCache: true,
            }));
        return auth && !auth.credential
          ? `${this.app.appName}:${auth.user.id}`
          : undefined;
      },
    }));
  }
}

const definition: AppRuntimeDefinition = defineAppRuntime({
  createAppConfig(context) {
    const config = new AppConfig();
    if (context.configPath) {
      config.loadFile(context.paths.root(context.configPath));
    }
    return config;
  },
  defaultConfigs: defaultAppConfigs({
    api: defineApiConfig(),
    app: defineAppConfig<AppIdentityConfig>({
      defaults: {
        name: 'main',
        publicBasePath: '/main',
        internalBasePath: '',
        publicApiUrl: '/main/api',
        publicOrigin: 'http://localhost',
      },
    }),
    approvals: defineApprovalsConfig(),
    audit: defineAuditConfig(),
    auth: defineAuthConfig({
      defaults: {
        secret: 'approval-flows-integration-tests-local-auth-secret',
        trustedOrigins: ['http://localhost'],
        emailAndPassword: { enabled: true, autoSignIn: true },
        session: { storeSessionInDatabase: true },
      },
    }),
    authorization: defineAppConfig<AuthorizationConfig>({
      defaults: { permissionSets: { rootSet: 'root', defaultSet: 'member' } },
    }),
    caching: defineAppConfig({
      defaults: {
        default: 'memory',
        providers: { memory: { driver: 'memory' } },
      },
    }),
    concurrency: defineConcurrencyConfig(),
    database: defineAppDatabaseConfig(() => ({
      default: 'main',
      connections: {},
    })),
    drive: defineDriveConfig(({ paths }) => ({
      default: 'local',
      disks: {
        local: {
          driver: 'fs',
          location: paths.storage(),
          visibility: 'private',
        },
      },
    })),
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
    notification: defineMailChannelsConfig({
      defaults: {
        channels: { webPush: { type: 'web-push', provider: 'web-push' } },
      },
    }),
    push: pushConfig,
    queue: defineAppConfig({
      defaults: ({ paths }) => ({
        backends: {
          memory: {
            adapter: 'inMemory',
            persistence: { path: paths.storage('queue') },
          },
        },
      }),
    }),
    snowflake: defineAppConfig({ defaults: { workerId: 1 } }),
    users: defineUsersConfig(),
  }),
  locales: {
    'en-US': () => Promise.resolve({}),
    'zh-CN': () => Promise.resolve({}),
  },
  routes: [],
  serviceProviders: [FixtureIdempotencyProvider],
  plugins: defineServerPlugins([
    concurrency,
    authentication,
    authorization,
    users,
    notification,
    notificationInApp,
    notificationProviders,
    webPush,
    file,
    plugin,
  ]),
});

export function createApprovalFlowsTestServer(
  configure?: (app: Application) => void,
  firstConnection?: string,
  withoutNotifications = false,
) {
  const serverDefinition: AppRuntimeDefinition = firstConnection
    ? {
        ...definition,
        defaultConfigs: Object.assign(
          (
            context: Parameters<
              NonNullable<AppRuntimeDefinition['defaultConfigs']>
            >[0],
          ) => {
            const defaults = definition.defaultConfigs!(context);
            const database = defaults.database as AppDatabaseConfig;
            return {
              ...defaults,
              database: {
                ...database,
                default: undefined,
                connections: { [firstConnection]: database.connections.main },
              },
            };
          },
          { sections: definition.defaultConfigs?.sections },
        ),
      }
    : withoutNotifications
      ? {
          ...definition,
          plugins: defineServerPlugins([
            concurrency,
            authentication,
            authorization,
            users,
            file,
            plugin,
          ]),
        }
      : definition;
  return defineStandaloneServer({
    rootDir: import.meta.dirname,
    appRuntime: serverDefinition,
    createServer: async (scope) => {
      const resolved = await resolveAppRuntime(serverDefinition, scope);
      const app = createAppFromRuntime(resolved);
      app.addServiceProvider(DatabaseProvider);
      app.addServiceProvider(I18nProvider);
      app.addServiceProvider(LoggingProvider);
      app.addServiceProvider(CachingProvider);
      app.addServiceProvider(IdGeneratorProvider);
      app.addServiceProvider(SecretsProvider);
      app.addServiceProvider(DriveProvider);
      app.addServiceProvider(QueueServiceProvider, {
        nodeEnv: resolved.env.NODE_ENV,
      });
      app.addServiceProvider(JobExecutorServiceProvider, {
        nodeEnv: resolved.env.NODE_ENV,
      });
      app.addServiceProvider(MessageBrokerServiceProvider);
      app.addHttpMiddleware(i18nHttpMiddleware);
      app.addRuntimeContributions(resolved);
      app.addServiceProvider(AuditProvider);
      configure?.(app);
      return startApplicationInScope(scope, app);
    },
  });
}

/** The configuration every application test starts from. */
export const testConfig = {
  auth: { secret: 'approval-flows-integration-tests-local-auth-secret' },
  approvals: {},
  notification: { channels: { inbox: { type: 'in-app' } } },
  logging: {
    level: 'error',
    file: { enabled: false },
    console: { enabled: false },
  },
};
