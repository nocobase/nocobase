import authentication, {
  defineAuthConfig,
} from '@nocobase/app-plugin-authentication/server';
import authorization from '@nocobase/app-plugin-authorization/server';
import {
  AppConfig,
  configStoreRegistryToken,
  defaultAppConfigs,
  defineAppConfig,
  type AppIdentityConfig,
} from '@nocobase/app-server/config';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import { defineAppDatabaseConfig } from '@nocobase/app-server/database';
import { defineMailChannelsConfig } from '@nocobase/app-plugin-notification-providers/config';
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import {
  defineAppRuntime,
  type AppRuntimeDefinition,
} from '@nocobase/app-server/runtime';

import webPush, { pushConfig } from '../../../../server/index.js';
import notification from '@nocobase/app-plugin-notification/server';

/**
 * A configuration store in this process's memory, which a test selects with `config.store.type: memory` to save
 * settings the way Settings › Notifications › Runtime settings does.
 */
class MemoryConfigStoreProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = 'web-push-fixture-config-store';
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

const runtime: AppRuntimeDefinition = defineAppRuntime({
  createAppConfig(context) {
    const config = new AppConfig();
    const configPath =
      context.configPath ?? context.environment.APP_CONFIG_FILE;
    if (configPath) config.loadFile(context.paths.root(configPath));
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
        secret: 'web-push-test-secret-at-least-32-characters',
        trustedOrigins: ['http://localhost'],
        emailAndPassword: { enabled: true, autoSignIn: false },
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
    snowflake: defineAppConfig({ defaults: { workerId: 1 } }),
    notification: defineMailChannelsConfig({
      defaults: { channels: { webPush: { provider: 'web-push' } } },
    }),
    database: defineAppDatabaseConfig(() => ({
      default: 'main',
      connections: {},
    })),
    push: pushConfig,
    secrets: defineAppConfig({
      defaults: { keys: [{ version: 1, key: 'a'.repeat(64) }] },
    }),
  }),
  plugins: defineServerPlugins([
    authentication,
    authorization,
    notification,
    webPush,
  ]),
  serviceProviders: [MemoryConfigStoreProvider],
  routes: [],
});

export default runtime;
