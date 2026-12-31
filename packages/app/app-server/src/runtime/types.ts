import type { AppRuntimeLogging } from '../logging/config.js';
import type { EnvMap } from '../config/index.js';
import type { AppConfigAccessor } from '../config/index.js';
import type { ApplicationFetchHandler } from '../application/index.js';
import type { AppWebSocketHandler } from '@nocobase/app-websocket';

export type AppDisposer = () => void | Promise<void>;

export interface AppLifecycle {
  registerDisposer(name: string, dispose: AppDisposer): void;
}

export interface AppServer {
  readonly fetch: ApplicationFetchHandler;
  websocket?: AppWebSocketHandler;
}

/** A restart request for a configuration change that only takes effect once the application restarts. */
export interface AppRestartRequest {
  /** `rolling` restarts nodes one by one, `all` together; a single-node Host treats both the same. */
  readonly scope?: 'auto' | 'rolling' | 'all';
  /** Why the restart was requested, for the Host's log; never configuration values. */
  readonly reason?: string;
  /** The configuration paths waiting for the restart. */
  readonly paths?: readonly string[];
}

/** Accepts a restart and runs it afterwards, so the request that asked for it can still be answered. */
export interface AppRestartOrchestrator {
  restart(request: AppRestartRequest): Promise<{ readonly accepted: true }>;
}

export interface AppInstance extends AppServer {
  readonly config: AppConfigAccessor;
}

export type { AppPathOptions, AppPaths } from '../config/paths.js';
import type { AppPathOptions } from '../config/paths.js';

/**
 * The host-owned runtime boundary passed to an application factory.
 *
 * Hosts may expose additional state, but applications should depend only on
 * this shared contract. Optional members let embedded and standalone hosts
 * provide the information available in their respective runtime modes.
 */
export interface AppScope extends AppLifecycle {
  readonly logging?: AppRuntimeLogging;
  /** The Host owns the deployment configuration. */
  readonly managedConfig?: boolean;
  /**
   * Restarts this application through its Host, when the Host can: a single-node Host sets it for an in-process
   * application, other backends leave it unset.
   */
  readonly restartOrchestrator?: AppRestartOrchestrator;
  /**
   * Where the application's console log records go. A command-line run sets `stderr` so records never mix with the
   * command's own result on stdout; everything else leaves it unset and logs to stdout.
   */
  readonly consoleLogStream?: 'stdout' | 'stderr';
  readonly mode?: 'embedded' | 'standalone';
  readonly id: string;
  readonly appName?: string;
  readonly version?: number;
  readonly basePath: string;
  readonly assetsBasePath?: string;
  readonly clientDir?: string;
  /**
   * Deprecated. App servers should define app-local API routes under `/api`.
   */
  readonly apiBasePath?: string;
  readonly rootDir?: string;
  readonly dataDir?: string;
  /** Optional configuration file path supplied by the host. */
  readonly configPath?: string;
  /** Explicit configuration environment. Embedded Apps default to an empty map. */
  readonly env?: EnvMap;
  /** Fully resolved application paths supplied by the host when available. */
  readonly paths?: AppPathOptions;
  readonly signal?: AbortSignal;
  onBeforeDestroy?(handler: AppDisposer): () => void;
}
