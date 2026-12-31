import type { MailResult } from './types.js';

export interface MailExecution<T> {
  /**
   * Settles only when the original work has ended. Work that waited in the queue and never started rejects with a
   * `MailCapacityError` instead.
   */
  readonly completion: Promise<T>;
  readonly signal: AbortSignal;
}

/** Bounds for one transport's submissions. */
export interface MailExecutionLimits {
  /** Submissions running at once. Defaults to 4. */
  readonly concurrency?: number;
  /** Time one running submission may take before it is signalled to stop. Defaults to 20 seconds. */
  readonly timeoutMs?: number;
  /** Submissions that may wait for a free slot. Transports default to 1000; 0 refuses everything beyond `concurrency`. */
  readonly queueSize?: number;
  /** Time a submission may wait for a free slot. Defaults to 60 seconds. */
  readonly queueTimeoutMs?: number;
}

export interface MailSubmitOptions {
  /** The caller's cancellation: a submission still waiting leaves the queue. */
  readonly signal?: AbortSignal | undefined;
  /** Epoch milliseconds after which a waiting submission is refused rather than started. */
  readonly startBy?: number | undefined;
}

export type MailCapacityReason =
  | 'MAIL_QUEUE_FULL'
  | 'MAIL_QUEUE_TIMEOUT'
  | 'MAIL_QUEUE_ABORTED'
  | 'MAIL_TRANSPORT_CLOSED';

/** A submission that never started: it is always safe to submit it again. */
export class MailCapacityError extends Error {
  public constructor(public readonly code: MailCapacityReason) {
    super(
      code === 'MAIL_TRANSPORT_CLOSED'
        ? 'Mail transport is closed.'
        : 'Mail submission capacity unavailable.',
    );
    this.name = 'MailCapacityError';
  }
}

interface Waiter {
  /** Starts the work, or refuses it and answers false when its start-by time has passed. */
  readonly start: () => boolean;
  readonly refuse: (error: MailCapacityError) => void;
}

/**
 * Runs at most `limit` submissions and lets the rest wait in a bounded queue. A slot is released only when the
 * original work has ended, so an expired deadline never creates capacity for work that is still running.
 */
export class MailExecutions {
  private readonly active = new Map<AbortController, Promise<unknown>>();
  private readonly queue: Waiter[] = [];
  private readonly queueSize: number;
  private readonly queueTimeoutMs: number;
  private stopped = false;

  /** Without `queue`, nothing waits: a submission beyond `limit` is refused, as before queues existed. */
  public constructor(
    private readonly limit: number = 4,
    private readonly timeoutMs: number = 20_000,
    queue: { readonly size?: number; readonly timeoutMs?: number } = {},
  ) {
    this.queueSize = queue.size ?? 0;
    this.queueTimeoutMs = queue.timeoutMs ?? 60_000;
    if (
      !Number.isInteger(limit) ||
      limit < 1 ||
      !Number.isInteger(this.queueSize) ||
      this.queueSize < 0 ||
      [timeoutMs, this.queueTimeoutMs].some(
        (ms) => !Number.isInteger(ms) || ms < 1 || ms > 2147483647,
      )
    )
      throw new Error('Invalid mail execution limits.');
  }

  /** The executions of one transport: a queue of up to 1000 submissions waiting up to 60 seconds by default. */
  public static forTransport(limits: MailExecutionLimits = {}): MailExecutions {
    return new MailExecutions(limits.concurrency, limits.timeoutMs, {
      size: limits.queueSize ?? 1000,
      timeoutMs: limits.queueTimeoutMs,
    });
  }

  public get inFlight(): number {
    return this.active.size;
  }

  public get queued(): number {
    return this.queue.length;
  }

  /**
   * Starts `work` now or once a slot frees up. Returns `undefined` when the transport is stopped or the queue is full;
   * nothing was started then either.
   */
  public submit<T>(
    work: (signal: AbortSignal) => Promise<T>,
    options: MailSubmitOptions = {},
  ): MailExecution<T> | undefined {
    if (this.stopped) return undefined;
    const controller = new AbortController();
    const expired = (): boolean =>
      options.startBy !== undefined && Date.now() >= options.startBy;
    // Past its start-by time, a submission is refused even when a slot is free.
    if (expired())
      return {
        completion: Promise.reject(new MailCapacityError('MAIL_QUEUE_TIMEOUT')),
        signal: controller.signal,
      };
    if (this.active.size < this.limit)
      return {
        completion: this.start(controller, work, expired),
        signal: controller.signal,
      };
    if (this.queue.length >= this.queueSize) return undefined;
    let resolve!: (value: T) => void;
    let reject!: (reason: unknown) => void;
    const promise = new Promise<T>((onResolve, onReject) => {
      resolve = onResolve;
      reject = onReject;
    });
    const caller = options.signal;
    const waiter: Waiter = {
      start: () => {
        settle();
        // A slot can free up after the start-by time and before its timer runs: check again before starting.
        if (expired()) {
          reject(new MailCapacityError('MAIL_QUEUE_TIMEOUT'));
          return false;
        }
        this.start(controller, work, expired).then(resolve, reject);
        return true;
      },
      refuse: (error) => {
        settle();
        reject(error);
      },
    };
    const leave = (reason: MailCapacityReason): void => {
      const index = this.queue.indexOf(waiter);
      if (index >= 0) this.queue.splice(index, 1);
      waiter.refuse(new MailCapacityError(reason));
    };
    const wait =
      options.startBy === undefined
        ? this.queueTimeoutMs
        : Math.min(this.queueTimeoutMs, options.startBy - Date.now());
    const timer = setTimeout(() => leave('MAIL_QUEUE_TIMEOUT'), wait);
    timer.unref();
    const aborted = (): void => leave('MAIL_QUEUE_ABORTED');
    caller?.addEventListener('abort', aborted, { once: true });
    const settle = (): void => {
      clearTimeout(timer);
      caller?.removeEventListener('abort', aborted);
    };
    if (caller?.aborted) {
      settle();
      return {
        completion: Promise.reject(new MailCapacityError('MAIL_QUEUE_ABORTED')),
        signal: controller.signal,
      };
    }
    this.queue.push(waiter);
    return { completion: promise, signal: controller.signal };
  }

  private start<T>(
    controller: AbortController,
    work: (signal: AbortSignal) => Promise<T>,
    expired: () => boolean,
  ): Promise<T> {
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    timer.unref();
    // The work starts a microtask later; the start-by time can pass in between, so it is checked once more right before.
    const completion = Promise.resolve().then(() => {
      if (expired()) throw new MailCapacityError('MAIL_QUEUE_TIMEOUT');
      return work(controller.signal);
    });
    this.active.set(controller, completion);
    const cleanup = (): void => {
      clearTimeout(timer);
      this.active.delete(controller);
      // Skip expired submissions until one starts or the queue is empty.
      while (!this.stopped && this.active.size < this.limit) {
        const next = this.queue.shift();
        if (!next || next.start()) break;
      }
    };
    // Observe late failures even when callers have stopped waiting.
    void completion.then(cleanup, cleanup);
    return completion;
  }

  /** Stop admission, refuse queued work and signal cancellation without releasing active work early. */
  public stop(): void {
    this.stopped = true;
    for (const waiter of this.queue.splice(0))
      waiter.refuse(new MailCapacityError('MAIL_TRANSPORT_CLOSED'));
    const errors: unknown[] = [];
    for (const controller of this.active.keys()) {
      try {
        controller.abort();
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length)
      throw new AggregateError(errors, 'Mail execution cancellation failed.');
  }

  /** Observe real completion; the application shutdown boundary owns any time limit. */
  public async wait(): Promise<void> {
    while (this.active.size) {
      await Promise.allSettled([...this.active.values()]);
    }
  }
}

/**
 * Runs `work` through `executions` and turns a submission that never started into a failure that is safe to retry:
 * a full or expired queue, a caller that gave up while waiting, or a transport that is closing.
 */
export async function runMailExecution(
  executions: MailExecutions,
  work: (signal: AbortSignal) => Promise<MailResult>,
  options: MailSubmitOptions,
  closed: () => boolean,
): Promise<MailResult> {
  const execution = executions.submit(work, options);
  if (!execution)
    return capacityFailure(
      closed() ? 'MAIL_TRANSPORT_CLOSED' : 'MAIL_QUEUE_FULL',
    );
  try {
    return await execution.completion;
  } catch (error) {
    if (error instanceof MailCapacityError) return capacityFailure(error.code);
    throw error;
  }
}

function capacityFailure(code: MailCapacityReason): MailResult {
  return {
    status: 'failed',
    disposition: 'same_provider',
    error: {
      code,
      category:
        code === 'MAIL_QUEUE_ABORTED'
          ? 'timeout'
          : code === 'MAIL_TRANSPORT_CLOSED'
            ? 'provider'
            : 'rate_limit',
      message:
        code === 'MAIL_TRANSPORT_CLOSED'
          ? 'Mail transport is closed.'
          : 'Mail submission capacity unavailable.',
    },
  };
}
