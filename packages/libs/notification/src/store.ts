import { randomUUID } from 'node:crypto';

import type { DatabaseManager, Row } from '@nocobase/db';
import {
  isNotificationProviderErrorCategory,
  type NotificationProviderErrorCategory,
  type NotificationNotifyResult,
} from './types.js';
import { groupByKey } from './group-by.js';
import { sanitizeError } from './redaction.js';

export type NotificationLogStatus =
  'pending' | 'processing' | 'completed' | 'partial' | 'failed' | 'unknown';
export type NotificationDeliveryStatus =
  | 'pending'
  | 'preparing'
  | 'submitting'
  | 'retrying'
  | 'accepted'
  | 'failed'
  | 'unknown';
export type NotificationAttemptStatus =
  'submitting' | 'accepted' | 'failed' | 'unknown';

export interface NotificationErrorRecord {
  readonly code?: string;
  readonly message: string;
  readonly category?: NotificationProviderErrorCategory;
}

export interface NotificationLogRecord {
  readonly id: string;
  readonly idempotencyKey?: string;
  readonly requestFingerprint?: string;
  readonly skipped?: NotificationNotifyResult['skipped'];
  readonly sourceType: string;
  readonly sourceReferenceId?: string;
  /** What people call the source record, such as an order number. */
  readonly sourceLabel?: string;
  /** The source record's route path in this application. */
  readonly sourcePath?: string;
  /** The notification kind the send was made for (`notify()`, or `send({ kind })`). */
  readonly kind?: string;
  readonly messageSnapshot: Readonly<Record<string, object>>;
  readonly status: NotificationLogStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface NotificationDeliveryRecord {
  readonly id: string;
  readonly notificationId: string;
  readonly channelName: string;
  readonly channelType: string;
  readonly recipientSnapshot: object;
  readonly messageSnapshot: object;
  /** Who the delivery went to, for searching the log: a user id, an address, a device id or the channel name. */
  readonly recipientKey?: string;
  readonly providerType: string;
  readonly attemptCount: number;
  readonly status: NotificationDeliveryStatus;
  readonly nextRunAt?: string;
  readonly leaseToken?: string;
  readonly leaseExpiresAt?: string;
  readonly lastError?: NotificationErrorRecord;
  readonly retryResolution?: NotificationRetryResolutionRecord;
  readonly providerIdempotency?: NotificationProviderIdempotencyRecord;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface NotificationProviderIdempotencyRecord {
  readonly startedAt: string;
  readonly expiresAt?: string;
}

export interface NotificationAttemptRecord {
  readonly id: string;
  readonly deliveryId: string;
  readonly sequence: number;
  readonly providerType: string;
  readonly status: NotificationAttemptStatus;
  readonly startedAt: string;
  readonly finishedAt?: string;
  readonly providerMessageId?: string;
  readonly error?: NotificationErrorRecord;
  readonly retryResolution?: NotificationRetryResolutionRecord;
}

export interface NotificationRetryResolutionRecord {
  readonly type: 'terminal_failure';
  readonly reason: string;
  readonly requestedAt: string;
  /** The user id of the person who asked for the retry. */
  readonly requestedBy?: string;
}

export interface NotificationRetryAuditRecord {
  readonly id: string;
  readonly deliveryId: string;
  readonly resolution: NotificationRetryResolutionRecord;
  readonly providerIdempotency?: NotificationProviderIdempotencyRecord;
  readonly createdAt: string;
}

export interface NotificationLogBundle {
  readonly log: NotificationLogRecord;
  readonly deliveries: readonly NotificationDeliveryRecord[];
}

/** Position after which a log page continues: the last log of the previous page, newest first. */
export interface NotificationLogCursor {
  readonly createdAt: string;
  readonly id: string;
}

/** Which deliveries the delivery log lists. Every filter narrows; none lists every delivery. */
export interface NotificationDeliveryFilter {
  readonly statuses?: readonly NotificationDeliveryStatus[];
  readonly channelName?: string;
  readonly kind?: string;
  /** A recipient key, a notification id, an idempotency key, or the source reference id or label of the send. */
  readonly search?: string;
  /** Created at or after this instant. */
  readonly from?: string;
  /** Created before this instant. */
  readonly to?: string;
}

/** What the list of dispatches is narrowed by. */
export interface NotificationDispatchFilter extends Pick<
  NotificationDeliveryFilter,
  'kind' | 'from' | 'to'
> {
  /** A notification id, an idempotency key, or the source reference id or label of the send. */
  readonly search?: string;
  /** Only the sends that left at least one recipient out. */
  readonly skipped?: boolean;
}

/** One row of the delivery log: a delivery with what its send was about. */
/** A delivery as the delivery log lists it: without its recipient and message snapshots or its lease. */
export type NotificationDeliveryLogItem = Omit<
  NotificationDeliveryRecord,
  'recipientSnapshot' | 'messageSnapshot' | 'leaseToken' | 'leaseExpiresAt'
>;

export interface NotificationDeliveryLogRecord {
  readonly delivery: NotificationDeliveryLogItem;
  readonly kind?: string;
  readonly sourceType: string;
  readonly sourceReferenceId?: string;
  /** What people call the source record, such as an order number. */
  readonly sourceLabel?: string;
  /** The source record's route path in this application. */
  readonly sourcePath?: string;
  readonly idempotencyKey?: string;
}

/** How many deliveries of a group, such as one channel, ended in each status. */
export interface NotificationDeliveryCount {
  readonly key: string;
  readonly status: NotificationDeliveryStatus;
  readonly count: number;
}

export interface NotificationDeliveryPruneResult {
  readonly deletedDispatches: number;
  readonly deletedDeliveries: number;
}
export interface NotificationDeliveryStore {
  pruneExpired?(input: {
    before: string;
    batchSize?: number;
  }): Promise<NotificationDeliveryPruneResult>;
  now(): Promise<string>;
  create(bundle: NotificationLogBundle): Promise<void>;
  createOrGetByIdempotency(
    bundle: NotificationLogBundle,
  ): Promise<
    | { readonly outcome: 'created'; readonly bundle: NotificationLogBundle }
    | { readonly outcome: 'existing'; readonly bundle: NotificationLogBundle }
    | { readonly outcome: 'conflict'; readonly bundle: NotificationLogBundle }
  >;
  getDispatchKind?(id: string): Promise<string | undefined>;
  getLog(id: string): Promise<NotificationLogRecord | undefined>;
  getLogByIdempotencyKey(
    idempotencyKey: string,
  ): Promise<NotificationLogRecord | undefined>;
  /** Logs newest first, ties broken by id, starting after `before` when given. */
  listLogs(
    limit?: number,
    before?: NotificationLogCursor,
    template?: string,
    options?: { deferDeliverySummary: boolean },
  ): Promise<readonly NotificationLogRecord[]>;
  /** The sends matching `filter`, newest first, skipping `offset` rows, and how many match in all. */
  listDispatchLog?(
    filter: NotificationDispatchFilter,
    limit: number,
    offset?: number,
    options?: { deferDeliverySummary: boolean },
  ): Promise<{
    readonly items: readonly NotificationLogRecord[];
    readonly total: number;
  }>;
  getDelivery(id: string): Promise<NotificationDeliveryRecord | undefined>;
  /** Deliveries newest first, ties broken by id, starting after `before` when given, skipping `offset` rows. */
  listDeliveryLog?(
    filter: NotificationDeliveryFilter,
    limit: number,
    before?: NotificationLogCursor,
    offset?: number,
  ): Promise<readonly NotificationDeliveryLogRecord[]>;
  /** Deliveries matching `filter` per status, ignoring its `statuses`. */
  countDeliveryStatuses?(
    filter: NotificationDeliveryFilter,
  ): Promise<readonly NotificationDeliveryCount[]>;
  /** Deliveries created since `since`, per channel name and status. */
  countDeliveriesByChannel?(
    since: string,
  ): Promise<readonly NotificationDeliveryCount[]>;
  /** When the latest change among a channel's deliveries in `status` created since `since` happened, as an ISO time. */
  latestDeliveryChange?(
    channelName: string,
    status: NotificationDeliveryStatus,
    since: string,
  ): Promise<string | undefined>;
  /** Sends made since `since`, per notification kind. */
  countSendsByKind?(since: string): Promise<ReadonlyMap<string, number>>;
  listDeliveries(
    notificationId: string,
  ): Promise<readonly NotificationDeliveryRecord[]>;
  /** The deliveries of every listed send, in one query per batch of ids. */
  listDeliveriesOf(
    notificationIds: readonly string[],
  ): Promise<readonly NotificationDeliveryRecord[]>;
  listReady(
    now: string,
    limit?: number,
  ): Promise<readonly NotificationDeliveryRecord[]>;
  listAttempts(
    deliveryId: string,
  ): Promise<readonly NotificationAttemptRecord[]>;
  listRetryAudits(
    deliveryId: string,
  ): Promise<readonly NotificationRetryAuditRecord[]>;
  /** The attempts of every listed delivery, ordered by sequence within each delivery. */
  listAttemptsOf(
    deliveryIds: readonly string[],
  ): Promise<readonly NotificationAttemptRecord[]>;
  /** The retry audits of every listed delivery, oldest first within each delivery. */
  listRetryAuditsOf(
    deliveryIds: readonly string[],
  ): Promise<readonly NotificationRetryAuditRecord[]>;
  claimDelivery(
    id: string,
    leaseToken: string,
    leaseExpiresAt: string,
  ): Promise<NotificationDeliveryRecord | undefined>;
  startAttempt(
    delivery: NotificationDeliveryRecord,
    attempt: NotificationAttemptRecord,
    leaseExpiresAt: string,
  ): Promise<NotificationDeliveryRecord | undefined>;
  renewLease(
    id: string,
    leaseToken: string,
    leaseExpiresAt: string,
  ): Promise<boolean>;
  finishAttemptAndDelivery(
    attempt: NotificationAttemptRecord,
    delivery: NotificationDeliveryRecord,
    status: Extract<
      NotificationDeliveryStatus,
      'accepted' | 'failed' | 'retrying' | 'unknown'
    >,
    error?: NotificationErrorRecord,
    nextRunAt?: string,
  ): Promise<NotificationDeliveryRecord | undefined>;
  finishDelivery(
    delivery: NotificationDeliveryRecord,
    status: Extract<
      NotificationDeliveryStatus,
      'accepted' | 'failed' | 'unknown'
    >,
    error?: NotificationErrorRecord,
  ): Promise<NotificationDeliveryRecord | undefined>;
  retryDelivery(
    id: string,
    resolution: NotificationRetryResolutionRecord,
  ): Promise<NotificationDeliveryRecord | undefined>;
  /** Releases or settles at most `limit` deliveries (default 100) whose lease expired, oldest lease first. */
  recoverExpired(
    now: string,
    limit?: number,
  ): Promise<readonly NotificationDeliveryRecord[]>;
}

interface NotificationRow extends Row {
  id: string;
  idempotencyKey?: string | null;
  requestFingerprint?: string | null;
  skipped?: NotificationNotifyResult['skipped'] | string | null;
  sourceType: string;
  sourceReferenceId?: string;
  sourceLabel?: string | null;
  sourcePath?: string | null;
  kind?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface DeliveryRow extends Row {
  id: string;
  notificationId: string;
  channelName: string;
  channelType: string;
  recipientSnapshot: object | string;
  messageSnapshot: object | string;
  recipientKey?: string | null;
  providerType: string;
  attemptCount: number;
  status: NotificationDeliveryStatus;
  nextRunAt?: string | null;
  leaseToken?: string | null;
  leaseExpiresAt?: string | null;
  lastError?: NotificationErrorRecord | string | null;
  retryResolution?: NotificationRetryResolutionRecord | string | null;
  providerIdempotency?: NotificationProviderIdempotencyRecord | string | null;
  createdAt: string;
  updatedAt: string;
}

interface AttemptRow extends Row {
  id: string;
  deliveryId: string;
  sequence: number;
  providerType: string;
  status: NotificationAttemptStatus;
  startedAt: string;
  finishedAt?: string;
  providerMessageId?: string;
  errorCategory?: string;
  errorCode?: string;
  errorMessage?: string;
  retryResolution?: NotificationRetryResolutionRecord | string | null;
}

interface RetryAuditRow extends Row {
  id: string;
  deliveryId: string;
  resolution: NotificationRetryResolutionRecord | string;
  providerIdempotency?: NotificationProviderIdempotencyRecord | string | null;
  createdAt: string;
}

export class DatabaseNotificationDeliveryStore implements NotificationDeliveryStore {
  constructor(private readonly database: DatabaseManager) {}
  async now(): Promise<string> {
    return new Date().toISOString();
  }

  async create(bundle: NotificationLogBundle): Promise<void> {
    await this.database.transaction(async (connection): Promise<void> => {
      await connection.query
        .insertInto<NotificationRow>('notificationDispatches')
        .values(toLogRow(bundle.log))
        .execute();
      if (bundle.deliveries.length > 0)
        await connection.query
          .insertInto<DeliveryRow>('notificationDeliveries')
          .values(bundle.deliveries.map(toDeliveryRow))
          .execute();
    });
  }

  async createOrGetByIdempotency(
    bundle: NotificationLogBundle,
  ): Promise<
    | { readonly outcome: 'created'; readonly bundle: NotificationLogBundle }
    | { readonly outcome: 'existing'; readonly bundle: NotificationLogBundle }
    | { readonly outcome: 'conflict'; readonly bundle: NotificationLogBundle }
  > {
    const { idempotencyKey, requestFingerprint } = bundle.log;
    if (!idempotencyKey || !requestFingerprint) {
      throw new Error(
        'An idempotency key and request fingerprint are required to create a notification.',
      );
    }
    try {
      await this.database.transaction(async (connection): Promise<void> => {
        await connection.query
          .insertInto<NotificationRow>('notificationDispatches')
          .values(toLogRow(bundle.log))
          .execute();
        if (bundle.deliveries.length > 0)
          await connection.query
            .insertInto<DeliveryRow>('notificationDeliveries')
            .values(bundle.deliveries.map(toDeliveryRow))
            .execute();
      });
      return { outcome: 'created', bundle };
    } catch (error) {
      if (!isUniqueConstraintViolation(error)) throw error;
      const existing = await this.getBundleByIdempotencyKey(idempotencyKey);
      if (!existing) throw error;
      return existing.log.requestFingerprint === requestFingerprint
        ? { outcome: 'existing', bundle: existing }
        : { outcome: 'conflict', bundle: existing };
    }
  }

  async getDispatchKind(id: string): Promise<string | undefined> {
    const row = await this.database
      .query()
      .selectFrom<NotificationRow>('notificationDispatches')
      .select('kind')
      .where('id', '=', id)
      .executeTakeFirst<{ kind?: string | null }>();
    return row?.kind ?? undefined;
  }

  async getLog(id: string): Promise<NotificationLogRecord | undefined> {
    const row = await this.database
      .query()
      .selectFrom<NotificationRow>('notificationDispatches')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst<NotificationRow>();
    return row ? fromLogRow(row, await this.listDeliveries(id)) : undefined;
  }

  async getLogByIdempotencyKey(
    idempotencyKey: string,
  ): Promise<NotificationLogRecord | undefined> {
    const row = await this.database
      .query()
      .selectFrom<NotificationRow>('notificationDispatches')
      .selectAll()
      .where('idempotencyKey', '=', idempotencyKey)
      .executeTakeFirst<NotificationRow>();
    return row ? fromLogRow(row, await this.listDeliveries(row.id)) : undefined;
  }

  async pruneExpired({
    before,
    batchSize = 100,
  }: {
    before: string;
    batchSize?: number;
  }): Promise<NotificationDeliveryPruneResult> {
    return this.database.transaction(async ({ query }) => {
      const rows = await query
        .selectFrom('notificationDispatches')
        .select('id')
        .where('createdAt', '<', before)
        .where((eb) =>
          eb.not(
            eb.exists(
              eb
                .selectFrom('notificationDeliveries')
                .select('id')
                .whereRef(
                  'notificationDeliveries.notificationId',
                  '=',
                  'notificationDispatches.id',
                )
                .where('status', 'not in', ['accepted', 'failed']),
            ),
          ),
        )
        .orderBy('createdAt', 'asc')
        .orderBy('id', 'asc')
        .limit(batchSize)
        .execute<{ id: string }>();
      const ids = rows.map((row) => row.id);
      if (!ids.length) return { deletedDispatches: 0, deletedDeliveries: 0 };
      const children = await query
        .selectFrom('notificationDeliveries')
        .select('id')
        .where('notificationId', 'in', ids)
        .execute<{ id: string }>();
      // Recheck the terminal state under the delete lock in case a manual retry raced the selection.
      for (const batch of batches(children.map((row) => row.id))) {
        const removed = await query
          .deleteFrom('notificationDeliveries')
          .where('id', 'in', batch)
          .where('status', 'in', ['accepted', 'failed'])
          .execute();
        if (removed.deletedCount !== batch.length)
          throw new Error('Notification deliveries changed during pruning.');
        for (const table of [
          'notificationDeliveryAttempts',
          'notificationDeliveryRetryAudits',
        ])
          await query
            .deleteFrom(table)
            .where('deliveryId', 'in', batch)
            .execute();
      }
      const result = await query
        .deleteFrom('notificationDispatches')
        .where('id', 'in', ids)
        .execute();
      return {
        deletedDispatches: result.deletedCount ?? ids.length,
        deletedDeliveries: children.length,
      };
    });
  }
  async listLogs(
    limit: number = 100,
    before?: NotificationLogCursor,
    template?: string,
    options?: { deferDeliverySummary: boolean },
  ): Promise<readonly NotificationLogRecord[]> {
    let query = this.database
      .query()
      .selectFrom<NotificationRow>('notificationDispatches')
      .selectAll()
      .orderBy('createdAt', 'desc')
      .orderBy('id', 'desc')
      .limit(limit);
    if (template) query = query.where('kind', '=', template);
    if (before)
      query = query.where((builder) =>
        builder.or([
          builder('createdAt', '<', before.createdAt),
          builder.and([
            builder('createdAt', '=', before.createdAt),
            builder('id', '<', before.id),
          ]),
        ]),
      );
    return this.logRecords(await query.execute<NotificationRow>(), options);
  }

  private async logRecords(
    rows: readonly NotificationRow[],
    options?: { deferDeliverySummary: boolean },
  ): Promise<readonly NotificationLogRecord[]> {
    // Detail pages compute status and updatedAt from the deliveries they fetch for display.
    if (options?.deferDeliverySummary)
      return rows.map((row) => fromLogRow(row, []));
    const deliveries = groupByKey(
      await this.listDeliveriesOf(rows.map((row) => row.id)),
      (delivery) => delivery.notificationId,
    );
    return rows.map((row) => fromLogRow(row, deliveries.get(row.id) ?? []));
  }

  async listDispatchLog(
    filter: NotificationDispatchFilter,
    limit: number,
    offset: number = 0,
    options?: { deferDeliverySummary: boolean },
  ): Promise<{
    readonly items: readonly NotificationLogRecord[];
    readonly total: number;
  }> {
    const matching = () => {
      let query = this.database
        .query()
        .selectFrom<NotificationRow>('notificationDispatches');
      if (filter.skipped) query = query.where('skipped', 'is not', null);
      if (filter.kind) query = query.where('kind', '=', filter.kind);
      if (filter.from) query = query.where('createdAt', '>=', filter.from);
      if (filter.to) query = query.where('createdAt', '<', filter.to);
      if (filter.search) {
        const search = filter.search;
        query = query.where((builder) =>
          builder.or([
            builder('id', '=', search),
            builder('sourceReferenceId', '=', search),
            builder('sourceLabel', '=', search),
            builder('idempotencyKey', '=', search),
          ]),
        );
      }
      return query;
    };
    let page = matching()
      .selectAll()
      .orderBy('createdAt', 'desc')
      .orderBy('id', 'desc')
      .limit(limit);
    if (offset) page = page.offset(offset);
    const [rows, counted] = await Promise.all([
      page.execute<NotificationRow>(),
      matching()
        .select(({ fn }) => [fn.countAll<number>().as('count')])
        .executeTakeFirst<{ count: number | string }>(),
    ]);
    return {
      items: await this.logRecords(rows, options),
      total: Number(counted?.count ?? 0),
    };
  }

  async getDelivery(
    id: string,
  ): Promise<NotificationDeliveryRecord | undefined> {
    const row = await this.database
      .query()
      .selectFrom<DeliveryRow>('notificationDeliveries')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst<DeliveryRow>();
    return row ? fromDeliveryRow(row) : undefined;
  }

  async listDeliveryLog(
    filter: NotificationDeliveryFilter,
    limit: number,
    before?: NotificationLogCursor,
    offset?: number,
  ): Promise<readonly NotificationDeliveryLogRecord[]> {
    // Only what the list shows: the recipient and message snapshots can be large and the response drops them.
    let query = this.deliveryLogQuery(filter, true)
      .select(DELIVERY_LOG_COLUMNS.map((column) => `d.${column}` as const))
      .select([
        'n.kind as dispatchKind',
        'n.sourceType as dispatchSourceType',
        'n.sourceReferenceId as dispatchSourceReferenceId',
        'n.sourceLabel as dispatchSourceLabel',
        'n.sourcePath as dispatchSourcePath',
        'n.idempotencyKey as dispatchIdempotencyKey',
      ])
      .orderBy('d.createdAt', 'desc')
      .orderBy('d.id', 'desc')
      .limit(limit);
    if (offset) query = query.offset(offset);
    if (before)
      query = query.where((builder) =>
        builder.or([
          builder('d.createdAt', '<', before.createdAt),
          builder.and([
            builder('d.createdAt', '=', before.createdAt),
            builder('d.id', '<', before.id),
          ]),
        ]),
      );
    const rows = await query.execute<
      Omit<
        DeliveryRow,
        | 'recipientSnapshot'
        | 'messageSnapshot'
        | 'leaseToken'
        | 'leaseExpiresAt'
      > & {
        dispatchKind?: string | null;
        dispatchSourceType: string;
        dispatchSourceReferenceId?: string | null;
        dispatchSourceLabel?: string | null;
        dispatchSourcePath?: string | null;
        dispatchIdempotencyKey?: string | null;
      }
    >();
    return rows.map((row) => {
      const {
        dispatchKind,
        dispatchSourceType,
        dispatchSourceReferenceId,
        dispatchSourceLabel,
        dispatchSourcePath,
        dispatchIdempotencyKey,
        ...delivery
      } = row;
      const {
        recipientSnapshot: _recipientSnapshot,
        messageSnapshot: _messageSnapshot,
        leaseToken: _leaseToken,
        leaseExpiresAt: _leaseExpiresAt,
        ...listed
      } = fromDeliveryRow({
        ...delivery,
        recipientSnapshot: {},
        messageSnapshot: {},
      } as DeliveryRow);
      return {
        delivery: listed,
        ...(dispatchKind ? { kind: dispatchKind } : {}),
        sourceType: dispatchSourceType,
        ...(dispatchSourceReferenceId
          ? { sourceReferenceId: dispatchSourceReferenceId }
          : {}),
        ...(dispatchSourceLabel ? { sourceLabel: dispatchSourceLabel } : {}),
        ...(dispatchSourcePath ? { sourcePath: dispatchSourcePath } : {}),
        ...(dispatchIdempotencyKey
          ? { idempotencyKey: dispatchIdempotencyKey }
          : {}),
      };
    });
  }

  async countDeliveryStatuses(
    filter: NotificationDeliveryFilter,
  ): Promise<readonly NotificationDeliveryCount[]> {
    const rows = await this.deliveryLogQuery(
      { ...filter, statuses: undefined },
      Boolean(filter.kind || filter.search),
    )
      .select(({ fn }) => [
        'd.status as status',
        fn.countAll<number>().as('count'),
      ])
      .groupBy('d.status')
      .execute<{
        status: NotificationDeliveryStatus;
        count: number | string;
      }>();
    return rows.map((row) => ({
      key: 'all',
      status: row.status,
      count: Number(row.count),
    }));
  }

  async countDeliveriesByChannel(
    since: string,
  ): Promise<readonly NotificationDeliveryCount[]> {
    const rows = await this.database
      .query()
      .selectFrom<DeliveryRow>('notificationDeliveries')
      .select(({ fn }) => [
        'channelName',
        'status',
        fn.countAll<number>().as('count'),
      ])
      .where('createdAt', '>=', since)
      .groupBy(['channelName', 'status'])
      .execute<{
        channelName: string;
        status: NotificationDeliveryStatus;
        count: number | string;
      }>();
    return rows.map((row) => ({
      key: row.channelName,
      status: row.status,
      count: Number(row.count),
    }));
  }

  async latestDeliveryChange(
    channelName: string,
    status: NotificationDeliveryStatus,
    since: string,
  ): Promise<string | undefined> {
    // A plain column read, not max(), so every dialect returns the time as ISO text.
    const row = await this.database
      .query()
      .selectFrom<DeliveryRow>('notificationDeliveries')
      .select('updatedAt')
      .where('channelName', '=', channelName)
      .where('status', '=', status)
      .where('createdAt', '>=', since)
      .orderBy('updatedAt', 'desc')
      .limit(1)
      .executeTakeFirst<{ updatedAt: string }>();
    return row?.updatedAt;
  }

  async countSendsByKind(since: string): Promise<ReadonlyMap<string, number>> {
    const rows = await this.database
      .query()
      .selectFrom<NotificationRow>('notificationDispatches')
      .select(({ fn }) => ['kind', fn.countAll<number>().as('count')])
      .where('createdAt', '>=', since)
      .where('kind', 'is not', null)
      .groupBy('kind')
      .execute<{ kind: string; count: number | string }>();
    return new Map(rows.map((row) => [row.kind, Number(row.count)]));
  }

  /** Deliveries `d` matching `filter`, joined to their sends `n` when a filter or the caller reads them. */
  private deliveryLogQuery(filter: NotificationDeliveryFilter, join: boolean) {
    let query = this.database.query().selectFrom('notificationDeliveries as d');
    if (join)
      query = query.innerJoin(
        'notificationDispatches as n',
        'n.id',
        'd.notificationId',
      );
    if (filter.statuses?.length)
      query = query.where('d.status', 'in', [...filter.statuses]);
    if (filter.channelName)
      query = query.where('d.channelName', '=', filter.channelName);
    if (filter.kind) query = query.where('n.kind', '=', filter.kind);
    if (filter.from) query = query.where('d.createdAt', '>=', filter.from);
    if (filter.to) query = query.where('d.createdAt', '<', filter.to);
    if (filter.search) {
      const search = filter.search;
      query = query.where((builder) =>
        builder.or([
          builder('d.notificationId', '=', search),
          builder('d.recipientKey', '=', search),
          builder('n.sourceReferenceId', '=', search),
          builder('n.sourceLabel', '=', search),
          builder('n.idempotencyKey', '=', search),
        ]),
      );
    }
    return query;
  }

  async listDeliveries(
    notificationId: string,
  ): Promise<readonly NotificationDeliveryRecord[]> {
    const rows = await this.database
      .query()
      .selectFrom<DeliveryRow>('notificationDeliveries')
      .selectAll()
      .where('notificationId', '=', notificationId)
      .execute<DeliveryRow>();
    return rows.map(fromDeliveryRow);
  }

  async listDeliveriesOf(
    notificationIds: readonly string[],
  ): Promise<readonly NotificationDeliveryRecord[]> {
    const rows: DeliveryRow[] = [];
    for (const batch of batches(notificationIds))
      rows.push(
        ...(await this.database
          .query()
          .selectFrom<DeliveryRow>('notificationDeliveries')
          .selectAll()
          .where('notificationId', 'in', batch)
          .execute<DeliveryRow>()),
      );
    return rows.map(fromDeliveryRow);
  }

  async listAttemptsOf(
    deliveryIds: readonly string[],
  ): Promise<readonly NotificationAttemptRecord[]> {
    const rows: AttemptRow[] = [];
    for (const batch of batches(deliveryIds))
      rows.push(
        ...(await this.database
          .query()
          .selectFrom<AttemptRow>('notificationDeliveryAttempts')
          .selectAll()
          .where('deliveryId', 'in', batch)
          .orderBy('deliveryId', 'asc')
          .orderBy('sequence', 'asc')
          .execute<AttemptRow>()),
      );
    return rows.map(fromAttemptRow);
  }

  async listRetryAuditsOf(
    deliveryIds: readonly string[],
  ): Promise<readonly NotificationRetryAuditRecord[]> {
    const rows: RetryAuditRow[] = [];
    for (const batch of batches(deliveryIds))
      rows.push(
        ...(await this.database
          .query()
          .selectFrom<RetryAuditRow>('notificationDeliveryRetryAudits')
          .selectAll()
          .where('deliveryId', 'in', batch)
          .orderBy('createdAt', 'asc')
          .orderBy('id', 'asc')
          .execute<RetryAuditRow>()),
      );
    return rows.map(fromRetryAuditRow);
  }

  async listReady(
    now: string,
    limit: number = 100,
  ): Promise<readonly NotificationDeliveryRecord[]> {
    const rows = await this.database
      .query()
      .selectFrom<DeliveryRow>('notificationDeliveries')
      .selectAll()
      .where((builder) =>
        builder.or([
          builder.eb('status', '=', 'pending'),
          builder.eb.and([
            builder.eb('status', '=', 'retrying'),
            builder.eb('nextRunAt', '<=', now),
          ]),
        ]),
      )
      .orderBy('createdAt', 'asc')
      .limit(limit)
      .execute<DeliveryRow>();
    return rows.map(fromDeliveryRow);
  }

  async listAttempts(
    deliveryId: string,
  ): Promise<readonly NotificationAttemptRecord[]> {
    const rows = await this.database
      .query()
      .selectFrom<AttemptRow>('notificationDeliveryAttempts')
      .selectAll()
      .where('deliveryId', '=', deliveryId)
      .orderBy('sequence', 'asc')
      .execute<AttemptRow>();
    return rows.map(fromAttemptRow);
  }

  async listRetryAudits(
    deliveryId: string,
  ): Promise<readonly NotificationRetryAuditRecord[]> {
    const rows = await this.database
      .query()
      .selectFrom<RetryAuditRow>('notificationDeliveryRetryAudits')
      .selectAll()
      .where('deliveryId', '=', deliveryId)
      .orderBy('createdAt', 'asc')
      .orderBy('id', 'asc')
      .execute<RetryAuditRow>();
    return rows.map(fromRetryAuditRow);
  }

  async claimDelivery(
    id: string,
    leaseToken: string,
    leaseExpiresAt: string,
  ): Promise<NotificationDeliveryRecord | undefined> {
    const now = await this.now();
    const result = await this.database
      .query()
      .updateTable<DeliveryRow>('notificationDeliveries')
      .set({
        status: 'preparing',
        nextRunAt: null,
        leaseToken,
        leaseExpiresAt,
        updatedAt: now,
      })
      .where('id', '=', id)
      .where((builder) =>
        builder.or([
          builder.eb('status', '=', 'pending'),
          builder.eb.and([
            builder.eb('status', '=', 'retrying'),
            builder.eb('nextRunAt', '<=', now),
          ]),
        ]),
      )
      .execute();
    if (result.updatedCount !== 1) return undefined;
    // Read back this claim only. Another worker may have recovered and claimed the delivery since the update; its
    // record, carrying its lease, must never come back as this worker's.
    const row = await this.database
      .query()
      .selectFrom<DeliveryRow>('notificationDeliveries')
      .selectAll()
      .where('id', '=', id)
      .where('status', '=', 'preparing')
      .where('leaseToken', '=', leaseToken)
      .executeTakeFirst<DeliveryRow>();
    return row ? fromDeliveryRow(row) : undefined;
  }

  async startAttempt(
    delivery: NotificationDeliveryRecord,
    attempt: NotificationAttemptRecord,
    leaseExpiresAt: string,
  ): Promise<NotificationDeliveryRecord | undefined> {
    const now = await this.now();
    return this.database.transaction(
      async (connection): Promise<NotificationDeliveryRecord | undefined> => {
        const result = await connection.query
          .updateTable<DeliveryRow>('notificationDeliveries')
          .set({
            attemptCount: attempt.sequence,
            status: 'submitting',
            retryResolution: delivery.retryResolution
              ? JSON.stringify(delivery.retryResolution)
              : null,
            providerIdempotency: delivery.providerIdempotency
              ? JSON.stringify(delivery.providerIdempotency)
              : null,
            leaseExpiresAt,
            updatedAt: now,
          })
          .where('id', '=', delivery.id)
          // Only a claimed, prepared delivery starts an attempt: one already submitting is never submitted again.
          .where('status', '=', 'preparing')
          .where('leaseToken', '=', delivery.leaseToken ?? '')
          .where('attemptCount', '=', delivery.attemptCount)
          .execute();
        if (result.updatedCount !== 1) return undefined;
        await connection.query
          .insertInto<AttemptRow>('notificationDeliveryAttempts')
          .values(toAttemptRow(attempt))
          .execute();
        const row = await connection.query
          .selectFrom<DeliveryRow>('notificationDeliveries')
          .selectAll()
          .where('id', '=', delivery.id)
          .executeTakeFirst<DeliveryRow>();
        return row ? fromDeliveryRow(row) : undefined;
      },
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
    const now = await this.now();
    let result: boolean;
    try {
      result = await this.database.transaction(
        async (connection): Promise<boolean> => {
          const attemptResult = await connection.query
            .updateTable<AttemptRow>('notificationDeliveryAttempts')
            .set({
              status: attempt.status,
              finishedAt: attempt.finishedAt,
              providerMessageId: attempt.providerMessageId,
              ...attemptErrorColumns(attempt.error),
            })
            .where('id', '=', attempt.id)
            .where('status', '=', 'submitting')
            .execute();
          if (attemptResult.updatedCount !== 1) return false;
          const deliveryResult = await connection.query
            .updateTable<DeliveryRow>('notificationDeliveries')
            .set({
              status,
              ...(status === 'accepted' && {
                messageSnapshot: '{}',
                recipientSnapshot: '{}',
              }),
              nextRunAt: nextRunAt ?? null,
              lastError: error ? JSON.stringify(sanitizeError(error)) : null,
              retryResolution: null,
              leaseToken: null,
              leaseExpiresAt: null,
              updatedAt: now,
            })
            .where('id', '=', delivery.id)
            .where('status', '=', 'submitting')
            .where('leaseToken', '=', delivery.leaseToken ?? '')
            .execute();
          if (deliveryResult.updatedCount !== 1)
            throw new StaleNotificationTransitionError();
          return true;
        },
      );
    } catch (error) {
      if (error instanceof StaleNotificationTransitionError) return undefined;
      throw error;
    }
    if (!result) return undefined;
    const next = await this.getDelivery(delivery.id);
    return next;
  }

  async renewLease(
    id: string,
    leaseToken: string,
    leaseExpiresAt: string,
  ): Promise<boolean> {
    const result = await this.database
      .query()
      .updateTable<DeliveryRow>('notificationDeliveries')
      .set({ leaseExpiresAt, updatedAt: await this.now() })
      .where('id', '=', id)
      .where('status', 'in', ['preparing', 'submitting'])
      .where('leaseToken', '=', leaseToken)
      .execute();
    return result.updatedCount === 1;
  }

  async finishDelivery(
    delivery: NotificationDeliveryRecord,
    status: Extract<
      NotificationDeliveryStatus,
      'accepted' | 'failed' | 'unknown'
    >,
    error?: NotificationErrorRecord,
  ): Promise<NotificationDeliveryRecord | undefined> {
    const now = await this.now();
    const result = await this.database
      .query()
      .updateTable<DeliveryRow>('notificationDeliveries')
      .set({
        status,
        ...(status === 'accepted' && {
          recipientSnapshot: '{}',
          messageSnapshot: '{}',
        }),
        nextRunAt: null,
        lastError: error ? JSON.stringify(sanitizeError(error)) : null,
        retryResolution: null,
        leaseToken: null,
        leaseExpiresAt: null,
        updatedAt: now,
      })
      .where('id', '=', delivery.id)
      .where('status', 'in', ['preparing', 'submitting'])
      .where('leaseToken', '=', delivery.leaseToken ?? '')
      .execute();
    if (result.updatedCount !== 1) return undefined;
    const next = await this.getDelivery(delivery.id);
    return next;
  }

  async retryDelivery(
    id: string,
    resolution: NotificationRetryResolutionRecord,
  ): Promise<NotificationDeliveryRecord | undefined> {
    const now = await this.now();
    const updated = await this.database.transaction(
      async (connection): Promise<boolean> => {
        const current = await connection.query
          .selectFrom<DeliveryRow>('notificationDeliveries')
          .selectAll()
          .where('id', '=', id)
          .where('status', '=', 'failed')
          .where('nextRunAt', 'is', null)
          .executeTakeFirst<DeliveryRow>();
        if (!current) return false;
        const result = await connection.query
          .updateTable<DeliveryRow>('notificationDeliveries')
          .set({
            status: 'retrying',
            nextRunAt: now,
            lastError: null,
            retryResolution: JSON.stringify(resolution),
            providerIdempotency: null,
            leaseToken: null,
            leaseExpiresAt: null,
            updatedAt: now,
          })
          .where('id', '=', id)
          .where('status', '=', 'failed')
          .where('nextRunAt', 'is', null)
          .execute();
        if (result.updatedCount !== 1) return false;
        await connection.query
          .insertInto<RetryAuditRow>('notificationDeliveryRetryAudits')
          .values({
            id: randomUUID(),
            deliveryId: id,
            resolution: JSON.stringify(resolution),
            providerIdempotency:
              typeof current.providerIdempotency === 'string'
                ? current.providerIdempotency
                : current.providerIdempotency
                  ? JSON.stringify(current.providerIdempotency)
                  : null,
            createdAt: resolution.requestedAt,
          })
          .execute();
        return true;
      },
    );
    if (!updated) return undefined;
    return this.getDelivery(id);
  }

  async recoverExpired(
    now: string,
    limit: number = 100,
  ): Promise<readonly NotificationDeliveryRecord[]> {
    const rows = await this.database
      .query()
      .selectFrom<DeliveryRow>('notificationDeliveries')
      .select(['id', 'status', 'attemptCount'])
      .where('status', 'in', ['preparing', 'submitting'])
      .where('leaseExpiresAt', '<=', now)
      .orderBy('leaseExpiresAt', 'asc')
      .orderBy('id', 'asc')
      .limit(limit)
      .execute<Pick<DeliveryRow, 'id' | 'status' | 'attemptCount'>>();
    const recoveredDeliveries: NotificationDeliveryRecord[] = [];
    for (const row of rows) {
      if (row.status === 'preparing') {
        const result = await this.database
          .query()
          .updateTable<DeliveryRow>('notificationDeliveries')
          .set({
            status: 'pending',
            leaseToken: null,
            leaseExpiresAt: null,
            updatedAt: now,
          })
          .where('id', '=', row.id)
          .where('status', '=', 'preparing')
          .where('leaseExpiresAt', '<=', now)
          .execute();
        if (result.updatedCount === 1) {
          const delivery = await this.getDelivery(row.id);
          if (delivery) recoveredDeliveries.push(delivery);
        }
      } else {
        const error: NotificationErrorRecord = {
          code: 'LEASE_EXPIRED',
          message: 'Provider result is unknown after worker interruption.',
        };
        const recovered = await this.database.transaction(
          async (connection): Promise<boolean> => {
            const result = await connection.query
              .updateTable<DeliveryRow>('notificationDeliveries')
              .set({
                status: 'unknown',
                nextRunAt: null,
                lastError: JSON.stringify(error),
                leaseToken: null,
                leaseExpiresAt: null,
                updatedAt: now,
              })
              .where('id', '=', row.id)
              .where('status', '=', 'submitting')
              .where('leaseExpiresAt', '<=', now)
              .execute();
            if (result.updatedCount !== 1) return false;
            await connection.query
              .updateTable<AttemptRow>('notificationDeliveryAttempts')
              .set({
                status: 'unknown',
                finishedAt: now,
                errorCode: error.code,
                errorMessage: error.message,
              })
              .where('deliveryId', '=', row.id)
              .where('sequence', '=', row.attemptCount)
              .where('status', '=', 'submitting')
              .execute();
            return true;
          },
        );
        if (recovered) {
          const delivery = await this.getDelivery(row.id);
          if (delivery) recoveredDeliveries.push(delivery);
        }
      }
    }
    return recoveredDeliveries;
  }

  private async getBundleByIdempotencyKey(
    idempotencyKey: string,
  ): Promise<NotificationLogBundle | undefined> {
    const log = await this.getLogByIdempotencyKey(idempotencyKey);
    if (!log) return undefined;
    return { log, deliveries: await this.listDeliveries(log.id) };
  }
}

class StaleNotificationTransitionError extends Error {}

/** The query `IN` list stays well below every dialect's parameter limit. */
const ID_BATCH_SIZE = 500;

function batches(ids: readonly string[]): string[][] {
  const unique = [...new Set(ids)];
  const result: string[][] = [];
  for (let index = 0; index < unique.length; index += ID_BATCH_SIZE)
    result.push(unique.slice(index, index + ID_BATCH_SIZE));
  return result;
}

export function createDatabaseNotificationDeliveryStore(
  database: DatabaseManager,
): NotificationDeliveryStore {
  return new DatabaseNotificationDeliveryStore(database);
}

export function summarizeNotificationDeliveries(
  deliveries: readonly NotificationDeliveryRecord[],
): NotificationLogStatus {
  if (!deliveries.length) return 'completed';
  if (deliveries.every((item) => item.status === 'pending')) return 'pending';
  if (
    deliveries.some(
      (item) =>
        item.status === 'pending' ||
        item.status === 'preparing' ||
        item.status === 'submitting' ||
        item.status === 'retrying',
    )
  )
    return 'processing';
  if (deliveries.some((item) => item.status === 'unknown')) return 'unknown';
  if (deliveries.every((item) => item.status === 'accepted'))
    return 'completed';
  if (deliveries.every((item) => item.status === 'failed')) return 'failed';
  return 'partial';
}

function toLogRow(record: NotificationLogRecord): NotificationRow {
  return {
    id: record.id,
    idempotencyKey: record.idempotencyKey,
    requestFingerprint: record.requestFingerprint,
    ...(record.skipped ? { skipped: JSON.stringify(record.skipped) } : {}),
    sourceType: record.sourceType,
    sourceReferenceId: record.sourceReferenceId,
    ...(record.sourceLabel === undefined
      ? {}
      : { sourceLabel: record.sourceLabel }),
    ...(record.sourcePath === undefined
      ? {}
      : { sourcePath: record.sourcePath }),
    ...(record.kind === undefined ? {} : { kind: record.kind }),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

function fromLogRow(
  row: NotificationRow,
  deliveries: readonly NotificationDeliveryRecord[],
): NotificationLogRecord {
  const messageSnapshot: Record<string, object> = {};
  for (const delivery of deliveries)
    messageSnapshot[delivery.channelName] = delivery.messageSnapshot;
  return {
    id: row.id,
    idempotencyKey: row.idempotencyKey ?? undefined,
    requestFingerprint: row.requestFingerprint ?? undefined,
    ...(row.skipped
      ? {
          skipped: parseRequiredJson<NotificationNotifyResult['skipped']>(
            row.skipped,
            'skipped',
          ),
        }
      : {}),
    sourceType: row.sourceType,
    sourceReferenceId: row.sourceReferenceId,
    ...(row.sourceLabel ? { sourceLabel: row.sourceLabel } : {}),
    ...(row.sourcePath ? { sourcePath: row.sourcePath } : {}),
    ...(row.kind ? { kind: row.kind } : {}),
    messageSnapshot,
    status: summarizeNotificationDeliveries(deliveries),
    createdAt: row.createdAt,
    updatedAt: deliveries.reduce(
      (latest, delivery) =>
        delivery.updatedAt > latest ? delivery.updatedAt : latest,
      row.updatedAt,
    ),
  };
}

function toDeliveryRow(record: NotificationDeliveryRecord): DeliveryRow {
  return {
    id: record.id,
    notificationId: record.notificationId,
    channelName: record.channelName,
    channelType: record.channelType,
    recipientSnapshot: JSON.stringify(record.recipientSnapshot),
    messageSnapshot: JSON.stringify(record.messageSnapshot),
    ...(record.recipientKey === undefined
      ? {}
      : { recipientKey: record.recipientKey }),
    providerType: record.providerType,
    attemptCount: record.attemptCount,
    status: record.status,
    nextRunAt: record.nextRunAt,
    leaseToken: record.leaseToken,
    leaseExpiresAt: record.leaseExpiresAt,
    // A JSON column takes text on every dialect: SQLite refuses a bound object.
    lastError: record.lastError
      ? JSON.stringify(sanitizeError(record.lastError))
      : undefined,
    retryResolution: record.retryResolution
      ? JSON.stringify(record.retryResolution)
      : undefined,
    providerIdempotency: record.providerIdempotency
      ? JSON.stringify(record.providerIdempotency)
      : undefined,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

/** The delivery columns the delivery log lists. */
const DELIVERY_LOG_COLUMNS = [
  'id',
  'notificationId',
  'channelName',
  'channelType',
  'recipientKey',
  'providerType',
  'attemptCount',
  'status',
  'nextRunAt',
  'lastError',
  'retryResolution',
  'providerIdempotency',
  'createdAt',
  'updatedAt',
] as const satisfies readonly (keyof DeliveryRow)[];

function fromDeliveryRow(row: DeliveryRow): NotificationDeliveryRecord {
  return {
    id: row.id,
    notificationId: row.notificationId,
    channelName: row.channelName,
    channelType: row.channelType,
    recipientSnapshot: parseObject(row.recipientSnapshot, 'recipient'),
    messageSnapshot: parseObject(row.messageSnapshot, 'message'),
    ...(row.recipientKey ? { recipientKey: row.recipientKey } : {}),
    providerType: row.providerType,
    attemptCount: row.attemptCount,
    status: row.status,
    nextRunAt: row.nextRunAt ?? undefined,
    leaseToken: row.leaseToken ?? undefined,
    leaseExpiresAt: row.leaseExpiresAt ?? undefined,
    lastError: parseError(row.lastError),
    retryResolution: parseRetryResolution(row.retryResolution),
    providerIdempotency: parseProviderIdempotency(row.providerIdempotency),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function parseObject(value: object | string, label: string): object {
  if (typeof value !== 'string') return value;
  const parsed: unknown = JSON.parse(value);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
    throw new Error(`Stored notification ${label} snapshot is invalid.`);
  return parsed;
}

function parseError(
  value: NotificationErrorRecord | string | null | undefined,
): NotificationErrorRecord | undefined {
  if (!value) return undefined;
  if (typeof value !== 'string') return value;
  const parsed: unknown = JSON.parse(value);
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !('message' in parsed) ||
    typeof parsed.message !== 'string'
  )
    throw new Error('Stored notification error is invalid.');
  const category =
    'category' in parsed
      ? normalizeStoredErrorCategory(parsed.category)
      : undefined;
  const code =
    'code' in parsed && typeof parsed.code === 'string'
      ? parsed.code
      : undefined;
  return {
    message: parsed.message,
    ...(code ? { code } : {}),
    ...(category ? { category } : {}),
  };
}

function toAttemptRow(record: NotificationAttemptRecord): AttemptRow {
  return {
    id: record.id,
    deliveryId: record.deliveryId,
    sequence: record.sequence,
    providerType: record.providerType,
    status: record.status,
    startedAt: record.startedAt,
    finishedAt: record.finishedAt,
    providerMessageId: record.providerMessageId,
    ...attemptErrorColumns(record.error),
    retryResolution: record.retryResolution
      ? JSON.stringify(record.retryResolution)
      : undefined,
  };
}

/** An attempt's error as its columns keep it, sanitized like a delivery's `lastError`. */
function attemptErrorColumns(
  error: NotificationErrorRecord | undefined,
): Pick<AttemptRow, 'errorCategory' | 'errorCode' | 'errorMessage'> {
  const sanitized = sanitizeError(error);
  return {
    errorCategory: sanitized?.category,
    errorCode: sanitized?.code,
    errorMessage: sanitized?.message,
  };
}

function fromAttemptRow(row: AttemptRow): NotificationAttemptRecord {
  const category = normalizeStoredErrorCategory(row.errorCategory);
  const error = row.errorMessage
    ? {
        ...(category ? { category } : {}),
        ...(row.errorCode ? { code: row.errorCode } : {}),
        message: row.errorMessage,
      }
    : undefined;
  return {
    id: row.id,
    deliveryId: row.deliveryId,
    sequence: row.sequence,
    providerType: row.providerType,
    status: row.status,
    startedAt: row.startedAt,
    finishedAt: row.finishedAt,
    providerMessageId: row.providerMessageId,
    error,
    retryResolution: parseRetryResolution(row.retryResolution),
  };
}

function fromRetryAuditRow(row: RetryAuditRow): NotificationRetryAuditRecord {
  return {
    id: row.id,
    deliveryId: row.deliveryId,
    resolution: parseRequiredJson<NotificationRetryResolutionRecord>(
      row.resolution,
      'retry resolution',
    ),
    providerIdempotency: parseProviderIdempotency(row.providerIdempotency),
    createdAt: row.createdAt,
  };
}

function parseRetryResolution(
  value: NotificationRetryResolutionRecord | string | null | undefined,
): NotificationRetryResolutionRecord | undefined {
  if (!value) return undefined;
  if (typeof value !== 'string') return value;
  return JSON.parse(value) as NotificationRetryResolutionRecord;
}

function parseProviderIdempotency(
  value: NotificationProviderIdempotencyRecord | string | null | undefined,
): NotificationProviderIdempotencyRecord | undefined {
  if (!value) return undefined;
  if (typeof value !== 'string') return value;
  return JSON.parse(value) as NotificationProviderIdempotencyRecord;
}

function parseRequiredJson<T>(value: T | string, label: string): T {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value) as T;
  } catch {
    throw new Error(`Stored notification ${label} is invalid.`);
  }
}

function isUniqueConstraintViolation(error: unknown): boolean {
  const visited = new Set<unknown>();
  let current: unknown = error;
  while (current && typeof current === 'object' && !visited.has(current)) {
    visited.add(current);
    const record = current as Record<string, unknown>;
    const code = record.code;
    const number = record.errno ?? record.number ?? record.errorNum;
    if (
      code === '23505' ||
      code === 'ER_DUP_ENTRY' ||
      code === 'SQLITE_CONSTRAINT' ||
      code === 'SQLITE_CONSTRAINT_UNIQUE' ||
      code === 'SQLITE_CONSTRAINT_PRIMARYKEY' ||
      number === 1 ||
      number === 1062 ||
      number === 2601 ||
      number === 2627
    )
      return true;
    current = record.cause ?? record.originalError;
  }
  return false;
}

function normalizeStoredErrorCategory(
  value: unknown,
): NotificationProviderErrorCategory | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  return isNotificationProviderErrorCategory(value) ? value : 'unknown';
}
