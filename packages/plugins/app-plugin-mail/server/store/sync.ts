import {
  encodeCopyLocator,
  parseAttachmentLocator,
} from '../adapters/imap-smtp/locators.js';
import { mailFailedPrecondition } from '../services/errors.js';
import { lockWritableAccount } from './account-guard.js';
import { validateLogPagination } from '../log-pagination.js';
import {
  accountIdsOfMember,
  applyLogCursor,
  applyManagedLogFilter,
  encodeLogCursor,
  FINISHED_SYNC_RUN_STATUSES,
} from './log-filter.js';
import { type DatabaseManager, type QueryAdapter } from '@nocobase/db';
import { randomUUID, randomBytes } from 'node:crypto';
import {
  MAIL_LOCAL_DRAFT_FOLDER_ID,
  type MailFolderChoices,
  type MailManagedLogFilter,
  type MailPage,
  type MailProviderError,
  type MailSyncCursor,
  type MailSyncRun,
} from '../../shared/mail.js';
import {
  type MailCreateSyncRunInput,
  type MailStore,
  type MailSyncBatch,
  type MailSyncStepCommit,
} from '../contracts/persistence.js';
import { fromFolderRow, fromSyncRunRow, toSyncRunRow } from './mappers.js';
import {
  applyImapLocationChanges,
  deleteImapOrphans,
  deleteMessages,
  deleteMessagesOutsideSyncFolders,
  listMessagesInFolders,
  pruneMessagesOutsideSyncFolders,
  refreshImapMessages,
  removeMessagesFromFolders,
  removeStaleMessageFolders,
  unlinkProviderFolders,
  upsertFolders,
  imapFolderTypes,
  submittedMessages,
  upsertImapMessages,
  upsertMessages,
  validateImapStoredLocation,
  validateImapCopyEvidence,
} from './message-writes.js';
import { MailAccountsStore } from './accounts.js';
import { closeDrafts } from './draft-states.js';
import type {
  ImapIdSource,
  ImapMessageSource,
  ImapMoveState,
  ImapLocationPersistence,
  ImapStoredLocation,
  ImapSyncEvidence,
} from '../adapters/imap-smtp/types.js';
import {
  type AccountRow,
  type FolderRow,
  type ImapLocationRow,
  type MessageRow,
  type OutboxRow,
  type PushPendingRow,
  type SyncRunRow,
  type SyncStateRow,
} from './rows.js';
import { chunks, jsonOrNull, parseJson, toIsoString } from './serialization.js';
import { insertOutbox, upsertSyncState } from './sync-writes.js';

export class MailSyncStore {
  public constructor(
    private readonly database: DatabaseManager,
    private readonly accounts: Pick<MailStore, 'getAccount' | 'listAccounts'>,
  ) {}

  public async commitSyncBatch(batch: MailSyncBatch): Promise<void> {
    await this.database.transaction(async (connection): Promise<void> => {
      await lockWritableAccount(connection.query, batch.accountId);
      await upsertFolders(connection.query, batch.accountId, batch.folders);
      await upsertMessages(connection.query, batch.accountId, batch.messages);
      await removeMessagesFromFolders(
        connection.query,
        batch.accountId,
        batch.removedFromFolders ?? [],
      );
      await deleteMessages(
        connection.query,
        batch.accountId,
        batch.deletedProviderMessageIds,
      );
      await upsertSyncState(
        connection.query,
        batch.accountId,
        batch.nextCursor,
      );
    });
  }

  public async getSyncCursor(
    accountId: string,
  ): Promise<MailSyncCursor | undefined> {
    const row = await this.database
      .query()
      .selectFrom<SyncStateRow>('mailSyncStates')
      .selectAll()
      .where('accountId', '=', accountId)
      .executeTakeFirst<SyncStateRow>();
    return row
      ? parseJson<MailSyncCursor>(row.cursor, 'sync cursor')
      : undefined;
  }

  public async getLastSyncedAt(accountId: string): Promise<string | undefined> {
    const row = await this.database
      .query()
      .selectFrom<SyncStateRow>('mailSyncStates')
      .select('lastSyncedAt')
      .where('accountId', '=', accountId)
      .executeTakeFirst<Pick<SyncStateRow, 'lastSyncedAt'>>();
    return row?.lastSyncedAt;
  }

  public async listLastSyncedAt(): Promise<ReadonlyMap<string, string>> {
    const rows = await this.database
      .query()
      .selectFrom<SyncStateRow>('mailSyncStates')
      .select(['accountId', 'lastSyncedAt'])
      .execute<Pick<SyncStateRow, 'accountId' | 'lastSyncedAt'>>();
    return new Map(
      rows.flatMap((row) =>
        row.lastSyncedAt ? [[row.accountId, row.lastSyncedAt] as const] : [],
      ),
    );
  }

  public async clearSyncCursor(accountId: string): Promise<void> {
    await this.database
      .query()
      .deleteFrom('mailSyncStates')
      .where('accountId', '=', accountId)
      .execute();
  }

  public async createSyncRun(
    input: MailCreateSyncRunInput,
  ): Promise<MailSyncRun> {
    const now = new Date().toISOString();
    const run = newSyncRun(input, now);
    try {
      await this.database.transaction(async (connection): Promise<void> => {
        const account = await connection.query
          .updateTable<AccountRow>('mailAccounts')
          // This conditional update serializes sync creation with account
          // removal while keeping the account status unchanged.
          .set({ status: 'active' })
          .where('id', '=', input.accountId)
          .where('status', '=', 'active')
          .execute();
        if (account.updatedCount !== 1) {
          throw new Error('Mail account is not active.');
        }
        await connection.query
          .insertInto<SyncRunRow>('mailSyncRuns')
          .values(toSyncRunRow(run))
          .execute();
        await insertOutbox(connection.query, run, 0, now);
      });
    } catch (error) {
      const account = await this.accounts.getAccount(input.accountId);
      const active =
        account?.status === 'active'
          ? await this.findActiveSyncRun(input.accountId)
          : undefined;
      if (active) return active;
      throw error;
    }
    return run;
  }

  /**
   * Save an active account's folder selection, cancel its active runs and queue `run` in one transaction, so a failed
   * request saves nothing and the last of two concurrent requests owns both the selection and the active run.
   */
  public async replaceSyncFolders(
    syncFolderIds: readonly string[] | undefined,
    input: MailCreateSyncRunInput,
  ): Promise<MailSyncRun | undefined> {
    const now = new Date().toISOString();
    const run = newSyncRun(input, now);
    return this.database.transaction(
      async ({ query }): Promise<MailSyncRun | undefined> => {
        // Updating the account first serializes with other selections, sweeps and account removal.
        const account = await query
          .updateTable<AccountRow>('mailAccounts')
          .set({ syncFolderIds: jsonOrNull(syncFolderIds), updatedAt: now })
          .where('id', '=', input.accountId)
          .where('status', '=', 'active')
          .execute();
        if (account.updatedCount !== 1) return undefined;
        const active = await query
          .selectFrom<SyncRunRow>('mailSyncRuns')
          .select(['id', 'revision'])
          .where('accountId', '=', input.accountId)
          .where('status', 'in', ['pending', 'running'])
          .execute<Pick<SyncRunRow, 'id' | 'revision'>>();
        for (const row of active) {
          const cancelled = await query
            .updateTable<SyncRunRow>('mailSyncRuns')
            .set({
              status: 'cancelled',
              activeKey: null,
              revision: Number(row.revision) + 1,
              leaseToken: null,
              leaseExpiresAt: null,
              updatedAt: now,
              completedAt: now,
            })
            .where('id', '=', row.id)
            .where('revision', '=', row.revision)
            .where('status', 'in', ['pending', 'running'])
            .execute();
          if (cancelled.updatedCount !== 1)
            throw new Error('Mail sync run changed while it was replaced.');
        }
        await query
          .insertInto<SyncRunRow>('mailSyncRuns')
          .values(toSyncRunRow(run))
          .execute();
        await insertOutbox(query, run, 0, now);
        return run;
      },
    );
  }

  public async findActiveSyncRun(
    accountId: string,
  ): Promise<MailSyncRun | undefined> {
    const row = await this.database
      .query()
      .selectFrom<SyncRunRow>('mailSyncRuns')
      .selectAll()
      .where('accountId', '=', accountId)
      .where('status', 'in', ['pending', 'running'])
      .orderBy('createdAt', 'asc')
      .executeTakeFirst<SyncRunRow>();
    return row ? fromSyncRunRow(row) : undefined;
  }

  /**
   * The account's folders together with whether they form a complete listing. A run that left `preparing` committed
   * its last folder page in that step, so reading the runs before the folders, in one transaction, never reports a
   * partial list as complete; later listings only add folders until their own last page. `failed` means no listing
   * has completed and none is running, so the owner has to start one again.
   */
  public async getFolderCatalog(accountId: string): Promise<MailFolderChoices> {
    return this.database.transaction(async ({ query }) => {
      const listed = await query
        .selectFrom<SyncRunRow>('mailSyncRuns')
        .select(['id'])
        .where('accountId', '=', accountId)
        .where('phase', '!=', 'preparing')
        .limit(1)
        .executeTakeFirst<Pick<SyncRunRow, 'id'>>();
      const listing = listed
        ? undefined
        : await query
            .selectFrom<SyncRunRow>('mailSyncRuns')
            .select(['id'])
            .where('accountId', '=', accountId)
            .where('status', 'in', ['pending', 'running'])
            .limit(1)
            .executeTakeFirst<Pick<SyncRunRow, 'id'>>();
      const ran = listed
        ? undefined
        : await query
            .selectFrom<SyncRunRow>('mailSyncRuns')
            .select(['id'])
            .where('accountId', '=', accountId)
            .limit(1)
            .executeTakeFirst<Pick<SyncRunRow, 'id'>>();
      const state = await query
        .selectFrom<SyncStateRow>('mailSyncStates')
        .select(['accountId'])
        .where('accountId', '=', accountId)
        .executeTakeFirst<Pick<SyncStateRow, 'accountId'>>();
      const rows = await query
        .selectFrom<FolderRow>('mailFolders')
        .selectAll()
        .where('accountId', '=', accountId)
        .orderBy('name', 'asc')
        .execute<FolderRow>();
      // An account without any run keeps the folders it already has.
      const complete = listed !== undefined || ran === undefined;
      return {
        folders: rows.map(fromFolderRow),
        complete,
        failed: !complete && listing === undefined,
        initialSyncCompleted: state !== undefined,
      };
    });
  }

  public async getSyncRun(syncRunId: string): Promise<MailSyncRun | undefined> {
    const row = await this.database
      .query()
      .selectFrom<SyncRunRow>('mailSyncRuns')
      .selectAll()
      .where('id', '=', syncRunId)
      .executeTakeFirst<SyncRunRow>();
    return row ? fromSyncRunRow(row) : undefined;
  }

  public async countSyncRuns(userId: string): Promise<number> {
    const query = this.database
      .query()
      .selectFrom<SyncRunRow>('mailSyncRuns')
      .select(({ fn }) => [fn.countAll().as('count')])
      .where((builder) =>
        builder(
          'accountId',
          'in',
          builder
            .selectFrom('mailAccounts')
            .select('id')
            .where('userId', '=', userId),
        ),
      );
    const row = await query.executeTakeFirst<{
      readonly count: number | string;
    }>();
    return Number(row?.count ?? 0);
  }

  public async listSyncRuns(
    userId: string,
    offset = 0,
    limit = 100,
  ): Promise<readonly MailSyncRun[]> {
    validateLogPagination(offset, limit);
    const rows = await this.database
      .query()
      .selectFrom<SyncRunRow>('mailSyncRuns')
      .selectAll()
      .where((builder) =>
        builder(
          'accountId',
          'in',
          builder
            .selectFrom('mailAccounts')
            .select('id')
            .where('userId', '=', userId),
        ),
      )
      .orderBy('createdAt', 'desc')
      .orderBy('id', 'desc')
      .offset(offset)
      .limit(limit)
      .execute<SyncRunRow>();
    return rows.map(fromSyncRunRow);
  }

  public async listAllSyncRuns(
    pageToken: string | undefined,
    limit: number,
    filter: MailManagedLogFilter = {},
  ): Promise<MailPage<MailSyncRun>> {
    validateLogPagination(0, limit);
    const memberAccountIds = await accountIdsOfMember(this.accounts, filter);
    if (memberAccountIds?.length === 0) return { items: [], total: 0 };
    const [rows, count, latest] = await Promise.all([
      applyLogCursor(
        applyManagedLogFilter(
          this.database
            .query()
            .selectFrom<SyncRunRow>('mailSyncRuns')
            .selectAll(),
          filter,
          memberAccountIds,
        ),
        pageToken,
      )
        .orderBy('createdAt', 'desc')
        .orderBy('id', 'desc')
        // One row past the page tells whether another page follows.
        .limit(limit + 1)
        .execute<SyncRunRow>(),
      applyManagedLogFilter(
        this.database
          .query()
          .selectFrom<SyncRunRow>('mailSyncRuns')
          .select(({ fn }) => [fn.countAll().as('count')]),
        filter,
        memberAccountIds,
      ).executeTakeFirst<{ readonly count: number | string }>(),
      // A plain column read, not max(), so every dialect returns the time as ISO text.
      applyManagedLogFilter(
        this.database
          .query()
          .selectFrom<SyncRunRow>('mailSyncRuns')
          .select('updatedAt'),
        filter,
        memberAccountIds,
      )
        .orderBy('updatedAt', 'desc')
        .limit(1)
        .executeTakeFirst<{ readonly updatedAt: string }>(),
    ]);
    const items = rows.slice(0, limit).map(fromSyncRunRow);
    const last = items.at(-1);
    return {
      items,
      total: Number(count?.count ?? 0),
      ...(rows.length > limit && last
        ? { nextCursor: encodeLogCursor(last) }
        : {}),
      ...(latest ? { latestUpdatedAt: toIsoString(latest.updatedAt) } : {}),
    };
  }

  public async deleteFinishedSyncRunsBefore(
    before: string,
    limit: number,
  ): Promise<number> {
    const ids = await this.database
      .query()
      .selectFrom<SyncRunRow>('mailSyncRuns')
      .select('id')
      .where('createdAt', '<', before)
      .where('status', 'in', [...FINISHED_SYNC_RUN_STATUSES])
      .orderBy('createdAt', 'asc')
      .orderBy('id', 'asc')
      .limit(limit)
      .pluck<string>('id');
    if (ids.length === 0) return 0;
    return this.database.transaction(async ({ query }) => {
      let total = 0;
      for (const batch of chunks(ids, 200)) {
        await query
          .deleteFrom('mailSyncTombstones')
          .where('runId', 'in', batch)
          .execute();
        const result = await query
          .deleteFrom<SyncRunRow>('mailSyncRuns')
          .where('id', 'in', batch)
          .where('status', 'in', [...FINISHED_SYNC_RUN_STATUSES])
          .execute();
        total += result.deletedCount ?? 0;
      }
      return total;
    });
  }

  /** Recreate lost queue deliveries from durable checkpoints, fenced by revision and lease. */
  public async recoverSyncRuns(now: string): Promise<number> {
    const staleBefore = new Date(Date.parse(now) - 120_000).toISOString();
    const candidates = await this.database
      .query()
      .selectFrom<SyncRunRow>('mailSyncRuns')
      .selectAll()
      .where('status', 'in', ['pending', 'running'])
      .where((builder) =>
        builder.not(
          builder.exists(
            builder
              .selectFrom('mailOutbox')
              .select('id')
              .whereRef('mailOutbox.aggregateId', '=', 'mailSyncRuns.id')
              .where('mailOutbox.status', 'in', ['pending', 'publishing']),
          ),
        ),
      )
      .where((builder) =>
        builder.or([
          builder.eb('leaseExpiresAt', '<=', now),
          builder.eb.and([
            builder.eb('leaseToken', 'is', null),
            builder.eb('updatedAt', '<=', staleBefore),
          ]),
        ]),
      )
      .orderBy('updatedAt', 'asc')
      .orderBy('id', 'asc')
      .limit(100)
      .execute<SyncRunRow>();
    let recovered = 0;
    for (const row of candidates) {
      recovered += await this.database.transaction(
        async (connection): Promise<number> => {
          const writable = await connection.query
            .updateTable<AccountRow>('mailAccounts')
            .set({ id: row.accountId })
            .where('id', '=', row.accountId)
            .where('status', '=', 'active')
            .execute();
          if (writable.updatedCount !== 1) return 0;
          const waiting = await connection.query
            .selectFrom<OutboxRow>('mailOutbox')
            .select('id')
            .where('aggregateId', '=', row.id)
            .where('status', 'in', ['pending', 'publishing'])
            .executeTakeFirst();
          if (waiting) return 0;
          let update = connection.query
            .updateTable<SyncRunRow>('mailSyncRuns')
            .set({
              revision: Number(row.revision) + 1,
              status: 'pending',
              leaseToken: null,
              leaseExpiresAt: null,
              updatedAt: now,
            })
            .where('id', '=', row.id)
            .where('revision', '=', row.revision)
            .where('status', 'in', ['pending', 'running']);
          update = row.leaseToken
            ? update
                .where('leaseToken', '=', row.leaseToken)
                .where('leaseExpiresAt', '<=', now)
            : update
                .where('leaseToken', 'is', null)
                .where('updatedAt', '<=', staleBefore);
          const result = await update.execute();
          if (result.updatedCount !== 1) return 0;
          await insertOutbox(
            connection.query,
            {
              id: row.id,
              phase: row.phase,
              revision: Number(row.revision) + 1,
            },
            Number(row.processedPages),
            now,
            randomUUID(),
          );
          return 1;
        },
      );
    }
    return recovered;
  }

  public async cancelSyncRun(
    syncRunId: string,
  ): Promise<MailSyncRun | undefined> {
    const current = await this.getSyncRun(syncRunId);
    if (!current || !['pending', 'running'].includes(current.status)) {
      return undefined;
    }
    const now = new Date().toISOString();
    const result = await this.database
      .query()
      .updateTable<SyncRunRow>('mailSyncRuns')
      .set({
        status: 'cancelled',
        activeKey: null,
        revision: current.revision + 1,
        leaseToken: null,
        leaseExpiresAt: null,
        updatedAt: now,
        completedAt: now,
      })
      .where('id', '=', syncRunId)
      .where('status', 'in', ['pending', 'running'])
      .where('revision', '=', current.revision)
      .execute();
    return result.updatedCount === 1 ? this.getSyncRun(syncRunId) : undefined;
  }

  public async claimSyncRun(
    syncRunId: string,
    expectedRevision: number,
    expectedPhase: MailSyncRun['phase'],
    leaseToken: string,
    leaseExpiresAt: string,
  ): Promise<MailSyncRun | undefined> {
    const now = new Date().toISOString();
    const result = await this.database
      .query()
      .updateTable<SyncRunRow>('mailSyncRuns')
      .set({ status: 'running', leaseToken, leaseExpiresAt, updatedAt: now })
      .where('id', '=', syncRunId)
      .where('revision', '=', expectedRevision)
      .where('phase', '=', expectedPhase)
      .where('status', 'in', ['pending', 'running'])
      .where((builder) =>
        builder.or([
          builder.eb('leaseToken', 'is', null),
          builder.eb('leaseExpiresAt', '<=', now),
        ]),
      )
      .execute();
    return result.updatedCount === 1 ? this.getSyncRun(syncRunId) : undefined;
  }

  public async renewSyncRunLease(
    syncRunId: string,
    leaseToken: string,
    leaseExpiresAt: string,
  ): Promise<boolean> {
    const result = await this.database
      .query()
      .updateTable<SyncRunRow>('mailSyncRuns')
      .set({ leaseExpiresAt, updatedAt: new Date().toISOString() })
      .where('id', '=', syncRunId)
      .where('status', '=', 'running')
      .where('leaseToken', '=', leaseToken)
      .execute();
    return result.updatedCount === 1;
  }

  public async commitSyncStep(
    input: MailSyncStepCommit,
    imap?: ImapSyncEvidence,
  ): Promise<MailSyncRun> {
    const now = new Date().toISOString();
    await this.database.transaction(async (connection): Promise<void> => {
      await lockWritableAccount(connection.query, input.run.accountId);
      for (const copy of imap?.copies ?? []) validateImapCopyEvidence(copy);
      await upsertFolders(
        connection.query,
        input.run.accountId,
        input.folders ?? [],
      );
      const scope = input.run.policy.syncFolderIds;
      let leftDeletedFolders: readonly string[] = [];
      if (input.completeProviderFolderIds) {
        // A selected folder deleted on the server is never synchronized again, so its messages are collected before
        // their links go; an initial run prunes the whole account instead.
        if (scope && !input.pruneToFolderIds) {
          const complete = new Set(input.completeProviderFolderIds);
          const deletedFolders = scope.filter(
            (id) => complete.size === 0 || !complete.has(id),
          );
          if (deletedFolders.length > 0)
            leftDeletedFolders = await listMessagesInFolders(
              connection.query,
              input.run.accountId,
              deletedFolders,
            );
        }
        let staleFolders = connection.query
          .deleteFrom('mailFolders')
          .where('accountId', '=', input.run.accountId);
        staleFolders = staleFolders.where(
          'providerFolderId',
          '!=',
          MAIL_LOCAL_DRAFT_FOLDER_ID,
        );
        if (input.completeProviderFolderIds.length > 0) {
          staleFolders = staleFolders.where(
            'providerFolderId',
            'not in',
            input.completeProviderFolderIds,
          );
        }
        await staleFolders.execute();
        await removeStaleMessageFolders(
          connection.query,
          input.run.accountId,
          input.completeProviderFolderIds,
        );
      }
      if (input.pruneToFolderIds)
        await pruneMessagesOutsideSyncFolders(
          connection.query,
          input.run.accountId,
          input.pruneToFolderIds,
        );
      let messages = input.messages;
      if (input.historyPage && messages.length > 0) {
        const removed: { providerMessageId: string }[] = [];
        for (const batch of chunks(messages, 200))
          removed.push(
            ...(await connection.query
              .selectFrom('mailSyncTombstones')
              .select('providerMessageId')
              .where('runId', '=', input.run.id)
              .where(
                'providerMessageId',
                'in',
                batch.map((message) => message.providerMessageId),
              )
              .execute<{ providerMessageId: string }>()),
          );
        const deletedIds = new Set(removed.map((row) => row.providerMessageId));
        messages = messages.filter(
          (message) => !deletedIds.has(message.providerMessageId),
        );
      }
      const preserveUpdatedAfter = input.historyPage
        ? (input.run.historyStartedAt ?? input.run.createdAt)
        : undefined;
      if (imap) {
        const kept = new Set(
          messages.map((message) => message.providerMessageId),
        );
        // Decide move protection once for both copy imports and invalidations.
        const moveCutoff = Date.now() - 300_000;
        await upsertImapMessages(
          connection.query,
          input.run.accountId,
          messages,
          imap.copies.filter(
            (copy) => copy.flagsOnly || kept.has(copy.providerMessageId),
          ),
          input.run.id,
          moveCutoff,
          imap.changes,
          preserveUpdatedAfter,
        );
        await applyImapLocationChanges(
          connection.query,
          input.run.accountId,
          imap.changes,
          input.run.id,
          moveCutoff,
        );
      } else {
        await upsertMessages(
          connection.query,
          input.run.accountId,
          messages,
          preserveUpdatedAfter,
        );
      }
      if (input.run.mode === 'initial' && !input.historyPage) {
        const affectedIds = [
          ...new Set([
            ...input.messages.map((message) => message.providerMessageId),
            ...(input.deletedProviderMessageIds ?? []),
          ]),
        ];
        for (const ids of chunks(affectedIds, 100)) {
          await connection.query
            .deleteFrom('mailSyncTombstones')
            .where('runId', '=', input.run.id)
            .where('providerMessageId', 'in', ids)
            .execute();
        }
        for (const ids of chunks(
          [...new Set(input.deletedProviderMessageIds ?? [])],
          100,
        )) {
          await connection.query
            .insertInto('mailSyncTombstones')
            .values(
              ids.map((providerMessageId) => ({
                runId: input.run.id,
                providerMessageId,
              })),
            )
            .execute();
        }
      }
      await removeMessagesFromFolders(
        connection.query,
        input.run.accountId,
        input.removedFromFolders ?? [],
      );
      await deleteMessages(
        connection.query,
        input.run.accountId,
        input.deletedProviderMessageIds ?? [],
      );
      if (scope) {
        // Only messages this step reported, or that were in a deleted selected folder, can have left the selection.
        await unlinkProviderFolders(
          connection.query,
          input.run.accountId,
          input.outOfScopeProviderMessageIds ?? [],
        );
        const changed = [
          ...leftDeletedFolders,
          ...(input.outOfScopeProviderMessageIds ?? []),
          ...(input.removedFromFolders ?? []).map(
            (removal) => removal.providerMessageId,
          ),
        ];
        if (changed.length > 0)
          await deleteMessagesOutsideSyncFolders(
            connection.query,
            input.run.accountId,
            scope,
            changed,
          );
      }
      const pushRequest =
        input.status === 'completed'
          ? await connection.query
              .selectFrom<PushPendingRow>('mailPushPending')
              .select(['accountId', 'requestToken', 'requestedAt'])
              .where('accountId', '=', input.run.accountId)
              .executeTakeFirst<
                Pick<
                  PushPendingRow,
                  'accountId' | 'requestToken' | 'requestedAt'
                >
              >()
          : undefined;
      let pushDeleted = false;
      if (pushRequest) {
        const deleted = await connection.query
          .deleteFrom<PushPendingRow>('mailPushPending')
          .where('accountId', '=', input.run.accountId)
          .where('requestToken', '=', pushRequest.requestToken)
          .execute();
        pushDeleted = deleted.deletedCount === 1;
      }
      // A completed IMAP verification has observed arrivals notified before
      // this step was claimed. Keep later (or same-millisecond) pushes so a
      // message arriving after the final LIST still gets a follow-up run.
      const pendingPush =
        pushRequest &&
        (!pushDeleted ||
          !(
            imap?.cleanup &&
            Date.parse(pushRequest.requestedAt) <
              Date.parse(input.run.updatedAt)
          ));
      // Only the step that finishes the run, after every batch and two
      // matching verification passes, may remove messages without copies.
      if (imap?.cleanup && input.status === 'completed' && !pendingPush) {
        const obsolete = await connection.query
          .selectFrom<ImapLocationRow>('mailMessageImapLocations')
          .select('id')
          .where('accountId', '=', input.run.accountId)
          .where('status', '=', 'invalid')
          .where((builder) =>
            builder(
              'messageId',
              'in',
              builder
                .selectFrom('mailMessages')
                .select('id')
                .where('accountId', '=', input.run.accountId)
                .where('imapOrphanRunId', 'is', null),
            ),
          )
          .where(
            'updatedAt',
            '<',
            new Date(Date.now() - 7 * 86400000).toISOString(),
          )
          .orderBy('updatedAt', 'asc')
          .limit(200)
          .pluck<string>('id');
        if (obsolete.length)
          await connection.query
            .deleteFrom('mailMessageImapLocations')
            .where('accountId', '=', input.run.accountId)
            .where('id', 'in', obsolete)
            .where('status', '=', 'invalid')
            .execute();
        await deleteImapOrphans(
          connection.query,
          input.run.accountId,
          input.run.id,
        );
      }
      const pending = await connection.query
        .selectFrom<MessageRow>('mailMessages')
        .select(({ fn }) => [fn.countAll().as('count')])
        .where('accountId', '=', input.run.accountId)
        .where('contentStatus', '!=', 'complete')
        .executeTakeFirst<{ count: number | string }>();
      const pendingMessages = Number(pending?.count ?? 0);
      const status = pendingPush
        ? 'running'
        : input.status === 'completed' && pendingMessages > 0
          ? 'partial'
          : input.status;
      // Refresh folder metadata too: a send may have created the Sent folder.
      const phase = pendingPush ? 'preparing' : input.phase;
      const createNextTask = pendingPush || input.createNextTask;
      let fenced = connection.query
        .updateTable<SyncRunRow>('mailSyncRuns')
        .set({
          phase,
          status,
          mode: input.restart
            ? 'initial'
            : pendingPush
              ? 'incremental'
              : input.run.mode,
          policy: input.restart
            ? {
                receivedAfter: input.receivedAfter,
                batchSize: input.run.policy.batchSize,
                ...(input.run.policy.syncFolderIds
                  ? { syncFolderIds: input.run.policy.syncFolderIds }
                  : {}),
              }
            : input.run.policy,
          historyStartedAt: input.restart
            ? now
            : (input.run.historyStartedAt ?? input.run.createdAt),
          historyComplete: input.restart
            ? false
            : (input.historyComplete ?? input.run.historyComplete ?? false),
          recovering:
            input.restart ||
            (status === 'running' && (input.run.recovering ?? false)),
          pendingMessages,
          retryAttempts: 0,
          revision: input.run.revision + 1,
          activeKey:
            status === 'completed' || status === 'partial'
              ? null
              : input.run.accountId,
          processedMessages:
            input.run.processedMessages + input.messages.length,
          processedPages: input.run.processedPages + 1,
          historyCursor: input.historyCursor ?? null,
          folderCursor: input.folderCursor ?? null,
          baselineCursor: jsonOrNull(input.baselineCursor),
          changeCursor: jsonOrNull(input.changeCursor),
          leaseToken: null,
          leaseExpiresAt: null,
          error: null,
          updatedAt: now,
          completedAt:
            status === 'completed' || status === 'partial' ? now : null,
        })
        .where('id', '=', input.run.id)
        .where('status', '=', 'running')
        .where('leaseToken', '=', input.run.leaseToken ?? '');
      // IMAP location writes also require the claimed revision and a live lease.
      if (imap)
        fenced = fenced
          .where('revision', '=', input.run.revision)
          .where('phase', '=', input.run.phase)
          .where('leaseExpiresAt', '>', new Date().toISOString());
      const result = await fenced.execute();
      if (result.updatedCount !== 1) {
        throw new Error('Mail sync run lease was lost before commit.');
      }
      if (input.restart || input.status === 'completed')
        await connection.query
          .deleteFrom('mailSyncTombstones')
          .where('runId', '=', input.run.id)
          .execute();
      if (input.restart) {
        await connection.query
          .deleteFrom('mailSyncStates')
          .where('accountId', '=', input.run.accountId)
          .execute();
      }
      if (
        input.changeCursor &&
        (input.status === 'completed' ||
          (input.status === 'partial' &&
            (input.run.mode === 'incremental' ||
              (input.historyComplete ?? input.run.historyComplete))))
      ) {
        await upsertSyncState(
          connection.query,
          input.run.accountId,
          input.changeCursor,
        );
      }
      if (createNextTask) {
        await insertOutbox(
          connection.query,
          {
            ...input.run,
            phase,
            revision: input.run.revision + 1,
          },
          input.run.processedPages + 1,
          now,
        );
      }
    });
    const updated = await this.getSyncRun(input.run.id);
    if (!updated) throw new Error('Committed mail sync run could not be read.');
    return updated;
  }

  public async failSyncRun(
    run: MailSyncRun,
    error: MailProviderError,
  ): Promise<MailSyncRun> {
    const now = new Date().toISOString();
    await this.database
      .query()
      .updateTable<SyncRunRow>('mailSyncRuns')
      .set({
        status: 'failed',
        activeKey: null,
        error: error,
        leaseToken: null,
        leaseExpiresAt: null,
        updatedAt: now,
      })
      .where('id', '=', run.id)
      .where('leaseToken', '=', run.leaseToken ?? '')
      .execute();
    const updated = await this.getSyncRun(run.id);
    if (!updated) throw new Error('Failed mail sync run could not be read.');
    return updated;
  }

  public async releaseSyncRun(
    run: MailSyncRun,
    error: MailProviderError,
    availableAt: string,
  ): Promise<MailSyncRun> {
    const now = new Date().toISOString();
    await this.database.transaction(async (connection): Promise<void> => {
      await lockWritableAccount(connection.query, run.accountId);
      const result = await connection.query
        .updateTable<SyncRunRow>('mailSyncRuns')
        .set({
          status: 'pending',
          activeKey: run.accountId,
          error: error,
          retryAttempts: (run.retryAttempts ?? 0) + 1,
          leaseToken: null,
          leaseExpiresAt: null,
          updatedAt: now,
        })
        .where('id', '=', run.id)
        .where('leaseToken', '=', run.leaseToken ?? '')
        .execute();
      if (result.updatedCount !== 1) {
        throw new Error('Mail sync run lease was lost before retry planning.');
      }
      await insertOutbox(
        connection.query,
        run,
        run.processedPages,
        availableAt,
        randomUUID(),
      );
    });
    const updated = await this.getSyncRun(run.id);
    if (!updated) throw new Error('Released mail sync run could not be read.');
    return updated;
  }
}

const IMAP_LOCATIONS = 'mailMessageImapLocations';

/**
 * Narrow persistence for one account's IMAP adapter. Reads are scoped to the
 * account; every commit locks it and rechecks the copy inside its transaction.
 */
export function createImapLocationPersistence(
  database: DatabaseManager,
  accountId: string,
): ImapLocationPersistence {
  const sync = new MailSyncStore(database, new MailAccountsStore(database));
  const resolve = async (
    query: QueryAdapter,
    rows: readonly ImapLocationRow[],
  ): Promise<ImapStoredLocation[]> => {
    const ids = [...new Set(rows.map((row) => row.messageId))];
    const messages = new Map<string, MessageRow>();
    for (const batch of chunks(ids, 100)) {
      for (const row of await query
        .selectFrom<MessageRow>('mailMessages')
        .select([
          'id',
          'providerMessageId',
          'providerDraftMessageId',
          'imapIdSource',
          'providerDraftMessageIdSource',
        ])
        .where('accountId', '=', accountId)
        .where('id', 'in', batch)
        .execute<MessageRow>())
        messages.set(row.id, row);
    }
    return rows.flatMap((row) => {
      const message = messages.get(row.messageId);
      if (!message) return [];
      const location = toStoredLocation(row, message);
      validateImapStoredLocation(location);
      return [location];
    });
  };
  const select = (query: QueryAdapter) =>
    query
      .selectFrom<ImapLocationRow>(IMAP_LOCATIONS)
      .selectAll()
      .where('accountId', '=', accountId);
  /** Recheck a copy under the account lock before writing its effect. */
  const current = async (
    query: QueryAdapter,
    location: ImapStoredLocation,
  ): Promise<ImapStoredLocation> => {
    validateImapStoredLocation(location);
    await lockWritableAccount(query, accountId);
    const row = await select(query)
      .where('id', '=', location.id)
      .where('messageId', '=', location.messageId)
      .where('status', '=', 'valid')
      .executeTakeFirst<ImapLocationRow>();
    const [stored] = row ? await resolve(query, [row]) : [];
    if (
      !stored ||
      stored.providerMessageId !== location.providerMessageId ||
      stored.uid !== location.uid ||
      stored.uidValidity !== location.uidValidity ||
      stored.folder !== location.folder ||
      stored.source !== location.source ||
      stored.updatedAt !== location.updatedAt
    )
      throw Object.assign(
        new Error('The IMAP copy changed before its result was saved.'),
        { code: 'IMAP_MESSAGE_COPY_CHANGED' },
      );
    return stored;
  };
  async function commitFlags(
    location: ImapStoredLocation,
    flags: { readonly read?: boolean; readonly starred?: boolean },
    check?: (query: QueryAdapter) => Promise<void>,
  ): Promise<void> {
    await database.transaction(async ({ query }) => {
      if (
        (flags.read !== undefined && typeof flags.read !== 'boolean') ||
        (flags.starred !== undefined && typeof flags.starred !== 'boolean')
      )
        throw new Error('Invalid IMAP flag evidence.');
      const stored = await current(query, location);
      await check?.(query);
      await query
        .updateTable<ImapLocationRow>(IMAP_LOCATIONS)
        .set({
          ...(flags.read === undefined ? {} : { read: flags.read }),
          ...(flags.starred === undefined ? {} : { starred: flags.starred }),
          updatedAt: new Date(
            Math.max(Date.now(), Date.parse(stored.updatedAt) + 1),
          ).toISOString(),
        })
        .where('id', '=', stored.id)
        .execute();
      await refreshImapMessages(
        query,
        accountId,
        [stored.messageId],
        undefined,
        new Date().toISOString(),
      );
    });
  }
  async function commitDeleted(
    location: ImapStoredLocation,
    check?: (query: QueryAdapter) => Promise<void>,
  ): Promise<void> {
    await database.transaction(async ({ query }) => {
      const stored = await current(query, location);
      await check?.(query);
      const now = new Date(
        Math.max(Date.now(), Date.parse(stored.updatedAt) + 1),
      ).toISOString();
      await query
        .updateTable<ImapLocationRow>(IMAP_LOCATIONS)
        .set({
          status: 'invalid',
          invalidationReason: 'deleted',
          updatedAt: now,
        })
        .where('id', '=', stored.id)
        .execute();
      const remaining = await select(query)
        .where('messageId', '=', stored.messageId)
        .where('status', 'in', ['valid', 'pending'])
        .executeTakeFirst();
      const message = await query
        .selectFrom<MessageRow>('mailMessages')
        .select([
          'providerMessageId',
          'imapIdSource',
          'scheduledSubmissionId',
          'draft',
        ])
        .where('accountId', '=', accountId)
        .where('id', '=', stored.messageId)
        .executeTakeFirst<MessageRow>();
      // Local and scheduled drafts stay; their own deletion path decides.
      if (
        !remaining &&
        message?.imapIdSource &&
        !message.scheduledSubmissionId
      ) {
        // A deleted remote draft is closed so a late copy cannot revive it.
        if (message.draft)
          await closeDrafts(query, accountId, stored.messageId);
        else
          await deleteMessages(query, accountId, [message.providerMessageId]);
      } else
        await refreshImapMessages(
          query,
          accountId,
          [stored.messageId],
          undefined,
          now,
        );
    });
  }
  const persistence: ImapLocationPersistence = {
    accountId,
    async beginMove() {
      throw new Error('An IMAP move requires business binding.');
    },
    async rememberMoveDestination() {
      throw new Error('An IMAP move requires business binding.');
    },
    async commitMoved() {
      throw new Error('An IMAP move requires business binding.');
    },
    async releaseMove() {
      throw new Error('An IMAP move requires business binding.');
    },
    async findAttachment(location, providerAttachmentId) {
      validateImapStoredLocation(location);
      const row = await database
        .query()
        .selectFrom<MessageRow>('mailMessages')
        .selectAll()
        .where('accountId', '=', accountId)
        .where('id', '=', location.messageId)
        .executeTakeFirst<MessageRow>();
      const id = row?.providerMessageId.startsWith('local-draft:')
        ? row.providerDraftMessageId
        : row?.providerMessageId;
      if (!row || id !== location.providerMessageId) return undefined;
      const attachments = parseJson<
        readonly import('../../shared/mail.js').NormalizedMailAttachment[]
      >(row.attachments, 'attachments');
      return attachments.find(
        (attachment) =>
          attachment.providerAttachmentId === providerAttachmentId,
      );
    },
    async bindMessage(messageId, providerMessageId, operation, move) {
      const query = database.query();
      const row = await query
        .selectFrom<MessageRow>('mailMessages')
        .selectAll()
        .where('accountId', '=', accountId)
        .where('id', '=', messageId)
        .executeTakeFirst<MessageRow>();
      const remote = row?.providerMessageId.startsWith('local-draft:')
        ? row.providerDraftMessageId
        : row?.providerMessageId;
      if (!row || remote !== providerMessageId)
        throw new Error('The IMAP operation target changed.');
      const source =
        remote === row.providerDraftMessageId
          ? row.providerDraftMessageIdSource
          : row.imapIdSource;
      if (
        !source ||
        !['objectid', 'x-gm-msgid', 'rfc-message-id', 'locator'].includes(
          source,
        )
      )
        throw new Error(
          'The IMAP operation target has no verified identity source.',
        );
      let sourceProviderFolderId: string | undefined;
      let selectedMoveSource: ImapLocationRow | undefined;
      if (operation !== 'move') {
        const protectedCopy = await select(query)
          .where('messageId', '=', messageId)
          .where('status', '=', 'pending')
          .where('invalidationReason', 'like', 'move-%')
          .executeTakeFirst();
        if (protectedCopy)
          throw mailFailedPrecondition(
            'MAIL_IMAP_MOVE_OUTCOME_UNKNOWN',
            'Verify the pending move before another remote mutation.',
          );
      }
      if (operation === 'move') {
        if (!move || row.scheduledSubmissionId)
          throw new Error('Invalid IMAP move target.');
        const folders = await query
          .selectFrom('mailFolders')
          .select('providerFolderId')
          .where('accountId', '=', accountId)
          .execute<{ providerFolderId: string }>();
        const paths = new Set(folders.map((folder) => folder.providerFolderId));
        if (!paths.has(move.destinationProviderFolderId))
          throw new Error(
            'The IMAP destination does not belong to this account.',
          );
        const candidates = await select(query)
          .where('messageId', '=', messageId)
          .where('status', 'in', ['valid', 'pending'])
          .execute<ImapLocationRow>();
        const eligible = candidates.filter(
          (location) =>
            paths.has(location.providerFolderId) &&
            (!move.sourceProviderFolderId ||
              location.providerFolderId === move.sourceProviderFolderId) &&
            (location.status === 'valid' ||
              location.invalidationReason?.startsWith('move-source:')),
        );
        if (eligible.length !== 1)
          throw mailFailedPrecondition(
            'MAIL_IMAP_MOVE_SOURCE_REQUIRED',
            'Open the source folder before moving this message.',
          );
        selectedMoveSource = eligible[0];
        sourceProviderFolderId = eligible[0].providerFolderId;
      }
      const target = Object.freeze({
        accountId,
        messageId,
        providerMessageId,
        source: source as ImapIdSource,
        operation,
        sourceProviderFolderId,
        destinationProviderFolderId: move?.destinationProviderFolderId,
      });
      const check = async (q: QueryAdapter): Promise<void> => {
        const owner = await q
          .selectFrom<MessageRow>('mailMessages')
          .selectAll()
          .where('accountId', '=', target.accountId)
          .where('id', '=', target.messageId)
          .executeTakeFirst<MessageRow>();
        const id = owner?.providerMessageId.startsWith('local-draft:')
          ? owner.providerDraftMessageId
          : owner?.providerMessageId;
        const currentSource =
          id === owner?.providerDraftMessageId
            ? owner?.providerDraftMessageIdSource
            : owner?.imapIdSource;
        if (
          !owner ||
          id !== target.providerMessageId ||
          currentSource !== target.source ||
          owner.scheduledSubmissionId
        )
          throw new Error('The IMAP operation target changed.');
      };
      const moveReason = (
        kind: 'source' | 'destination',
        token: string,
      ): string => {
        if (!/^[A-Za-z0-9_-]{22}$/.test(token))
          throw new Error('Invalid IMAP move token.');
        const reason = `move-${kind}:${token}`;
        if (reason.length > 40)
          throw new Error('IMAP move token exceeds its storage bound.');
        return reason;
      };
      const lockMoveAccount = async (q: QueryAdapter): Promise<void> => {
        const locked = await q
          .updateTable<AccountRow>('mailAccounts')
          .set({ id: accountId })
          .where('id', '=', accountId)
          .where('status', '=', 'active')
          .execute();
        if (locked.updatedCount !== 1)
          throw mailFailedPrecondition(
            'MAIL_ACCOUNT_INACTIVE',
            'The IMAP account is not writable.',
          );
      };
      const protectedRows = async (q: QueryAdapter, state: ImapMoveState) => {
        await lockMoveAccount(q);
        await check(q);
        const rows = await select(q)
          .where('messageId', '=', messageId)
          .execute<ImapLocationRow>();
        const source = rows.find((row) => row.id === state.source.id);
        if (
          !source ||
          source.status !== 'pending' ||
          source.invalidationReason !== moveReason('source', state.token) ||
          source.providerFolderId !== target.sourceProviderFolderId ||
          String(source.uidValidity) !== state.source.uidValidity ||
          Number(source.uid) !== state.source.uid ||
          new Date(source.updatedAt).toISOString() !== state.source.updatedAt
        )
          throw new Error('The protected IMAP source changed.');
        const destination = rows.find(
          (row) =>
            row.invalidationReason === moveReason('destination', state.token),
        );
        if (
          state.destination &&
          (!destination ||
            destination.id !== state.destination.id ||
            destination.status !== 'pending' ||
            destination.providerFolderId !==
              target.destinationProviderFolderId ||
            String(destination.uidValidity) !== state.destination.uidValidity ||
            Number(destination.uid) !== state.destination.uid ||
            new Date(destination.updatedAt).toISOString() !==
              state.destination.updatedAt)
        )
          throw new Error('The protected IMAP destination changed.');
        return { source, destination };
      };
      const bound: ImapLocationPersistence = {
        ...persistence,
        async beginMove() {
          if (target.operation !== 'move')
            throw new Error('Invalid IMAP operation target.');
          return database.transaction(async ({ query: q }) => {
            await lockMoveAccount(q);
            await check(q);
            const rows = await select(q)
              .where('messageId', '=', messageId)
              .execute<ImapLocationRow>();
            const candidates = rows.filter(
              (row) =>
                row.providerFolderId === target.sourceProviderFolderId &&
                (row.status === 'valid' ||
                  row.invalidationReason?.startsWith('move-source:')),
            );
            if (candidates.length !== 1)
              throw new Error('The IMAP source changed.');
            const row = candidates[0];
            if (
              !selectedMoveSource ||
              row.id !== selectedMoveSource.id ||
              row.providerFolderId !== selectedMoveSource.providerFolderId ||
              String(row.uidValidity) !==
                String(selectedMoveSource.uidValidity) ||
              Number(row.uid) !== Number(selectedMoveSource.uid) ||
              new Date(row.updatedAt).toISOString() !==
                new Date(selectedMoveSource.updatedAt).toISOString()
            )
              throw new Error(
                'The selected IMAP source changed before protection.',
              );
            if (row.status === 'pending') {
              const token = row.invalidationReason!.slice(
                'move-source:'.length,
              );
              const destinations = rows.filter(
                (row) =>
                  row.status === 'pending' &&
                  row.invalidationReason === moveReason('destination', token),
              );
              if (
                destinations.length !== 1 ||
                destinations[0].providerFolderId !==
                  target.destinationProviderFolderId
              )
                throw mailFailedPrecondition(
                  'MAIL_IMAP_MOVE_OUTCOME_UNKNOWN',
                  'The previous move needs remote verification. Do not retry it.',
                );
              const [source, destination] = await resolve(q, [
                row,
                destinations[0],
              ]);
              return { token, source: source, destination: destination };
            }
            const token = randomBytes(16).toString('base64url');
            const now = new Date(
              Math.max(Date.now(), Date.parse(row.updatedAt) + 1),
            ).toISOString();
            await q
              .updateTable<ImapLocationRow>(IMAP_LOCATIONS)
              .set({
                status: 'pending',
                invalidationReason: moveReason('source', token),
                updatedAt: now,
              })
              .where('id', '=', row.id)
              .execute();
            const [source] = await resolve(q, [
              {
                ...row,
                status: 'pending',
                invalidationReason: moveReason('source', token),
                updatedAt: now,
              },
            ]);
            return { token, source: source };
          });
        },
        async releaseMove(state) {
          if (target.operation !== 'move' || state.destination)
            throw new Error('Invalid IMAP move release.');
          await database.transaction(async ({ query: q }) => {
            const { source, destination } = await protectedRows(q, state);
            if (destination)
              throw new Error('A confirmed IMAP copy cannot be released.');
            await q
              .updateTable<ImapLocationRow>(IMAP_LOCATIONS)
              .set({
                status: 'valid',
                invalidationReason: null,
                updatedAt: new Date().toISOString(),
              })
              .where('id', '=', source.id)
              .execute();
          });
        },
        async rememberMoveDestination(state, copy) {
          if (
            target.operation !== 'move' ||
            copy.folder !== target.destinationProviderFolderId ||
            state.destination ||
            copy.source !== target.source ||
            copy.providerMessageId !== target.providerMessageId ||
            copy.observed
          )
            throw new Error('Invalid IMAP move destination.');
          validateImapCopyEvidence(copy);
          return database.transaction(async ({ query: q }) => {
            await protectedRows(q, state);
            const existing = await select(q)
              .where('providerFolderId', '=', copy.folder)
              .where('uidValidity', '=', copy.uidValidity)
              .where('uid', '=', copy.uid)
              .executeTakeFirst<ImapLocationRow>();
            // Synchronization may have observed this exact, mapped native copy first.
            // Its confirmed UUID is retained; another UUID or move token is never taken over.
            if (
              existing &&
              (existing.messageId !== messageId ||
                (existing.status === 'pending' &&
                  existing.invalidationReason?.startsWith('move-')))
            )
              throw new Error('The IMAP move destination is already owned.');
            const now = new Date().toISOString();
            const row: ImapLocationRow = {
              id: existing?.id ?? copy.locationId,
              accountId,
              messageId,
              providerFolderId: copy.folder,
              uidValidity: copy.uidValidity,
              uid: copy.uid,
              status: 'pending',
              invalidationReason: moveReason('destination', state.token),
              read: copy.read,
              starred: copy.starred,
              receivedAt: copy.receivedAt ?? null,
              createdAt: now,
              updatedAt: now,
            };
            if (existing)
              await q
                .updateTable<ImapLocationRow>(IMAP_LOCATIONS)
                .set({
                  status: row.status,
                  invalidationReason: row.invalidationReason,
                  read: row.read,
                  starred: row.starred,
                  receivedAt: row.receivedAt,
                  updatedAt: row.updatedAt,
                })
                .where('id', '=', existing.id)
                .execute();
            else
              await q
                .insertInto<ImapLocationRow>(IMAP_LOCATIONS)
                .values(row)
                .execute();
            const [destination] = await resolve(q, [row]);
            return { ...state, destination: destination };
          });
        },
        async commitMoved(state, attachments, flags) {
          if (
            typeof flags.read !== 'boolean' ||
            typeof flags.starred !== 'boolean'
          )
            throw new Error('Invalid IMAP move flag evidence.');
          if (target.operation !== 'move' || !state.destination)
            throw new Error('Invalid IMAP move commit.');
          return database.transaction(async ({ query: q }) => {
            const { source, destination } = await protectedRows(q, state);
            if (!destination)
              throw new Error('The IMAP destination is missing.');
            const owner = await q
              .selectFrom<MessageRow>('mailMessages')
              .selectAll()
              .where('accountId', '=', accountId)
              .where('id', '=', messageId)
              .executeTakeFirst<MessageRow>();
            if (!owner || owner.scheduledSubmissionId)
              throw new Error('The IMAP move owner changed.');
            const id =
              target.source === 'locator'
                ? encodeCopyLocator(state.destination!, destination.id)
                : target.providerMessageId;
            const previous = parseJson<
              readonly import('../../shared/mail.js').NormalizedMailAttachment[]
            >(owner.attachments, 'attachments');
            const updated = previous.map((attachment) => {
              const locator = parseAttachmentLocator(
                attachment.providerAttachmentId,
              );
              if (
                !locator ||
                locator.folder !== state.source.folder ||
                locator.uidValidity !== state.source.uidValidity ||
                locator.uid !== state.source.uid
              )
                return attachment;
              const mapped = attachments[locator.attachment];
              if (
                !mapped ||
                mapped.fileName !== attachment.fileName ||
                mapped.contentType !== attachment.contentType ||
                mapped.contentId !== attachment.contentId ||
                Boolean(mapped.inline) !== Boolean(attachment.inline)
              )
                throw new Error(
                  'The destination attachment structure changed.',
                );
              return {
                ...attachment,
                providerAttachmentId: mapped.providerAttachmentId,
              };
            });
            const now = new Date().toISOString();
            await q
              .updateTable<ImapLocationRow>(IMAP_LOCATIONS)
              .set({
                status: 'invalid',
                invalidationReason: 'moved',
                updatedAt: now,
              })
              .where('id', '=', source.id)
              .execute();
            await q
              .updateTable<ImapLocationRow>(IMAP_LOCATIONS)
              .set({
                status: 'valid',
                invalidationReason: null,
                read: flags.read,
                starred: flags.starred,
                updatedAt: now,
              })
              .where('id', '=', destination.id)
              .execute();
            await q
              .updateTable<MessageRow>('mailMessages')
              .set({
                ...(owner.providerMessageId.startsWith('local-draft:')
                  ? { providerDraftMessageId: id }
                  : { providerMessageId: id }),
                attachments: jsonOrNull(updated)!,
                updatedAt: now,
              })
              .where('accountId', '=', accountId)
              .where('id', '=', messageId)
              .execute();
            await refreshImapMessages(
              q,
              accountId,
              [messageId],
              undefined,
              now,
            );
            return id;
          });
        },
        async listValidLocations(id) {
          if (id !== target.providerMessageId)
            throw new Error('The IMAP operation identity changed.');
          await check(database.query());
          return (await persistence.listValidLocations(id)).filter(
            (location) =>
              location.messageId === target.messageId &&
              location.source === target.source,
          );
        },
        async commitFlags(location, flags) {
          if (
            target.operation !== 'flags' ||
            location.messageId !== target.messageId
          )
            throw new Error('Invalid IMAP operation target.');
          await commitFlags(location, flags, check);
        },
        async commitDeleted(location) {
          if (
            target.operation !== 'delete' ||
            location.messageId !== target.messageId
          )
            throw new Error('Invalid IMAP operation target.');
          await commitDeleted(location, check);
        },
      };
      return { persistence: bound, snapshot: target };
    },
    async findLocations(tuples) {
      const found: ImapLocationRow[] = [];
      const groups = new Map<string, number[]>();
      for (const tuple of tuples) {
        const key = JSON.stringify([tuple.folder, tuple.uidValidity]);
        const group = groups.get(key) ?? [];
        group.push(tuple.uid);
        groups.set(key, group);
      }
      for (const [key, uids] of groups) {
        const [folder, validity] = JSON.parse(key) as [string, string];
        for (const batch of chunks(uids, 200))
          found.push(
            ...(await select(database.query())
              .where('providerFolderId', '=', folder)
              .where('uidValidity', '=', validity)
              .where('uid', 'in', batch)
              .execute<ImapLocationRow>()),
          );
      }
      return resolve(database.query(), found);
    },
    async findMessageSources(providerMessageIds, checkSubmissions) {
      const sources = new Map<string, ImapMessageSource>();
      for (const ids of chunks(providerMessageIds, 100)) {
        const rows = await database
          .query()
          .selectFrom<MessageRow>('mailMessages')
          .select([
            'providerMessageId',
            'providerDraftMessageId',
            'imapIdSource',
            'providerDraftMessageIdSource',
          ])
          .where('accountId', '=', accountId)
          .where((builder) =>
            builder.or([
              builder('providerMessageId', 'in', ids),
              builder('providerDraftMessageId', 'in', ids),
            ]),
          )
          .execute<MessageRow>();
        // A local SMTP placeholder leaves its RFC identity available to the first copy.
        const pending = rows
          .filter(
            (row) => !row.imapIdSource && ids.includes(row.providerMessageId),
          )
          .map((row) => row.providerMessageId);
        const available = new Set(
          checkSubmissions && pending.length
            ? (
                await submittedMessages(database.query(), accountId, pending)
              ).map((row) => row.providerMessageId)
            : [],
        );
        const folderTypes = available.size
          ? await imapFolderTypes(database.query(), accountId)
          : undefined;
        for (const row of rows) {
          if (ids.includes(row.providerMessageId))
            sources.set(
              row.providerMessageId,
              folderTypes && available.has(row.providerMessageId)
                ? { submitted: true, folderTypes }
                : ((row.imapIdSource ?? undefined) as ImapIdSource | undefined),
            );
          if (
            row.providerDraftMessageId &&
            ids.includes(row.providerDraftMessageId)
          )
            sources.set(
              row.providerDraftMessageId,
              (row.providerDraftMessageIdSource ?? undefined) as
                ImapIdSource | undefined,
            );
        }
      }
      return sources;
    },
    async listValidLocations(providerMessageId) {
      const query = database.query();
      const messages = await query
        .selectFrom<MessageRow>('mailMessages')
        .select('id')
        .where('accountId', '=', accountId)
        .where((builder) =>
          builder.or([
            builder('providerMessageId', '=', providerMessageId),
            builder('providerDraftMessageId', '=', providerMessageId),
          ]),
        )
        .execute<Pick<MessageRow, 'id'>>();
      if (messages.length === 0) return [];
      const rows: ImapLocationRow[] = [];
      for (const batch of chunks(
        messages.map((message) => message.id),
        200,
      ))
        rows.push(
          ...(await select(query)
            .where('messageId', 'in', batch)
            .where('status', '=', 'valid')
            .orderBy('createdAt', 'asc')
            .orderBy('id', 'asc')
            .execute<ImapLocationRow>()),
        );
      return (await resolve(query, rows)).filter(
        (location) => location.providerMessageId === providerMessageId,
      );
    },
    async listKnownLocations() {
      const query = database.query();
      const rows = await select(query)
        // An interrupted verification can leave an orphan whose only evidence
        // is an invalid location. Recheck it before authorizing cleanup.
        .where((builder) =>
          builder.or([
            builder('status', '!=', 'invalid'),
            builder(
              'messageId',
              'in',
              builder
                .selectFrom('mailMessages')
                .select('id')
                .where('accountId', '=', accountId)
                .where('imapOrphanRunId', 'is not', null),
            ),
          ]),
        )
        .execute<ImapLocationRow>();
      return resolve(query, rows);
    },
    async getPushRequestedAt() {
      const row = await database
        .query()
        .selectFrom<PushPendingRow>('mailPushPending')
        .select('requestedAt')
        .where('accountId', '=', accountId)
        .executeTakeFirst<Pick<PushPendingRow, 'requestedAt'>>();
      return row?.requestedAt;
    },
    commitFlags,
    commitDeleted,
    commitSyncStep(input, evidence) {
      if (input.run.accountId !== accountId)
        throw new Error('Mail sync run belongs to another account.');
      return sync.commitSyncStep(input, evidence);
    },
  };
  return persistence;
}

function toStoredLocation(
  row: ImapLocationRow,
  message: MessageRow,
): ImapStoredLocation {
  // A localized draft keeps its remote copy under the remote draft identity.
  const draft =
    message.providerMessageId.startsWith('local-draft:') &&
    message.providerDraftMessageId;
  return {
    id: row.id,
    messageId: row.messageId,
    folder: row.providerFolderId,
    uidValidity: String(row.uidValidity),
    uid: Number(row.uid),
    status: row.status,
    updatedAt: new Date(row.updatedAt).toISOString(),
    invalidationReason: row.invalidationReason ?? undefined,
    providerMessageId: draft || message.providerMessageId,
    source: ((draft
      ? message.providerDraftMessageIdSource
      : message.imapIdSource) ?? undefined) as ImapIdSource | undefined,
  };
}

function newSyncRun(input: MailCreateSyncRunInput, now: string): MailSyncRun {
  return {
    ...input,
    phase: 'preparing',
    status: 'pending',
    historyStartedAt: now,
    revision: 0,
    processedMessages: 0,
    processedPages: 0,
    retryAttempts: 0,
    createdAt: now,
    updatedAt: now,
  };
}
