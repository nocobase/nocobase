import type { NotificationSource } from './source.js';
import type { NotificationTarget } from './shared-target.js';
import type {
  NotificationStatus,
  NotificationDeliveryStatusSnapshot,
  NotificationSkipReason,
  ProviderSendResult,
  NotificationStatusSnapshot,
  NotificationRetryDeliveryInput,
  NotificationStatusChangedFilter,
  NotificationStatusChangedListener,
} from './types.js';
import type { NotificationTemplateRegistry } from './templates.js';
import type { NotificationTemplateStore } from './template-store.js';
import type { NotificationDeliveryStore } from './store.js';
import type { NotificationPreferenceStore } from './preferences.js';
import type { NotificationLogsFacade } from './logs.js';
import type { NotificationChannelRegistry } from './registry.js';
export type NotificationChannelFamily =
  'in-app' | 'email' | 'sms' | 'web-push' | 'im' | (string & {});

export type NotificationTo =
  | {
      readonly users: readonly string[];
      readonly channelTypes?: readonly NotificationChannelFamily[];
    }
  | {
      readonly channel: string;
      readonly recipients?: readonly string[];
      readonly locale?: string;
    };

export type NotificationPayload<TMessage extends object = object> =
  | {
      readonly template: string;
      readonly data?: Readonly<Record<string, unknown>>;
    }
  | {
      readonly content: {
        readonly title: string;
        readonly body: string;
        readonly html?: string;
      };
    }
  | {
      readonly message: TMessage;
    };

export type NotificationSendInput<TMessage extends object = object> = {
  readonly target?: NotificationTarget;
  readonly source?: NotificationSource;
  readonly idempotencyKey?: string;
  readonly tag?: string;
} & (
  | ({ readonly to: NotificationTo } & Extract<
      NotificationPayload<TMessage>,
      { readonly template: string }
    >)
  | ({
      readonly to:
        | {
            readonly users: readonly string[];
            readonly channelTypes: readonly NotificationChannelFamily[];
          }
        | Extract<NotificationTo, { readonly channel: string }>;
    } & Extract<NotificationPayload<TMessage>, { readonly content: object }>)
  | ({
      readonly to: Extract<NotificationTo, { readonly channel: string }>;
    } & Extract<NotificationPayload<TMessage>, { readonly message: TMessage }>)
);

export type NotificationDirectSendInput<TMessage extends object = object> = {
  readonly signal?: AbortSignal;
  readonly source?: never;
  readonly idempotencyKey?: never;
  readonly to: Extract<NotificationTo, { readonly channel: string }>;
  readonly target?: NotificationTarget;
} & NotificationPayload<TMessage>;

export interface NotificationSendResult {
  readonly notificationId?: string;
  readonly idempotencyKey?: string;
  readonly deduplicated: boolean;
  readonly template?: string;
  readonly status?: NotificationStatus;
  readonly deliveries: readonly NotificationDeliveryStatusSnapshot[];
  readonly skipped: readonly {
    readonly userId: string;
    readonly channelType: string;
    readonly reason: NotificationSkipReason;
  }[];
}

export interface NotificationDirectSendResult {
  readonly channel: string;
  readonly results: readonly ProviderSendResult[];
}

export type StoreOrFactory<TStore> = TStore | (() => TStore);

export interface NotificationService {
  readonly channels: NotificationChannelRegistry;

  readonly templates: NotificationTemplateRegistry;

  readonly logs: NotificationLogsFacade;

  useDeliveryStore(store: StoreOrFactory<NotificationDeliveryStore>): void;
  usePreferenceStore(store: StoreOrFactory<NotificationPreferenceStore>): void;
  useTemplateStore(store: StoreOrFactory<NotificationTemplateStore>): void;

  send(input: NotificationSendInput): Promise<NotificationSendResult>;

  sendDirect(
    input: NotificationDirectSendInput,
  ): Promise<NotificationDirectSendResult>;

  getNotification(
    notificationId: string,
  ): Promise<NotificationStatusSnapshot | undefined>;

  getByIdempotencyKey(
    idempotencyKey: string,
  ): Promise<NotificationStatusSnapshot | undefined>;

  retryDelivery(
    input: NotificationRetryDeliveryInput,
  ): Promise<NotificationDeliveryStatusSnapshot>;

  onStatusChanged(
    filter: NotificationStatusChangedFilter,
    listener: NotificationStatusChangedListener,
  ): () => void;
}
