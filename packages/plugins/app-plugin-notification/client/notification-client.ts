import type { ApiClient } from '@nocobase/app-client';

export type NotificationStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'partial'
  | 'preparing'
  | 'submitting'
  | 'retrying'
  | 'accepted'
  | 'failed'
  | 'unknown';

/** Why a delivery failed. The server keeps a code and a category and never the provider's own message. */
export interface NotificationDeliveryError {
  readonly message: string;
  readonly code?: string;
  readonly category?: string;
  /** The precise cause in the page's language, when the channel type describes the error. */
  readonly summary?: string;
  /** How to fix it. */
  readonly action?: string;
  /** The page of this application that fixes it. */
  readonly link?: { readonly text: string; readonly path: string };
}

export interface NotificationAttempt {
  readonly id: string;
  readonly sequence: number;
  readonly providerType: string;
  readonly status: NotificationStatus;
  readonly startedAt: string;
  readonly finishedAt?: string;
  readonly providerMessageId?: string;
  readonly error?: NotificationDeliveryError;
}

export interface NotificationRetryAudit {
  readonly id: string;
  readonly deliveryId: string;
  readonly resolution: {
    readonly type: 'terminal_failure';
    readonly reason: string;
    readonly requestedAt: string;
  };
  readonly providerIdempotency?: {
    readonly startedAt: string;
    readonly expiresAt?: string;
  };
  readonly createdAt: string;
}

export interface NotificationDeliveryDetails {
  readonly delivery: {
    readonly id: string;
    readonly channelName: string;
    readonly channelType: string;
    readonly providerType: string;
    readonly attemptCount: number;
    readonly status: NotificationStatus;
    readonly nextRunAt?: string;
    readonly lastError?: NotificationDeliveryError;
    readonly createdAt: string;
    readonly updatedAt: string;
  };
  readonly attempts: readonly NotificationAttempt[];
  readonly retryAudits: readonly NotificationRetryAudit[];
}

export interface NotificationLogDetails {
  readonly log: {
    readonly id: string;
    readonly idempotencyKey?: string;
    readonly kind?: string;
    readonly sourceType: string;
    readonly sourceReferenceId?: string;
    readonly sourceLabel?: string;
    readonly sourcePath?: string;
    readonly status: NotificationStatus;
    readonly createdAt: string;
    readonly updatedAt: string;
  };
  readonly deliveries: readonly NotificationDeliveryDetails[];
}

interface DataResponse<T> {
  readonly data: T;
}

export class NotificationClient {
  constructor(private readonly api: ApiClient) {}

  /** The newest logs, the most the server returns in one page. */
  listLogs(): Promise<readonly NotificationLogDetails[]> {
    return this.api
      .request<DataResponse<readonly NotificationLogDetails[]>>({
        path: 'notifications/dispatches',
        query: { pageSize: 100 },
      })
      .then((response) => response.data);
  }
}
