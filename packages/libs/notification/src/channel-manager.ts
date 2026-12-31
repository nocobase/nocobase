import { safeLogError } from './redaction.js';
import { randomUUID } from 'node:crypto';

import type { Logger } from '@nocobase/logging';
import type { ChannelIssue, NotificationContent } from './channel-type.js';
import { NOTIFICATION_PROVIDER_ERROR_CATEGORIES } from './types.js';

import type {
  NotificationAttemptRecord,
  NotificationDeliveryRecord,
  NotificationDeliveryStore,
} from './store.js';
import type {
  NotificationChannel,
  NotificationProvider,
  NotificationProviderErrorCategory,
  NotificationProviderIdentity,
  NotificationProviderSendError,
  ProviderSendResult,
} from './types.js';

/** What `notify()` and test sends use of a channel: see `ChannelInstance.resolveUsers()` and `compose()`. */
export interface ChannelAudience {
  resolveExternalRecipients?(
    addresses: readonly string[],
  ): readonly object[] | Promise<readonly object[]>;
  resolveUsers?(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, readonly object[]>>;
  compose?(content: NotificationContent, recipients: readonly object[]): object;
  recipientKey?(recipient: object): string;
}

export interface ChannelRuntime {
  readonly channel: NotificationChannel;
  readonly provider: NotificationProvider;
  readonly audience?: ChannelAudience;
  /** The channel's configuration problems, as `ChannelInstance.diagnose()` reports them. */
  diagnose?(): readonly ChannelIssue[];
}

export interface ChannelManagerOptions {
  readonly logger: Logger;
  readonly store: NotificationDeliveryStore;
  readonly resolveRuntime?: (type: string) => Promise<void>;
  readonly onDeliveryChanged?: (delivery: NotificationDeliveryRecord) => void;
  readonly leaseMs?: number;
  readonly providerTimeoutMs?: number;
  /** The retry settings, or a function that reads them on each use so a change applies to the next attempt. */
  readonly retry?: RetrySettings | (() => RetrySettings | undefined);
}

interface RetrySettings {
  readonly maxAttempts?: number;
  readonly intervalMs?: number;
}

const DEFAULT_LEASE_MS = 30_000;
const DEFAULT_PROVIDER_TIMEOUT_MS = 20_000;
/** Attempts per delivery when `notification.retry.maxAttempts` is not set. */
export const DEFAULT_MAX_ATTEMPTS = 1;
/** Wait between attempts when `notification.retry.intervalMs` is not set. */
export const DEFAULT_RETRY_INTERVAL_MS = 5_000;

export class ChannelManager {
  private readonly runtimes = new Map<string, ChannelRuntime>();
  /** The sends running on each runtime, so a retired one closes only once they finish. */
  private readonly running = new Map<ChannelRuntime, Set<Promise<unknown>>>();

  constructor(private readonly options: ChannelManagerOptions) {}

  /**
   * Takes channel `name` out of use: new work no longer finds it, sends already running on it finish there, and then
   * its provider is closed.
   */
  async retire(name: string): Promise<void> {
    const runtime = this.runtimes.get(name);
    if (!runtime) return;
    this.runtimes.delete(name);
    const running = this.running.get(runtime);
    if (running) await Promise.allSettled([...running]);
    this.running.delete(runtime);
    try {
      await runtime.provider.close?.();
    } catch (error) {
      this.options.logger.warn(
        {
          event: 'notification.provider.close_failed',
          err: safeLogError(error),
          providerType: runtime.provider.type,
        },
        'Failed to close notification Provider.',
      );
    }
  }

  /** Runs `work` on `runtime`, which a retirement waits for before closing it. */
  private track<T>(
    runtime: ChannelRuntime,
    work: () => Promise<T>,
  ): Promise<T> {
    const promise = work();
    let running = this.running.get(runtime);
    if (!running) {
      running = new Set();
      this.running.set(runtime, running);
    }
    const set = running;
    set.add(promise);
    const done = (): void => {
      set.delete(promise);
    };
    promise.then(done, done);
    return promise;
  }

  register(type: string, runtime: ChannelRuntime): void {
    if (this.runtimes.has(type))
      throw new Error(`Notification Channel "${type}" is already registered.`);
    this.runtimes.set(type, runtime);
  }

  has(type: string): boolean {
    return this.runtimes.has(type);
  }

  type(name: string): string {
    const runtime = this.runtimes.get(name);
    if (!runtime)
      throw new Error(`Notification Channel "${name}" is not enabled.`);
    return runtime.channel.type;
  }

  validateMessage(
    name: string,
    message: unknown,
  ): { readonly message: object; readonly recipients: readonly object[] } {
    const runtime = this.runtimes.get(name);
    if (!runtime)
      throw new Error(`Notification Channel "${name}" is unavailable.`);
    return runtime.channel.validateMessage(message);
  }

  audience(name: string): ChannelAudience | undefined {
    return this.runtimes.get(name)?.audience;
  }

  /** What the channel reports wrong with its configuration; nothing for a channel that is not running. */
  diagnose(name: string): readonly ChannelIssue[] {
    return this.runtimes.get(name)?.diagnose?.() ?? [];
  }

  /** The channel's own log key for `recipient`, when it names one. */
  recipientKey(name: string, recipient: object): string | undefined {
    return this.runtimes.get(name)?.audience?.recipientKey?.(recipient);
  }

  providerIdentities(name: string): readonly NotificationProviderIdentity[] {
    const provider = this.runtimes.get(name)?.provider;
    return provider ? [{ type: provider.type }] : [];
  }

  /** A one-shot path for credentials: deliberately bypasses storage and retries. */
  async sendTransient(
    name: string,
    input: object,
    signal?: AbortSignal,
  ): Promise<readonly ProviderSendResult[]> {
    const runtime = this.runtimes.get(name);
    if (!runtime)
      throw new Error(`Notification Channel "${name}" is unavailable.`);
    return this.track(runtime, () =>
      this.sendTransientOn(runtime, input, signal),
    );
  }

  private async sendTransientOn(
    runtime: ChannelRuntime,
    input: object,
    signal?: AbortSignal,
  ): Promise<readonly ProviderSendResult[]> {
    const { message, recipients } = runtime.channel.validateMessage(input);
    if (!recipients.length)
      throw new Error('At least one notification recipient is required.');
    const notificationId = randomUUID();
    return Promise.all(
      recipients.map(async (recipient): Promise<ProviderSendResult> => {
        const delivery = {
          id: randomUUID(),
          notificationId,
          providerType: runtime.provider.type,
          recipientSnapshot: recipient,
          messageSnapshot: message,
        };
        const prepared = await this.prepare(runtime.channel, delivery, signal);
        if (!prepared.ok)
          return {
            status: 'failed',
            disposition: 'never',
            error: {
              code: 'TRANSIENT_PREPARATION_FAILED',
              category: 'channel',
              message: 'Sensitive notification preparation failed.',
            },
          };
        const result = await this.invoke(
          runtime.provider,
          prepared.value,
          delivery,
          randomUUID(),
          new Date().toISOString(),
          signal,
        );
        // Providers may echo credentials in diagnostics. Do not expose those errors to callers that persist them.
        if (result.status === 'accepted') return { status: 'accepted' };
        const error = {
          code: 'TRANSIENT_DELIVERY_FAILED',
          category:
            result.error.category &&
            NOTIFICATION_PROVIDER_ERROR_CATEGORIES.includes(
              result.error.category,
            )
              ? result.error.category
              : ('unknown' as const),
          message: 'Sensitive notification was not confirmed by the provider.',
        };
        return result.status === 'failed'
          ? { status: 'failed', disposition: 'never', error }
          : { status: 'submission_unknown', error };
      }),
    );
  }

  async send(
    deliveryId: string,
  ): Promise<NotificationDeliveryRecord | undefined> {
    const stored = await this.options.store.getDelivery(deliveryId);
    if (!stored || !isRunnable(stored, await this.options.store.now()))
      return stored;
    let runtime: ChannelRuntime | undefined;
    let unavailable: string | undefined;
    try {
      await this.options.resolveRuntime?.(stored.channelName);
      runtime = this.runtimes.get(stored.channelName);
      if (!runtime)
        unavailable = `Notification Channel "${stored.channelName}" is not enabled.`;
      else if (runtime.channel.type !== stored.channelType)
        unavailable = `Notification Channel "${stored.channelName}" type has changed.`;
      else if (runtime.provider.type !== stored.providerType)
        unavailable = 'The original notification Provider is unavailable.';
    } catch (error) {
      unavailable = error instanceof Error ? error.message : String(error);
    }
    // A send that started on a runtime finishes there, even when the channel changes meanwhile.
    return runtime && !unavailable
      ? this.track(runtime, () => this.sendOn(stored, runtime, undefined))
      : this.sendOn(stored, runtime, unavailable);
  }

  private async sendOn(
    stored: NotificationDeliveryRecord,
    runtime: ChannelRuntime | undefined,
    unavailable: string | undefined,
  ): Promise<NotificationDeliveryRecord | undefined> {
    const leaseToken = randomUUID();
    const claimed = await this.options.store.claimDelivery(
      stored.id,
      leaseToken,
      await this.leaseExpiry(),
    );
    // A custom store must hand back this claim, never a delivery another worker holds now.
    if (claimed?.leaseToken !== leaseToken || claimed.status !== 'preparing')
      return undefined;
    this.changed(claimed);
    if (unavailable || !runtime)
      return this.finishDelivery(claimed, 'failed', {
        code: 'PROVIDER_UNAVAILABLE',
        category: 'configuration',
        message: unavailable ?? 'Notification Channel is unavailable.',
      });

    const lease = this.startHeartbeat(claimed.id, leaseToken);
    try {
      const prepared = await this.prepare(runtime.channel, claimed);
      // Another worker may own the delivery now: it must not be sent from here as well.
      if (lease.signal.aborted) return undefined;
      if (!prepared.ok)
        return this.finishDelivery(claimed, 'failed', prepared.error);
      return await this.submit(runtime, claimed, prepared.value, lease.signal);
    } finally {
      lease.stop();
    }
  }

  async close(): Promise<void> {
    const providers = [...this.runtimes.values()]
      .map((runtime) => runtime.provider)
      .reverse();
    for (const provider of providers) {
      try {
        await provider.close?.();
      } catch (error) {
        this.options.logger.warn(
          {
            event: 'notification.provider.close_failed',
            err: safeLogError(error),
            providerType: provider.type,
          },
          'Failed to close notification Provider.',
        );
      }
    }
    this.runtimes.clear();
  }

  private async prepare(
    channel: NotificationChannel,
    delivery: Pick<
      NotificationDeliveryRecord,
      | 'id'
      | 'notificationId'
      | 'recipientSnapshot'
      | 'messageSnapshot'
      | 'providerType'
    >,
    caller?: AbortSignal,
  ): Promise<
    | { readonly ok: true; readonly value: object }
    | { readonly ok: false; readonly error: NotificationProviderSendError }
  > {
    const controller = new AbortController();
    const signal = caller
      ? AbortSignal.any([caller, controller.signal])
      : controller.signal;
    const timeout = setTimeout(
      () => controller.abort(new Error('Notification preparation timed out.')),
      this.providerTimeoutMs,
    );
    timeout.unref?.();
    try {
      signal.throwIfAborted();
      const value = await Promise.race([
        channel.prepare({
          deliveryId: delivery.id,
          notificationId: delivery.notificationId,
          recipient: delivery.recipientSnapshot,
          message: delivery.messageSnapshot,
          provider: {
            type: delivery.providerType,
          },
          signal,
        }),
        new Promise<never>((_, reject) => {
          signal.addEventListener(
            'abort',
            () =>
              reject(
                signal.reason instanceof Error
                  ? signal.reason
                  : new Error('Notification preparation timed out.'),
              ),
            { once: true },
          );
        }),
      ]);
      return { ok: true, value };
    } catch (error) {
      return { ok: false, error: normalizeError(error, 'channel') };
    } finally {
      clearTimeout(timeout);
    }
  }

  private async submit(
    runtime: ChannelRuntime,
    claimed: NotificationDeliveryRecord,
    prepared: object,
    leaseSignal: AbortSignal,
  ): Promise<NotificationDeliveryRecord | undefined> {
    const provider = runtime.provider;
    if (provider.type !== claimed.providerType)
      return this.finishDelivery(claimed, 'failed', {
        code: 'PROVIDER_UNAVAILABLE',
        message: `Notification Provider "${claimed.providerType}" (${claimed.providerType}) is unavailable.`,
        category: 'configuration',
      });

    const startedAt = await this.options.store.now();
    const retryResolution = claimed.retryResolution;
    const delivery = {
      ...claimed,
      retryResolution,
      providerIdempotency: providerIdempotencyForAttempt(
        provider,
        claimed,
        startedAt,
      ),
    };
    const attempt: NotificationAttemptRecord = {
      id: randomUUID(),
      deliveryId: claimed.id,
      sequence: claimed.attemptCount + 1,
      providerType: provider.type,
      status: 'submitting',
      startedAt,
      retryResolution,
    };
    const started = await this.options.store.startAttempt(
      delivery,
      attempt,
      await this.leaseExpiry(),
    );
    if (!started) return undefined;
    const current = started;

    const submittedAt = await this.options.store.now();
    this.changed(current);
    // The lease was lost while the attempt was recorded: do not submit; recovery reports the attempt as unknown.
    if (leaseSignal.aborted) return undefined;

    const result = await this.invoke(
      provider,
      prepared,
      current,
      attempt.id,
      submittedAt,
      leaseSignal,
    );
    const finishedAt = await this.options.store.now();
    if (result.status === 'accepted') {
      const finished = await this.finishAttemptAndDelivery(
        {
          ...attempt,
          status: 'accepted',
          finishedAt,
          providerMessageId: result.providerMessageId,
        },
        current,
        'accepted',
      );
      this.options.logger.debug(
        {
          event: 'notification.delivery.accepted',
          notificationId: current.notificationId,
          deliveryId: current.id,
          channelName: current.channelName,
          channelType: current.channelType,
          providerType: provider.type,
          attemptId: attempt.id,
          attemptCount: attempt.sequence,
          providerMessageId: result.providerMessageId,
        },
        'Notification Delivery accepted by Provider.',
      );
      return finished;
    }
    if (result.status === 'submission_unknown') {
      return this.finishAttemptAndDelivery(
        {
          ...attempt,
          status: 'unknown',
          finishedAt,
          error: result.error,
        },
        current,
        'unknown',
        result.error,
      );
    }

    const failedAttempt: NotificationAttemptRecord = {
      ...attempt,
      status: 'failed',
      finishedAt,
      error: result.error,
    };
    if (result.disposition === 'same_provider') {
      if (current.attemptCount < this.maxAttempts) {
        const retryAt = new Date(
          Date.parse(finishedAt) + this.retryDelay(result.retryAfterMs),
        ).toISOString();
        return this.finishAttemptAndDelivery(
          failedAttempt,
          current,
          'retrying',
          result.error,
          retryAt,
        );
      }
    }
    return this.finishAttemptAndDelivery(
      failedAttempt,
      current,
      'failed',
      result.error,
    );
  }

  private async invoke(
    provider: NotificationProvider,
    message: object,
    delivery: Pick<NotificationDeliveryRecord, 'id' | 'notificationId'>,
    attemptId: string,
    submittedAt: string,
    leaseSignal?: AbortSignal,
  ): Promise<ProviderSendResult> {
    const controller = new AbortController();
    const signal = leaseSignal
      ? AbortSignal.any([leaseSignal, controller.signal])
      : controller.signal;
    const deadline = new Date(
      Date.parse(submittedAt) + this.providerTimeoutMs,
    ).toISOString();
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const timeoutResult = new Promise<ProviderSendResult>((resolve) => {
      timeout = setTimeout(() => {
        controller.abort(new Error('Notification Provider timed out.'));
        resolve({
          status: 'submission_unknown',
          error: {
            code: 'PROVIDER_TIMEOUT',
            category: 'timeout',
            message: 'Notification Provider result is unknown after timeout.',
          },
        });
      }, this.providerTimeoutMs);
      timeout.unref?.();
    });
    try {
      signal.throwIfAborted();
      return await Promise.race([
        provider.send({
          message,
          notificationId: delivery.notificationId,
          deliveryId: delivery.id,
          attemptId,
          deadline,
          signal,
        }),
        timeoutResult,
      ]);
    } catch (error) {
      return {
        status: 'submission_unknown',
        error: normalizeError(error, 'provider'),
      };
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  }

  private async finishAttemptAndDelivery(
    attempt: NotificationAttemptRecord,
    delivery: NotificationDeliveryRecord,
    status: 'accepted' | 'failed' | 'retrying' | 'unknown',
    error?: NotificationProviderSendError,
    nextRunAt?: string,
  ): Promise<NotificationDeliveryRecord | undefined> {
    const result = await this.options.store.finishAttemptAndDelivery(
      attempt,
      delivery,
      status,
      error,
      nextRunAt,
    );
    if (result) this.changed(result);
    return result;
  }

  private async finishDelivery(
    delivery: NotificationDeliveryRecord,
    status: 'accepted' | 'failed' | 'unknown',
    error?: NotificationProviderSendError,
  ): Promise<NotificationDeliveryRecord | undefined> {
    const result = await this.options.store.finishDelivery(
      delivery,
      status,
      error,
    );
    if (result) this.changed(result);
    return result;
  }

  private changed(delivery: NotificationDeliveryRecord): void {
    this.options.onDeliveryChanged?.(delivery);
  }

  /**
   * Renews the delivery's lease every third of its length. When a renewal finds the lease gone — it expired and another
   * worker recovered or claimed the delivery — the returned signal aborts: this worker does not start sending, and a
   * send in progress gets an aborted signal. Whether a request a provider already passed on can still be withdrawn
   * depends on the provider. A renewal that fails for another
   * reason, such as a lost database connection, is retried on the next tick.
   */
  private startHeartbeat(
    deliveryId: string,
    leaseToken: string,
  ): { readonly signal: AbortSignal; stop(): void } {
    const controller = new AbortController();
    const interval = setInterval(
      (): void => {
        void this.renewHeartbeat(deliveryId, leaseToken).then(
          (renewed) => {
            if (renewed || controller.signal.aborted) return;
            clearInterval(interval);
            this.options.logger.warn(
              { event: 'notification.delivery.lease_lost', deliveryId },
              'Notification Delivery lease was lost; this worker stops delivering it.',
            );
            controller.abort(
              new Error('Notification Delivery lease was lost.'),
            );
          },
          (error: unknown) => {
            this.options.logger.warn(
              {
                event: 'notification.delivery.lease_renew_failed',
                err: safeLogError(error),
                deliveryId,
              },
              'Failed to renew notification Delivery lease.',
            );
          },
        );
      },
      Math.max(1, Math.floor(this.leaseMs / 3)),
    );
    interval.unref?.();
    return {
      signal: controller.signal,
      stop: (): void => clearInterval(interval),
    };
  }

  private retryDelay(retryAfterMs?: number): number {
    if (retryAfterMs !== undefined) return Math.max(0, retryAfterMs);
    return this.retry?.intervalMs ?? DEFAULT_RETRY_INTERVAL_MS;
  }

  private async leaseExpiry(): Promise<string> {
    const now = await this.options.store.now();
    return new Date(Date.parse(now) + this.leaseMs).toISOString();
  }

  private async renewHeartbeat(
    deliveryId: string,
    leaseToken: string,
  ): Promise<boolean> {
    return this.options.store.renewLease(
      deliveryId,
      leaseToken,
      await this.leaseExpiry(),
    );
  }

  private get leaseMs(): number {
    return this.options.leaseMs ?? DEFAULT_LEASE_MS;
  }

  private get providerTimeoutMs(): number {
    return this.options.providerTimeoutMs ?? DEFAULT_PROVIDER_TIMEOUT_MS;
  }

  private get maxAttempts(): number {
    return this.retry?.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
  }

  private get retry(): RetrySettings | undefined {
    const { retry } = this.options;
    return typeof retry === 'function' ? retry() : retry;
  }
}

function providerIdempotencyForAttempt(
  provider: NotificationProvider,
  delivery: NotificationDeliveryRecord,
  startedAt: string,
): NotificationDeliveryRecord['providerIdempotency'] {
  if (isProviderIdempotencyActive(delivery.providerIdempotency, startedAt))
    return delivery.providerIdempotency;
  const idempotency = provider.capabilities?.idempotency;
  if (!idempotency?.supported) return undefined;
  return {
    startedAt,
    ...(idempotency.retentionMs === undefined
      ? {}
      : {
          expiresAt: new Date(
            Date.parse(startedAt) + idempotency.retentionMs,
          ).toISOString(),
        }),
  };
}

function isProviderIdempotencyActive(
  record: NotificationDeliveryRecord['providerIdempotency'],
  now: string,
): boolean {
  return (
    record !== undefined &&
    (record.expiresAt === undefined || record.expiresAt > now)
  );
}

function isRunnable(
  delivery: NotificationDeliveryRecord,
  now: string,
): boolean {
  return (
    delivery.status === 'pending' ||
    (delivery.status === 'retrying' &&
      delivery.nextRunAt !== undefined &&
      delivery.nextRunAt <= now)
  );
}

function normalizeError(
  error: unknown,
  category: NotificationProviderErrorCategory,
): NotificationProviderSendError {
  return {
    category,
    message: error instanceof Error ? error.message : String(error),
  };
}
