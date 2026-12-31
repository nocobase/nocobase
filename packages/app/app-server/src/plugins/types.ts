import type { AppRuntimeLogging } from '../logging/config.js';
import type {
  ServiceContainer,
  ServiceProviderLifecycle,
} from '@nocobase/service-provider';
import type { Hono } from 'hono';
import type {
  AppConfigAccessor,
  AppConfigFactory,
  NormalizedConfigVariant,
} from '../config/index.js';
import type { LocalesContribution } from '@nocobase/i18n';

import type { AppPaths } from '../config/index.js';
import type { AppRouteContribution } from '../router/index.js';
import type { AppServerPluginSnapshot } from './inspect.js';

export interface AppPluginApplication<TConfig = object> {
  /** Current explicit Server registrations, including plugins with no routes or database contributions. Older hosts may omit this snapshot. */
  readonly registeredServerPlugins?: readonly AppServerPluginSnapshot[];
  readonly runtimeLogging?: AppRuntimeLogging;
  /** Where console log records go; set by a command-line host to `stderr`. */
  readonly consoleLogStream?: 'stdout' | 'stderr';
  readonly strictStartup?: boolean;
  readonly appName: string;
  /**
   * Whether this app owns the process it runs in, or is one of several an
   * app host mounted. Optional so an app composed by hand need not state it,
   * and absent means embedded, matching what `Application` itself defaults to.
   */
  readonly mode?: 'standalone' | 'embedded';
  readonly publicBasePath: string;
  /** The application's resolved NODE_ENV; absent when a manually composed app does not supply it. */
  readonly nodeEnv?: string;
  readonly config: AppConfigAccessor & Partial<Record<never, TConfig>>;
  readonly paths: AppPaths;
  readonly router: Hono;
  readonly container: ServiceContainer;
}

export interface AppPluginProviderConstructor<TConfig = object> {
  /** Static requirements, read without constructing the provider. */
  readonly requiredConfigSections?: readonly string[];
  new (app: AppPluginApplication): ServiceProviderLifecycle;
  readonly __config?: TConfig;
}

export interface AppServerDatabaseConnectionContribution {
  readonly migrations?: string;
  readonly seeds?: string;
}

/** Flat tasks retain the default-connection contract; named tasks use App connection names. */
export interface AppServerPluginDatabaseContribution extends AppServerDatabaseConnectionContribution {
  /** Empty entries use database/<connection>/{migrations,seeds} relative to baseDir. */
  readonly connections?: Readonly<
    Record<string, AppServerDatabaseConnectionContribution>
  >;
}

/**
 * @deprecated Job modules are no longer discovered: the field is accepted,
 * ignored, and reported once at startup. Register queue handlers with
 * `queueServiceToken` from a service provider's `boot()` instead.
 */
export interface AppServerPluginQueueContribution {
  readonly jobs?: readonly string[];
}

/** The module a plugin's `locales/index.ts` exports, or a function importing it. */
export type AppServerPluginLocales = LocalesContribution;

/** @deprecated Use {@link AppServerPluginLocales}; `locales` now also accepts the module itself. */
export type AppServerPluginLocalesLoader = AppServerPluginLocales;

export interface AppServerPluginConfigOverride {
  readonly factory: AppConfigFactory;
  /** Explicitly replaces another server plugin's declaration of the same configuration section. */
  readonly replaces?: string;
}

export type AppServerPluginConfigEntry =
  AppConfigFactory | AppServerPluginConfigOverride;

export interface AppServerRegisteredPluginConfigEntry {
  readonly factory: AppConfigFactory;
  readonly replaces?: string;
}

export interface AppServerPluginDefinition<TConfig = object> {
  readonly packageName: string;
  /** Absolute base directory for plugin-local contribution paths. */
  readonly baseDir: string;
  /** Default server configuration sections registered automatically when the host does not override them. */
  readonly config?: Readonly<Record<string, AppServerPluginConfigEntry>>;
  readonly configVariants?: readonly NormalizedConfigVariant[];
  readonly requiredConfigSections?: readonly string[];
  readonly serviceProviders?: readonly AppPluginProviderConstructor<TConfig>[];
  readonly routes?: readonly AppRouteContribution<AppPluginApplication>[];
  readonly database?: AppServerPluginDatabaseContribution;
  /** @deprecated Ignored; see {@link AppServerPluginQueueContribution}. */
  readonly queue?: AppServerPluginQueueContribution;
  readonly locales?: AppServerPluginLocales;
}

export interface AppServerPlugin<TConfig = object> {
  readonly packageName: string;
  /** Absolute base directory for plugin-local contribution paths. */
  readonly baseDir: string;
  readonly config?: Readonly<
    Record<string, AppServerRegisteredPluginConfigEntry>
  >;
  readonly configVariants?: readonly NormalizedConfigVariant[];
  readonly requiredConfigSections?: readonly string[];
  readonly serviceProviders: readonly AppPluginProviderConstructor<TConfig>[];
  readonly routes: readonly AppRouteContribution<AppPluginApplication>[];
  readonly database?: AppServerPluginDatabaseContribution;
  /** @deprecated Ignored; see {@link AppServerPluginQueueContribution}. */
  readonly queue?: AppServerPluginQueueContribution;
  readonly locales?: AppServerPluginLocales;
  readonly __config?: TConfig;
}

export interface AppServerPlugins {
  readonly plugins: readonly AppServerPlugin[];
}

export interface ResolvedAppPlugin {
  readonly packageName: string;
  /** Absolute base directory for plugin-local contribution paths. */
  readonly baseDir: string;
  readonly version: string;
  readonly rootDir: string;
  readonly connections?: Readonly<
    Record<
      string,
      {
        readonly migrationsDirectory?: string;
        readonly seedsDirectory?: string;
      }
    >
  >;
  readonly migrationsDirectory?: string;
  readonly seedsDirectory?: string;
  /** @deprecated Always empty: Job modules are no longer discovered. */
  readonly jobLocations: readonly string[];
}

export interface ResolvedAppServerPlugin {
  readonly definition: AppServerPlugin;
  readonly metadata: ResolvedAppPlugin;
}

export interface ResolvedAppServerPlugins {
  readonly appPackageName: string;
  readonly plugins: readonly ResolvedAppServerPlugin[];
}
