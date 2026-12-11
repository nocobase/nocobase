import {
  configStoreRegistryToken,
  configStoreToken,
  type AppConfigStoreSettings,
  type AppConfigWarning,
} from '@nocobase/app-server/config';
import {
  appDatabaseStorageExists,
  defaultConnectionName,
  type AppDatabaseConfig,
} from '@nocobase/app-server/database';
import { prepareRuntimeDatabaseDrivers } from '@nocobase/app-server/runtime';
import type { AppCommandContext, AppCommandRuntime } from '../context.ts';
import { valueAt } from './config-edit.ts';

export async function inspectConfigStore(
  runtime: AppCommandRuntime,
  createApp: AppCommandContext['createApp'] | undefined,
  connect = true,
  {
    reportInvalid = false,
    previewRestart = false,
  }: {
    /**
     * Report the stored values that differ from the deployment configuration as waiting for a restart, as an instance
     * that started from the deployment configuration alone would. Only `config check` asks for it: other commands show
     * the values an instance starting now would run with.
     */
    readonly previewRestart?: boolean;
    /**
     * Rethrow the configuration error attaching the store raises, as startup would. Only `config check` asks for it;
     * commands that edit the file must still run when the current configuration is invalid, so they can fix it.
     */
    readonly reportInvalid?: boolean;
  } = {},
): Promise<readonly AppConfigWarning[]> {
  if (!createApp) return [];
  const { config, paths } = runtime;
  const type =
    config.get<AppConfigStoreSettings>('config')?.store?.type ?? 'none';
  // A store turned off: nothing is read and there is nothing to report.
  if (type === 'none') return [];
  try {
    const app = await createApp(runtime);
    try {
      app.registerProviders();
      const registry = app.container.has(configStoreRegistryToken)
        ? app.container.resolve(configStoreRegistryToken)
        : undefined;
      const hasStore =
        app.container.has(configStoreToken) || Boolean(registry?.has(type));
      if (!hasStore) {
        if (valueAt(config.layers().overrides, 'config.store.type') !== type)
          return [];
        const available = registry?.list() ?? [];
        const suffix =
          available.length > 0 ? ` (registered: ${available.join(', ')})` : '';
        return [
          {
            level: 'warning',
            code: 'CONFIG_STORE_DISABLED',
            path: 'config.store.type',
            message: `Configuration store "${type}" is not registered${suffix}. Runtime writes are disabled.`,
          },
        ];
      }
      if (registry?.optionsOf(type)?.requiresDatabase) {
        if (!connect) return [];
        const database = config.get<AppDatabaseConfig>('database');
        if (!database || database.default === 'none') return [];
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
      await app.attachConfigStore({ previewRestart });
      return config
        .status()
        .warnings.filter((warning) => warning.code !== undefined);
    } finally {
      await app.shutdown();
    }
  } catch (error) {
    await runtime.app?.shutdown().catch(() => undefined);
    if (
      reportInvalid &&
      error instanceof Error &&
      'code' in error &&
      error.code === 'CONFIG_INVALID'
    )
      throw error;
    return [
      {
        level: 'warning',
        code: 'CONFIG_STORE_UNAVAILABLE',
        path: 'config.store',
        message:
          'Could not read the application configuration store. Verify the configured store backend and any pending database migrations.',
      },
    ];
  }
}
