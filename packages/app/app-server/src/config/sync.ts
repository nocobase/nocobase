import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

/** What one instance tells the others after it writes the configuration store. It never carries a value. */
export interface ConfigChangeEvent {
  readonly revision: string;
  /** The instance or command that wrote; an instance ignores its own events. */
  readonly nodeId: string;
}

export type ConfigChangeListener = (
  event: ConfigChangeEvent,
) => void | Promise<void>;

/**
 * Tells every instance of an application that the configuration store changed. `local` reaches this process only;
 * `shared` reaches every instance through infrastructure they all use, such as Redis.
 */
export interface ConfigChangeNotifier {
  readonly adapter: string;
  readonly sharing: 'local' | 'shared' | 'unknown';
  publish(event: ConfigChangeEvent): Promise<void>;
  subscribe(listener: ConfigChangeListener): () => void;
  shutdown(): Promise<void>;
}

export interface ConfigNotifierFactoryContext {
  /** `<realtime namespace or application name>:config`, so applications sharing a broker stay apart. */
  readonly namespace: string;
  /** The complete `config` section; adapter options live under `config.notifier`. */
  readonly config: Readonly<Record<string, unknown>>;
}

export type ConfigNotifierFactory = (
  context: ConfigNotifierFactoryContext,
) => Omit<ConfigChangeNotifier, 'adapter' | 'sharing'>;

/** Adapters a plugin registers in its `register()`, selected by `config.notifier.adapter`. */
export interface ConfigNotifierRegistry {
  register(
    adapter: string,
    factory: ConfigNotifierFactory,
    options?: { readonly sharing?: 'local' | 'shared' },
  ): void;
  create(
    adapter: string,
    context: ConfigNotifierFactoryContext,
  ): ConfigChangeNotifier;
  has(adapter: string): boolean;
}

export const configNotifierRegistryToken: ServiceToken<ConfigNotifierRegistry> =
  createServiceToken<ConfigNotifierRegistry>(
    '@nocobase/app-server/config-notifier-registry',
  );

/** The application's notifier, created from the selected adapter on first use. */
export const configNotifierToken: ServiceToken<ConfigChangeNotifier> =
  createServiceToken<ConfigChangeNotifier>(
    '@nocobase/app-server/config-notifier',
  );

/** Delivers events to listeners in this process only. */
export function createInProcessConfigNotifier(): Omit<
  ConfigChangeNotifier,
  'adapter' | 'sharing'
> {
  const listeners = new Set<ConfigChangeListener>();
  return {
    async publish(event) {
      for (const listener of [...listeners]) await listener(event);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    shutdown() {
      listeners.clear();
      return Promise.resolve();
    },
  };
}

export function createConfigNotifierRegistry(): ConfigNotifierRegistry {
  const adapters = new Map<
    string,
    { factory: ConfigNotifierFactory; sharing?: 'local' | 'shared' }
  >([
    ['inProcess', { factory: createInProcessConfigNotifier, sharing: 'local' }],
  ]);
  return {
    register(adapter, factory, options = {}) {
      if (typeof adapter !== 'string' || adapter.trim() === '')
        throw new TypeError('A notifier adapter needs a non-empty name.');
      if (adapters.has(adapter))
        throw new Error(
          `Configuration notifier "${adapter}" is already registered.`,
        );
      adapters.set(adapter, { factory, sharing: options.sharing });
    },
    create(adapter, context) {
      const entry = adapters.get(adapter);
      if (!entry)
        throw new Error(
          `config.notifier.adapter "${adapter}" is not registered. Register its Server plugin, or use inProcess.`,
        );
      return {
        ...entry.factory(context),
        adapter,
        sharing: entry.sharing ?? 'unknown',
      };
    },
    has: (adapter) => adapters.has(adapter),
  };
}

export type ConfigRestartScope = 'auto' | 'rolling' | 'all';

/**
 * Restarts instances so settings that need a restart take effect. Nothing registers one by default: a Host or a
 * cluster plugin provides it, and without one the restart operation asks for a manual restart.
 */
export interface RestartOrchestrator {
  restart(request: {
    readonly scope: Exclude<ConfigRestartScope, 'auto'>;
    readonly reason: string;
    readonly paths: readonly string[];
  }): Promise<void>;
}

export const restartOrchestratorToken: ServiceToken<RestartOrchestrator> =
  createServiceToken<RestartOrchestrator>(
    '@nocobase/app-server/restart-orchestrator',
  );

/** One instance's configuration state, as the node status table keeps it. Revisions of other layers are hashes. */
export interface ConfigNodeStatus {
  readonly nodeId: string;
  readonly storeRevision: string;
  readonly deploymentRevision: string;
  readonly envRevision: string;
  readonly pendingRestart: readonly string[];
  readonly pendingRestartAll: readonly string[];
  readonly shadowed: readonly string[];
  readonly errors: readonly {
    readonly reason: string;
    readonly path: string;
  }[];
  readonly startedAt: string;
  readonly reconciledAt: string;
  readonly heartbeatAt: string;
}

/** Reads the shared node status without a running instance, for `config status`. */
export interface ConfigNodeStatusReader {
  storeRevision(): Promise<string>;
  nodes(): Promise<readonly ConfigNodeStatus[]>;
}

export const configNodeStatusReaderToken: ServiceToken<ConfigNodeStatusReader> =
  createServiceToken<ConfigNodeStatusReader>(
    '@nocobase/app-server/config-node-status',
  );

/** A node whose heartbeat is older than this counts as offline. */
export const configNodeOfflineAfterMs: number = 3 * 60_000;

export interface ConfigNodeView extends ConfigNodeStatus {
  readonly online: boolean;
  /** Whether the node runs the latest store revision; a node that refused it with errors never counts. */
  readonly applied: boolean;
}

export interface ConfigStatusWarning {
  readonly code: string;
  readonly message: string;
}

/** The cluster-wide configuration state built from the node status table, for synchronization and `config status`. */
export interface ConfigClusterStatus {
  readonly storeRevision: string;
  readonly notifier: {
    readonly adapter: string;
    readonly sharing: ConfigChangeNotifier['sharing'];
  };
  readonly nodes: {
    readonly total: number;
    readonly online: number;
    readonly applied: number;
    readonly pendingRestart: number;
    readonly errors: number;
  };
  readonly deploymentRevisionDiverged: boolean;
  readonly envRevisionDiverged: boolean;
  readonly items: readonly ConfigNodeView[];
  readonly warnings: readonly ConfigStatusWarning[];
}

export function summarizeConfigNodes(input: {
  readonly storeRevision: string;
  readonly nodes: readonly ConfigNodeStatus[];
  readonly notifier: ConfigClusterStatus['notifier'];
  readonly now?: Date;
}): ConfigClusterStatus {
  const now = (input.now ?? new Date()).getTime();
  const items = [...input.nodes]
    .sort((left, right) => left.nodeId.localeCompare(right.nodeId))
    .map((node): ConfigNodeView => {
      const online =
        now - new Date(node.heartbeatAt).getTime() <= configNodeOfflineAfterMs;
      return {
        ...node,
        online,
        // A node that refused the latest revision records it with errors and keeps running the previous one.
        applied:
          node.storeRevision === input.storeRevision &&
          node.errors.length === 0,
      };
    });
  const online = items.filter((node) => node.online);
  const distinct = (key: 'deploymentRevision' | 'envRevision') =>
    new Set(online.map((node) => node[key])).size > 1;
  const warnings: ConfigStatusWarning[] = [];
  if (input.notifier.sharing === 'local' && online.length > 1)
    warnings.push({
      code: 'CONFIG_NOTIFIER_LOCAL',
      message: `${online.length} instances are online, but the configuration notifier "${input.notifier.adapter}" reaches only its own process. Other instances apply changes at their next poll; register a shared notifier adapter and set config.notifier.adapter to apply them at once.`,
    });
  return {
    storeRevision: input.storeRevision,
    notifier: input.notifier,
    nodes: {
      total: items.length,
      online: online.length,
      applied: online.filter((node) => node.applied).length,
      pendingRestart: online.filter(
        (node) =>
          node.pendingRestart.length > 0 || node.pendingRestartAll.length > 0,
      ).length,
      errors: online.filter((node) => node.errors.length > 0).length,
    },
    deploymentRevisionDiverged: distinct('deploymentRevision'),
    envRevisionDiverged: distinct('envRevision'),
    items,
    warnings,
  };
}
