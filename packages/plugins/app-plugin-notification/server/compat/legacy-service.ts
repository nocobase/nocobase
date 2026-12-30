// LEGACY COMPAT ONLY — DO NOT COPY INTO NEW CODE
import type {
  NotificationService,
  NotificationRuntime,
  DeliveryService,
  NotificationNotifyInput,
  NotificationNotifyResult,
  NotificationChannelMap,
  BatchInput,
  BatchResult,
} from '@nocobase/notification';
/** @deprecated Use @nocobase/notification. */
export class LegacyNotificationServiceFacade implements DeliveryService {
  constructor(
    private readonly resolve: () => NotificationService,
    private readonly runtime: () => NotificationRuntime,
  ) {}
  async sendTransient(input: {
    channel: string;
    message: object;
  }): ReturnType<DeliveryService['sendTransient']> {
    return (
      await this.resolve().sendDirect({
        to: { channel: input.channel },
        message: input.message,
      })
    ).results;
  }
  async send(input: BatchInput<NotificationChannelMap>): Promise<BatchResult> {
    const service = this.resolve();
    const entries = Object.entries(input.messages);
    if (
      entries.length !== 1 ||
      input.kind !== undefined ||
      'sendBatch' in service
    )
      return (
        'sendBatch' in service
          ? (service as NotificationRuntime)
          : this.runtime()
      ).sendBatch(input);
    const [channel, message] = entries[0];
    const result = await service.send({
      to: { channel },
      message: message!,
      idempotencyKey: input.idempotencyKey,
      ...(input.source && { source: input.source }),
    });
    return result as BatchResult;
  }
  async notify(
    kind: string,
    input: NotificationNotifyInput,
  ): Promise<NotificationNotifyResult> {
    const { to, channelTypes, ...rest } = input;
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
      ...(send.notificationId && { send: send as BatchResult }),
    };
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
