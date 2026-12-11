import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  configNotifierToken,
  configStoreRegistryToken,
  restartOrchestratorToken,
  type AppConfigStoreSettings,
} from '@nocobase/app-server/config';
import { loggingToken } from '@nocobase/app-server/logging';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  createSecretsTableStore,
  secretsServiceToken,
} from '@nocobase/app-server/secrets';

import {
  configEntriesTable,
  configSealingPurpose,
  createDatabaseConfigStore,
} from '../store.js';
import { ConfigSyncService, createNodeStatusReader } from '../sync.js';
import { configSyncToken } from '../tokens.js';

export class ConfigProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-plugin-config';

  public override register(): void {
    const { container, config } = this.app;
    const connection = () =>
      container.resolve(databaseManagerToken).connection();
    const secrets = () =>
      container.has(secretsServiceToken)
        ? container.resolve(secretsServiceToken)
        : undefined;
    // Register a lazy store before the database provider migrates its default connection.
    if (config.get('database.default') === 'none' || !config.get('database'))
      return;
    container.resolve(configStoreRegistryToken).register(
      'database',
      () => {
        // Bind the SQL node-sync service only when this plugin's own `database` registration is selected, so a custom
        // backend registered under another key never starts SQL sync even if its store reports `name: 'database'`.
        if (!container.has(configSyncToken)) {
          container.singleton(configSyncToken, () => {
            const settings = config.get<AppConfigStoreSettings>('config') ?? {};
            const logger = container.has(loggingToken)
              ? container.resolve(loggingToken).getLogger('config')
              : undefined;
            return new ConfigSyncService({
              config: config as ConstructorParameters<
                typeof ConfigSyncService
              >[0]['config'],
              connection,
              notifier: () => container.resolve(configNotifierToken),
              orchestrator: () =>
                container.has(restartOrchestratorToken)
                  ? container.resolve(restartOrchestratorToken)
                  : undefined,
              nodeId: settings.node?.id,
              pollIntervalMs: settings.sync?.pollIntervalMs ?? 30_000,
              logger,
            });
          });
        }
        return createDatabaseConfigStore({
          connection,
          secrets,
          isSensitive: (path, value) =>
            config.requiresSealing
              ? config.requiresSealing(path, value)
              : (config.isSensitive?.(path, value) ?? true),
        });
      },
      {
        requiresDatabase: true,
        createNodeStatusReader: () => createNodeStatusReader(connection),
      },
    );
    // The secrets commands only register providers. Keep rotation registration independent of boot.
    secrets()?.registerStore(
      createSecretsTableStore({
        name: '@nocobase/app-plugin-config',
        table: configEntriesTable,
        key: 'path',
        columns: [
          {
            column: 'sealedValue',
            purpose: configSealingPurpose,
            aad: (row) => [String(row.path)],
          },
        ],
        connection,
      }),
    );
  }

  public override async start(): Promise<void> {
    // configSyncToken is registered only when this plugin's database store registration was selected.
    if (!this.app.container.has(configSyncToken)) return;
    await this.app.container.resolve(configSyncToken).start();
  }

  public override async shutdown(): Promise<void> {
    await this.app.container.resolveIfCreated(configSyncToken)?.shutdown();
  }
}
