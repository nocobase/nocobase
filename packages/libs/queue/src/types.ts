import type { WorkerOptions } from 'node:worker_threads';

import type {
  WorkerContext,
  WorkerEntry,
  WorkerRpc,
} from '@nocobase/worker-thread';

import type { QueueImplementation } from './runtime.js';

/** The adapters installed in the application; backend packages augment this map. */
export type QueueAdapter = keyof QueueAdapterConnections;

/** Connection option types, keyed by adapter. */
export interface QueueAdapterConnections {
  inMemory: Record<string, never>;
}

/** The connection type of adapter `A`. */
export type QueueConnectionOptions<A extends QueueAdapter> =
  QueueAdapterConnections[A];

/** A job's routing label; BullMQ stores it as `job.name`. */
export type Channel = string;

/** Derives a job ID from the logical queue name, the channel and the original message. */
export type JobIdProducer = (
  queue: string,
  channel: Channel,
  message: unknown,
) => string;

export interface RateLimitOptions {
  /** Jobs every instance together may start per window. */
  readonly max: number;
  /** Window length in milliseconds. */
  readonly duration: number;
}

/**
 * How many finished jobs a queue keeps: `true` removes them at once, `false`
 * keeps all of them, a number keeps that many, and `{ count, age }` bounds by
 * count and by age in seconds.
 */
export type QueueRetentionPolicy =
  boolean | number | { count?: number; age?: number };

/** Retry delay: milliseconds for a fixed delay, or a built-in strategy. */
export type QueueBackoffOptions =
  | number
  | {
      type: 'fixed' | 'exponential';
      delay?: number;
      jitter?: number;
    };

/** One complete queue configuration. Keys never inherit from each other. */
export interface QueueConfigEntry<A extends QueueAdapter = QueueAdapter> {
  readonly adapter: A;
  /** Optional backend-owned selector; interpreted and validated by the implementation. */
  readonly queueBackend?: string;
  /** Backend connection options; Memory accepts no connection. */
  readonly connection?: QueueConnectionOptions<A>;
  /** `inMemory` only: the directory holding the state files. */
  readonly persistence?: { readonly path?: string };
  /** Defaults to the application name. */
  readonly namespace?: string;
  /** Jobs this instance runs at the same time. Defaults to `1`. */
  readonly concurrency?: number;
  /** Written to the backend when set; `null` removes it; omitted leaves it untouched. */
  readonly rateLimit?: RateLimitOptions | null;
  readonly removeOnComplete?: QueueRetentionPolicy;
  readonly removeOnFail?: QueueRetentionPolicy;
  /** Tries per job, the first included. Defaults to `1`. */
  readonly attempts?: number;
  readonly backoff?: QueueBackoffOptions;
  readonly jobIdProducer?: JobIdProducer;
  /** Initialization budget of each queue. Defaults to `10000`. */
  readonly setupTimeoutMs?: number;
  /** Wait for active jobs at shutdown before cancelling them. Defaults to `30000`. */
  readonly shutdownTimeoutMs?: number;
  /** Wait after the shutdown cancellation. Defaults to `5000`. */
  readonly cancellationGraceMs?: number;
}

/**
 * The `queue` configuration section: `default` names a configuration in
 * `backends` used when a queue names none or an unknown one.
 */
export interface QueueConfig {
  readonly default?: string;
  readonly backends?: Readonly<Record<string, QueueConfigEntry>>;
}

/**
 * The structural subset of a logger this package writes to. A pino logger,
 * which `@nocobase/logging` provides, satisfies it.
 */
export interface QueueLogger {
  debug(bindings: Record<string, unknown>, message: string): void;
  info(bindings: Record<string, unknown>, message: string): void;
  warn(bindings: Record<string, unknown>, message: string): void;
  error(bindings: Record<string, unknown>, message: string): void;
}

/**
 * What the application supplies. The package reads neither application
 * settings nor the process environment itself.
 */
export interface QueueServiceDefaults {
  /** The namespace of every configuration that sets none. */
  readonly appName: string;
  /** `persistence.path` of `inMemory` configurations that set none. */
  readonly storagePath: string;
  /** Receives warnings and failures; `console` is used without one. */
  readonly logger?: QueueLogger;
  /** Called once when a queue runs on the built-in memory configuration. */
  readonly onFallback?: () => void;
}

export interface QueueService {
  /** Registers an application-owned implementation before setup freezes registration. */
  registerImplementation(
    adapter: string,
    implementation: QueueImplementation,
  ): void;
  manager(queue: string, configKey?: string): QueueManager;
  producer(queue: string, configKey?: string): QueueProducer;
  consumer(queue: string, configKey?: string): QueueConsumer;
  /** Creates a handler that runs each invocation in its own Node.js Worker. */
  createWorker<
    THandler extends WorkerConsumeHandler<never, never> = WorkerConsumeHandler,
  >(
    entry: WorkerEntry,
    ...args: ModuleWorkerArguments<THandler>
  ): ConsumeHandler<WorkerConsumeMessage<THandler>>;
  createWorker<T = unknown>(
    entry: WorkerEntry,
    options: QueueWorkerOptions<T> & { readonly mode: 'native' },
  ): ConsumeHandler<T>;
  setup(): Promise<void>;
  /** Stops consuming and releases every queue. Safe to call more than once. */
  shutdown(): Promise<void>;
  /**
   * What the service runs on: configured backends by name and adapter, and the queues bound to a backend other than
   * the default. Never includes a backend's options. Optional so that test doubles need not implement it.
   */
  describe?(): QueueDescription;
}

/**
 * Whether a backend's state is visible to every instance of the application (`shared`) or only to the process that
 * holds it (`local`). An implementation that does not declare it is reported as `unknown`.
 */
export type QueueBackendSharing = 'local' | 'shared' | 'unknown';

export interface QueueBackendDescription {
  readonly name: string;
  readonly adapter: string;
  readonly sharing: QueueBackendSharing;
  readonly registered: boolean;
}

export interface QueueSelection {
  /** The logical queue name. */
  readonly consumer: string;
  readonly backend: string;
}

export interface QueueDescription {
  /** The configured default backend; `null` when `queue.default` is unset and the built-in memory backend runs. */
  readonly default: string | null;
  readonly adapter: string;
  readonly sharing: QueueBackendSharing;
  readonly registered: boolean;
  readonly backends: readonly QueueBackendDescription[];
  readonly selections: readonly QueueSelection[];
}

/** Options `manager.configure()` changes on this instance only. */
export type QueueLocalRuntimeOptions = Pick<
  QueueConfigEntry,
  | 'concurrency'
  | 'removeOnComplete'
  | 'removeOnFail'
  | 'attempts'
  | 'backoff'
  | 'jobIdProducer'
>;

export type QueueRuntimeOptions = QueueLocalRuntimeOptions & {
  /** Global across instances; `null` removes it. */
  readonly rateLimit?: RateLimitOptions | null;
};

export interface QueueDrainOptions {
  /** Also removes delayed jobs. Defaults to `false`. */
  readonly delayed?: boolean;
}

export interface QueueManager {
  configure(options: QueueRuntimeOptions): Promise<void>;
  /** Removes waiting jobs of the physical queue, which every instance shares. */
  drain(options?: QueueDrainOptions): Promise<void>;
  /** Signals one job this instance is running; `true` when it was found. */
  cancelJob(jobId: string, reason?: string): boolean;
  /** Signals every job this instance is running for the queue. */
  cancelAllJobs(reason?: string): void;
}

export interface PublishReceipt {
  readonly jobId: string;
}

export interface PublishOptions {
  readonly priority?: number;
  readonly delay?: number;
  readonly attempts?: number;
  readonly backoff?: QueueBackoffOptions;
  readonly removeOnComplete?: QueueRetentionPolicy;
  readonly removeOnFail?: QueueRetentionPolicy;
  readonly jobIdProducer?: JobIdProducer;
}

export interface PublishEntry {
  readonly channel: Channel;
  readonly message: unknown;
}

export interface QueueProducer {
  publish(
    channel: Channel,
    message: unknown,
    options?: PublishOptions,
  ): Promise<PublishReceipt>;
  /** Prepares every entry before writing any of them. */
  publishMany(
    batches: readonly PublishEntry[],
    options?: PublishOptions,
  ): Promise<PublishReceipt[]>;
}

export type ConsumeHandler<T = unknown> = (
  channel: Channel,
  message: T,
  signal: AbortSignal,
) => Promise<void>;

/** The default export of a queue Worker module. */
export type WorkerConsumeHandler<T = unknown, THost = object> = (
  ...args: [...Parameters<ConsumeHandler<T>>, context: WorkerContext<THost>]
) => ReturnType<ConsumeHandler<T>>;

type WorkerConsumeMessage<THandler> = THandler extends (
  channel: Channel,
  message: infer T,
  ...args: never[]
) => Promise<void>
  ? T
  : never;

type WorkerConsumeHost<TContext> =
  NonNullable<TContext> extends {
    readonly host: infer THost extends object;
  }
    ? THost
    : object;

// Compare the callable host surface in the worker context. Its results are
// already asynchronous, which the shared WorkerRpc type also accepts.
type WorkerConsumeRpc<THandler extends WorkerConsumeHandler<never, never>> =
  WorkerRpc<WorkerConsumeHost<Parameters<THandler>[3]>>;

type ModuleWorkerOptions<THandler extends WorkerConsumeHandler<never, never>> =
  Omit<QueueWorkerOptions<WorkerConsumeMessage<THandler>>, 'rpc' | 'mode'> & {
    readonly mode?: 'module';
    readonly rpc?: WorkerConsumeRpc<THandler>;
  };

type ModuleWorkerArguments<
  THandler extends WorkerConsumeHandler<never, never>,
> =
  WorkerRpc extends WorkerConsumeRpc<THandler>
    ? [options?: ModuleWorkerOptions<THandler>]
    : [
        options: ModuleWorkerOptions<THandler> & {
          readonly rpc: WorkerConsumeRpc<THandler>;
        },
      ];

/** The input passed to defineWorker() in native mode. */
export interface QueueWorkerTask<T = unknown> {
  readonly channel: Channel;
  readonly message: T;
}

export interface QueueWorkerOptions<T = unknown> {
  /** Load a default exported consumer, or start a native defineWorker() entry. */
  readonly mode?: 'module' | 'native';
  /** Host capabilities exposed to this worker invocation. */
  readonly rpc?: WorkerRpc;
  /** Native Worker options. Supply transferList only through a per-invocation factory. */
  readonly workerOptions?:
    WorkerOptions | ((channel: Channel, message: T) => WorkerOptions);
}

/** Resolves once every call of the registration already started has settled. */
export type UnregisterHandler = () => Promise<void>;

export interface QueueConsumer {
  consume<T = unknown>(handler: ConsumeHandler<T>): UnregisterHandler;
}
