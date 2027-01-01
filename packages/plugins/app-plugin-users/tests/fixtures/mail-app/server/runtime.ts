import { defineMailersConfig } from '@nocobase/app-server/mailers/config';
// A minimal application laid out the way a generated one is: its configuration file is the deployment's, and its
// database configuration names no connection of its own, so every database it opens is one a test provisioned.
import {
  AppConfig,
  configStoreRegistryToken,
  defaultAppConfigs,
  defineAppConfig,
  type AppIdentityConfig,
} from '@nocobase/app-server/config';
import { defineAppDatabaseConfig } from '@nocobase/app-server/database';
import {
  defineServerPlugins,
  type AppPluginApplication,
} from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  joinBasePath,
  normalizeBasePath,
  resolveAppNameFromBasePath,
} from '@nocobase/app-server/support';
import {
  defineAppRuntime,
  type AppRuntimeDefinition,
} from '@nocobase/app-server/runtime';

import authenticationPlugin, {
  defineAuthConfig,
} from '@nocobase/app-plugin-authentication/server';
import { defineUsersConfig } from '../../../../server/config.js';
import acceptInvitation from '../../../../server/routes/invitations/accept.js';
import usersPlugin from '../../../../server/plugin.js';

/**
 * A configuration store in this process's memory, which a test selects with `config.store.type: memory` to save
 * settings the way a settings page does.
 */
class MemoryConfigStoreProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = 'mail-app-fixture-config-store';
  public override register(): void {
    let snapshot = { revision: '0', entries: {} as Record<string, unknown> };
    this.app.container
      .resolve(configStoreRegistryToken)
      .register('memory', () => ({
        name: 'memory',
        shared: false,
        read: async () => snapshot,
        write: async (changes) => {
          const entries = { ...snapshot.entries };
          for (const change of changes)
            if (change.op === 'set') entries[change.path] = change.value;
            else delete entries[change.path];
          snapshot = {
            revision: String(Number(snapshot.revision) + 1),
            entries,
          };
          return snapshot;
        },
      }));
  }
}

const appRuntime: AppRuntimeDefinition = defineAppRuntime({
  createAppConfig: (context) => {
    const config = new AppConfig();
    const configPath =
      context.configPath ?? context.environment.APP_CONFIG_FILE;
    if (configPath) config.loadFile(context.paths.root(configPath));
    return config;
  },
  defaultConfigs: defaultAppConfigs({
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
          publicOrigin: 'http://localhost',
        };
      },
    }),
    mailers: defineMailersConfig(),
    users: defineUsersConfig(),
    auth: defineAuthConfig({
      defaults: {
        secret: 'synthetic-auth-secret-at-least-32-characters',
        emailAndPassword: { enabled: true },
        passwordReset: { enabled: true },
      },
    }),
    // Legacy input only; no notification plugin or configuration helper is needed.
    notification: defineAppConfig({ defaults: { channels: {} } }),
    caching: defineAppConfig({
      defaults: {
        default: 'memory',
        providers: { memory: { driver: 'memory' } },
      },
    }),
    snowflake: defineAppConfig({ defaults: { workerId: 1 } }),
    database: defineAppDatabaseConfig(() => ({
      default: 'main',
      connections: {},
    })),
  }),
  plugins: defineServerPlugins([
    authenticationPlugin,
    { ...usersPlugin, routes: [acceptInvitation] },
  ]),
  serviceProviders: [MemoryConfigStoreProvider],
  routes: [],
});

export default appRuntime;
