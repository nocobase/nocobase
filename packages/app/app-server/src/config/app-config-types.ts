import type { Logger } from '@nocobase/logging';
import type {
  ConfigChange,
  ConfigStore,
  ConfigLoadOptions,
  ConfigMap,
  ConfigParser,
  ConfigProvider,
} from '@nocobase/config';
import type { EnvironmentMapping } from '@nocobase/config/providers/env';
import type { FileProviderOptions } from '@nocobase/config/providers/file';
import type { ConfigManifest } from './config-manifest.js';
import type { ConfigReadonlyReason } from './config-rules.js';
import type { ConfigIssue } from './validation.js';

export interface AppConfigSource {
  readonly provider: ConfigProvider;
  readonly deployment?: Pick<AppConfigDeploymentLayer, 'name' | 'kind'>;
  readonly filePath?: string;
  readonly parser?: ConfigParser;
  readonly options?: ConfigLoadOptions;
}

export type AppConfigFileOptions = FileProviderOptions;

export interface AppConfigChange<TValue> {
  readonly previous: TValue;
  readonly current: TValue;
}

export type AppConfigChangeListener<TValue> = (
  change: AppConfigChange<TValue>,
) => void | Promise<void>;

export interface AppConfigReloadResult {
  readonly changedNamespaces: readonly string[];
}

export interface AppConfigAccessor {
  setLogger?(
    logger: Pick<Logger, 'debug'> & Partial<Pick<Logger, 'warn' | 'info'>>,
  ): void;
  attachStore?(
    store?: ConfigStore,
    options?: { readonly previewRestart?: boolean },
  ): Promise<void>;
  desired?(): ConfigMap;
  status?(): AppConfigStatus;
  provenance?(path: string): AppConfigProvenance | undefined;
  provenance?(): Readonly<Record<string, AppConfigProvenance>>;
  update?(
    changes: readonly ConfigChange[],
    options: AppConfigUpdateOptions,
  ): Promise<AppConfigUpdateResult>;
  manifest?(): ConfigManifest;
  preview?(filePath: string): Promise<AppConfigPreview>;
  isSensitive?(path: string, value?: unknown): boolean;
  assertSeparateStoreFile?(filePath: string): void;
  setRuntimeHooks?(hooks: AppConfigRuntimeHooks): void;
  overrideRuntimeValues?(values: ConfigMap): void;
  mergeDefaults(values: ConfigMap): void;
  get<TValue = unknown>(key: string): TValue | undefined;
  raw(): ConfigMap;
  reload(): Promise<AppConfigReloadResult>;
  /** Issues the sections' declared rules find; an accessor without declared rules may omit it. */
  validate?(options?: {
    readonly storeIndependent?: boolean;
  }): Promise<readonly ConfigIssue[]>;
  /** Checks subscriptions once providers have registered their listeners. */
  subscriptionIssues?(): readonly ConfigIssue[];
  /** Values the sections publish to the browser; an accessor without declared rules may omit it. */
  publicValues?(): ConfigMap;
  /** Every published path in full, such as `auth.emailAndPassword.disableSignUp`. */
  publicPaths?(): readonly string[];
  /**
   * The code defaults and the file and environment overrides the merged configuration came from, for telling where a
   * value was set; an accessor without separate layers may omit it.
   */
  layers?(options?: { readonly redacted?: boolean }): AppConfigLayers;
  /** Every environment variable the sections declare, with the absolute path it sets; an accessor without declared rules may omit it. */
  environmentVariableMappings?(): Readonly<Record<string, EnvironmentMapping>>;
  /**
   * The declared section variables that were set in the environment the configuration was loaded from — the
   * application's own, not the host process's; an accessor without declared rules may omit it.
   */
  loadedEnvironmentVariables?(): readonly string[];
  subscribe<TValue>(
    namespace: string,
    listener: AppConfigChangeListener<TValue>,
  ): () => void;
}

/**
 * Snapshots of the ordered configuration layers. Secrets are masked by default.
 * Legacy overrides combine deployment and environment values.
 */
export interface AppConfigLayers {
  readonly defaults: ConfigMap;
  readonly overrides: ConfigMap;
  readonly file?: ConfigMap;
  readonly deployment?: readonly AppConfigDeploymentLayer[];
  readonly store?: ConfigMap;
  readonly env?: ConfigMap;
}

/** Layers returned by the built-in accessor. Custom accessors may only report defaults and overrides. */
export type ResolvedAppConfigLayers = Required<AppConfigLayers>;

export interface AppConfigDeploymentLayer {
  readonly name: string;
  readonly kind: string;
  readonly values: ConfigMap;
}

export type AppConfigProvenance =
  | { readonly source: 'defaults' | 'store' | 'runtime' }
  | { readonly source: 'deployment'; readonly sourceName: string }
  | { readonly source: 'env'; readonly variable?: string };

export interface AppConfigWarning extends ConfigIssue {
  readonly level: 'warning';
  readonly code?: string;
}

export interface AppConfigStatus {
  readonly revision: string;
  readonly store: { readonly name: string; readonly shared: boolean };
  readonly pendingRestart: readonly string[];
  readonly pendingRestartAll: readonly string[];
  readonly errors: readonly ConfigIssue[];
  readonly warnings: readonly AppConfigWarning[];
}

export interface AppConfigUpdateOptions {
  readonly expectedRevision: string;
  readonly actor?: string;
  readonly dryRun?: boolean;
}

export interface AppConfigUpdateResult {
  readonly revision: string;
  readonly changed: readonly string[];
  readonly applied: readonly string[];
  readonly pendingRestart: readonly string[];
  readonly pendingRestartAll: readonly string[];
  readonly shadowed: readonly {
    readonly path: string;
    readonly variable?: string;
  }[];
  readonly warnings: readonly AppConfigWarning[];
}

export interface AppConfigPathRefusal {
  readonly path: string;
  readonly reason: ConfigReadonlyReason;
}

export interface AppConfigPreview {
  readonly desired: ConfigMap;
  readonly issues: readonly ConfigIssue[];
  /** Paths whose effective value would change at once on reload. */
  readonly applied: readonly string[];
  /** Paths whose new value would wait for the application to restart. */
  readonly pendingRestart: readonly string[];
  /** Paths whose new value would wait for every node of the application to restart. */
  readonly pendingRestartAll: readonly string[];
  /** Paths the previewed file sets whose effective value comes from the store or the environment instead. */
  readonly shadowed: readonly AppConfigShadowedPath[];
}

export interface AppConfigShadowedPath {
  readonly path: string;
  readonly by: 'store' | 'env';
  readonly variable?: string;
}

export interface AppConfigRuntimeHooks {
  readonly hostedLoggingLevel?: boolean;
  readonly audit?: (
    paths: readonly string[],
    actor?: string,
  ) => void | Promise<void>;
}
