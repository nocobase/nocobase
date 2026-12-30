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
import type { ApiError } from '../router/api-error.js';
import type { ConfigReadonlyReason } from './config-rules.js';
import type { AppConfigRules } from './define-app-config.js';
import type { ConfigRestartRequest, ConfigRestartResult } from './restart.js';
import type {
  ConfigNamedEntryGroup,
  ConfigSectionMeta,
} from './named-entries.js';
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

/** A change of the running configuration that has not been made yet. */
export interface AppConfigUpcomingChange {
  /** An `update` saves to the store first. A `reload` applies what the files, the environment and the store hold. */
  readonly kind: 'update' | 'reload';
  /** The store revision an update is saved on top of, or the one a reload applies. */
  readonly revision: string;
  /** The sections that change. */
  readonly namespaces: readonly string[];
  readonly previous: Pick<AppConfigAccessor, 'get'>;
  readonly next: Pick<AppConfigAccessor, 'get'>;
}

/**
 * What became of one upcoming change. `committed`: the store took the update, or the reload was applied. `rolledBack`:
 * it certainly was not. `unknown`: the store failed in a way that leaves open whether it took the update.
 */
export type AppConfigChangeOutcome = 'committed' | 'rolledBack' | 'unknown';

/** Is told, once, what became of the change it was returned for. A failure is reported as a warning. */
export type AppConfigChangeSettled = (
  outcome: AppConfigChangeOutcome,
) => void | Promise<void>;

/**
 * Prepares for a change, which waits for it. When it throws, the change is refused: nothing is saved and the running
 * configuration stays as it is. It must not reload, update or attach the configuration.
 */
export type AppConfigBeforeChangeListener = (
  change: AppConfigUpcomingChange,
) => void | AppConfigChangeSettled | Promise<void | AppConfigChangeSettled>;

export interface AppConfigReloadResult {
  readonly changedNamespaces: readonly string[];
}

export interface ConfigSensitivityContext {
  readonly entries?: Readonly<Record<string, unknown>>;
}

export interface AppConfigAccessor {
  setLogger?(
    logger: Pick<Logger, 'debug'> & Partial<Pick<Logger, 'warn' | 'info'>>,
  ): void;
  attachStore?(
    store?: ConfigStore,
    options?: {
      readonly previewRestart?: boolean;
      readonly allowInvalid?: boolean;
      readonly availableStores?: readonly string[];
    },
  ): Promise<void>;
  desired?(): ConfigMap;
  status?(): AppConfigStatus;
  /** Whether the store supplies this path or any of its descendants. */
  isStored?(path: string): boolean;
  provenance?(path: string): AppConfigProvenance | undefined;
  provenance?(): Readonly<Record<string, AppConfigProvenance>>;
  update?(
    changes: readonly ConfigChange[],
    options: AppConfigUpdateOptions,
  ): Promise<AppConfigUpdateResult>;
  /**
   * The standard `/api` error for an error `update()` or `requestRestart()` threw, or `undefined` for any other. A route
   * that changes the configuration hands it to `apiErrorHandler`: `(await app.config.toApiError(error)) ?? error`.
   */
  toApiError?(error: unknown): Promise<ApiError | undefined>;
  /**
   * Asks the registered restart orchestrator, such as the Host, to restart for the settings this and the other online
   * instances wait for. Throws `ConfigRestartError` without an orchestrator, or when nothing waits and `force` is unset.
   */
  requestRestart?(request: ConfigRestartRequest): Promise<ConfigRestartResult>;
  /** Every leaf with its sources, default and whether a store write can change it. Values are redacted. */
  items?(): readonly AppConfigItem[];
  sectionMetadata?(): readonly ConfigSectionMeta[];
  namedEntries?(): readonly ConfigNamedEntryGroup[];
  /** The rules each section declares, by section name. */
  sectionRules?(): ReadonlyMap<string, AppConfigRules>;
  /** The store revision and hashes of the deployment and environment layers. */
  revisions?(): AppConfigRevisions;
  /** Records a configuration operation, such as a restart request, in the audit log. Never pass values. */
  recordAudit?(event: AppConfigAuditEvent): Promise<void>;
  manifest?(): ConfigManifest;
  preview?(filePath: string): Promise<AppConfigPreview>;
  isSensitive?(
    path: string,
    value?: unknown,
    context?: ConfigSensitivityContext,
  ): boolean;
  conceals?(path: string, value: unknown): boolean;
  /** Whether a stored value must be sealed: a sensitive path or a connection string with a credential. */
  requiresSealing?(
    path: string,
    value?: unknown,
    context?: ConfigSensitivityContext,
  ): boolean;
  /** The part of a path that may be shown, up to the nearest secret parent. */
  publicPath?(path: string): string;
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
  /**
   * Calls `listener` before an update is saved or a reload is applied, whenever that changes the running configuration.
   * A dry run, a change that waits for a restart and the first load do not call it. Use `subscribe` to follow changes;
   * this is for what must be recorded before a change can take effect. An accessor may omit it.
   */
  beforeChange?(listener: AppConfigBeforeChangeListener): () => void;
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

export interface AppConfigRevisions {
  readonly store: string;
  /** A hash of the merged deployment sources; equal on every instance that reads the same deployment configuration. */
  readonly deployment: string;
  /** A hash of the values the environment supplies. */
  readonly env: string;
}

export type AppConfigItemStatus =
  'default' | 'customized' | 'pendingRestart' | 'lockedByEnv' | 'readonly';

/** Where an item's value comes from once the store is left out: code defaults or a named deployment source. */
export type AppConfigBaseSource =
  | { readonly source: 'defaults' }
  | { readonly source: 'deployment'; readonly sourceName: string };

/** One configuration leaf as `app.config.items()` reports it. Every value is redacted. */
export interface AppConfigItem {
  readonly path: string;
  /** `object` is a mapping masked as a whole, because its keys may themselves be credentials. */
  readonly type: 'string' | 'number' | 'boolean' | 'null' | 'array' | 'object';
  /** The value the running instance uses. */
  readonly value: unknown;
  /** The value after a restart, present while the item waits for one. */
  readonly pendingValue?: unknown;
  readonly source: AppConfigProvenance['source'];
  readonly sourceName?: string;
  /** The environment variable, `hostedPolicy` or `runtimeOverride` that supplies the value. */
  readonly variable?: string;
  /** The stored value when a higher layer hides it. */
  readonly storeValue?: unknown;
  readonly shadowedBy?: string;
  /** The value without the store: what `unset --target store` returns to. */
  readonly baseValue?: unknown;
  readonly baseSource?: AppConfigBaseSource;
  /** Whether a store write changes the value the application uses. */
  readonly editable: boolean;
  readonly readonlyReason?: ConfigReadonlyReason;
  /** Whether the store can hold a value for this path, even one a higher layer hides. */
  readonly storeWritable: boolean;
  readonly stored: boolean;
  readonly apply: 'live' | 'restart' | 'restart-all';
  readonly secret: boolean;
  /** Allowed scalar values declared for this field; omitted for secrets. */
  readonly enum?: readonly unknown[];
  readonly status: AppConfigItemStatus;
}

export interface AppConfigAuditEvent {
  readonly action: 'update' | 'restart';
  readonly paths: readonly string[];
  readonly actor?: string;
  /** Operation details without values, such as each path's op or the restart scope. */
  readonly metadata?: Readonly<Record<string, unknown>>;
}

export type AppConfigTakesEffect =
  'now' | 'restart' | 'restartAll' | 'shadowed';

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
  readonly dryRun: boolean;
  /** When the write is visible: `now`, after a restart of this instance or all instances, or never while shadowed. */
  readonly takesEffect: AppConfigTakesEffect;
  /** What to do next, such as the variable that hides the value or the restart it needs. */
  readonly hint: string;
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
  readonly audit?: (event: AppConfigAuditEvent) => void | Promise<void>;
  /** Implements `toApiError()`. */
  readonly toApiError?: (error: unknown) => Promise<ApiError | undefined>;
  /** Implements `requestRestart()`. */
  readonly requestRestart?: (
    request: ConfigRestartRequest,
  ) => Promise<ConfigRestartResult>;
  /**
   * Runs after every update that is not a dry run, whoever called it. `changed` is empty when nothing was written; a
   * failure is reported as a warning and never fails the update.
   */
  readonly afterUpdate?: (event: {
    readonly revision: string;
    readonly changed: readonly string[];
  }) => void | Promise<void>;
  /**
   * Runs after every `reload()`, whether it reconciled changes or refused an invalid snapshot. A failure is logged as
   * a warning and never fails the reload.
   */
  readonly afterReload?: () => void | Promise<void>;
}
