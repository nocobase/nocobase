import type { ApiClient } from '@nocobase/app-client';

import type {
  NotificationPreferenceChange,
  NotificationPreferencesView,
  NotificationTemplatePreview,
  NotificationTemplateText,
  NotificationTemplateView,
} from '@nocobase/notification/shared';
import type {
  NotificationChannelConfigView,
  NotificationCreateChannelInput,
  NotificationRuntimeSettingsView,
  NotificationSettingFieldView,
  NotificationSettingsChange,
  NotificationSettingsConfiguration,
  NotificationUpdateChannelInput,
  NotificationUpdateRuntimeSettingsInput,
} from '../../shared/settings.js';
import type {
  NotificationAttempt,
  NotificationDeliveryError,
  NotificationLogDetails,
  NotificationRetryAudit,
  NotificationStatus,
} from '../notification-client.js';

/** A problem with a channel; `{{link}}` in the message marks where `link`, the place that fixes it, goes. */
export interface NotificationChannelIssue {
  readonly message: string;
  readonly blocksTest: boolean;
  readonly link?:
    | {
        readonly text: string;
        readonly tab: 'channels' | 'kinds' | 'deliveries' | 'runtime';
        readonly field?: string;
      }
    /** Another page of the application. */
    | { readonly text: string; readonly path: string };
}

/** One configured channel, as `GET /notifications/channels` answers it. */
export interface NotificationChannelView {
  readonly name: string;
  readonly type: string;
  /** The message family kinds and preferences use: `in-app`, `email`, `web-push` or `im`. */
  readonly channelType: string;
  readonly typeLabel?: NotificationTemplateText;
  readonly contributor?: string;
  readonly enabled: boolean;
  readonly summary: readonly {
    readonly label: NotificationTemplateText;
    readonly value: string;
    /** When given, the page shows whether the setting has a value instead of `value`. */
    readonly status?: 'set' | 'unset';
  }[];
  /** What should be fixed in the channel's configuration, in the page's language. */
  readonly issues?: readonly NotificationChannelIssue[];
  readonly testable: boolean;
  readonly reachesUsers: boolean;
  readonly last24h: {
    readonly accepted: number;
    readonly failed: number;
    readonly pending: number;
    readonly unknown: number;
    /** When the latest failed delivery failed, as an ISO time; absent without failures or from an older server. */
    readonly lastFailedAt?: string;
  };
  /** How it can be changed here and what it is set to; absent from a server that predates it. */
  readonly config?: NotificationChannelConfigView;
}

/** A channel type an installed plugin provides. */
export interface NotificationChannelTypeInfo {
  readonly type: string;
  readonly channelType: string;
  readonly typeLabel?: NotificationTemplateText;
  /** What a channel of the type is set up with; absent when it cannot be set up on the page. */
  readonly fields?: readonly NotificationSettingFieldView[];
  /** Whether a channel of the type can be added on the page. */
  readonly addable?: boolean;
}

export interface NotificationDeliverySettings {
  readonly retry: {
    readonly maxAttempts: number;
    readonly intervalMs: number;
    readonly configured: boolean;
  };
  readonly jobs?: string;
}

export interface NotificationKindListItem extends NotificationTemplateView {
  readonly sentLast7Days: number;
}

/** The outcome groups the delivery log filters by. */
export const DELIVERY_OUTCOMES = [
  'failed',
  'retrying',
  'unknown',
  'pending',
  'accepted',
] as const;
export type NotificationDeliveryOutcome = (typeof DELIVERY_OUTCOMES)[number];

export interface NotificationDeliveryView {
  readonly id: string;
  readonly notificationId: string;
  readonly channelName: string;
  readonly channelType: string;
  readonly providerType: string;
  readonly recipientKey?: string;
  readonly attemptCount: number;
  readonly status: NotificationStatus;
  readonly nextRunAt?: string;
  readonly lastError?: NotificationDeliveryError;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface NotificationDeliveryLogEntry {
  readonly delivery: NotificationDeliveryView;
  /** The recipient user's name, for a delivery filed under a user id. */
  readonly recipientName?: string;
  readonly kind?: string;
  readonly sourceType: string;
  readonly sourceReferenceId?: string;
  /** What people call the source record, such as an order number. */
  readonly sourceLabel?: string;
  /** The source record's route path in this application. */
  readonly sourcePath?: string;
  readonly idempotencyKey?: string;
}

export interface NotificationDeliveryLogDetails extends NotificationDeliveryLogEntry {
  readonly attempts: readonly NotificationAttempt[];
  readonly retryAudits: readonly NotificationRetryAudit[];
}

export interface NotificationDeliveryFilter {
  readonly status?: NotificationDeliveryOutcome;
  readonly channel?: string;
  readonly kind?: string;
  readonly q?: string;
  readonly from?: string;
  readonly to?: string;
}

/** A send as the log lists it, with how many times it left a recipient out, per reason. */
export interface NotificationDispatchLogEntry extends NotificationLogDetails {
  readonly skippedSummary?: Readonly<Record<string, number>>;
}

/** A recipient a send left out on one channel type. */
export interface NotificationSkippedRecipient {
  /** Masked when the id is an email address or a phone number. */
  readonly userId: string;
  readonly userName?: string;
  readonly channelType: string;
  /** `preference`, `no_channel`, `no_recipient`, or a reason a newer server adds. */
  readonly reason: string;
}

export interface NotificationDispatchDetails extends NotificationDispatchLogEntry {
  readonly skipped: readonly NotificationSkippedRecipient[];
  readonly skippedSummary: Readonly<Record<string, number>>;
}

export interface NotificationDispatchPage {
  readonly data: readonly NotificationDispatchLogEntry[];
  readonly meta: {
    readonly total?: number;
    readonly page?: number;
    readonly pageSize?: number;
  };
}

export interface NotificationChannelTestResult {
  readonly notificationId: string;
  readonly status: string;
  /** The delivery that tells how the test went; absent from a server that predates it. */
  readonly delivery?: Pick<
    NotificationDeliveryView,
    'id' | 'status' | 'lastError'
  >;
}

export interface NotificationDeliveryPage {
  readonly data: readonly NotificationDeliveryLogEntry[];
  readonly meta: {
    readonly nextPageToken?: string;
    /** Deliveries matching every filter; absent from a server that predates it. */
    readonly total?: number;
    readonly page?: number;
    readonly pageSize?: number;
    readonly statusCounts: Partial<Record<NotificationDeliveryOutcome, number>>;
  };
}

interface DataResponse<T> {
  readonly data: T;
}

export interface NotificationSettingsApi {
  channels(): Promise<{
    readonly data: readonly NotificationChannelView[];
    readonly meta: {
      readonly delivery: NotificationDeliverySettings;
      readonly channelTypes?: readonly NotificationChannelTypeInfo[];
      /** Absent when the application cannot change its configuration here. */
      readonly configuration?: NotificationSettingsConfiguration;
    };
  }>;
  createChannel(
    input: NotificationCreateChannelInput,
  ): Promise<NotificationSettingsChange>;
  updateChannel(
    name: string,
    input: NotificationUpdateChannelInput,
  ): Promise<NotificationSettingsChange>;
  deleteChannel(name: string): Promise<NotificationSettingsChange>;
  runtimeSettings(): Promise<NotificationRuntimeSettingsView>;
  updateRuntimeSettings(
    input: NotificationUpdateRuntimeSettingsInput,
  ): Promise<NotificationSettingsChange>;
  testChannel(name: string): Promise<NotificationChannelTestResult>;
  kinds(): Promise<readonly NotificationKindListItem[]>;
  kind(id: string, channelType?: string): Promise<NotificationTemplateView>;
  /** `draft` previews unsaved application defaults instead of the saved ones. */
  previewKind(
    id: string,
    locale: string,
    draft?: { readonly title?: string; readonly body?: string },
    channelType?: string,
    previewChannelType?: string,
  ): Promise<NotificationTemplatePreview>;
  /** Saves application defaults; answers 409 when they changed since `revision`. */
  saveKindTemplate(
    id: string,
    input: {
      readonly locale: string;
      readonly channelType?: string;
      readonly revision: number;
      readonly overrides: { readonly title?: string; readonly body?: string };
    },
  ): Promise<void>;
  /** Restores the built-in text; answers 409 when the application defaults changed since `revision`. */
  resetTemplate(
    id: string,
    input: {
      readonly locale: string;
      readonly channelType?: string;
      readonly revision: number;
    },
  ): Promise<void>;
  /**
   * One page of the log: `page` (1-based) and `pageSize` page by number; a string continues after a page's
   * `meta.nextPageToken`.
   */
  deliveries(
    filter: NotificationDeliveryFilter,
    page?: string | { readonly page: number; readonly pageSize: number },
  ): Promise<NotificationDeliveryPage>;
  delivery(id: string): Promise<NotificationDeliveryLogDetails>;
  /** One page of the sends that left at least one recipient out, newest first. */
  skippedDispatches(
    filter: Pick<NotificationDeliveryFilter, 'kind' | 'q' | 'from' | 'to'>,
    page: { readonly page: number; readonly pageSize: number },
  ): Promise<NotificationDispatchPage>;
  /** One send with the recipients it left out. */
  dispatch(id: string): Promise<NotificationDispatchDetails>;
  retryDelivery(
    id: string,
    reason: string,
  ): Promise<NotificationDeliveryLogDetails>;
  preferences(): Promise<NotificationPreferencesView>;
  savePreferences(
    items: readonly NotificationPreferenceChange[],
  ): Promise<NotificationPreferencesView>;
}

const segment = (value: string): string => encodeURIComponent(value);

/** The settings and preferences endpoints of `/api/notifications`. */
export function notificationSettingsApi(
  api: ApiClient,
): NotificationSettingsApi {
  const data = async <T>(
    options: Parameters<ApiClient['request']>[0],
  ): Promise<T> => (await api.request<DataResponse<T>>(options)).data;
  return {
    channels: () => api.request({ path: 'notifications/channels' }),
    createChannel: (json) =>
      data({ path: 'notifications/channels', method: 'POST', json }),
    updateChannel: (name, json) =>
      data({
        path: `notifications/channels/${segment(name)}`,
        method: 'PATCH',
        json,
      }),
    deleteChannel: (name) =>
      data({
        path: `notifications/channels/${segment(name)}`,
        method: 'DELETE',
      }),
    runtimeSettings: () => data({ path: 'notifications/runtimeSettings' }),
    updateRuntimeSettings: (json) =>
      data({ path: 'notifications/runtimeSettings', method: 'PATCH', json }),
    testChannel: (name) =>
      data({
        path: `notifications/channels/${segment(name)}/test`,
        method: 'POST',
      }),
    kinds: () => data({ path: 'notifications/templates' }),
    kind: (id, channelType) =>
      data({
        ...(channelType !== undefined && { query: { channelType } }),
        path: `notifications/templates/${segment(id)}`,
      }),
    previewKind: (id, locale, draft, channelType, previewChannelType) =>
      data({
        path: `notifications/templates/${segment(id)}/preview`,
        method: 'POST',
        json: {
          locale,
          draft,
          channelType,
          ...(previewChannelType !== undefined && { previewChannelType }),
        },
      }),
    async saveKindTemplate(id, input) {
      await api.request({
        path: `notifications/templates/${segment(id)}`,
        method: 'PUT',
        json: input,
      });
    },
    async resetTemplate(id, input) {
      await api.request({
        path: `notifications/templates/${segment(id)}`,
        method: 'DELETE',
        json: input,
      });
    },
    deliveries(filter, page) {
      const query: Record<string, string | number> = { pageSize: 50 };
      for (const [key, value] of Object.entries(filter))
        if (typeof value === 'string' && value) query[key] = value;
      if (typeof page === 'string') query.pageToken = page;
      else if (page) {
        query.page = page.page;
        query.pageSize = page.pageSize;
      }
      return api.request({ path: 'notifications/deliveries', query });
    },
    delivery: (id) => data({ path: `notifications/deliveries/${segment(id)}` }),
    skippedDispatches: ({ kind, q, from, to }, { page, pageSize }) =>
      api.request({
        path: 'notifications/dispatches',
        query: {
          skipped: 'true',
          ...(kind && { kind }),
          ...(q && { q }),
          ...(from && { from }),
          ...(to && { to }),
          page,
          pageSize,
        },
      }),
    dispatch: (id) => data({ path: `notifications/dispatches/${segment(id)}` }),
    retryDelivery: (id, reason) =>
      data({
        path: `notifications/deliveries/${segment(id)}/retry`,
        method: 'POST',
        json: { reason },
      }),
    preferences: () => data({ path: 'notifications/preferences' }),
    savePreferences: (items) =>
      data({
        path: 'notifications/preferences',
        method: 'PUT',
        json: { items },
      }),
  };
}
