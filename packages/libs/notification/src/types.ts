import type { DatabaseManager } from '@nocobase/db';
import type { JobExecutor } from '@nocobase/jobs';
import type { Logger } from '@nocobase/logging';
import type { ServiceContainer } from '@nocobase/service-provider';
import type { NotificationTarget } from './shared-target.js';
import type { ChannelConfig, ChannelTypeClass } from './channel-type.js';
import type { NotificationPreferenceStore } from './preferences.js';
import type { NotificationRegistry } from './registry.js';
import type { NotificationTemplateRegistry } from './templates.js';
import type {
  NotificationDeliveryStatus,
  NotificationDeliveryStore,
} from './store.js';
import type { NotificationSource } from './source.js';

export interface NotificationChannelSchema {
  readonly recipient: object;
  readonly message: object;
}

/** Providers extend this interface with their recipient/message schema, keyed by Provider identifier. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Public declaration-merging registry populated by Channel packages.
export interface NotificationChannelSchemas {}

type ChannelSchemaForType<T extends string> =
  T extends keyof NotificationChannelSchemas
    ? NotificationChannelSchemas[T] & NotificationChannelSchema
    : NotificationChannelSchema;

export type ConfiguredNotificationChannels<
  T extends Readonly<Record<string, NotificationChannelConfigInput>>,
> = {
  [N in keyof T]: ChannelSchemaForType<
    T[N] extends { readonly type: infer K extends string }
      ? K
      : T[N] extends { readonly provider: infer K extends string }
        ? K
        : string
  >;
};

export type NotificationChannelMap = Record<string, NotificationChannelSchema>;

export interface DeliveryService {
  /** Sends a sensitive message once, in memory only: no history, queue, retries, or durable deduplication. */
  sendTransient(input: {
    readonly channel: string;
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

export interface NotificationExtensionRegistry {
  registerChannelType<
    TConfig extends ChannelConfig,
    TMessage extends object,
    TRecipient extends object,
    TPrepared extends object,
  >(
    Channel: ChannelTypeClass<TConfig, TMessage, TRecipient, TPrepared>,
  ): NotificationExtensionRegistry;
  /** Register a ChannelInstance class with registerChannelType instead. */
  registerChannel(
    definition: NotificationChannelDefinition,
  ): NotificationExtensionRegistry;
  /** Register a ChannelInstance class with registerChannelType instead. */
  registerProvider(
    definition: NotificationProviderDefinition,
  ): NotificationExtensionRegistry;
}

export interface NotificationProviderIdentity {
  readonly type: string;
}

export const NOTIFICATION_NAMESPACE: string =
  '@nocobase/app-plugin-notification';

export interface NotificationI18nText {
  readonly ns: string;
  readonly key: string;
  readonly defaultValue: string;
}

export function notificationI18nText(
  key: string,
  defaultValue: string,
): NotificationI18nText {
  return { ns: NOTIFICATION_NAMESPACE, key, defaultValue };
}

export interface BatchInput<TChannels extends NotificationChannelMap> {
  readonly idempotencyKey: string;
  readonly source?: NotificationSource;
  /** The notification kind this send is for, recorded on the send so the delivery log can be filtered by it. */
  readonly kind?: string;
  readonly messages: Partial<{
    readonly [N in keyof TChannels]: TChannels[N]['message'];
  }>;
}

export interface NotificationNotifyInput {
  /** Required for sender-managed kinds. Select from the declared types, or pass [] for no delivery. Omit for recipient-managed kinds. */
  readonly channelTypes?: readonly string[];
  /** Application user ids. Duplicates are sent once. */
  readonly to: readonly string[];
  /**
   * The values the kind's `content()` renders: JSON values and valid `Date`s. With an `idempotencyKey` they also decide
   * whether a repeat is the same request, so a value that cannot be compared (a `Map`, a class instance, `NaN`…) is
   * refused.
   */
  readonly data?: Readonly<Record<string, unknown>>;
  /** Where opening the notification leads. */
  readonly target?: NotificationTarget;
  /** The record the notification is about. Defaults to the kind's contributor. */
  readonly source?: NotificationSource;
  /**
   * Makes the send happen once: a repeat with the same key returns the first send, even when someone changed a
   * preference in between. Without it every call sends.
   */
  readonly idempotencyKey?: string;
}

/** Why a person was not sent a notification on a channel type. */
export type NotificationSkipReason =
  /** The person turned the channel type off for this kind, or did not turn on one the kind leaves off. */
  | 'preference'
  /** The channel type has no recipient for the person: no address, no enabled device. */
  | 'no_recipient'
  /** No enabled channel of the type is configured that can reach users. */
  | 'no_channel';

/** Each person's chosen language, for `notify()`. */
export interface NotificationLocaleResolver {
  /** The language each listed person chose; people without a choice are left out. */
  resolve(userIds: readonly string[]): Promise<ReadonlyMap<string, string>>;
}

export interface NotificationNotifyResult {
  readonly kind: string;
  /** The send, or `undefined` when nobody had a channel to receive it on. */
  readonly send?: BatchResult;
  readonly skipped: readonly {
    readonly userId: string;
    readonly channelType: string;
    readonly reason: NotificationSkipReason;
  }[];
}

export interface BatchResult {
  readonly notificationId: string;
  readonly idempotencyKey: string;
  readonly deduplicated: boolean;
  readonly status: NotificationStatus;
  readonly deliveries: readonly NotificationDeliveryStatusSnapshot[];
}

export type NotificationStatus =
  'pending' | 'processing' | 'completed' | 'partial' | 'failed' | 'unknown';

export interface NotificationErrorSnapshot {
  readonly code?: string;
  readonly message: string;
  readonly category?: NotificationProviderErrorCategory;
}

export interface NotificationDeliveryStatusSnapshot {
  readonly id: string;
  readonly channelName: string;
  readonly channelType: string;
  readonly provider: NotificationProviderIdentity;
  readonly attemptCount: number;
  readonly status: NotificationDeliveryStatus;
  readonly nextRunAt?: string;
  readonly error?: NotificationErrorSnapshot;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface NotificationStatusSummary {
  readonly total: number;
  readonly pending: number;
  readonly processing: number;
  readonly retrying: number;
  readonly accepted: number;
  readonly failed: number;
  readonly unknown: number;
}

export interface NotificationStatusSnapshot {
  readonly notificationId: string;
  readonly idempotencyKey?: string;
  readonly status: NotificationStatus;
  readonly terminal: boolean;
  readonly requiresAction: boolean;
  readonly updatedAt: string;
  readonly summary: NotificationStatusSummary;
  readonly deliveries: readonly NotificationDeliveryStatusSnapshot[];
}

export interface NotificationStatusChangedEvent extends NotificationStatusSnapshot {
  readonly idempotencyKey: string;
}

export interface NotificationStatusChangedFilter {
  readonly notificationId?: string;
  readonly idempotencyKey?: string;
}

export type NotificationStatusChangedListener = (
  event: NotificationStatusChangedEvent,
) => void | Promise<void>;

export interface NotificationRetryDeliveryInput {
  readonly deliveryId: string;
  readonly reason: string;
  /** The user id of the person who asked for the retry, kept in the retry audit. */
  readonly requestedBy?: string;
}

export interface NotificationProviderConfig {
  /** Use type instead. Application configuration keeps provider as a compatibility alias. */
  readonly provider: string;
  readonly enabled?: boolean;
}

export type NotificationChannelConfig = NotificationProviderConfig;

/** Named channel configuration before normalization for class or legacy extensions. */
export type NotificationChannelConfigInput =
  NotificationChannelConfig | ChannelConfig;

/** Configuration input accepting either type or the deprecated provider alias. */
export interface NotificationConfigInput {
  readonly channels: Readonly<Record<string, NotificationChannelConfigInput>>;
  /**
   * The `jobs` configuration Delivery tasks run on. Omitted, they follow
   * `jobs.default`, like every other consumer of the jobs service.
   */
  readonly jobs?: string;
  readonly retry?: {
    readonly maxAttempts?: number;
    readonly intervalMs?: number;
  };
  /**
   * How often one person may test a channel, retry a delivery, preview a kind or save preferences. Each action not
   * listed keeps its default: 10 tests or retries, or 60 previews or preference saves, per minute.
   */
  readonly rateLimits?: Partial<
    Readonly<Record<NotificationRateLimitedAction, NotificationRateLimit>>
  >;
}

/** A notification route limited per signed-in user. */
export type NotificationRateLimitedAction =
  'channelTest' | 'deliveryRetry' | 'kindPreview' | 'preferencesUpdate';

/** At most `max` requests per person in each window of `windowMs` milliseconds. */
export interface NotificationRateLimit {
  readonly max: number;
  readonly windowMs: number;
}

/** Application configuration with the provider alias populated for legacy readers. */
export interface NotificationConfig extends NotificationConfigInput {
  readonly channels: Readonly<
    Record<string, NotificationChannelConfig & { readonly type?: string }>
  >;
}

export interface NotificationProviderSendError {
  readonly code?: string;
  readonly message: string;
  readonly category?: NotificationProviderErrorCategory;
}

export const NOTIFICATION_PROVIDER_ERROR_CATEGORIES: readonly [
  'authentication',
  'channel',
  'configuration',
  'content',
  'network',
  'provider',
  'rate_limit',
  'recipient',
  'storage',
  'timeout',
  'unknown',
] = [
  'authentication',
  'channel',
  'configuration',
  'content',
  'network',
  'provider',
  'rate_limit',
  'recipient',
  'storage',
  'timeout',
  'unknown',
];

export type NotificationProviderErrorCategory =
  (typeof NOTIFICATION_PROVIDER_ERROR_CATEGORIES)[number];

export function isNotificationProviderErrorCategory(
  value: unknown,
): value is NotificationProviderErrorCategory {
  return NOTIFICATION_PROVIDER_ERROR_CATEGORIES.some(
    (category) => category === value,
  );
}

export type NotificationRetryDisposition = 'never' | 'same_provider';

export type ProviderSendResult =
  | {
      readonly status: 'accepted';
      readonly providerMessageId?: string;
    }
  | {
      readonly status: 'failed';
      readonly error: NotificationProviderSendError;
      readonly disposition: NotificationRetryDisposition;
      readonly retryAfterMs?: number;
    }
  | {
      readonly status: 'submission_unknown';
      readonly error: NotificationProviderSendError;
    };

export interface NotificationProviderSendInput<TMessage = object> {
  readonly message: TMessage;
  readonly notificationId: string;
  readonly deliveryId: string;
  readonly attemptId: string;
  readonly deadline: string;
  readonly signal: AbortSignal;
}

export interface NotificationProvider<TMessage = object> {
  readonly type: string;
  readonly capabilities?: NotificationProviderCapabilities;
  send(
    input: NotificationProviderSendInput<TMessage>,
  ): Promise<ProviderSendResult>;
  close?(): Promise<void>;
}

export interface NotificationProviderCapabilities {
  readonly idempotency:
    | { readonly supported: false }
    | {
        readonly supported: true;
        readonly retentionMs?: number;
      };
}

export interface NotificationChannel<
  TRecipient = object,
  TMessage = object,
  TPrepared = object,
> {
  readonly type: string;
  validateMessage(message: unknown): {
    readonly message: TMessage;
    readonly recipients: readonly TRecipient[];
  };
  prepare(input: {
    readonly deliveryId: string;
    readonly notificationId: string;
    readonly recipient: TRecipient;
    readonly message: TMessage;
    readonly provider: NotificationProviderIdentity;
    readonly signal: AbortSignal;
  }): Promise<TPrepared>;
}

export interface NotificationProviderContext {
  readonly logger: Logger;
  now(): Promise<string>;
}

export interface NotificationChannelContext {
  readonly logger: Logger;
}

/** Implement ChannelInstance and register the class with registerChannelType instead. */
export interface NotificationProviderDefinition<
  TConfig extends NotificationProviderConfig = NotificationProviderConfig,
  TPrepared = object,
> {
  readonly type: TConfig['provider'];
  readonly messageType: string;
  readonly label?: string | NotificationI18nText;
  readonly capabilities?: NotificationProviderCapabilities;
  validateConfig?(config: TConfig): void;
  createProvider(
    context: NotificationProviderContext,
    config: TConfig,
  ): Promise<NotificationProvider<TPrepared>>;
}

/** Implement ChannelInstance and register the class with registerChannelType instead. */
export interface NotificationChannelDefinition<
  TConfig extends NotificationChannelConfig = NotificationChannelConfig,
  TRecipient = object,
  TMessage = object,
  TPrepared = object,
> {
  readonly type: string;
  validateConfig?(config: TConfig): void;
  createChannel(
    context: NotificationChannelContext,
    config: TConfig,
  ): Promise<NotificationChannel<TRecipient, TMessage, TPrepared>>;
}

export interface NotificationManagerOptions<
  _TChannels extends {
    readonly [TType in keyof _TChannels]: NotificationChannelSchema;
  },
> {
  readonly database?: DatabaseManager;
  readonly logs?: import('./logs.js').NotificationLogs;
  /**
   * Runs Delivery tasks. The Manager owns its lifecycle: it registers the
   * Delivery job and sets the executor up on activation, and shuts it down on
   * close.
   */
  readonly executor: JobExecutor;
  readonly logger: Logger;
  readonly config: NotificationConfigInput;
  /**
   * The configuration as it is now, read on each use, so a saved change to the settings that apply live, such as
   * `retry`, takes effect without a restart. Defaults to `config`.
   */
  readonly currentConfig?: () => NotificationConfigInput | undefined;
  readonly registry?: NotificationRegistry;
  readonly container?: ServiceContainer;
  readonly publicOrigin?: string;
  readonly publicBasePath?: string;
  readonly store?: NotificationDeliveryStore;
  /** The notification kinds `notify()` sends; without it `notify()` knows no kind. */
  readonly kinds?: Pick<NotificationTemplateRegistry, 'kind' | 'list' | 'get'> &
    Partial<Pick<NotificationTemplateRegistry, 'assertReliable'>>;
  readonly localeResolver?: () => NotificationLocaleResolver | undefined;
  /** Personal preferences; defaults to the database store. */
  readonly preferences?: NotificationPreferenceStore;
  /** The language `notify()` renders a kind in; defaults to `en-US`. */
  readonly defaultLocale?: () => string;
  readonly reconcileIntervalMs?: number;
  readonly reconcileBatchSize?: number;
  readonly providerTimeoutMs?: number;
  /** How long a channel test waits for its first attempt to end before answering. Defaults to 10 seconds. */
  readonly testResultWaitMs?: number;
  readonly leaseMs?: number;
}
