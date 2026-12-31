import { maskRecipientKey, sanitizeError } from './redaction.js';
import { notificationRequestFingerprint } from './idempotency.js';
import { randomUUID } from 'node:crypto';
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';
import type {
  NotificationService,
  NotificationSendInput,
  NotificationDirectSendInput,
  NotificationSendResult,
  NotificationDirectSendResult,
  StoreOrFactory,
} from './contracts.js';
import type {
  NotificationManagerOptions,
  NotificationChannelMap,
  NotificationLocaleResolver,
  BatchInput,
  BatchResult,
} from './types.js';
import { NotificationManager } from './manager.js';
import { NotificationRegistry } from './registry.js';
import {
  NotificationTemplateRegistry,
  type NotificationTemplateRegistryOptions,
} from './templates.js';
import type { NotificationTemplateStore } from './template-store.js';
import type { NotificationDeliveryStore } from './store.js';
import type { NotificationPreferenceStore } from './preferences.js';
import { NotificationError } from './error.js';
import { NotificationLogs } from './logs.js';
import { resolveNotificationTargetUrl } from './target-url.js';

export const notificationServiceToken: ServiceToken<NotificationService> =
  createServiceToken('@nocobase/notification/service');
export const notificationRuntimeToken: ServiceToken<NotificationRuntime> =
  createServiceToken('@nocobase/notification/runtime');
export const notificationLocaleResolverToken: ServiceToken<NotificationLocaleResolver> =
  createServiceToken('@nocobase/notification/locale-resolver');

function lazy<T extends object>(store: StoreOrFactory<T>) {
  let value: T | undefined;
  return () => (value ??= typeof store === 'function' ? store() : store);
}
type Options = Omit<
  NotificationManagerOptions<NotificationChannelMap>,
  'kinds' | 'store' | 'preferences' | 'database'
> &
  NotificationTemplateRegistryOptions;
export type NotificationRuntime = NotificationManager<NotificationChannelMap>;
export class NotificationServiceFacade implements NotificationService {
  readonly templates: NotificationTemplateRegistry;
  readonly channels: NotificationRegistry;
  readonly logs: NotificationLogs;
  private delivery?: () => NotificationDeliveryStore;
  private preference?: () => NotificationPreferenceStore;
  private template?: () => NotificationTemplateStore;
  private engine?: NotificationManager<NotificationChannelMap>;
  constructor(private readonly options: Options) {
    this.channels = options.registry ?? new NotificationRegistry();
    this.templates = new NotificationTemplateRegistry(options, () =>
      this.required(
        this.template,
        'Call useTemplateStore() before registering a template with channelOverrides, and before start().',
      ),
    );
    this.logs = new NotificationLogs(() => this.required(this.delivery));
  }
  private required<T>(
    factory?: () => T,
    message = 'Configure the notification stores before start().',
  ): T {
    if (!factory)
      throw new NotificationError('NOTIFICATION_STORE_REQUIRED', message);
    return factory();
  }
  private unlocked() {
    if (this.engine?.storesLocked)
      throw new NotificationError(
        'NOTIFICATION_STORE_LOCKED',
        'Configure stores in ServiceProvider.register() or boot() before starting the notification runtime.',
      );
  }
  useDeliveryStore(store: StoreOrFactory<NotificationDeliveryStore>): void {
    this.unlocked();
    this.delivery = lazy(store);
  }
  usePreferenceStore(store: StoreOrFactory<NotificationPreferenceStore>): void {
    this.unlocked();
    this.preference = lazy(store);
  }
  useTemplateStore(store: StoreOrFactory<NotificationTemplateStore>): void {
    this.unlocked();
    const previous = this.template;
    this.template = lazy(store);
    try {
      this.templates.assertStores();
    } catch (error) {
      this.template = previous;
      throw error;
    }
  }
  get manager(): NotificationManager<NotificationChannelMap> {
    const delivery = () => this.required(this.delivery);
    const preference = () => this.required(this.preference);
    return (this.engine ??= new NotificationManager({
      ...this.options,
      registry: this.channels,
      kinds: this.templates,
      get store() {
        return delivery();
      },
      get preferences() {
        return preference();
      },
      logs: this.logs,
    }));
  }
  start(): Promise<void> {
    return this.manager.activate();
  }
  async close(): Promise<void> {
    if (this.engine) await this.engine.close();
    else await this.logs.close();
  }
  getNotification(
    id: string,
  ): ReturnType<NotificationService['getNotification']> {
    return this.manager.getNotification(id);
  }
  getByIdempotencyKey(
    key: string,
  ): ReturnType<NotificationService['getByIdempotencyKey']> {
    return this.manager.getByIdempotencyKey(key);
  }
  retryDelivery(
    ...args: Parameters<NotificationService['retryDelivery']>
  ): ReturnType<NotificationService['retryDelivery']> {
    return this.manager.retryDelivery(...args);
  }
  onStatusChanged(
    ...args: Parameters<NotificationService['onStatusChanged']>
  ): () => void {
    return this.manager.onStatusChanged(...args);
  }
  /** @internal Preserve a single transaction and idempotency key for native batches. */
  sendBatch(input: BatchInput<NotificationChannelMap>): Promise<BatchResult> {
    return this.manager.sendBatch(input);
  }
  send(input: NotificationSendInput): Promise<NotificationSendResult> {
    if ('template' in input) this.templates.assertReliable(input.template);
    return this.reliable(input);
  }
  private validate(
    input: NotificationSendInput | NotificationDirectSendInput,
  ): void {
    if (
      ['content', 'template', 'message'].filter((key) => key in input)
        .length !== 1 ||
      'users' in input.to === 'channel' in input.to
    )
      throw new NotificationError(
        'NOTIFICATION_INVALID_INPUT',
        'Choose one destination and one of template, content or message.',
      );
    if (
      'message' in input &&
      'recipients' in input.to &&
      input.to.recipients?.length
    )
      throw new NotificationError(
        'NOTIFICATION_NATIVE_RECIPIENTS',
        'Specify recipients inside the native message.',
      );
  }
  private async reliable(
    input: NotificationSendInput,
  ): Promise<NotificationSendResult> {
    this.validate(input);
    const { to, target, source, idempotencyKey } = input;
    const kind =
      'template' in input ? input.template : (input.tag ?? 'notification');
    if ('users' in to) {
      const request = {
        to: to.users,
        ...(to.channelTypes && { channelTypes: to.channelTypes }),
        ...(target && { target }),
        ...(source && { source }),
        ...(idempotencyKey !== undefined && { idempotencyKey }),
      };
      const result =
        'template' in input
          ? await this.manager.sendToUsers(kind, {
              ...request,
              ...(input.data && { data: input.data }),
            })
          : 'content' in input
            ? await this.manager.notifyContent(kind, request, input.content)
            : undefined;
      if (!result)
        throw new NotificationError(
          'NOTIFICATION_CHANNEL_REQUIRED',
          'Native messages require a named channel.',
        );
      return {
        deduplicated: false,
        deliveries: [],
        ...result.send,
        ...('template' in input && { template: kind }),
        skipped: result.skipped.map(({ userId, channelType, reason }) => ({
          userId: maskRecipientKey(userId),
          channelType,
          reason,
        })),
      };
    }
    const key = idempotencyKey ?? randomUUID();
    const prepare = async () => {
      const { message } = await this.prepare(input, key, kind);
      return {
        messages: { [to.channel]: message },
        kind,
        idempotencyKey: key,
        ...(source && { source }),
      };
    };
    const result =
      'template' in input
        ? await this.manager.sendTemplateBatch(
            key,
            'template:' +
              notificationRequestFingerprint({
                kind,
                idempotencyKey: key,
                ...(source && { source }),
                messages: {
                  [to.channel]: {
                    data: input.data ?? {},
                    target,
                    recipients: to.recipients ?? [],
                    locale: to.locale,
                  },
                },
              }),
            prepare,
          )
        : await this.sendBatch(await prepare());
    return {
      ...result,
      ...('template' in input && { template: kind }),
      skipped: [],
    };
  }
  private async prepare(
    input: NotificationSendInput | NotificationDirectSendInput,
    key: string,
    kind: string,
  ) {
    if (!('channel' in input.to))
      throw new NotificationError(
        'NOTIFICATION_CHANNEL_REQUIRED',
        'Specify to.channel.',
      );
    const { channel, recipients = [], locale } = input.to;
    const { channels } = this.options.currentConfig?.() ?? this.options.config;
    const config = Object.hasOwn(channels, channel)
      ? channels[channel]
      : undefined;
    const family = (value: (typeof channels)[string]) => {
      const id = 'type' in value ? value.type : value.provider;
      return id ? this.channels.channelType(id)?.messageType : undefined;
    };
    const type = config && family(config);
    if (!type) {
      const candidates = Object.entries(channels).map(
        ([name, value]) =>
          name +
          ' (type: ' +
          (('type' in value ? value.type : value.provider) ?? 'unknown') +
          ', family: ' +
          (family(value) ?? 'unknown') +
          ')',
      );
      throw new NotificationError(
        'NOTIFICATION_CHANNEL_NOT_FOUND',
        'Set to.channel to a configured instance name, not a channel family. Available channels: ' +
          (candidates.join(', ') || 'none'),
        candidates,
      );
    }
    if ('message' in input) return { message: input.message, type };
    const targetUrl = resolveNotificationTargetUrl(input.target, this.options);
    const content =
      'content' in input
        ? input.content
        : await this.templates.render({
            template: input.template,
            locale: locale ?? this.options.defaultLocale?.() ?? 'en-US',
            channelType: type,
            ...(targetUrl && { targetUrl }),
            ...(input.data && { data: input.data }),
          });
    const message = await this.manager.composeMessage(channel, recipients, {
      ...content,
      key,
      kind,
      ...(input.target && { target: input.target }),
      ...(input.source && { source: input.source }),
    });
    return { message, type };
  }
  async sendDirect(
    input: NotificationDirectSendInput,
  ): Promise<NotificationDirectSendResult> {
    if ('source' in input || 'idempotencyKey' in input)
      throw new NotificationError(
        'NOTIFICATION_DIRECT_INVALID',
        'Remove source and idempotencyKey for sendDirect().',
      );
    this.validate(input);
    const { channel } = input.to;
    const started = Date.now();
    const { message, type } = await this.prepare(
      input,
      randomUUID(),
      'template' in input ? input.template : 'notification',
    );
    const results = await this.manager.sendTransient({
      channel,
      message,
      ...(input.signal && { signal: input.signal }),
    });
    const failure =
      results.find((r) => r.status === 'submission_unknown') ??
      results.find((r) => r.status === 'failed');
    this.logs.emit({
      mode: 'direct',
      channel,
      channelType: type,
      ...('template' in input && { template: input.template }),
      recipientCount: results.length,
      ...(failure && { error: sanitizeError(failure.error) }),
      status:
        failure?.status === 'submission_unknown'
          ? 'unknown'
          : failure
            ? 'failed'
            : 'accepted',
      durationMs: Date.now() - started,
      occurredAt: new Date().toISOString(),
    });
    return { channel, results };
  }
}
