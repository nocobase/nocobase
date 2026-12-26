// A minimal application laid out the way a generated one is, with the demo mode plugin registered. Its database
// configuration names no connection of its own, so every database it opens is one a test provisioned.
import scheduler, {
  defineSchedulerConfig,
} from '@nocobase/app-plugin-scheduler/server';
import {
  AppConfig,
  defaultAppConfigs,
  defineAppConfig,
  type AppIdentityConfig,
} from '@nocobase/app-server/config';
import { defineAppDatabaseConfig } from '@nocobase/app-server/database';
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import {
  joinBasePath,
  normalizeBasePath,
  resolveAppNameFromBasePath,
} from '@nocobase/app-server/support';
import {
  defineAppRuntime,
  type AppRuntimeDefinition,
} from '@nocobase/app-server/runtime';

import demoMode from '../../../../server/index.js';
import { defineDemoModeConfig } from '../../../../server/config.js';
import { fixtureRoutes } from './routes.js';

const appRuntime: AppRuntimeDefinition = defineAppRuntime({
  createAppConfig: (context) => {
    const config = new AppConfig();
    const configPath =
      context.configPath ?? context.environment.APP_CONFIG_FILE;
    if (configPath) config.loadFile(context.paths.root(configPath));
    return config;
  },
  defaultConfigs: defaultAppConfigs({
    scheduler: defineSchedulerConfig(),
    demoMode: defineDemoModeConfig(),
    app: defineAppConfig({
      defaults: ({ routing }): AppIdentityConfig => {
        const publicBasePath = normalizeBasePath(
          routing.publicBasePath || '/main',
        );
        return {
          name:
            routing.name || resolveAppNameFromBasePath(publicBasePath, 'main'),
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
  plugins: defineServerPlugins([demoMode]),
  serviceProviders: [],
  routes: [fixtureRoutes],
});

export default appRuntime;

// Exercise the real pruning provider without adding Scheduler's UI authorization
// or migrations to the other Demo Mode tests.
export const schedulerRuntime = defineAppRuntime({
  ...appRuntime,
  plugins: defineServerPlugins([
    {
      ...scheduler,
      routes: [],
      serviceProviders: scheduler.serviceProviders.filter(
        (provider) => provider.name === 'SchedulerProvider',
      ),
    },
    demoMode,
  ]),
});
