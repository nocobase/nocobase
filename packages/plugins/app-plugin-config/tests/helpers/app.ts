import path from 'node:path';

import {
  AppConfig,
  defaultAppConfigs,
  defineAppConfig,
  envString,
} from '@nocobase/app-server/config';
import { defineMailersConfig } from '@nocobase/app-server/mailers/config';
import {
  DatabaseProvider,
  defineAppDatabaseConfig,
} from '@nocobase/app-server/database';
import {
  defineServerPlugins,
  type AppPluginProviderConstructor,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import {
  createAppFromRuntime,
  defineAppRuntime,
  resolveAppRuntime,
  startApplicationInScope,
  type AppScope,
} from '@nocobase/app-server/runtime';
import {
  createStandaloneServer,
  type StandaloneServerOptions,
} from '@nocobase/app-server/node';
import {
  defineSecretsConfig,
  SecretsProvider,
} from '@nocobase/app-server/secrets';

import plugin from '../../server/index.js';

export const rootDir = path.resolve(import.meta.dirname, '../..');
/** The test runtime; `plugins` are registered after the configuration plugin, such as one whose migration moves entries. */
export const defineTestRuntime = (plugins: readonly AppServerPlugin[] = []) =>
  defineAppRuntime({
    plugins: defineServerPlugins([plugin, ...plugins]),
    routes: [],
    serviceProviders: [],
    createAppConfig: ({ configPath }) => new AppConfig().loadFile(configPath!),
    defaultConfigs: defaultAppConfigs({
      app: defineAppConfig(() => ({
        name: 'config-store-test',
        publicBasePath: '',
        internalBasePath: '',
        publicApiUrl: '/api',
      })),
      database: defineAppDatabaseConfig(() => ({
        default: 'main',
        connections: {},
      })),
      secrets: defineSecretsConfig(),
      mailers: defineMailersConfig(),
      feature: defineAppConfig({
        defaults: {
          label: 'deployment',
          level: 'info',
          key: null as string | null,
        },
        writable: true,
        apply: { level: 'live' },
        secret: ['key'],
        env: { APP_FEATURE_LEVEL: envString('level') },
        validate(value, context) {
          if (value.level === 'loud')
            context.error('level', `Use info or debug. Key: ${value.key}`, {
              fix: `Set feature.level to info. Key: ${value.key}`,
            });
        },
      }),
    }),
  });
export const definition = defineTestRuntime();

/** Starts the test application; `providers` are added beside the database and secrets providers. */
export const start = (
  options: StandaloneServerOptions,
  providers: readonly AppPluginProviderConstructor[] = [],
  scopeOverrides?: Partial<AppScope>,
  appRuntime: ReturnType<typeof defineTestRuntime> = definition,
) =>
  createStandaloneServer({
    ...options,
    rootDir,
    paths: {
      ...options.paths,
      rootDir,
      databaseDir: path.join(rootDir, 'tests', 'fixtures', 'database'),
    },
    appRuntime,
    async createServer(scope) {
      const runtime = await resolveAppRuntime(
        appRuntime,
        scopeOverrides ? { ...scope, ...scopeOverrides } : scope,
      );
      const app = createAppFromRuntime(runtime);
      app.addServiceProviders([
        DatabaseProvider,
        SecretsProvider,
        ...providers,
      ]);
      app.addRuntimeContributions(runtime);
      return startApplicationInScope(scope, app);
    },
  });
