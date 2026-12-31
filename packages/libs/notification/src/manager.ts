import { safeLogError } from './redaction.js';
import { resolveChannelType } from './channel-config.js';
import { ServiceContainer } from '@nocobase/service-provider';
import { NotificationError } from './error.js';
import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';

import {
  ChannelManager,
  DEFAULT_MAX_ATTEMPTS,
  DEFAULT_RETRY_INTERVAL_MS,
} from './channel-manager.js';
import { createDeliveryJob, type DeliveryJobClass } from './delivery-job.js';
import {
  notificationRequestFingerprint,
  notifyRequestFingerprint,
  validateNotificationIdempotencyKey,
} from './idempotency.js';
import { notificationLocaleResolverToken } from './runtime.js';
import type {
  ChannelConfigSummaryItem,
  ChannelErrorGuidance,
  ChannelErrorInput,
  ChannelIssue,
  NotificationContent,
  ChannelSettingsEntry,
  NotificationSettingField,
  NotificationSettingsGroup,
} from './channel-type.js';
import type {
  NotificationPreferenceChange,
  NotificationPreferencesView,
} from './shared-preferences.js';
import { NotificationLogs } from './logs.js';
import { maskRecipientKey } from './redaction.js';
import { resolveNotificationTargetUrl } from './target-url.js';
import {
  validateNotificationSourceDetails,
  type NotificationSource,
} from './source.js';
import type { NotificationKindRuntime } from './templates.js';
import type {
  NotificationTemplateContent,
  NotificationTemplateText,
} from './shared-templates.js';
import {
  DatabaseNotificationPreferenceStore,
  type NotificationPreferenceStore,
} from './preferences.js';
import { NotificationReconcileJob } from './notification-reconcile-job.js';
import {
  createNotificationRegistry,
  type NotificationRegistry,
} from './registry.js';
import { NOTIFICATION_NAMESPACE } from './types.js';
import {
  createDatabaseNotificationDeliveryStore,
  summarizeNotificationDeliveries,
  type NotificationDeliveryRecord,
  type NotificationDeliveryStatus,
  type NotificationErrorRecord,
  type NotificationLogRecord,
  type NotificationRetryResolutionRecord,
  type NotificationDeliveryStore,
} from './store.js';
import type {
  NotificationDeliveryStatusSnapshot,
  NotificationI18nText,
  NotificationChannelConfigInput,
  NotificationConfigInput,
  NotificationManagerOptions,
  NotificationNotifyInput,
  NotificationNotifyResult,
  NotificationProviderIdentity,
  NotificationRetryDeliveryInput,
  BatchInput,
  BatchResult,
  NotificationStatusChangedEvent,
  NotificationStatusChangedFilter,
  NotificationStatusChangedListener,
  NotificationStatusSnapshot,
  ProviderSendResult,
} from './types.js';

/** A configured channel as the settings page lists it. Never carries configuration values beyond the summary. */
export interface NotificationChannelView {
  readonly name: string;
  readonly type: string;
  /** The message family `notify()` and preferences use: `in-app`, `email`, `web-push`, `im`. */
  readonly channelType: string;
  readonly typeLabel?: string | NotificationI18nText;
  readonly contributor?: string;
  readonly enabled: boolean;
  readonly summary: readonly ChannelConfigSummaryItem[];
  /** What an administrator should fix in the channel's configuration; empty when nothing is known to be wrong. */
  readonly issues: readonly {
    readonly message: string | NotificationI18nText;
    /** The test is off until it is fixed. */
    readonly blocksTest: boolean;
    /** The place on the settings page that fixes it, where `{{link}}` appears in the message. */
    readonly link?: ChannelIssue['link'];
  }[];
  /** Whether a test send can reach it: the type composes a message, and reaches users or a fixed group. */
  readonly testable: boolean;
  /** Whether `notify()` can reach users through it. */
  readonly reachesUsers: boolean;
  /** Deliveries in the last 24 hours, by outcome. */
  readonly last24h: {
    readonly accepted: number;
    readonly failed: number;
    readonly pending: number;
    readonly unknown: number;
    /** When the latest of the failed ones failed, as an ISO time; absent without failures. */
    readonly lastFailedAt?: string;
  };
}

/** A channel type an installed plugin provides, as the settings page's channel guide lists it. */
export interface NotificationChannelTypeView {
  readonly type: string;
  /** The message family: `in-app`, `email`, `web-push`, `im`, `sms`. */
  readonly channelType: string;
  readonly typeLabel?: string | NotificationI18nText;
  /** What the settings page edits for a channel of the type; absent when the type declares none. */
  readonly fields?: readonly NotificationSettingField[];
  /** Where the fields are saved, when they belong to an entry of another section. Server side only. */
  readonly settingsEntry?: ChannelSettingsEntry;
  /** Not offered for a new channel. */
  readonly legacy?: boolean;
}

export interface NotificationDeliverySettingsView {
  readonly retry: {
    readonly maxAttempts: number;
    readonly intervalMs: number;
    readonly configured: boolean;
  };
  /** The `jobs` configuration deliveries run on; `undefined` follows `jobs.default`. */
  readonly jobs?: string;
}

/** Why a channel test could not be sent. */
export class NotificationChannelTestError extends Error {
  constructor(
    readonly code:
      | 'NOTIFICATION_CHANNEL_NOT_FOUND'
      | 'NOTIFICATION_CHANNEL_TEST_UNSUPPORTED'
      | 'NOTIFICATION_CHANNEL_NO_RECIPIENT',
    message: string,
  ) {
    super(message);
    this.name = 'NotificationChannelTestError';
  }
}

/** A preference change names a kind or channel type that cannot be chosen. */
export class NotificationPreferenceError extends Error {
  constructor(
    readonly code:
      'NOTIFICATION_PREFERENCE_UNKNOWN' | 'NOTIFICATION_PREFERENCE_REQUIRED',
    readonly index: number,
    message: string,
  ) {
    super(message);
    this.name = 'NotificationPreferenceError';
  }
}

export class NotificationKindNotFoundError extends Error {
  readonly code = 'NOTIFICATION_KIND_NOT_FOUND';
  constructor(readonly kind: string) {
    super(`Notification kind "${kind}" is not registered.`);
    this.name = 'NotificationKindNotFoundError';
  }
}

interface ExpandedRecipientTarget {
  readonly channel: string;
  readonly provider: NotificationProviderIdentity;
  readonly recipient: object;
  /** The validated message this recipient receives; `notify()` gives each language its own. */
  readonly message: object;
  readonly error?: NotificationErrorRecord;
}

interface ExpandedRecipient {
  readonly channels: readonly ExpandedRecipientTarget[];
}

interface StatusSubscription {
  readonly filter: NotificationStatusChangedFilter;
  readonly listener: NotificationStatusChangedListener;
  lastDeliveredSequence: number;
}

const MAX_RETRY_TIMER_MS = 2_147_483_647;
const TEST_RESULT_WAIT_MS = 10_000;
const TEST_RESULT_POLL_MS = 100;

/** Whether no attempt of the delivery has ended yet; `retrying` means the first one failed. */
function isUnattempted(status: NotificationDeliveryStatus): boolean {
  return (
    status === 'pending' || status === 'preparing' || status === 'submitting'
  );
}

interface DispatchResult {
  readonly send: BatchResult;
  readonly skipped: NotificationNotifyResult['skipped'];
}

export class NotificationIdempotencyConflictError extends Error {
  readonly code = 'IDEMPOTENCY_KEY_CONFLICT';
  constructor(readonly idempotencyKey: string) {
    super(
      `Notification idempotency key "${idempotencyKey}" was already used with a different request.`,
    );
    this.name = 'NotificationIdempotencyConflictError';
  }
}

/**
 * A Channel cannot reach its transport: it is not enabled, its Provider changed or is not registered, or creating the
 * Channel or Provider runtime failed (an SMTP transport that cannot be built, for example).
 */
export class NotificationTransportUnavailableError extends Error {
  readonly code = 'NOTIFICATION_TRANSPORT_UNAVAILABLE';
  constructor(message: string, options?: { readonly cause?: unknown }) {
    super(message, options);
    this.name = 'NotificationTransportUnavailableError';
  }
}

export class NotificationDeliveryRetryError extends Error {
  readonly code = 'NOTIFICATION_DELIVERY_RETRY_NOT_ALLOWED';
  constructor(
    readonly deliveryId: string,
    message: string,
  ) {
    super(message);
    this.name = 'NotificationDeliveryRetryError';
  }
}

export class NotificationManager<
  TChannels extends {
    readonly [
      TType in keyof TChannels
    ]: import('./types.js').NotificationChannelSchema;
  },
> {
  readonly logs: NotificationLogs;
  private readonly defaultStore?: NotificationDeliveryStore;
  private readonly defaultPreferences?: NotificationPreferenceStore;
  get store(): NotificationDeliveryStore {
    return this.options.store ?? this.defaultStore!;
  }
  get preferences(): NotificationPreferenceStore {
    return this.options.preferences ?? this.defaultPreferences!;
  }
  private activationStarted = false;
  get storesLocked(): boolean {
    return this.activationStarted;
  }
  readonly registry: NotificationRegistry;

  private readonly channelManager: ChannelManager;
  private readonly container: ServiceContainer;

  private readonly deliveryJob: DeliveryJobClass;
  private readonly reconcileJob: NotificationReconcileJob;
  private readonly runtimePromises = new Map<string, Promise<void>>();
  /** The configuration each running channel was built from, to rebuild one whose configuration changed. */
  private readonly runtimeConfigs = new Map<string, string>();
  private readonly retryTimers = new Map<
    string,
    ReturnType<typeof setTimeout>
  >();
  private readonly statusSubscriptions = new Map<string, StatusSubscription>();
  private nextStatusSequence = 0;
  private activated = false;
  private activation?: Promise<void>;
  private started = false;
  private startPromise?: Promise<void>;
  private closePromise?: Promise<void>;
  private readonly requests = new Set<Promise<unknown>>();
  /** Deliveries this instance queued and no worker has started yet, with when they were queued. */
  private readonly queued = new Map<string, number>();

  constructor(private readonly options: NotificationManagerOptions<TChannels>) {
    for (const key of ['reconcileBatchSize', 'reconcileIntervalMs'] as const) {
      const value = options[key];
      if (value !== undefined && (!Number.isInteger(value) || value < 1))
        throw new Error(`Notification ${key} must be a positive integer.`);
    }
    if (!options.database && (!options.store || !options.preferences))
      throw new NotificationError(
        'NOTIFICATION_STORE_REQUIRED',
        'Pass a database or both a delivery and a preference store.',
      );
    this.container = options.container ?? new ServiceContainer();
    this.registry = options.registry ?? createNotificationRegistry();
    if (!options.store)
      this.defaultStore = createDatabaseNotificationDeliveryStore(
        options.database!,
      );
    this.logs = options.logs ?? new NotificationLogs(this.store);
    if (!options.preferences)
      this.defaultPreferences = new DatabaseNotificationPreferenceStore(
        options.database!,
      );
    const resolveStore = () => this.store;
    this.channelManager = new ChannelManager({
      logger: options.logger,
      get store() {
        return resolveStore();
      },
      leaseMs: options.leaseMs,
      providerTimeoutMs: options.providerTimeoutMs,
      retry: () => this.currentConfig().retry,
      resolveRuntime: async (type): Promise<void> => this.ensureRuntime(type),
      onDeliveryChanged: (delivery): void => {
        this.logs.record(delivery);
        this.scheduleStatusChanged(delivery.notificationId);
        this.scheduleRetry(delivery);
      },
    });
    this.deliveryJob = createDeliveryJob(this.channelManager, (deliveryId) => {
      this.queued.delete(deliveryId);
    });
    this.reconcileJob = new NotificationReconcileJob({
      intervalMs: options.reconcileIntervalMs ?? 30_000,
      logger: options.logger,
      execute: async (): Promise<void> => this.reconcile(),
    });
  }

  /**
   * Registers the delivery job and starts reconciliation, unless no channel is configured at all. It runs with every
   * channel disabled: deliveries an earlier run left waiting then end as failed with the channel unavailable, instead
   * of waiting forever.
   */
  async activate(): Promise<void> {
    this.activationStarted = true;
    this.registry.validate(this.currentConfig());
    if (Object.keys(this.currentConfig().channels).length === 0) return;
    this.activation ??= this.activateInternal().catch((error: unknown) => {
      this.activation = undefined;
      throw error;
    });
    await this.activation;
  }

  private async activateInternal(): Promise<void> {
    // Register before setup(): setup() starts consuming, and a Delivery task
    // left waiting by an earlier run must find its handler.
    this.options.executor.registerJob(this.deliveryJob);
    await this.options.executor.setup();
    this.activated = true;
    this.reconcileJob.start();
  }

  async start(): Promise<void> {
    if (this.started) return;
    if (this.startPromise) return this.startPromise;
    const operation = this.startInternal();
    this.startPromise = operation;
    try {
      await operation;
    } finally {
      if (this.startPromise === operation) this.startPromise = undefined;
    }
  }

  private async startInternal(): Promise<void> {
    this.registry.validate(this.currentConfig());
    const enabledConfigs = Object.entries(this.currentConfig().channels).filter(
      ([, config]) => config.enabled !== false,
    );
    this.options.logger.debug(
      {
        event: 'notification.manager.starting',
        enabledChannelCount: enabledConfigs.length,
      },
      'Starting Notification Manager.',
    );
    if (Object.keys(this.currentConfig().channels).length === 0) {
      this.started = true;
      this.options.logger.info(
        {
          event: 'notification.manager.started',
          channelCount: 0,
          providerCount: 0,
          reconcileIntervalMs: this.options.reconcileIntervalMs ?? 30_000,
        },
        'Notification Manager started.',
      );
      return;
    }
    try {
      await this.activate();
      for (const [name] of enabledConfigs) await this.ensureRuntime(name);
      await this.reconcile();
      this.started = true;
      this.options.logger.info(
        {
          event: 'notification.manager.started',
          channelCount: enabledConfigs.length,
          providerCount: enabledConfigs.length,
          reconcileIntervalMs: this.options.reconcileIntervalMs ?? 30_000,
        },
        'Notification Manager started.',
      );
    } catch (error) {
      await this.reconcileJob.stop();
      this.started = false;
      await this.channelManager.close();
      this.runtimePromises.clear();
      this.runtimeConfigs.clear();
      this.activated = false;
      // The executor stays set up: a later start() activates again on it.
      this.activation = undefined;
      this.options.logger.error(
        {
          event: 'notification.manager.start_failed',
          err: safeLogError(error),
        },
        'Failed to start Notification Manager.',
      );
      throw error;
    }
  }

  async composeMessage(
    name: string,
    addresses: readonly string[],
    content: NotificationContent,
  ): Promise<object> {
    await this.ensureRuntime(name);
    const audience = this.channelManager.audience(name);
    if (addresses.length && !audience?.resolveExternalRecipients)
      throw new NotificationError(
        'NOTIFICATION_EXTERNAL_RECIPIENTS_UNSUPPORTED',
        'Implement resolveExternalRecipients() for external addresses.',
      );
    if (!audience?.compose)
      throw new NotificationError(
        'NOTIFICATION_COMPOSE_REQUIRED',
        'Implement compose() or send a native message.',
      );
    return audience.compose(
      content,
      addresses.length
        ? await audience.resolveExternalRecipients!(addresses)
        : [],
    );
  }
  /** Credentials must never enter notification snapshots or persistent job payloads. */
  sendTransient(input: {
    readonly channel: string;
    readonly signal?: AbortSignal;
    readonly message: object;
  }): Promise<readonly ProviderSendResult[]> {
    return this.trackRequest(() => this.sendTransientInternal(input));
  }

  private async sendTransientInternal(input: {
    readonly channel: string;
    readonly signal?: AbortSignal;
    readonly message: object;
  }): Promise<readonly ProviderSendResult[]> {
    await this.activate();
    await this.ensureRuntime(input.channel);
    return this.channelManager.sendTransient(
      input.channel,
      input.message,
      input.signal,
    );
  }

  sendBatch(input: BatchInput<TChannels>): Promise<BatchResult> {
    return this.send(input);
  }
  send(input: BatchInput<TChannels>): Promise<BatchResult> {
    return this.trackRequest(() => this.sendInternal(input));
  }

  private trackRequest<T>(run: () => Promise<T>): Promise<T> {
    if (this.closePromise)
      return Promise.reject(
        new NotificationTransportUnavailableError(
          'Notification runtime is closing.',
        ),
      );
    const request = run();
    this.requests.add(request);
    const remove = (): void => {
      this.requests.delete(request);
    };
    request.then(remove, remove);
    return request;
  }

  /** @internal Replay named template sends before accessing mutable template text. */
  sendTemplateBatch(
    key: string,
    fingerprint: string,
    prepare: () => Promise<BatchInput<TChannels>>,
  ): Promise<BatchResult> {
    return this.trackRequest(async () => {
      validateNotificationIdempotencyKey(key);
      await this.activate();
      const previous = await this.replayExisting(key, fingerprint);
      if (previous) return previous.send;
      return this.sendInternal(await prepare(), fingerprint);
    });
  }
  private async sendInternal(
    input: BatchInput<TChannels>,
    templateFingerprint?: string,
  ): Promise<BatchResult> {
    await this.activate();
    validateNotificationIdempotencyKey(input.idempotencyKey);
    if (
      input.source !== undefined &&
      (!input.source ||
        typeof input.source.type !== 'string' ||
        !input.source.type.trim() ||
        (input.source.referenceId !== undefined &&
          typeof input.source.referenceId !== 'string'))
    )
      throw new Error(
        'Notification source requires a type and an optional string referenceId.',
      );
    const source = validateNotificationSourceDetails(input.source);
    if (
      !input.messages ||
      typeof input.messages !== 'object' ||
      Array.isArray(input.messages)
    )
      throw new Error(
        'Notification messages must be a Channel-to-message map.',
      );
    if (
      input.kind !== undefined &&
      (typeof input.kind !== 'string' ||
        !input.kind.trim() ||
        input.kind.length > 200)
    )
      throw new Error('Notification kind must be a non-empty string.');
    for (const key of [
      'to',
      'channels',
      'content',
      'routing',
      'channelOverrides',
    ])
      if (key in input)
        throw new Error(`Unsupported notification send property "${key}".`);
    const channels = Object.keys(input.messages) as (keyof TChannels &
      string)[];
    if (channels.length === 0)
      throw new Error('At least one notification message is required.');
    const message: Record<string, object> = {};
    const expandedRecipients: ExpandedRecipient[] = [];
    for (const channel of channels) {
      const validated = await this.expandMessage(
        channel,
        input.messages[channel],
      );
      message[channel] = validated.message;
      expandedRecipients.push(...validated.recipients);
    }
    const requestFingerprint =
      templateFingerprint ??
      notificationRequestFingerprint({
        ...input,
        messages: message,
      });
    const existing =
      !templateFingerprint &&
      (await this.replayExisting(input.idempotencyKey, requestFingerprint));
    if (existing) return existing.send;
    const result = await this.sendExpanded({
      idempotencyKey: input.idempotencyKey,
      requestFingerprint,
      source,
      kind: input.kind,
      recipients: expandedRecipients,
    });
    return result.send;
  }

  /** Validates one channel message and lists a delivery target per recipient, each carrying that message. */
  private async expandMessage(
    channel: string,
    value: unknown,
  ): Promise<{
    readonly message: object;
    readonly recipients: readonly ExpandedRecipient[];
  }> {
    await this.ensureRuntime(channel);
    const validated = this.channelManager.validateMessage(channel, value);
    const [provider] = this.channelManager.providerIdentities(channel);
    return {
      message: validated.message,
      recipients: validated.recipients.map((recipient) => ({
        channels: [
          { channel, provider, recipient, message: validated.message },
        ],
      })),
    };
  }

  /**
   * The earlier send under `idempotencyKey`, with its pending deliveries dispatched again, or `undefined` when there is
   * none. A different request under the same key is a conflict, never a silent duplicate.
   */
  private async replayExisting(
    idempotencyKey: string,
    requestFingerprint: string,
  ): Promise<DispatchResult | undefined> {
    const existing = await this.store.getLogByIdempotencyKey(idempotencyKey);
    if (!existing) return undefined;
    if (existing.requestFingerprint !== requestFingerprint) {
      throw new NotificationIdempotencyConflictError(idempotencyKey);
    }
    const existingDeliveries = await this.store.listDeliveries(existing.id);
    await Promise.all(
      existingDeliveries
        .filter((delivery) => delivery.status === 'pending')
        .map(async (delivery): Promise<void> => this.dispatch(delivery.id)),
    );
    const snapshot = await this.statusSnapshot(existing);
    return {
      skipped: existing.skipped ?? [],
      send: {
        notificationId: snapshot.notificationId,
        idempotencyKey,
        deduplicated: true,
        status: snapshot.status,
        deliveries: snapshot.deliveries,
      },
    };
  }

  private async sendExpanded(input: {
    readonly idempotencyKey: string;
    readonly requestFingerprint: string;
    readonly source?: NotificationSource;
    readonly kind?: string;
    readonly recipients: readonly ExpandedRecipient[];
    readonly skipped?: NotificationNotifyResult['skipped'];
  }): Promise<DispatchResult> {
    if (input.recipients.length === 0 && input.skipped === undefined)
      throw new Error('At least one notification recipient is required.');
    const now = await this.store.now();
    const notificationId = randomUUID();
    const deliveries: NotificationDeliveryRecord[] = [];
    for (const recipient of input.recipients) {
      for (const target of recipient.channels) {
        const { message } = target;
        if (!this.channelManager.has(target.channel))
          throw new Error(
            `Notification Channel "${target.channel}" is not enabled.`,
          );
        deliveries.push({
          id: randomUUID(),
          notificationId,
          channelName: target.channel,
          channelType: this.channelManager.type(target.channel),
          recipientSnapshot: target.recipient,
          messageSnapshot: message,
          recipientKey: recipientKeyOf(
            target.recipient,
            target.channel,
            this.channelManager.recipientKey(target.channel, target.recipient),
          ),
          providerType: target.provider.type,
          attemptCount: 0,
          status: target.error ? 'failed' : 'pending',
          lastError: target.error,
          createdAt: now,
          updatedAt: now,
        });
      }
    }
    if (deliveries.length === 0 && input.skipped === undefined)
      throw new Error(
        'At least one notification Channel delivery is required.',
      );
    const log: NotificationLogRecord = {
      id: notificationId,
      idempotencyKey: input.idempotencyKey,
      requestFingerprint: input.requestFingerprint,
      sourceType: input.source?.type ?? 'application',
      sourceReferenceId: input.source?.referenceId,
      ...(input.source?.label === undefined
        ? {}
        : { sourceLabel: input.source.label }),
      ...(input.source?.path === undefined
        ? {}
        : { sourcePath: input.source.path }),
      ...(input.kind === undefined ? {} : { kind: input.kind }),
      messageSnapshot: Object.fromEntries(
        deliveries.map((delivery) => [
          delivery.channelName,
          delivery.messageSnapshot,
        ]),
      ),
      ...(input.skipped?.length
        ? {
            skipped: input.skipped.map(({ userId, channelType, reason }) => ({
              userId: maskRecipientKey(userId),
              channelType,
              reason,
            })),
          }
        : {}),
      status: summarizeNotificationDeliveries(deliveries),
      createdAt: now,
      updatedAt: now,
    };
    const persisted = await this.store.createOrGetByIdempotency({
      log,
      deliveries,
    });
    if (persisted.outcome === 'conflict') {
      throw new NotificationIdempotencyConflictError(input.idempotencyKey);
    }
    const currentDeliveries = persisted.bundle.deliveries;
    if (persisted.outcome === 'created') {
      this.scheduleStatusChanged(persisted.bundle.log.id);
    }
    await Promise.all(
      currentDeliveries
        .filter((delivery) => delivery.status === 'pending')
        .map(async (delivery): Promise<void> => this.dispatch(delivery.id)),
    );
    this.options.logger.debug(
      {
        event: 'notification.queued',
        notificationId: persisted.bundle.log.id,
        sourceType: persisted.bundle.log.sourceType,
        deliveryCount: currentDeliveries.length,
        channels: [
          ...new Set(currentDeliveries.map((delivery) => delivery.channelName)),
        ],
        deduplicated: persisted.outcome === 'existing',
      },
      'Notification queued for delivery.',
    );
    const snapshot = await this.getNotification(persisted.bundle.log.id);
    if (!snapshot)
      throw new Error(
        'Persisted notification could not be read after creation.',
      );
    return {
      skipped: persisted.bundle.log.skipped ?? [],
      send: {
        notificationId: snapshot.notificationId,
        idempotencyKey: input.idempotencyKey,
        deduplicated: persisted.outcome === 'existing',
        status: snapshot.status,
        deliveries: snapshot.deliveries,
      },
    };
  }

  async notify(
    kind: string,
    input: NotificationNotifyInput,
  ): Promise<NotificationNotifyResult> {
    // Existing callers treat an absent send as no delivery work.
    const result = await this.sendToUsers(kind, input);
    return result.send?.deliveries.length
      ? result
      : { kind, skipped: result.skipped };
  }
  sendToUsers(
    kind: string,
    input: NotificationNotifyInput,
  ): Promise<NotificationNotifyResult> {
    return this.trackRequest(() => this.notifyInternal(kind, input));
  }

  async notifyContent(
    kindId: string,
    input: NotificationNotifyInput,
    content: NotificationTemplateContent,
  ): Promise<NotificationNotifyResult> {
    if (!input.channelTypes?.length)
      throw new NotificationError(
        'NOTIFICATION_CHANNEL_TYPES_REQUIRED',
        'Provide to.channelTypes for user content.',
      );
    return this.trackRequest(() =>
      this.notifyInternal(kindId, { ...input, data: { content } }, content),
    );
  }
  private async notifyInternal(
    kindId: string,
    input: NotificationNotifyInput,
    inline?: NotificationTemplateContent,
  ): Promise<NotificationNotifyResult> {
    if (!inline) this.options.kinds?.assertReliable?.(kindId);
    await this.activate();
    const kind: NotificationKindRuntime | undefined = inline
      ? {
          view: {
            id: kindId,
            contributor: NOTIFICATION_NAMESPACE,
            categoryKey: kindId,
            category: kindId,
            locales: ['en-US'],
            localeMode: 'combined',
            name: kindId,
            trigger: '',
            recipients: '',
            businessRule: '',
            languagePolicy: '',
            variables: [],
            channels: [],
          },
          channelSelection: 'sender',
          policies: [...new Set(input.channelTypes)].map((type) => ({
            type,
            adjustable: false,
            policy: 'sender',
          })),
          render: async () => inline,
        }
      : this.options.kinds?.kind(kindId);
    if (!kind) throw new NotificationKindNotFoundError(kindId);
    if (!Array.isArray(input?.to))
      throw new Error('Notification to must list application user ids.');
    const userIds: readonly string[] = [...new Set<string>(input.to)];
    if (
      userIds.some(
        (id) => typeof id !== 'string' || !id.trim() || id !== id.trim(),
      )
    )
      throw new Error('Notification to must list application user ids.');
    const { channelTypes } = input;
    if (kind.channelSelection === 'sender' && channelTypes === undefined)
      throw new Error('A sender-managed notification requires channelTypes.');
    if (kind.channelSelection === 'recipient' && channelTypes !== undefined)
      throw new Error(
        'Only a sender-managed notification accepts channelTypes.',
      );
    if (
      channelTypes !== undefined &&
      (!Array.isArray(channelTypes) ||
        Array.from<unknown>(channelTypes).some(
          (type) => !kind.policies.some((policy) => policy.type === type),
        ))
    )
      throw new Error(
        'Notification channelTypes must list channel types declared by the kind.',
      );
    const policies =
      channelTypes === undefined
        ? kind.policies
        : kind.policies.filter(({ type }) => channelTypes.includes(type));
    const idempotencyKey =
      input.idempotencyKey ?? `notify:${kindId}:${randomUUID()}`;
    validateNotificationIdempotencyKey(idempotencyKey);
    const source = validateNotificationSourceDetails(input.source) ?? {
      type: kind.view.contributor.slice(0, 100),
    };
    const requestFingerprint = notifyRequestFingerprint({
      kind: kindId,
      to: userIds,
      channelTypes,
      data: input.data,
      target: input.target,
      source,
    });
    // A repeat of the same request returns the first send as it is, whatever preferences and languages say now; another
    // request under the same key, including a direct send(), is a conflict.
    const outcome = ({
      send,
      skipped,
    }: DispatchResult): NotificationNotifyResult => ({
      kind: kindId,
      send,
      skipped,
    });
    if (input.idempotencyKey !== undefined) {
      const existing = await this.replayExisting(
        idempotencyKey,
        requestFingerprint,
      );
      if (existing) return outcome(existing);
    }
    const skipped: NotificationNotifyResult['skipped'][number][] = [];
    if (!userIds.length || !policies.length) {
      return outcome(
        await this.sendExpanded({
          idempotencyKey,
          requestFingerprint,
          kind: kindId,
          source,
          recipients: [],
          skipped,
        }),
      );
    }
    const adjustable = policies.filter(({ adjustable }) => adjustable);
    const choices = new Map<string, boolean>();
    if (adjustable.length)
      for (const record of await this.preferences.listForKind(kindId, userIds))
        choices.set(
          `${record.userId}\u0000${record.channelType}`,
          record.enabled,
        );
    const content: Omit<
      NotificationContent,
      keyof NotificationTemplateContent
    > = {
      kind: kindId,
      category: kind.view.categoryKey,
      ...(input.target === undefined ? {} : { target: input.target }),
      source,
      key: idempotencyKey,
    };
    const localeOf = await this.recipientLocales(kind, userIds);
    const targetUrl = resolveNotificationTargetUrl(input.target, this.options);
    const renderings = new Map<string, Promise<NotificationTemplateContent>>();
    const render = (
      channelType: string,
      locale: string,
    ): Promise<NotificationTemplateContent> => {
      const key = JSON.stringify([channelType, locale]);
      let rendering = renderings.get(key);
      if (!rendering) {
        rendering = kind.render(locale, input.data ?? {}, {
          channelType,
          targetUrl,
        });
        renderings.set(key, rendering);
      }
      return rendering;
    };
    const recipients: ExpandedRecipient[] = [];
    let unavailableRequiredType: string | undefined;
    for (const { type, policy } of policies) {
      const receivers = userIds.filter((userId) => {
        if (policy === 'sender' || policy === 'required') return true;
        const chosen = choices.get(`${userId}\u0000${type}`);
        const receives = chosen ?? policy === 'on';
        if (!receives)
          skipped.push({ userId, channelType: type, reason: 'preference' });
        return receives;
      });
      if (!receivers.length) continue;
      const channel = await this.userChannelOf(type);
      if (!channel) {
        if (policy === 'required') unavailableRequiredType ??= type;
        for (const userId of receivers)
          skipped.push({ userId, channelType: type, reason: 'no_channel' });
        continue;
      }
      const resolved = await channel.audience.resolveUsers(receivers);
      // One message per language, each to the people who read that language.
      const byLocale = new Map<string, object[]>();
      for (const userId of receivers) {
        const found = resolved.get(userId) ?? [];
        if (!found.length) {
          skipped.push({ userId, channelType: type, reason: 'no_recipient' });
          continue;
        }
        const locale = localeOf(userId);
        const group = byLocale.get(locale);
        if (group) group.push(...found);
        else byLocale.set(locale, [...found]);
      }
      for (const [locale, addressed] of byLocale) {
        const composed = channel.audience.compose(
          { ...content, ...(await render(type, locale)) },
          addressed,
        );
        const expanded = await this.expandMessage(channel.name, composed);
        recipients.push(...expanded.recipients);
      }
    }
    // Every required channel type must be reachable: one that is not fails the send, even when another one is.
    if (unavailableRequiredType !== undefined)
      throw new NotificationTransportUnavailableError(
        `Required notification channel type "${unavailableRequiredType}" is unavailable.`,
      );
    return outcome(
      await this.sendExpanded({
        idempotencyKey,
        requestFingerprint,
        kind: kindId,
        source,
        recipients,
        skipped,
      }),
    );
  }

  /**
   * The language each person receives `kind` in: their own when the kind offers it, otherwise the application's
   * default when offered, otherwise the kind's first. A kind with one combined message uses the default for everyone.
   */
  private async recipientLocales(
    kind: NotificationKindRuntime,
    userIds: readonly string[],
  ): Promise<(userId: string) => string> {
    const offered = kind.view.locales;
    const requestedDefault = this.options.defaultLocale?.() ?? 'en-US';
    const fallback = offered.includes(requestedDefault)
      ? requestedDefault
      : (offered[0] ?? requestedDefault);
    if (kind.view.localeMode === 'combined' || offered.length <= 1)
      return () => fallback;
    const container = this.options.container;
    const resolver =
      this.options.localeResolver?.() ??
      (container?.has(notificationLocaleResolverToken)
        ? container.resolve(notificationLocaleResolverToken)
        : undefined);
    const chosen = resolver
      ? await resolver.resolve(userIds)
      : new Map<string, string>();
    return (userId) => {
      const locale = chosen.get(userId);
      return locale !== undefined && offered.includes(locale)
        ? locale
        : fallback;
    };
  }

  /** The first enabled channel of `type` in configuration order that reaches users, with its runtime started. */
  private async userChannelOf(type: string): Promise<
    | {
        readonly name: string;
        readonly audience: Required<
          Pick<
            NonNullable<ReturnType<ChannelManager['audience']>>,
            'resolveUsers' | 'compose'
          >
        >;
      }
    | undefined
  > {
    for (const [name, config] of Object.entries(
      this.currentConfig().channels,
    )) {
      if (config.enabled === false) continue;
      if (this.registry.describe(config)?.messageType !== type) continue;
      try {
        await this.ensureRuntime(name);
      } catch (error) {
        this.options.logger.warn(
          {
            event: 'notification.notify.channel_unavailable',
            err: safeLogError(error),
            channel: name,
          },
          'A notification channel is unavailable; notify() tries the next one of its type.',
        );
        continue;
      }
      const audience = this.channelManager.audience(name);
      if (audience?.resolveUsers && audience.compose)
        return {
          name,
          audience: {
            resolveUsers: audience.resolveUsers.bind(audience),
            compose: audience.compose.bind(audience),
          },
        };
    }
    return undefined;
  }

  /** Every configured channel, for the settings page: types, safe summaries and the last 24 hours of deliveries. */
  async channels(): Promise<readonly NotificationChannelView[]> {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const counts = (await this.store.countDeliveriesByChannel?.(since)) ?? [];
    const views: NotificationChannelView[] = [];
    for (const [name, config] of Object.entries(
      this.currentConfig().channels,
    )) {
      const described =
        config.enabled === false &&
        Reflect.get(config, 'type') === undefined &&
        Reflect.get(config, 'provider') === undefined
          ? undefined
          : this.registry.describe(config);
      const enabled = config.enabled !== false;
      let audience: ReturnType<ChannelManager['audience']>;
      const issues: ChannelIssue[] = [];
      if (enabled && !described)
        issues.push({
          message: issueText('channelIssues.unknownType'),
          blocksTest: true,
        });
      if (enabled && described)
        try {
          await this.ensureRuntime(name);
          audience = this.channelManager.audience(name);
          issues.push(...this.channelManager.diagnose(name));
        } catch (error) {
          audience = undefined;
          this.options.logger.warn(
            {
              event: 'notification.channel.start_failed',
              err: safeLogError(error),
              channel: name,
            },
            'A notification channel could not start; the settings page reports it.',
          );
          issues.push({
            message: issueText('channelIssues.startFailed'),
            blocksTest: true,
          });
        }
      const count = (statuses: readonly string[]): number =>
        counts
          .filter((item) => item.key === name && statuses.includes(item.status))
          .reduce((total, item) => total + item.count, 0);
      // A failed delivery changes no more until it is retried, so its last change is when it failed.
      const lastFailedAt =
        count(['failed']) > 0
          ? await this.store.latestDeliveryChange?.(name, 'failed', since)
          : undefined;
      views.push({
        name,
        type: described?.type ?? 'unknown',
        channelType: described?.messageType ?? 'unknown',
        ...(described?.label === undefined
          ? {}
          : { typeLabel: described.label }),
        ...(described?.contributor
          ? { contributor: described.contributor }
          : {}),
        enabled,
        summary: described?.summary ?? [],
        issues: issues.map((issue) => ({
          message: issue.message,
          blocksTest: issue.blocksTest === true,
          ...(issue.link ? { link: issue.link } : {}),
        })),
        testable:
          audience?.compose !== undefined &&
          !issues.some((issue) => issue.blocksTest),
        reachesUsers:
          audience?.compose !== undefined &&
          audience.resolveUsers !== undefined,
        last24h: {
          accepted: count(['accepted']),
          failed: count(['failed']),
          pending: count(['pending', 'preparing', 'submitting', 'retrying']),
          unknown: count(['unknown']),
          ...(lastFailedAt ? { lastFailedAt } : {}),
        },
      });
    }
    return views;
  }

  /** The channel types the installed plugins provide, which `notification.channels` may use. */
  channelTypes(): readonly NotificationChannelTypeView[] {
    return this.registry.listChannelTypes().map((item) => ({
      type: item.type,
      channelType: item.messageType,
      ...(item.label === undefined ? {} : { typeLabel: item.label }),
      ...(item.fields ? { fields: item.fields } : {}),
      ...(item.settingsEntry ? { settingsEntry: item.settingsEntry } : {}),
      ...(item.legacy ? { legacy: true } : {}),
    }));
  }

  /** What the channel type a delivery was sent with says about a failure. */
  describeError(
    providerType: string,
    error: ChannelErrorInput,
  ): ChannelErrorGuidance | undefined {
    return this.registry.channelType(providerType)?.describeError(error);
  }

  /** The configuration as it is now: the live one when the host reads it on use, else the one the manager started with. */
  private currentConfig(): NotificationConfigInput {
    return this.options.currentConfig?.() ?? this.options.config;
  }

  /** The application-wide settings the installed channel types use, for the settings page's Runtime settings. */
  settingsGroups(): readonly NotificationSettingsGroup[] {
    return this.registry.listSettings();
  }

  /** Retry and job settings deliveries use, with their defaults filled in. */
  deliverySettings(): NotificationDeliverySettingsView {
    const retry = this.currentConfig().retry;
    return {
      retry: {
        maxAttempts: retry?.maxAttempts ?? DEFAULT_MAX_ATTEMPTS,
        intervalMs: retry?.intervalMs ?? DEFAULT_RETRY_INTERVAL_MS,
        configured:
          retry?.maxAttempts !== undefined || retry?.intervalMs !== undefined,
      },
      ...(this.options.config.jobs === undefined
        ? {}
        : { jobs: this.options.config.jobs }),
    };
  }

  /**
   * Sends a test through channel `name` to `userId` alone: to their inbox, account address or devices, or to the
   * channel's group when it reaches no users. The send is logged like any other.
   */
  async testChannel(
    name: string,
    input: {
      readonly userId: string;
      readonly title: string;
      readonly body: string;
    },
  ): Promise<BatchResult> {
    const sent = await this.trackRequest(async () => {
      const config = this.currentConfig().channels[name];
      if (!config || config.enabled === false)
        throw new NotificationChannelTestError(
          'NOTIFICATION_CHANNEL_NOT_FOUND',
          `Notification Channel "${name}" is not enabled.`,
        );
      await this.activate();
      await this.ensureRuntime(name);
      const audience = this.channelManager.audience(name);
      if (!audience?.compose)
        throw new NotificationChannelTestError(
          'NOTIFICATION_CHANNEL_TEST_UNSUPPORTED',
          `Notification Channel "${name}" cannot send a test message.`,
        );
      let recipients: readonly object[] = [];
      if (audience.resolveUsers) {
        recipients =
          (await audience.resolveUsers([input.userId])).get(input.userId) ?? [];
        if (!recipients.length)
          throw new NotificationChannelTestError(
            'NOTIFICATION_CHANNEL_NO_RECIPIENT',
            `Notification Channel "${name}" has no recipient for this user.`,
          );
      }
      const idempotencyKey = `notification.test:${randomUUID()}`;
      return this.sendInternal({
        idempotencyKey,
        source: { type: 'notification.test', referenceId: name },
        messages: {
          [name]: audience.compose(
            {
              // No category: a test is not a kind people choose, so the inbox lists it under All only.
              kind: 'notification.test',
              title: input.title,
              body: input.body,
              key: idempotencyKey,
            },
            recipients,
          ),
        } as BatchInput<TChannels>['messages'],
      });
    });
    return this.firstAttempt(sent);
  }

  /**
   * The send once every delivery's first attempt ended, or as it is after `testResultWaitMs`: deliveries run on a
   * queue, possibly in another process, so right after a send nothing tells whether the channel works. Not tracked as a
   * request, so it never holds up a shutdown.
   */
  private async firstAttempt(sent: BatchResult): Promise<BatchResult> {
    const until =
      Date.now() + (this.options.testResultWaitMs ?? TEST_RESULT_WAIT_MS);
    let current = sent;
    while (
      !this.closePromise &&
      Date.now() < until &&
      current.deliveries.some(({ status }) => isUnattempted(status))
    ) {
      await sleep(TEST_RESULT_POLL_MS);
      // Closed or closing meanwhile, so the store may be gone.
      if (this.closePromise || !this.activated) break;
      const log = await this.store.getLog(sent.notificationId);
      if (!log) break;
      const { status, deliveries } = await this.statusSnapshot(log);
      current = { ...sent, status, deliveries };
    }
    return current;
  }

  /**
   * The kinds `userId` may receive with what they receive each on: a kind lists only channel types an enabled channel
   * can reach users on. Kinds without channel policies are left out.
   */
  async preferencesFor(userId: string): Promise<NotificationPreferencesView> {
    await this.activate();
    const reachable: string[] = [];
    for (const config of Object.values(this.currentConfig().channels)) {
      if (config.enabled === false) continue;
      const type = this.registry.describe(config)?.messageType;
      if (!type || reachable.includes(type)) continue;
      if (await this.userChannelOf(type)) reachable.push(type);
    }
    const choices = new Map(
      (await this.preferences.listForUser(userId)).map((record) => [
        `${record.kind}\u0000${record.channelType}`,
        record.enabled,
      ]),
    );
    const categories = new Map<string, NotificationTemplateText>();
    const kinds = (this.options.kinds?.list() ?? []).flatMap((view) => {
      if (view.deliveryMode === 'direct-only') return [];
      const policies = view.policies?.filter(({ type }) =>
        reachable.includes(type),
      );
      if (!policies?.length) return [];
      if (!categories.has(view.categoryKey))
        categories.set(view.categoryKey, view.category);
      const channels = policies.flatMap(({ type, policy, adjustable }) => {
        if (policy === 'sender') return [];
        return [
          {
            type,
            policy,
            adjustable,
            enabled:
              policy === 'required' ||
              (choices.get(`${view.id}\u0000${type}`) ?? policy === 'on'),
          },
        ];
      });
      return channels.length
        ? [
            {
              id: view.id,
              contributor: view.contributor,
              name: view.name,
              category: view.category,
              categoryKey: view.categoryKey,
              trigger: view.trigger,
              channels,
            },
          ]
        : [];
    });
    return {
      channelTypes: reachable,
      kinds,
      categories: Array.from(categories, ([categoryKey, category]) => ({
        categoryKey,
        category,
      })),
    };
  }

  /** Records `userId`'s choices. Every change must name a kind's adjustable channel type, or nothing is saved. */
  async savePreferences(
    userId: string,
    changes: readonly NotificationPreferenceChange[],
  ): Promise<NotificationPreferencesView> {
    changes.forEach((change, index) => {
      const policy = this.options.kinds
        ?.kind(change.kind)
        ?.policies.find(({ type }) => type === change.channelType);
      if (!policy || policy.policy === 'sender')
        throw new NotificationPreferenceError(
          'NOTIFICATION_PREFERENCE_UNKNOWN',
          index,
          `Notification kind "${change.kind}" has no channel type "${change.channelType}".`,
        );
      if (!policy.adjustable)
        throw new NotificationPreferenceError(
          'NOTIFICATION_PREFERENCE_REQUIRED',
          index,
          `Notification kind "${change.kind}" cannot be turned off or on for "${change.channelType}".`,
        );
    });
    // A repeated kind and channel type keeps its last choice: the store writes each pair once.
    const unique = new Map(
      changes.map((change) => [
        `${change.kind}\u0000${change.channelType}`,
        change,
      ]),
    );
    await this.preferences.save(userId, [...unique.values()]);
    return this.preferencesFor(userId);
  }

  async getByIdempotencyKey(
    idempotencyKey: string,
  ): Promise<NotificationStatusSnapshot | undefined> {
    validateNotificationIdempotencyKey(idempotencyKey);
    const log = await this.store.getLogByIdempotencyKey(idempotencyKey);
    return log ? this.statusSnapshot(log) : undefined;
  }

  async getNotification(
    notificationId: string,
  ): Promise<NotificationStatusSnapshot | undefined> {
    const log = await this.store.getLog(notificationId);
    return log ? this.statusSnapshot(log) : undefined;
  }

  onStatusChanged(
    filter: NotificationStatusChangedFilter,
    listener: NotificationStatusChangedListener,
  ): () => void {
    if (!filter.notificationId && !filter.idempotencyKey) {
      throw new Error(
        'Notification status subscription requires notificationId or idempotencyKey.',
      );
    }
    if (filter.idempotencyKey)
      validateNotificationIdempotencyKey(filter.idempotencyKey);
    const id = randomUUID();
    const sequence = this.issueStatusSequence();
    const subscription = {
      filter,
      listener,
      lastDeliveredSequence: sequence - 1,
    };
    this.statusSubscriptions.set(id, subscription);
    void this.emitCurrentStatus(id, subscription, sequence).catch(
      (error: unknown) => {
        this.options.logger.warn(
          {
            event: 'notification.status_initial_read_failed',
            err: safeLogError(error),
          },
          'Failed to read initial notification status for a listener.',
        );
      },
    );
    return (): void => {
      this.statusSubscriptions.delete(id);
    };
  }

  retryDelivery(
    input: NotificationRetryDeliveryInput,
  ): Promise<NotificationDeliveryStatusSnapshot> {
    return this.trackRequest(() => this.retryDeliveryInternal(input));
  }

  private async retryDeliveryInternal(
    input: NotificationRetryDeliveryInput,
  ): Promise<NotificationDeliveryStatusSnapshot> {
    const reason = input.reason?.trim();
    if (!reason) {
      throw new NotificationDeliveryRetryError(
        input.deliveryId,
        'A retry reason is required.',
      );
    }
    await this.activate();
    const delivery = await this.store.getDelivery(input.deliveryId);
    if (!delivery) {
      throw new NotificationDeliveryRetryError(
        input.deliveryId,
        `Notification Delivery "${input.deliveryId}" was not found.`,
      );
    }
    await this.ensureRuntime(delivery.channelName);
    if (this.channelManager.type(delivery.channelName) !== delivery.channelType)
      throw new NotificationDeliveryRetryError(
        delivery.id,
        `Notification Channel "${delivery.channelName}" type has changed.`,
      );
    if (delivery.status !== 'failed') {
      throw new NotificationDeliveryRetryError(
        delivery.id,
        'Only a failed Notification Delivery can be retried.',
      );
    }
    if (
      this.channelManager.providerIdentities(delivery.channelName)[0]?.type !==
      delivery.providerType
    )
      throw new NotificationDeliveryRetryError(
        delivery.id,
        'The original Notification Provider is unavailable.',
      );
    if (delivery.lastError?.code === 'RECIPIENT_UNSUPPORTED')
      throw new NotificationDeliveryRetryError(
        delivery.id,
        'An unsupported recipient must be corrected with a new logical send.',
      );
    const resolution: NotificationRetryResolutionRecord = {
      type: 'terminal_failure',
      reason,
      requestedAt: await this.store.now(),
      ...(input.requestedBy ? { requestedBy: input.requestedBy } : {}),
    };
    const retried = await this.store.retryDelivery(delivery.id, resolution);
    if (!retried) {
      throw new NotificationDeliveryRetryError(
        delivery.id,
        'Notification Delivery changed while the retry was requested.',
      );
    }
    this.scheduleStatusChanged(retried.notificationId);
    await this.dispatch(retried.id);
    return this.deliverySnapshot(
      (await this.store.getDelivery(retried.id)) ?? retried,
    );
  }

  close(): Promise<void> {
    this.closePromise ??= this.closeInternal().finally(() => {
      this.closePromise = undefined;
    });
    return this.closePromise;
  }

  private async closeInternal(): Promise<void> {
    await Promise.allSettled([...this.requests]);
    await this.startPromise?.catch(() => undefined);
    const activation = this.activation;
    await activation?.catch(() => undefined);
    const wasActive = this.activated;
    this.activated = false;
    this.activation = undefined;
    this.clearRetryTimers();
    this.queued.clear();
    await this.reconcileJob.stop();
    // Running Deliveries finish before the Channels they send through close.
    if (activation) await this.options.executor.shutdown();
    await Promise.allSettled([...this.runtimePromises.values()]);
    await this.channelManager.close();
    await this.logs.close();
    this.runtimePromises.clear();
    this.runtimeConfigs.clear();
    this.started = false;
    this.statusSubscriptions.clear();
    if (wasActive) {
      this.options.logger.info(
        { event: 'notification.manager.closed' },
        'Notification Manager closed.',
      );
    }
  }

  private async dispatch(deliveryId: string): Promise<void> {
    try {
      this.queued.set(deliveryId, Date.now());
      await this.options.executor.addJob(new this.deliveryJob({ deliveryId }));
    } catch (error) {
      this.queued.delete(deliveryId);
      this.options.logger.warn(
        {
          event: 'notification.delivery.enqueue_failed',
          err: safeLogError(error),
          deliveryId,
        },
        'Failed to enqueue notification Delivery; reconciler will enqueue it later.',
      );
    }
  }

  private scheduleRetry(delivery: NotificationDeliveryRecord): void {
    const existing = this.retryTimers.get(delivery.id);
    if (existing) {
      clearTimeout(existing);
      this.retryTimers.delete(delivery.id);
    }
    if (
      !this.activated ||
      delivery.status !== 'retrying' ||
      !delivery.nextRunAt
    )
      return;
    const nextRunAt = Date.parse(delivery.nextRunAt);
    if (!Number.isFinite(nextRunAt)) return;
    const delay = Math.max(0, nextRunAt - Date.now());
    const timer = setTimeout(
      () => {
        this.retryTimers.delete(delivery.id);
        if (delay > MAX_RETRY_TIMER_MS) {
          void this.store.getDelivery(delivery.id).then(
            (current) => {
              if (current) this.scheduleRetry(current);
            },
            (error: unknown) => {
              // Reconciliation still finds the delivery once it is due.
              this.options.logger.warn(
                {
                  event: 'notification.delivery.retry_schedule_failed',
                  err: safeLogError(error),
                  deliveryId: delivery.id,
                },
                'Failed to reschedule a notification Delivery retry.',
              );
            },
          );
          return;
        }
        void this.dispatch(delivery.id);
      },
      Math.min(delay, MAX_RETRY_TIMER_MS),
    );
    timer.unref?.();
    this.retryTimers.set(delivery.id, timer);
  }

  private clearRetryTimers(): void {
    for (const timer of this.retryTimers.values()) clearTimeout(timer);
    this.retryTimers.clear();
  }

  /**
   * Recovers deliveries whose worker stopped, in batches of `reconcileBatchSize`, and queues the ready ones this
   * instance has not queued recently. A delivery still waiting in the queue is not queued again on every pass, which
   * would grow a backlog by one job per pass; one queued longer ago than ten passes is, in case its job was lost.
   */
  private async reconcile(): Promise<void> {
    const batchSize = this.options.reconcileBatchSize ?? 100;
    const now = await this.store.now();
    let recoveredCount = 0;
    for (;;) {
      const recovered = await this.store.recoverExpired(now, batchSize);
      for (const delivery of recovered) {
        this.logs.record(delivery);
        this.scheduleStatusChanged(delivery.notificationId);
      }
      recoveredCount += recovered.length;
      if (recovered.length < batchSize) break;
    }
    const requeueBefore =
      Date.now() - 10 * (this.options.reconcileIntervalMs ?? 30_000);
    for (const [deliveryId, queuedAt] of this.queued)
      if (queuedAt <= requeueBefore) this.queued.delete(deliveryId);
    const deliveries = (await this.store.listReady(now, batchSize)).filter(
      (delivery) => !this.queued.has(delivery.id),
    );
    await Promise.all(
      deliveries.map(async (delivery): Promise<void> =>
        this.dispatch(delivery.id),
      ),
    );
    if (recoveredCount > 0 || deliveries.length > 0) {
      this.options.logger.info(
        {
          event: 'notification.reconciled',
          recoveredDeliveryCount: recoveredCount,
          pendingDeliveryCount: deliveries.length,
        },
        'Notification deliveries reconciled.',
      );
    }
  }

  private async statusSnapshot(
    log: NotificationLogRecord,
  ): Promise<NotificationStatusSnapshot> {
    const deliveries = await this.store.listDeliveries(log.id);
    const snapshots = await Promise.all(
      deliveries.map(async (delivery) => this.deliverySnapshot(delivery)),
    );
    const summary = {
      total: snapshots.length,
      pending: snapshots.filter((item) => item.status === 'pending').length,
      processing: snapshots.filter((item) =>
        ['preparing', 'submitting'].includes(item.status),
      ).length,
      retrying: snapshots.filter((item) => item.status === 'retrying').length,
      accepted: snapshots.filter((item) => item.status === 'accepted').length,
      failed: snapshots.filter((item) => item.status === 'failed').length,
      unknown: snapshots.filter((item) => item.status === 'unknown').length,
    };
    const status = summarizeNotificationDeliveries(deliveries);
    const updatedAt = deliveries.reduce(
      (latest, delivery) =>
        delivery.updatedAt > latest ? delivery.updatedAt : latest,
      log.updatedAt,
    );
    return {
      notificationId: log.id,
      idempotencyKey: log.idempotencyKey,
      status,
      terminal: ['completed', 'partial', 'failed', 'unknown'].includes(status),
      requiresAction: summary.failed > 0 || summary.unknown > 0,
      updatedAt,
      summary,
      deliveries: snapshots,
    };
  }

  private async deliverySnapshot(
    delivery: NotificationDeliveryRecord,
  ): Promise<NotificationDeliveryStatusSnapshot> {
    return {
      id: delivery.id,
      channelName: delivery.channelName,
      channelType: delivery.channelType,
      provider: {
        type: delivery.providerType,
      },
      attemptCount: delivery.attemptCount,
      status: delivery.status,
      nextRunAt: delivery.nextRunAt,
      error: delivery.lastError,
      createdAt: delivery.createdAt,
      updatedAt: delivery.updatedAt,
    };
  }

  private async emitStatusChanged(
    notificationId: string,
    sequence: number,
  ): Promise<void> {
    if (this.statusSubscriptions.size === 0) return;
    const snapshot = await this.getNotification(notificationId);
    if (!snapshot?.idempotencyKey) return;
    const event: NotificationStatusChangedEvent = {
      ...snapshot,
      idempotencyKey: snapshot.idempotencyKey,
    };
    for (const subscription of this.statusSubscriptions.values()) {
      if (
        subscription.filter.notificationId &&
        subscription.filter.notificationId !== event.notificationId
      )
        continue;
      if (
        subscription.filter.idempotencyKey &&
        subscription.filter.idempotencyKey !== event.idempotencyKey
      )
        continue;
      this.notifySubscription(subscription, event, sequence);
    }
  }

  private scheduleStatusChanged(notificationId: string): void {
    const sequence = this.issueStatusSequence();
    void this.emitStatusChanged(notificationId, sequence).catch(
      (error: unknown) => {
        this.options.logger.warn(
          {
            event: 'notification.status_emit_failed',
            err: safeLogError(error),
            notificationId,
          },
          'Failed to emit a notification status change.',
        );
      },
    );
  }

  private async emitCurrentStatus(
    subscriptionId: string,
    subscription: StatusSubscription,
    sequence: number,
  ): Promise<void> {
    const snapshot = subscription.filter.notificationId
      ? await this.getNotification(subscription.filter.notificationId)
      : await this.getByIdempotencyKey(subscription.filter.idempotencyKey!);
    if (
      !snapshot?.idempotencyKey ||
      this.statusSubscriptions.get(subscriptionId) !== subscription
    )
      return;
    this.notifySubscription(
      subscription,
      {
        ...snapshot,
        idempotencyKey: snapshot.idempotencyKey,
      },
      sequence,
    );
  }

  private notifySubscription(
    subscription: StatusSubscription,
    event: NotificationStatusChangedEvent,
    sequence: number,
  ): void {
    if (sequence <= subscription.lastDeliveredSequence) return;
    subscription.lastDeliveredSequence = sequence;
    void Promise.resolve()
      .then(() => subscription.listener(event))
      .catch((error: unknown) => {
        this.options.logger.warn(
          {
            event: 'notification.status_listener_failed',
            err: safeLogError(error),
            notificationId: event.notificationId,
          },
          'Notification status listener failed.',
        );
      });
  }

  private issueStatusSequence(): number {
    this.nextStatusSequence += 1;
    return this.nextStatusSequence;
  }

  /**
   * Starts channel `name` from the configuration as it is now. A channel whose configuration changed since it started
   * is rebuilt, and one that was removed or disabled is retired: sends already running on the old instance finish
   * there before it closes, and new deliveries use the current one or find the channel unavailable.
   */
  private ensureRuntime(name: string): Promise<void> {
    this.retireStaleRuntimes();
    const config = this.currentConfig().channels[name];
    if (!config || config.enabled === false)
      return Promise.reject(
        new NotificationTransportUnavailableError(
          `Notification Channel "${name}" is not enabled.`,
        ),
      );
    if (this.channelManager.has(name)) return Promise.resolve();
    const fingerprint = configFingerprint(config);
    const key = `${name}\u0000${fingerprint}`;
    const existing = this.runtimePromises.get(key);
    if (existing) return existing;
    const operation = this.createRuntime(name, config, fingerprint).catch(
      (error: unknown) => {
        throw error instanceof NotificationTransportUnavailableError
          ? error
          : // Keep the original message: a failed delivery records it as the reason the Channel was unavailable.
            new NotificationTransportUnavailableError(
              error instanceof Error ? error.message : String(error),
              { cause: error },
            );
      },
    );
    this.runtimePromises.set(key, operation);
    const settle = (): void => {
      if (this.runtimePromises.get(key) === operation)
        this.runtimePromises.delete(key);
    };
    operation.then(settle, settle);
    return operation;
  }

  /** Retires every running channel the configuration removed, disabled or changed since it started. */
  private retireStaleRuntimes(): void {
    const channels = this.currentConfig().channels;
    for (const [name, fingerprint] of this.runtimeConfigs) {
      const config = channels[name];
      if (
        config &&
        config.enabled !== false &&
        configFingerprint(config) === fingerprint
      )
        continue;
      this.runtimeConfigs.delete(name);
      void this.channelManager.retire(name);
    }
  }

  private async createRuntime(
    name: string,
    config: NotificationChannelConfigInput,
    fingerprint: string,
  ): Promise<void> {
    const register = (runtime: Parameters<ChannelManager['register']>[1]) => {
      // The configuration changed again while this one started: it is already out of date.
      if (
        configFingerprint(this.currentConfig().channels[name]) !== fingerprint
      )
        throw new NotificationTransportUnavailableError(
          `Notification Channel "${name}" changed while it started.`,
        );
      this.channelManager.register(name, runtime);
      this.runtimeConfigs.set(name, fingerprint);
    };
    const type = resolveChannelType(config);
    const registered = this.registry.channelType(type);
    if (registered) {
      const runtime = await registered.create(
        {
          channelName: name,
          container: this.container,
          publicOrigin: this.options.publicOrigin,
          publicBasePath: this.options.publicBasePath,
        },
        config,
        { logger: this.options.logger, now: () => this.store.now() },
      );
      register(runtime);
      return;
    }
    throw new NotificationTransportUnavailableError(
      'Notification channel type is unavailable.',
    );
  }
}

/** A channel configuration as a stable string, to tell whether it changed; `undefined` for none. */
function configFingerprint(config: object | undefined): string {
  const sorted = (value: unknown): unknown =>
    Array.isArray(value)
      ? value.map(sorted)
      : value !== null && typeof value === 'object'
        ? Object.fromEntries(
            Object.keys(value)
              .sort()
              .map((key) => [key, sorted(Reflect.get(value, key))]),
          )
        : value;
  return JSON.stringify(sorted(config ?? null));
}

/** What the delivery log searches a delivery by: the recipient's user id, address or device, else the channel. */
function recipientKeyOf(
  recipient: object,
  channel: string,
  own?: string,
): string {
  if (typeof own === 'string' && own) return own.slice(0, 191);
  for (const key of ['userId', 'address', 'email', 'id'])
    if (key in recipient) {
      const value: unknown = Reflect.get(recipient, key);
      if (typeof value === 'string' && value) return value.slice(0, 191);
    }
  return channel.slice(0, 191);
}

export function createNotificationManager<
  const TConfig extends Readonly<
    Record<string, import('./types.js').NotificationChannelConfigInput>
  >,
>(
  options: Omit<
    NotificationManagerOptions<
      import('./types.js').ConfiguredNotificationChannels<TConfig>
    >,
    'config'
  > & {
    readonly config: Omit<
      import('./types.js').NotificationConfigInput,
      'channels'
    > & { readonly channels: TConfig };
  },
): NotificationManager<
  import('./types.js').ConfiguredNotificationChannels<TConfig>
>;
export function createNotificationManager<
  TChannels extends {
    readonly [
      K in keyof TChannels
    ]: import('./types.js').NotificationChannelSchema;
  },
>(
  options: NotificationManagerOptions<TChannels>,
): NotificationManager<TChannels>;
export function createNotificationManager<
  TChannels extends {
    readonly [
      TType in keyof TChannels
    ]: import('./types.js').NotificationChannelSchema;
  },
>(
  options: NotificationManagerOptions<TChannels>,
): NotificationManager<TChannels> {
  return new NotificationManager(options);
}

const CHANNEL_ISSUES = {
  'channelIssues.unknownType':
    'No installed plugin provides this channel type. Install the plugin that provides it, or correct the type in config.yml.',
  'channelIssues.startFailed':
    'The channel could not start with its configuration. Check its settings in config.yml and the server log.',
} as const;

/** A channel problem in this plugin's server locales, for the settings page to show in the reader's language. */
function issueText(key: keyof typeof CHANNEL_ISSUES): NotificationI18nText {
  return { ns: NOTIFICATION_NAMESPACE, key, defaultValue: CHANNEL_ISSUES[key] };
}
