// LEGACY COMPAT ONLY — DO NOT COPY INTO NEW CODE
import {
  NotificationError,
  NotificationKindNotFoundError,
  NotificationServiceFacade,
} from '@nocobase/notification';
import type {
  NotificationService,
  NotificationRuntime,
  ProviderSendResult,
  NotificationStatusSnapshot,
  NotificationRetryDeliveryInput,
  NotificationDeliveryStatusSnapshot,
  NotificationStatusChangedFilter,
  NotificationStatusChangedListener,
  NotificationNotifyInput,
  NotificationNotifyResult,
  NotificationChannelMap,
  BatchInput,
  BatchResult,
} from '@nocobase/notification';
/** @deprecated Use NotificationService from @nocobase/notification. Removed in phase 4. */
export interface DeliveryService {
  /** Sends a sensitive message once, in memory only: no history, queue, retries, or durable deduplication. */
  sendTransient(input: {
    readonly channel: string;
    readonly signal?: AbortSignal;
    readonly message: object;
  }): Promise<readonly ProviderSendResult[]>;
  send(input: BatchInput<NotificationChannelMap>): Promise<BatchResult>;
  /**
   * Notifies application users of a registered kind: the kind's channel policies and each person's preferences decide
   * the channels, each channel type turns the users into its own recipients, and the result is one `send()` with its
   * delivery, retries, deduplication and log.
   */
  notify(
    kind: string,
    input: NotificationNotifyInput,
  ): Promise<NotificationNotifyResult>;
  getByIdempotencyKey(
    idempotencyKey: string,
  ): Promise<NotificationStatusSnapshot | undefined>;
  getNotification(
    notificationId: string,
  ): Promise<NotificationStatusSnapshot | undefined>;
  retryDelivery(
    input: NotificationRetryDeliveryInput,
  ): Promise<NotificationDeliveryStatusSnapshot>;
  onStatusChanged(
    filter: NotificationStatusChangedFilter,
    listener: NotificationStatusChangedListener,
  ): () => void;
}

/** @deprecated Use NotificationService from @nocobase/notification. Removed in phase 4. */
export class LegacyNotificationServiceFacade implements DeliveryService {
  constructor(
    private readonly resolve: () => NotificationService,
    private readonly runtime: () => NotificationRuntime,
  ) {}
  async sendTransient(input: {
    channel: string;
    signal?: AbortSignal;
    message: object;
  }): ReturnType<DeliveryService['sendTransient']> {
    return (
      await this.resolve().sendDirect({
        to: { channel: input.channel },
        message: input.message,
        ...(input.signal && { signal: input.signal }),
      })
    ).results;
  }
  async send(input: BatchInput<NotificationChannelMap>): Promise<BatchResult> {
    const service = this.resolve();
    const entries = Object.entries(input.messages);
    if (service instanceof NotificationServiceFacade)
      return service.sendBatch(input);
    if (entries.length !== 1) return this.runtime().sendBatch(input);
    const [channel, message] = entries[0];
    const result = await service.send({
      to: { channel },
      message: message!,
      idempotencyKey: input.idempotencyKey,
      ...(input.kind && { tag: input.kind }),
      ...(input.source && { source: input.source }),
    });
    return result as BatchResult;
  }
  async notify(
    kind: string,
    input: NotificationNotifyInput,
  ): Promise<NotificationNotifyResult> {
    const { to, channelTypes, ...rest } = input;
    try {
      const {
        skipped,
        template: _template,
        ...send
      } = await this.resolve().send({
        ...rest,
        template: kind,
        to: { users: to, ...(channelTypes && { channelTypes }) },
      });
      return {
        kind,
        skipped,
        ...(send.notificationId &&
          send.deliveries.length > 0 && { send: send as BatchResult }),
      };
    } catch (error) {
      if (
        error instanceof NotificationError &&
        error.code === 'NOTIFICATION_TEMPLATE_NOT_FOUND'
      )
        throw new NotificationKindNotFoundError(kind);
      throw error;
    }
  }
  getByIdempotencyKey(
    ...args: Parameters<DeliveryService['getByIdempotencyKey']>
  ): ReturnType<DeliveryService['getByIdempotencyKey']> {
    return this.resolve().getByIdempotencyKey(...args);
  }
  getNotification(
    ...args: Parameters<DeliveryService['getNotification']>
  ): ReturnType<DeliveryService['getNotification']> {
    return this.resolve().getNotification(...args);
  }
  retryDelivery(
    ...args: Parameters<DeliveryService['retryDelivery']>
  ): ReturnType<DeliveryService['retryDelivery']> {
    return this.resolve().retryDelivery(...args);
  }
  onStatusChanged(
    ...args: Parameters<DeliveryService['onStatusChanged']>
  ): ReturnType<DeliveryService['onStatusChanged']> {
    return this.resolve().onStatusChanged(...args);
  }
}
