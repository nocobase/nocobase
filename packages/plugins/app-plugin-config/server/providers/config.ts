import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { configStoreToken } from '@nocobase/app-server/config';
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
    container.singleton(configStoreToken, () =>
      createDatabaseConfigStore({
        connection,
        secrets,
        isSensitive: (path, value) => config.isSensitive?.(path, value) ?? true,
      }),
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
}
