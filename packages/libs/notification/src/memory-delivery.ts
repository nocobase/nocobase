import {
  summarizeNotificationDeliveries,
  type NotificationAttemptRecord,
  type NotificationDeliveryRecord,
  type NotificationDeliveryStatus,
  type NotificationErrorRecord,
  type NotificationLogBundle,
  type NotificationLogCursor,
  type NotificationLogRecord,
  type NotificationRetryAuditRecord,
  type NotificationRetryResolutionRecord,
  type NotificationDeliveryStore,
} from './store.js';

export class MemoryNotificationDeliveryStore implements NotificationDeliveryStore {
  private readonly logs = new Map<string, NotificationLogRecord>();
  private readonly deliveries = new Map<string, NotificationDeliveryRecord>();
  private readonly attempts = new Map<string, NotificationAttemptRecord[]>();
  private readonly retryAudits = new Map<
    string,
    NotificationRetryAuditRecord[]
  >();

  async pruneExpired({
    before,
    batchSize = 100,
  }: {
    before: string;
    batchSize?: number;
  }): Promise<import('./store.js').NotificationDeliveryPruneResult> {
    let deletedDispatches = 0,
      deletedDeliveries = 0;
    const grouped = new Map<string, NotificationDeliveryRecord[]>();
    for (const d of this.deliveries.values()) {
      const rows = grouped.get(d.notificationId) ?? [];
      rows.push(d);
      grouped.set(d.notificationId, rows);
    }
    for (const log of this.logs.values()) {
      if (log.createdAt >= before) continue;
      const rows = grouped.get(log.id) ?? [];
      if (rows.some((d) => d.status !== 'accepted' && d.status !== 'failed'))
        continue;
      for (const { id } of rows) {
        this.attempts.delete(id);
        this.retryAudits.delete(id);
        this.deliveries.delete(id);
        deletedDeliveries++;
      }
      this.logs.delete(log.id);
      if (++deletedDispatches >= batchSize) break;
    }
    return { deletedDispatches, deletedDeliveries };
  }
  async now(): Promise<string> {
    return new Date().toISOString();
  }

  async create(bundle: NotificationLogBundle): Promise<void> {
    this.logs.set(bundle.log.id, bundle.log);
    for (const delivery of bundle.deliveries) {
      this.deliveries.set(delivery.id, delivery);
    }
  }

  async createOrGetByIdempotency(
    bundle: NotificationLogBundle,
  ): Promise<
    | { readonly outcome: 'created'; readonly bundle: NotificationLogBundle }
    | { readonly outcome: 'existing'; readonly bundle: NotificationLogBundle }
    | { readonly outcome: 'conflict'; readonly bundle: NotificationLogBundle }
  > {
    const existing = [...this.logs.values()].find(
      (log) => log.idempotencyKey === bundle.log.idempotencyKey,
    );
    if (existing) {
      const existingBundle = {
        log: await this.withSummary(existing),
        deliveries: await this.listDeliveries(existing.id),
      };
      return existing.requestFingerprint === bundle.log.requestFingerprint
        ? { outcome: 'existing', bundle: existingBundle }
        : { outcome: 'conflict', bundle: existingBundle };
    }
    await this.create(bundle);
    return { outcome: 'created', bundle };
  }

  async getLog(id: string): Promise<NotificationLogRecord | undefined> {
    const log = this.logs.get(id);
    return log ? this.withSummary(log) : undefined;
  }

  async getLogByIdempotencyKey(
    idempotencyKey: string,
  ): Promise<NotificationLogRecord | undefined> {
    const log = [...this.logs.values()].find(
      (candidate) => candidate.idempotencyKey === idempotencyKey,
    );
    return log ? this.withSummary(log) : undefined;
  }

  async listLogs(
    limit: number = 100,
    before?: NotificationLogCursor,
    template?: string,
  ): Promise<readonly NotificationLogRecord[]> {
    const logs = await Promise.all(
      [...this.logs.values()]
        .filter((log) => !template || log.kind === template)
        .map((log) => this.withSummary(log)),
    );
    return logs
      .sort(
        (left, right) =>
          right.createdAt.localeCompare(left.createdAt) ||
          right.id.localeCompare(left.id),
      )
      .filter(
        (log) =>
          !before ||
          log.createdAt < before.createdAt ||
          (log.createdAt === before.createdAt && log.id < before.id),
      )
      .slice(0, limit);
  }

  async listDispatchLog(
    filter: import('./store.js').NotificationDispatchFilter,
    limit: number,
    offset = 0,
  ): Promise<{
    readonly items: readonly NotificationLogRecord[];
    readonly total: number;
  }> {
    const matching = (
      await this.listLogs(this.logs.size, undefined, filter.kind)
    ).filter(
      (log) =>
        (!filter.skipped || log.skipped?.length) &&
        (!filter.from || log.createdAt >= filter.from) &&
        (!filter.to || log.createdAt < filter.to) &&
        (!filter.search ||
          [
            log.id,
            log.idempotencyKey,
            log.sourceReferenceId,
            log.sourceLabel,
          ].includes(filter.search)),
    );
    return {
      items: matching.slice(offset, offset + limit),
      total: matching.length,
    };
  }

  async listDeliveryLog(
    filter: import('./store.js').NotificationDeliveryFilter,
    limit: number,
    before?: NotificationLogCursor,
    offset = 0,
  ): Promise<readonly import('./store.js').NotificationDeliveryLogRecord[]> {
    return [...this.deliveries.values()]
      .sort(
        (a, b) =>
          b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id),
      )
      .flatMap((d) => {
        const log = this.logs.get(d.notificationId)!;
        if (
          (filter.kind && filter.kind !== log.kind) ||
          (filter.channelName && d.channelName !== filter.channelName) ||
          (filter.statuses && !filter.statuses.includes(d.status)) ||
          (filter.from && d.createdAt < filter.from) ||
          (filter.to && d.createdAt >= filter.to) ||
          (filter.search &&
            ![
              d.recipientKey,
              d.notificationId,
              log.idempotencyKey,
              log.sourceReferenceId,
              log.sourceLabel,
            ].some((field) => field?.includes(filter.search!))) ||
          (before &&
            (d.createdAt > before.createdAt ||
              (d.createdAt === before.createdAt && d.id >= before.id)))
        )
          return [];
        const {
          recipientSnapshot: _r,
          messageSnapshot: _m,
          leaseExpiresAt: _e,
          leaseToken: _t,
          ...delivery
        } = d;
        return [
          {
            delivery,
            sourceType: log.sourceType,
            ...(log.kind && { kind: log.kind }),
          },
        ];
      })
      .slice(offset, offset + limit);
  }
  async countDeliveryStatuses(
    filter: import('./store.js').NotificationDeliveryFilter,
  ): Promise<readonly import('./store.js').NotificationDeliveryCount[]> {
    const rows = await this.listDeliveryLog(filter, this.deliveries.size);
    const counts = new Map<NotificationDeliveryStatus, number>();
    for (const {
      delivery: { status },
    } of rows)
      counts.set(status, (counts.get(status) ?? 0) + 1);
    return Array.from(counts, ([status, count]) => ({
      status,
      count,
      key: status,
    }));
  }
  async getDelivery(
    id: string,
  ): Promise<NotificationDeliveryRecord | undefined> {
    return this.deliveries.get(id);
  }

  async listDeliveries(
    notificationId: string,
  ): Promise<readonly NotificationDeliveryRecord[]> {
    return [...this.deliveries.values()].filter(
      (delivery) => delivery.notificationId === notificationId,
    );
  }

  async listDeliveriesOf(
    notificationIds: readonly string[],
  ): Promise<readonly NotificationDeliveryRecord[]> {
    return [...this.deliveries.values()].filter((delivery) =>
      notificationIds.includes(delivery.notificationId),
    );
  }

  async listAttemptsOf(
    deliveryIds: readonly string[],
  ): Promise<readonly NotificationAttemptRecord[]> {
    return deliveryIds.flatMap((id) => this.attempts.get(id) ?? []);
  }

  async listRetryAuditsOf(
    deliveryIds: readonly string[],
  ): Promise<readonly NotificationRetryAuditRecord[]> {
    return deliveryIds.flatMap((id) => this.retryAudits.get(id) ?? []);
  }

  async listReady(
    now: string,
    limit: number = 100,
  ): Promise<readonly NotificationDeliveryRecord[]> {
    return [...this.deliveries.values()]
      .filter(
        (delivery) =>
          delivery.status === 'pending' ||
          (delivery.status === 'retrying' &&
            delivery.nextRunAt !== undefined &&
            delivery.nextRunAt <= now),
      )
      .slice(0, limit);
  }

  async listAttempts(
    deliveryId: string,
  ): Promise<readonly NotificationAttemptRecord[]> {
    return this.attempts.get(deliveryId) ?? [];
  }

  async listRetryAudits(
    deliveryId: string,
  ): Promise<readonly NotificationRetryAuditRecord[]> {
    return this.retryAudits.get(deliveryId) ?? [];
  }

  async claimDelivery(
    id: string,
    leaseToken: string,
    leaseExpiresAt: string,
  ): Promise<NotificationDeliveryRecord | undefined> {
    const delivery = this.deliveries.get(id);
    const now = await this.now();
    if (
      !delivery ||
      (delivery.status !== 'pending' &&
        !(
          delivery.status === 'retrying' &&
          delivery.nextRunAt !== undefined &&
          delivery.nextRunAt <= now
        ))
    )
      return undefined;
    const claimed: NotificationDeliveryRecord = {
      ...delivery,
      status: 'preparing',
      nextRunAt: undefined,
      leaseToken,
      leaseExpiresAt,
      updatedAt: await this.now(),
    };
    this.deliveries.set(id, claimed);
    return claimed;
  }

  async startAttempt(
    delivery: NotificationDeliveryRecord,
    attempt: NotificationAttemptRecord,
    leaseExpiresAt: string,
  ): Promise<NotificationDeliveryRecord | undefined> {
    const current = this.deliveries.get(delivery.id);
    if (
      !current ||
      current.status !== 'preparing' ||
      current.leaseToken !== delivery.leaseToken ||
      current.attemptCount !== delivery.attemptCount
    ) {
      return undefined;
    }
    this.attempts.set(delivery.id, [
      ...(this.attempts.get(delivery.id) ?? []),
      attempt,
    ]);
    const next: NotificationDeliveryRecord = {
      ...current,
      attemptCount: attempt.sequence,
      status: 'submitting',
      leaseExpiresAt,
      retryResolution: delivery.retryResolution,
      providerIdempotency: delivery.providerIdempotency,
      updatedAt: await this.now(),
    };
    this.deliveries.set(next.id, next);
    return next;
  }

  private async finishAttempt(
    attempt: NotificationAttemptRecord,
  ): Promise<void> {
    const attempts = this.attempts.get(attempt.deliveryId) ?? [];
    this.attempts.set(
      attempt.deliveryId,
      attempts.map((current) =>
        current.id === attempt.id ? attempt : current,
      ),
    );
  }

  async finishAttemptAndDelivery(
    attempt: NotificationAttemptRecord,
    delivery: NotificationDeliveryRecord,
    status: Extract<
      NotificationDeliveryStatus,
      'accepted' | 'failed' | 'retrying' | 'unknown'
    >,
    error?: NotificationErrorRecord,
    nextRunAt?: string,
  ): Promise<NotificationDeliveryRecord | undefined> {
    const current = this.deliveries.get(delivery.id);
    if (
      !current ||
      current.status !== 'submitting' ||
      current.leaseToken !== delivery.leaseToken
    )
      return undefined;
    await this.finishAttempt(attempt);
    const finished: NotificationDeliveryRecord = {
      ...current,
      status,
      ...(status === 'accepted' && {
        messageSnapshot: {},
        recipientSnapshot: {},
      }),
      lastError: error,
      nextRunAt,
      leaseToken: undefined,
      leaseExpiresAt: undefined,
      retryResolution: undefined,
      updatedAt: await this.now(),
    };
    this.deliveries.set(finished.id, finished);
    return finished;
  }

  async renewLease(
    id: string,
    leaseToken: string,
    leaseExpiresAt: string,
  ): Promise<boolean> {
    const current = this.deliveries.get(id);
    if (
      !current ||
      !['preparing', 'submitting'].includes(current.status) ||
      current.leaseToken !== leaseToken
    )
      return false;
    this.deliveries.set(id, { ...current, leaseExpiresAt });
    return true;
  }

  async finishDelivery(
    delivery: NotificationDeliveryRecord,
    status: Extract<
      NotificationDeliveryStatus,
      'accepted' | 'failed' | 'unknown'
    >,
    error?: NotificationErrorRecord,
  ): Promise<NotificationDeliveryRecord | undefined> {
    const current = this.deliveries.get(delivery.id);
    if (
      !current ||
      !['preparing', 'submitting'].includes(current.status) ||
      current.leaseToken !== delivery.leaseToken
    ) {
      return undefined;
    }
    const finished: NotificationDeliveryRecord = {
      ...current,
      status,
      ...(status === 'accepted' && {
        messageSnapshot: {},
        recipientSnapshot: {},
      }),
      lastError: error,
      nextRunAt: undefined,
      leaseToken: undefined,
      leaseExpiresAt: undefined,
      retryResolution: undefined,
      updatedAt: await this.now(),
    };
    this.deliveries.set(finished.id, finished);
    return finished;
  }

  async retryDelivery(
    id: string,
    resolution: NotificationRetryResolutionRecord,
  ): Promise<NotificationDeliveryRecord | undefined> {
    const delivery = this.deliveries.get(id);
    if (
      !delivery ||
      delivery.status !== 'failed' ||
      delivery.nextRunAt !== undefined
    )
      return undefined;
    const retried: NotificationDeliveryRecord = {
      ...delivery,
      status: 'retrying',
      nextRunAt: await this.now(),
      lastError: undefined,
      retryResolution: resolution,
      providerIdempotency: undefined,
      updatedAt: await this.now(),
    };
    this.retryAudits.set(id, [
      ...(this.retryAudits.get(id) ?? []),
      {
        id: `retry-audit-${id}-${(this.retryAudits.get(id)?.length ?? 0) + 1}`,
        deliveryId: id,
        resolution,
        providerIdempotency: delivery.providerIdempotency,
        createdAt: resolution.requestedAt,
      },
    ]);
    this.deliveries.set(id, retried);
    return retried;
  }

  async recoverExpired(
    now: string,
    limit: number = 100,
  ): Promise<readonly NotificationDeliveryRecord[]> {
    const recovered: NotificationDeliveryRecord[] = [];
    for (const delivery of this.deliveries.values()) {
      if (recovered.length >= limit) break;
      if (
        !['preparing', 'submitting'].includes(delivery.status) ||
        !delivery.leaseExpiresAt ||
        delivery.leaseExpiresAt > now
      ) {
        continue;
      }
      const next: NotificationDeliveryRecord = {
        ...delivery,
        status: delivery.status === 'preparing' ? 'pending' : 'unknown',
        leaseToken: undefined,
        leaseExpiresAt: undefined,
        lastError:
          delivery.status === 'preparing'
            ? undefined
            : {
                code: 'LEASE_EXPIRED',
                message:
                  'Provider result is unknown after worker interruption.',
              },
        updatedAt: now,
      };
      this.deliveries.set(next.id, next);
      recovered.push(next);
    }
    return recovered;
  }

  private async withSummary(
    log: NotificationLogRecord,
  ): Promise<NotificationLogRecord> {
    const deliveries = await this.listDeliveries(log.id);
    return {
      ...log,
      status: summarizeNotificationDeliveries(deliveries),
      updatedAt: deliveries.reduce(
        (latest, delivery) =>
          delivery.updatedAt > latest ? delivery.updatedAt : latest,
        log.updatedAt,
      ),
    };
  }
}
