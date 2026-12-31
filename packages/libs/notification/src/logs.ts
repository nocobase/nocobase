import type {
  NotificationAttemptRecord,
  NotificationDeliveryCount,
  NotificationDeliveryFilter,
  NotificationDeliveryRecord,
  NotificationDeliveryStatus,
  NotificationDispatchFilter,
  NotificationLogCursor,
  NotificationLogRecord,
  NotificationRetryAuditRecord,
  NotificationDeliveryStore,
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

export type NotificationLogEvent =
  | {
      readonly mode: 'reliable';
      readonly notificationId: string;
      readonly deliveryId: string;
      readonly channel: string;
      readonly channelType: string;
      readonly template?: string;
      readonly recipientKey?: string;
      readonly status: 'accepted' | 'failed' | 'unknown';
      readonly attemptCount: number;
      readonly durationMs: number;
      readonly error?: import('./store.js').NotificationErrorRecord;

      readonly occurredAt: string;
    }
  | {
      readonly mode: 'direct';
      readonly channel: string;
      readonly channelType: string;
      readonly template?: string;
      readonly recipientCount: number;
      readonly status: 'accepted' | 'failed' | 'unknown';
      readonly durationMs: number;
      readonly error?: import('./store.js').NotificationErrorRecord;
      readonly occurredAt: string;
    };

export interface NotificationLogSink {
  readonly name: string;
  write(event: NotificationLogEvent): void | Promise<void>;
  close?(): void | Promise<void>;
}
type Query = NotificationDeliveryFilter & {
  channel?: string;
  template?: string;
  limit?: number;
  cursor?: NotificationLogCursor;
  offset?: number;
};
export type NotificationLogsFacade = Pick<
  NotificationLogs,
  | 'listDeliveries'
  | 'countDeliveries'
  | 'getDelivery'
  | 'listDispatches'
  | 'getDispatch'
  | 'prune'
  | 'addSink'
>;
export class NotificationLogs {
  constructor(
    private readonly resolve:
      NotificationDeliveryStore | (() => NotificationDeliveryStore),
  ) {}
  private get store() {
    return typeof this.resolve === 'function' ? this.resolve() : this.resolve;
  }
  private readonly sinks = new Set<NotificationLogSink>();
  addSink(sink: NotificationLogSink): () => void {
    this.sinks.add(sink);
    return () => {
      this.sinks.delete(sink);
    };
  }
  private readonly pending = new Set<Promise<void>>();
  private track(task: Promise<void>): void {
    this.pending.add(task);
    const done = () => this.pending.delete(task);
    void task.then(done, done);
  }
  emit(event: NotificationLogEvent): void {
    for (const sink of this.sinks)
      this.track(Promise.resolve().then(() => sink.write(event)));
  }
  async close(): Promise<void> {
    // A pending template lookup can enqueue more writes while we drain.
    while (this.pending.size) await Promise.allSettled(this.pending);
    await Promise.allSettled(
      [...this.sinks].map(async (sink) => sink.close?.()),
    );
    this.sinks.clear();
  }
  record(d: NotificationDeliveryRecord): void {
    if (
      !this.sinks.size ||
      !(
        d.status === 'accepted' ||
        d.status === 'failed' ||
        d.status === 'unknown'
      )
    )
      return;
    const event: NotificationLogEvent = {
      mode: 'reliable',
      notificationId: d.notificationId,
      deliveryId: d.id,
      channel: d.channelName,
      channelType: d.channelType,
      status: d.status,
      attemptCount: d.attemptCount,
      durationMs: Date.parse(d.updatedAt) - Date.parse(d.createdAt),
      occurredAt: d.updatedAt,
      ...(d.recipientKey && { recipientKey: maskRecipientKey(d.recipientKey) }),
      ...(d.lastError && { error: sanitizeError(d.lastError) }),
    };
    this.track(
      this.dispatchKind(d.notificationId).then(
        (template) => this.emit(template ? { ...event, template } : event),
        () => this.emit(event),
      ),
    );
  }
  private async dispatchKind(id: string) {
    const store = this.store;
    return store.getDispatchKind
      ? store.getDispatchKind(id)
      : (await store.getLog(id))?.kind;
  }
  async listDeliveries({
    channel,
    template,
    limit = 50,
    cursor,
    offset,
    ...filter
  }: Query = {}): Promise<{
    items: readonly NotificationDeliveryLogEntry[];
    nextCursor?: NotificationLogCursor;
  }> {
    const rows = await this.listDeliveryLog(
      {
        ...filter,
        ...(channel && { channelName: channel }),
        ...(template && { kind: template }),
      },
      limit + 1,
      cursor,
      offset,
    );
    const last = rows[limit - 1]?.delivery;
    return {
      items: rows.slice(0, limit),
      ...(rows.length > limit &&
        last && { nextCursor: { id: last.id, createdAt: last.createdAt } }),
    };
  }
  countDeliveries({ channel, template, ...filter }: Query = {}): ReturnType<
    NotificationLogs['countDeliveryStatuses']
  > {
    return this.countDeliveryStatuses({
      ...filter,
      ...(channel && { channelName: channel }),
      ...(template && { kind: template }),
    });
  }
  async prune({
    before,
    batchSize = 100,
  }: {
    before: string;
    batchSize?: number;
  }): Promise<import('./store.js').NotificationDeliveryPruneResult> {
    if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 500)
      throw new RangeError('Invalid notification prune batch size.');
    const store = this.store;
    if (!store.pruneExpired)
      return { deletedDispatches: 0, deletedDeliveries: 0 };
    return store.pruneExpired({
      before: new Date(before).toISOString(),
      batchSize,
    });
  }
  async listDispatches({
    limit = 50,
    cursor,
    template,
  }: Pick<Query, 'limit' | 'cursor' | 'template'> = {}): Promise<{
    items: readonly NotificationLogDetails[];
    nextCursor?: NotificationLogCursor;
  }> {
    const rows = await this.store.listLogs(limit + 1, cursor, template, {
      deferDeliverySummary: true,
    });
    const last = rows[limit - 1];
    return {
      items: await this.details(rows.slice(0, limit)),
      ...(rows.length > limit &&
        last && { nextCursor: { id: last.id, createdAt: last.createdAt } }),
    };
  }
  async getDispatch(id: string): Promise<
    | (NotificationLogDetails & {
        skipped: NonNullable<NotificationLogRecord['skipped']>;
        skippedSummary: Record<string, number>;
      })
    | undefined
  > {
    const log = await this.store.getLog(id);
    if (!log) return;
    const skipped = (log.skipped ?? []).map(
      ({ userId, channelType, reason }) => ({
        userId: maskRecipientKey(userId),
        channelType,
        reason,
      }),
    );
    return {
      ...(await this.details([log]))[0],
      skipped,
      skippedSummary: summarizeSkipped(log),
    };
  }

  /**
   * One page of the sends matching `filter`, newest first, each with how many recipients it left out per reason, and
   * how many match in all.
   */
  async listDispatchLog(
    filter: NotificationDispatchFilter,
    limit: number,
    offset?: number,
  ): Promise<{
    readonly items: readonly (NotificationLogDetails & {
      readonly skippedSummary: Record<string, number>;
    })[];
    readonly total: number;
  }> {
    if (!this.store.listDispatchLog) return { items: [], total: 0 };
    const { items: logs, total } = await this.store.listDispatchLog(
      filter,
      limit,
      offset,
      { deferDeliverySummary: true },
    );
    const details = await this.details(logs);
    return {
      items: details.map((entry, index) => ({
        ...entry,
        skippedSummary: summarizeSkipped(logs[index]),
      })),
      total,
    };
  }

  async list(
    limit?: number,
  ): Promise<
    readonly Omit<NotificationLogRecord, 'messageSnapshot' | 'skipped'>[]
  > {
    return (await this.store.listLogs(limit)).map(redactLog);
  }

  /**
   * Logs newest first with their deliveries, attempts and retry audits, without a query per log or delivery: one for the
   * logs, one for their deliveries, and one each for attempts and retry audits per 500 deliveries.
   */
  async listDetails(
    limit?: number,
    before?: NotificationLogCursor,
  ): Promise<readonly NotificationLogDetails[]> {
    return this.details(
      await this.store.listLogs(limit, before, undefined, {
        deferDeliverySummary: true,
      }),
    );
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

/** How many times a send left a recipient out, per reason. */
function summarizeSkipped(log: NotificationLogRecord): Record<string, number> {
  const summary: Record<string, number> = {};
  for (const { reason } of log.skipped ?? [])
    summary[reason] = (summary[reason] ?? 0) + 1;
  return summary;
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
