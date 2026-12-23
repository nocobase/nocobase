import { randomUUID } from 'node:crypto';
import authentication, {
  defineAuthConfig,
  type AuthConfig,
} from '@nocobase/app-plugin-authentication/server';
import authorization from '@nocobase/app-plugin-authorization/server';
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
} from '@nocobase/app-server/database';
import { I18nProvider, i18nHttpMiddleware } from '@nocobase/app-server/i18n';
import { IdGeneratorProvider } from '@nocobase/app-server/id-generator';
import type { AppMessageBrokerConfig } from '@nocobase/app-server/message-broker';
import { MessageBrokerServiceProvider } from '@nocobase/app-server/message-broker';
import { JobExecutorServiceProvider } from '@nocobase/app-server/jobs';
import { LoggingProvider } from '@nocobase/app-server/logging';
import { defineStandaloneServer } from '@nocobase/app-server/node';
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import {
  createAppFromRuntime,
  defineAppRuntime,
  resolveAppRuntime,
  startApplicationInScope,
  type AppRuntimeDefinition,
} from '@nocobase/app-server/runtime';

import concurrency from '@nocobase/app-plugin-concurrency/server';
import users from '@nocobase/app-plugin-users/server';
import department from '../../server/index.js';
import type { AppServerPlugin } from '@nocobase/app-server/plugins';

export function departmentServer(
  plugins: readonly AppServerPlugin[] = [],
  stableFixtureUsers = false,
  apiRouteOverrides?: AppRuntimeDefinition['apiRouteOverrides'],
  fixture?: {
    readonly directory: AppServerPlugin;
    readonly authPlugins: AuthConfig['plugins'];
  },
) {
  let nextUser = 0;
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
          plugins: fixture?.authPlugins,
          ...(stableFixtureUsers
            ? {
                advanced: {
                  database: {
                    generateId: ({ model }) =>
                      model === 'user'
                        ? `department-fixture-identity-${++nextUser}`
                        : randomUUID(),
                  },
                },
              }
            : {}),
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
    }),
    routes: [],
    apiRouteOverrides,
    locales: {
      'en-US': () => Promise.resolve({}),
      'zh-CN': () => Promise.resolve({}),
      'ja-JP': () => Promise.resolve({}),
    },
    serviceProviders: [],
    plugins: defineServerPlugins([
      authentication,
      authorization,
      concurrency,
      users,
      fixture?.directory ?? department,
      ...plugins,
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
      return startApplicationInScope(scope, app);
    },
  }).create;
}
