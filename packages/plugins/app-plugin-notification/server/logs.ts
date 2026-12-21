import type {
  NotificationAttemptRecord,
  NotificationDeliveryCount,
  NotificationDeliveryFilter,
  NotificationDeliveryRecord,
  NotificationDeliveryStatus,
  NotificationLogCursor,
  NotificationLogRecord,
  NotificationRetryAuditRecord,
  NotificationStore,
} from './store.js';
import { summarizeNotificationDeliveries } from './store.js';
import { groupByKey } from './group-by.js';
import { maskRecipientKey, sanitizeError } from './redaction.js';

export interface NotificationLogDetails {
  readonly log: Omit<NotificationLogRecord, 'messageSnapshot' | 'skipped'>;
  readonly deliveries: readonly {
    readonly delivery: Omit<
      NotificationDeliveryRecord,
      'recipientSnapshot' | 'messageSnapshot' | 'leaseToken' | 'leaseExpiresAt'
    >;
    readonly attempts: readonly NotificationAttemptRecord[];
    readonly retryAudits: readonly NotificationRetryAuditRecord[];
  }[];
}

/** A delivery as the delivery log lists it: no message, recipient snapshot or lease. */
export type NotificationSafeDelivery =
  NotificationLogDetails['deliveries'][number]['delivery'];

export interface NotificationDeliveryLogEntry {
  readonly delivery: NotificationSafeDelivery;
  readonly kind?: string;
  readonly sourceType: string;
  readonly sourceReferenceId?: string;
  readonly sourceLabel?: string;
  readonly sourcePath?: string;
  readonly idempotencyKey?: string;
}

export interface NotificationDeliveryLogDetails extends NotificationDeliveryLogEntry {
  readonly attempts: readonly NotificationAttemptRecord[];
  readonly retryAudits: readonly NotificationRetryAuditRecord[];
}

export class NotificationLogs {
  constructor(private readonly store: NotificationStore) {}

  async list(
    limit?: number,
  ): Promise<
    readonly Omit<NotificationLogRecord, 'messageSnapshot' | 'skipped'>[]
  > {
    return (await this.store.listLogs(limit)).map(redactLog);
  }

  /**
   * Logs newest first with their deliveries, attempts and retry audits, without a query per log or delivery: one for the
   * logs, two for their deliveries, and one each for attempts and retry audits per 500 deliveries.
   */
  async listDetails(
    limit?: number,
    before?: NotificationLogCursor,
  ): Promise<readonly NotificationLogDetails[]> {
    return this.details(await this.store.listLogs(limit, before));
  }

  /** One page of the delivery log, newest first, starting after `before` or after the first `offset` deliveries. */
  async listDeliveryLog(
    filter: NotificationDeliveryFilter,
    limit: number,
    before?: NotificationLogCursor,
    offset?: number,
  ): Promise<readonly NotificationDeliveryLogEntry[]> {
    if (!this.store.listDeliveryLog) return [];
    // The store lists no snapshot or lease already.
    return (
      await this.store.listDeliveryLog(filter, limit, before, offset)
    ).map((entry) => ({ ...entry, delivery: maskDelivery(entry.delivery) }));
  }

  /** How many deliveries match `filter` per status, ignoring its status filter. */
  async countDeliveryStatuses(
    filter: NotificationDeliveryFilter,
  ): Promise<Partial<Record<NotificationDeliveryStatus, number>>> {
    const counts: readonly NotificationDeliveryCount[] =
      (await this.store.countDeliveryStatuses?.(filter)) ?? [];
    return Object.fromEntries(
      counts.map(({ status, count }) => [status, count]),
    );
  }

  /** One delivery with what its send was about, its attempts and retry audits. */
  async getDelivery(
    id: string,
  ): Promise<NotificationDeliveryLogDetails | undefined> {
    const delivery = await this.store.getDelivery(id);
    if (!delivery) return undefined;
    const [log, attempts, retryAudits] = await Promise.all([
      this.store.getLog(delivery.notificationId),
      this.store.listAttempts(id),
      this.store.listRetryAudits(id),
    ]);
    return {
      delivery: redactDelivery(delivery),
      ...(log?.kind ? { kind: log.kind } : {}),
      sourceType: log?.sourceType ?? 'application',
      ...(log?.sourceReferenceId
        ? { sourceReferenceId: log.sourceReferenceId }
        : {}),
      ...(log?.sourceLabel ? { sourceLabel: log.sourceLabel } : {}),
      ...(log?.sourcePath ? { sourcePath: log.sourcePath } : {}),
      ...(log?.idempotencyKey ? { idempotencyKey: log.idempotencyKey } : {}),
      attempts: attempts.map(maskAttempt),
      retryAudits,
    };
  }

  async get(id: string): Promise<NotificationLogDetails | undefined> {
    const log = await this.store.getLog(id);
    return log ? (await this.details([log]))[0] : undefined;
  }

  private async details(
    logs: readonly NotificationLogRecord[],
  ): Promise<NotificationLogDetails[]> {
    if (!logs.length) return [];
    const deliveryRecords = await this.store.listDeliveriesOf(
      logs.map((log) => log.id),
    );
    const deliveryIds = deliveryRecords.map((delivery) => delivery.id);
    const [attempts, retryAudits] = await Promise.all([
      this.store.listAttemptsOf(deliveryIds),
      this.store.listRetryAuditsOf(deliveryIds),
    ]);
    const deliveriesByLog = groupByKey(
      deliveryRecords,
      (delivery) => delivery.notificationId,
    );
    const attemptsByDelivery = groupByKey(attempts, (item) => item.deliveryId);
    const auditsByDelivery = groupByKey(retryAudits, (item) => item.deliveryId);
    return logs.map((log) => {
      const deliveries = deliveriesByLog.get(log.id) ?? [];
      const currentLog = {
        ...log,
        status: summarizeNotificationDeliveries(deliveries),
        updatedAt: deliveries.reduce(
          (latest, delivery) =>
            delivery.updatedAt > latest ? delivery.updatedAt : latest,
          log.updatedAt,
        ),
      };
      return {
        log: redactLog(currentLog),
        deliveries: deliveries.map((delivery) => ({
          delivery: redactDelivery(delivery),
          attempts: (attemptsByDelivery.get(delivery.id) ?? []).map(
            maskAttempt,
          ),
          retryAudits: auditsByDelivery.get(delivery.id) ?? [],
        })),
      };
    });
  }
}

function redactLog(
  record: NotificationLogRecord,
): Omit<NotificationLogRecord, 'messageSnapshot' | 'skipped'> {
  const {
    messageSnapshot: _messageSnapshot,
    skipped: _skipped,
    ...safe
  } = record;
  return safe;
}

function redactDelivery(
  record: NotificationDeliveryRecord,
): NotificationLogDetails['deliveries'][number]['delivery'] {
  const {
    recipientSnapshot: _recipientSnapshot,
    messageSnapshot: _messageSnapshot,
    leaseToken: _leaseToken,
    leaseExpiresAt: _leaseExpiresAt,
    ...safe
  } = record;
  return maskDelivery(safe);
}

/**
 * Email addresses and phone numbers in the recipient key are masked; the stored key stays whole for search. The error is
 * sanitized again, for errors stored before sanitizing existed.
 */
function maskDelivery<
  T extends {
    readonly recipientKey?: string;
    readonly lastError?: NotificationAttemptRecord['error'];
  },
>(delivery: T): T {
  return {
    ...delivery,
    ...(delivery.recipientKey === undefined
      ? {}
      : { recipientKey: maskRecipientKey(delivery.recipientKey) }),
    ...(delivery.lastError
      ? { lastError: sanitizeError(delivery.lastError) }
      : {}),
  };
}

/** An attempt with its error sanitized, as {@link maskDelivery} does for the delivery. */
function maskAttempt(
  attempt: NotificationAttemptRecord,
): NotificationAttemptRecord {
  return attempt.error
    ? { ...attempt, error: sanitizeError(attempt.error) }
    : attempt;
}
