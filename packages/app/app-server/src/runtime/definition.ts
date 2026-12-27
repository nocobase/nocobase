import { databaseConnectionSecretPaths } from '../database/define-app-database-config.js';
import { resolveDatabaseConfig } from '../database/resolve-config.js';
import type { AppDatabaseConfig } from '../database/types.js';
import type { AppConfigFactory } from '../config/index.js';
import type { ConfigMap } from '@nocobase/config';
import {
  AppConfig,
  defineConfigStoreSettings,
  resolveConfigStoreType,
} from '../config/index.js';
import { CONFIG_STORE_PLUGIN } from '../config/store-config.js';
import { registerBackupConfig } from '../backup/config.js';
import { registerCachingConfig } from '../caching/config.js';
import { registerDriveConfig } from '../drive/config.js';

import type {
  Application,
  ApplicationServiceProviderConstructor,
} from '../application/index.js';
import {
  createConfigContext,
  createAppPaths,
  type ConfigContext,
  type AppPaths,
} from '../config/index.js';
import {
  resolveAppServerPlugins,
  type AppServerPluginLocales,
  type AppServerPlugins,
  type ResolvedAppServerPlugins,
} from '../plugins/index.js';
import type {
  AppApiRouteContribution,
  AppRouteContribution,
} from '../router/index.js';
import {
  resolveAppScopeRuntime,
  type ResolvedAppScopeRuntime,
} from './scope.js';
import type { AppPathOptions, AppScope } from './types.js';

export type AppRuntimeConfig = object;

export interface AppRuntimeConfigContext extends ConfigContext {
  readonly mode?: 'standalone' | 'embedded';
  readonly routing?: ResolvedAppScopeRuntime['routing'];
  readonly plugins?: ResolvedAppServerPlugins;
  readonly appPackageName?: string;
  readonly configPath?: string;
}

export interface ResolvedAppRuntimeConfigContext extends AppRuntimeConfigContext {
  readonly mode: 'standalone' | 'embedded';
  readonly routing: ResolvedAppScopeRuntime['routing'];
  readonly plugins: ResolvedAppServerPlugins;
  readonly appPackageName: string;
  readonly configPath: string | undefined;
}

export interface AppRuntimeDefinition {
  /** Standalone deployment root, absolute or relative to the code root; shared by server and CLI. */
  readonly deploymentRootDir?: string;
  /** Application-owned paths, applied consistently to server and CLI resolution. */
  readonly resolvePaths?: (runtime: ResolvedAppScopeRuntime) => AppPathOptions;
  readonly defaultConfigs?: AppConfigFactory<ConfigMap>;
  readonly createAppConfig: (
    context: ResolvedAppRuntimeConfigContext,
  ) => AppConfig;
  readonly plugins: AppServerPlugins;
  readonly serviceProviders: readonly ApplicationServiceProviderConstructor[];
  readonly routes: readonly AppRouteContribution<Application>[];
  /**
   * API routes that take over routes a plugin or the framework provides: the default export of the generated
   * `server/overrides/index.ts`. See `Application.addApiRouteOverride()`.
   */
  readonly apiRouteOverrides?: readonly AppApiRouteContribution<Application>[];
  readonly locales?: AppServerPluginLocales;
}

export interface AppRuntimeContext extends ResolvedAppScopeRuntime {
  app?: Application;
  readonly scope: AppScope;
  readonly paths: AppPaths;
  readonly plugins: ResolvedAppServerPlugins;
  readonly serviceProviders: readonly ApplicationServiceProviderConstructor[];
  readonly routes: readonly AppRouteContribution<Application>[];
  readonly apiRouteOverrides?: readonly AppApiRouteContribution<Application>[];
  readonly config: AppConfig;
  readonly locales?: AppServerPluginLocales;
}

export type ResolvedAppRuntime = AppRuntimeContext;

export function defineAppRuntime(
  definition: AppRuntimeDefinition,
): AppRuntimeDefinition {
  return Object.freeze({
    ...definition,
    serviceProviders: Object.freeze([...definition.serviceProviders]),
    routes: Object.freeze([...definition.routes]),
    ...(definition.apiRouteOverrides
      ? {
          apiRouteOverrides: Object.freeze([...definition.apiRouteOverrides]),
        }
      : {}),
  });
}

function registerPluginConfigVariants(
  config: AppConfig,
  plugins: ResolvedAppServerPlugins,
): void {
  for (const { definition } of plugins.plugins)
    config.registerConfigVariants(definition.configVariants ?? []);
}

function resolveServerPluginConfigs(
  plugins: ResolvedAppServerPlugins,
): ReadonlyMap<string, AppConfigFactory> {
  const bySection = new Map<
    string,
    Array<{
      readonly packageName: string;
      readonly factory: AppConfigFactory;
      readonly replaces?: string;
    }>
  >();
  for (const { definition } of plugins.plugins) {
    if (!definition.config) continue;
    for (const [section, entry] of Object.entries(definition.config)) {
      const list = bySection.get(section) ?? [];
      list.push({
        packageName: definition.packageName,
        factory: entry.factory,
        replaces: entry.replaces,
      });
      bySection.set(section, list);
    }
  }

  const resolved = new Map<string, AppConfigFactory>();
  for (const [section, candidates] of bySection) {
    if (candidates.length === 1) {
      resolved.set(section, candidates[0].factory);
      continue;
    }
    const byPackage = new Map(
      candidates.map((candidate) => [candidate.packageName, candidate]),
    );
    const replacedBy = new Map<string, string>();
    for (const candidate of candidates) {
      if (
        candidate.replaces === undefined ||
        !byPackage.has(candidate.replaces)
      )
        continue;
      const existingReplacer = replacedBy.get(candidate.replaces);
      if (existingReplacer !== undefined) {
        throw new Error(
          `Server plugin configuration section "${section}" has multiple plugins replacing "${candidate.replaces}": ${existingReplacer}, ${candidate.packageName}.`,
        );
      }
      replacedBy.set(candidate.replaces, candidate.packageName);
    }

    const state = new Map<string, 'visiting' | 'visited'>();
    for (const candidate of candidates) {
      const trail: string[] = [];
      let current: string | undefined = candidate.packageName;
      while (current !== undefined) {
        const currentState = state.get(current);
        if (currentState === 'visited') break;
        if (currentState === 'visiting') {
          const cycleStart = trail.indexOf(current);
          const cycle = [...trail.slice(cycleStart), current];
          throw new Error(
            `Server plugin configuration section "${section}" has circular replaces declarations: ${cycle.join(' -> ')}.`,
          );
        }
        state.set(current, 'visiting');
        trail.push(current);
        const next: string | undefined = byPackage.get(current)?.replaces;
        current = next !== undefined && byPackage.has(next) ? next : undefined;
      }
      for (const name of trail) state.set(name, 'visited');
    }

    const winners = candidates.filter(
      (candidate) => !replacedBy.has(candidate.packageName),
    );
    if (winners.length !== 1) {
      throw new Error(
        `Server plugin configuration section "${section}" is declared by multiple plugins: ${winners.map((winner) => winner.packageName).join(', ')}. Use { factory, replaces } to replace another plugin's section.`,
      );
    }
    resolved.set(section, winners[0].factory);
  }
  return resolved;
}

export async function resolveAppRuntime(
  definition: AppRuntimeDefinition,
  scope: AppScope,
  options: { prepareDatabaseDrivers?: boolean } = {},
): Promise<ResolvedAppRuntime> {
  const resolved = withStandaloneStorageDir(resolveAppScopeRuntime(scope));
  const base = definition.resolvePaths
    ? { ...resolved, paths: definition.resolvePaths(resolved) }
    : resolved;
  const context = createAppRuntimeConfigContext(definition, scope, base);
  const appConfig = definition.createAppConfig(context);
  await appConfig.loadAll();
  registerDriveConfig(appConfig, context.paths.storageDir);
  registerCachingConfig(appConfig);
  registerBackupConfig(appConfig);
  appConfig.defineSections(
    new Map([
      [
        'database',
        {
          validators: [],
          public: [],
          bootstrap: true,
          secret: databaseConnectionSecretPaths,
        },
      ],
    ]),
  );

  const runtime: AppRuntimeContext = {
    ...base,
    scope,
    paths: context.paths,
    plugins: context.plugins,
    serviceProviders: definition.serviceProviders,
    routes: definition.routes,
    ...(definition.apiRouteOverrides
      ? { apiRouteOverrides: definition.apiRouteOverrides }
      : {}),
    config: appConfig,
    locales: definition.locales,
  };
  appConfig.mergeDefaults({
    config: { ...defineConfigStoreSettings(runtime) },
  });
  appConfig.defineSections(
    new Map([['config', defineConfigStoreSettings.rules!]]),
  );
  const pluginConfigs = resolveServerPluginConfigs(context.plugins);
  const hostSections = definition.defaultConfigs?.sections;
  if (pluginConfigs.size > 0) {
    const pluginDefaults: Record<string, unknown> = {};
    const pluginRules = new Map<
      string,
      NonNullable<AppConfigFactory['rules']>
    >();
    for (const [section, factory] of pluginConfigs) {
      // When the host declares a full defineAppConfig section with rules in server/config/,
      // skip the plugin's factory so validators do not run twice and host rules win cleanly.
      if (hostSections?.has(section)) continue;
      pluginDefaults[section] = factory(runtime);
      if (factory.rules) pluginRules.set(section, factory.rules);
    }
    if (Object.keys(pluginDefaults).length > 0) {
      runtime.config.mergeDefaults(pluginDefaults as ConfigMap);
    }
    if (pluginRules.size > 0) {
      runtime.config.defineSections(pluginRules);
    }
  }
  if (definition.defaultConfigs) {
    runtime.config.mergeDefaults(definition.defaultConfigs(runtime));
    if (definition.defaultConfigs.sections) {
      runtime.config.defineSections(definition.defaultConfigs.sections);
    }
  }
  registerPluginConfigVariants(appConfig, context.plugins);
  await appConfig.loadSectionEnvironment(context.environment);
  // The default store needs its plugin and a default database connection. Without them runtime writes stay off; another
  // store the application or the deployment selects is kept, and reported when nothing registers it.
  if (
    resolveConfigStoreType(appConfig) === 'database' &&
    (!context.plugins.plugins.some(
      ({ definition: plugin }) => plugin.packageName === CONFIG_STORE_PLUGIN,
    ) ||
      !appConfig.get('database') ||
      appConfig.get('database.default') === 'none')
  )
    appConfig.mergeDefaults({ config: { store: { type: 'none' } } });
  if (options.prepareDatabaseDrivers !== false)
    await prepareRuntimeDatabaseDrivers(appConfig);
  return runtime;
}

/** Resolve the configured drivers after tools have inspected the merged configuration, before application creation. */
export async function prepareRuntimeDatabaseDrivers(
  config: AppConfig,
): Promise<void> {
  const database = config.get<AppDatabaseConfig>('database');
  if (database && database.default !== 'none') {
    const resolvedDatabase = await resolveDatabaseConfig(database);
    config.mergeDefaults({
      database: {
        drivers: resolvedDatabase.drivers,
        connections: Object.fromEntries(
          Object.entries(resolvedDatabase.connections)
            .filter(
              ([name, connection]) =>
                connection.databaseDriver &&
                !database.connections[name].databaseDriver,
            )
            .map(([name, connection]) => [
              name,
              { databaseDriver: connection.databaseDriver },
            ]),
        ),
      },
    });
  }
}

/**
 * A standalone deployment keeps its data under `APP_STORAGE_DIR` when it is set, so a deployment whose code root is
 * replaced on every release (one release directory per version) keeps one storage directory across them. A relative
 * value resolves from the deployment root, as the default `storage` does. Explicit paths win, and embedded
 * applications always use the volume their host provides.
 */
function withStandaloneStorageDir(
  runtime: ResolvedAppScopeRuntime,
): ResolvedAppScopeRuntime {
  if (runtime.mode !== 'standalone' || runtime.paths.storageDir !== undefined) {
    return runtime;
  }
  const storageDir = runtime.env.APP_STORAGE_DIR?.trim();
  return storageDir
    ? { ...runtime, paths: { ...runtime.paths, storageDir } }
    : runtime;
}

function createAppRuntimeConfigContext(
  definition: AppRuntimeDefinition,
  scope: AppScope,
  runtime: ResolvedAppScopeRuntime,
): ResolvedAppRuntimeConfigContext {
  const paths = createAppPaths(runtime.paths);
  const plugins = resolveAppServerPlugins(paths.rootDir, definition.plugins);

  return {
    ...createConfigContext({ env: runtime.env, paths }),
    mode: runtime.mode,
    routing: runtime.routing,
    plugins,
    appPackageName: plugins.appPackageName,
    configPath: scope.configPath,
  };
}
