import {
  appDatabaseStorageExists,
  defaultConnectionName,
  type AppDatabaseConfig,
} from '@nocobase/app-server/database';
import { prepareRuntimeDatabaseDrivers } from '@nocobase/app-server/runtime';
import type {
  AppConfigStoreSettings,
  AppConfigWarning,
} from '@nocobase/app-server/config';
import type { AppCommandContext, AppCommandRuntime } from '../context.ts';

export async function inspectConfigStore(
  runtime: AppCommandRuntime,
  createApp: AppCommandContext['createApp'] | undefined,
  connect = true,
): Promise<readonly AppConfigWarning[]> {
  if (!createApp) return [];
  const { config, paths } = runtime;
  const type =
    config.get<AppConfigStoreSettings>('config')?.store?.type ?? 'none';
  // The store is off by default: nothing is read and there is nothing to report.
  if (type === 'none') return [];
  const database = config.get<AppDatabaseConfig>('database');
  if (type === 'database') {
    if (
      !runtime.plugins?.plugins.some(
        ({ definition }) =>
          definition.packageName === '@nocobase/app-plugin-config',
      )
    ) {
      return config.get('config.store.type') === 'database' &&
        database &&
        database.default !== 'none'
        ? [
            {
              level: 'warning',
              code: 'CONFIG_STORE_DISABLED',
              path: 'config.store.type',
              message:
                'The database configuration store is not registered. Runtime writes are disabled.',
            },
          ]
        : [];
    }
    if (!database || database.default === 'none' || !connect) return [];
    const name = defaultConnectionName(database);
    if (!name) return [];
    try {
      await prepareRuntimeDatabaseDrivers(config);
      if (
        !(await appDatabaseStorageExists(
          config.get<AppDatabaseConfig>('database')!,
          paths,
          name,
        ))
      )
        return [];
    } catch {
      // A missing driver is diagnosed by config check.
      return [];
    }
  }
  try {
    const app = await createApp(runtime);
    try {
      app.registerProviders();
      await app.attachConfigStore({ previewRestart: true });
      return config
        .status()
        .warnings.filter((warning) => warning.code !== undefined);
    } finally {
      await app.shutdown();
    }
  } catch (error) {
    await runtime.app?.shutdown().catch(() => undefined);
    // An invalid configuration was read with the store, exactly as startup would; the caller reports its issues.
    if (
      error instanceof Error &&
      'code' in error &&
      (error.code === 'CONFIG_STORE_FILE_UNDER_HOST' ||
        error.code === 'CONFIG_INVALID')
    )
      throw error;
    return [
      {
        level: 'warning',
        code: 'CONFIG_STORE_UNAVAILABLE',
        path: 'config.store',
        message:
          'Could not read the application configuration store. Verify the database and pending migrations or the configured YAML path.',
      },
    ];
  }
}
