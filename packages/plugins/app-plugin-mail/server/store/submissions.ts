import { closeDrafts } from './draft-states.js';
import { upsertMessages } from './message-writes.js';
import { assertDraftEditable } from './scheduled-drafts.js';
import type { NormalizedMailMessage } from '../contracts/provider.js';
import type { MessageRow } from './rows.js';
import {
  lockWritableAccount,
  tryLockWritableAccount,
} from './account-guard.js';
import { validateLogPagination } from '../log-pagination.js';
import {
  accountIdsOfMember,
  applyLogCursor,
  applyManagedLogFilter,
  encodeLogCursor,
  FINISHED_SUBMISSION_STATUSES,
} from './log-filter.js';
import {
  type QueryAdapter,
  type DatabaseManager,
  type SelectQuery,
} from '@nocobase/db';
import { randomUUID } from 'node:crypto';
import {
  type MailComposeInput,
  type MailManagedLogFilter,
  type MailPage,
  type MailProviderError,
  type MailSubmission,
} from '../../shared/mail.js';
import {
  type MailScheduledSubmission,
  type MailScheduledSendTaskPayload,
  type MailStore,
  type MailStoredSubmission,
} from '../contracts/persistence.js';
import { toMailMessage, fromSubmissionRow } from './mappers.js';
import { type OutboxRow, type SubmissionRow } from './rows.js';
import { chunks, jsonOrNull, parseJson, toIsoString } from './serialization.js';
import { mailFailedPrecondition, mailNotFound } from '../services/errors.js';

// All draft and submission changes below share the account write lock. Only the
// first child reserves a batch. A fresh send retires retries of the old snapshot.
async function reserveDraft(
  query: QueryAdapter,
  accountId: string,
  draftId: string,
  submissionId: string,
  retry = false,
  batch?: MailComposeInput['sourceDraft'],
): Promise<void> {
  if (retry && batch) {
    // A sibling already holds the lock for this same immutable snapshot.
    const sibling = await query
      .selectFrom<SubmissionRow>('mailSubmissions')
      .select('id')
      .where('accountId', '=', accountId)
      .where('draftMessageId', '=', draftId)
      .where('idempotencyKey', 'in', [...batch.submissionKeys])
      .where('id', '!=', submissionId)
      .where('status', 'in', ['pending', 'submitting'])
      .executeTakeFirst();
    if (sibling) return;
  }
  await assertDraftEditable(query, accountId, draftId);
  const locked = await query
    .updateTable<MessageRow>('mailMessages')
    .set({ scheduledSubmissionId: submissionId })
    .where('accountId', '=', accountId)
    .where('id', '=', draftId)
    .where('draft', '=', true)
    .where('scheduledSubmissionId', 'is', null)
    .execute();
  if (locked.updatedCount !== 1) {
    // Failed children of a partially accepted batch can still be retried individually.
    if (retry) return;
    throw mailNotFound(
      'MAIL_DRAFT_NOT_FOUND',
      'Mail draft was not found.',
      'draftMessageId',
    );
  }
  if (!retry)
    await query
      .updateTable<SubmissionRow>('mailSubmissions')
      .set({ status: 'cancelled', updatedAt: new Date().toISOString() })
      .where('accountId', '=', accountId)
      .where('draftMessageId', '=', draftId)
      .where('status', '=', 'failed')
      .execute();
}

async function releaseDraft(
  query: QueryAdapter,
  accountId: string,
  draftId: string,
  batch?: MailComposeInput['sourceDraft'],
): Promise<void> {
  const active = await query
    .selectFrom<SubmissionRow>('mailSubmissions')
    .select('id')
    .where('accountId', '=', accountId)
    .where('draftMessageId', '=', draftId)
    .where('status', 'in', ['pending', 'submitting'])
    .executeTakeFirst<SubmissionRow>();
  if (active) {
    await query
      .updateTable<MessageRow>('mailMessages')
      .set({ scheduledSubmissionId: active.id })
      .where('accountId', '=', accountId)
      .where('id', '=', draftId)
      .where('draft', '=', true)
      .execute();
    return;
  }
  // Children are enqueued in order. A fast refusal can precede creation of the next child.
  const lastKey = batch?.submissionKeys.at(-1);
  if (
    lastKey &&
    !(await query
      .selectFrom<SubmissionRow>('mailSubmissions')
      .select('id')
      .where('accountId', '=', accountId)
      .where('idempotencyKey', '=', lastKey)
      .executeTakeFirst())
  )
    return;
  await query
    .updateTable<MessageRow>('mailMessages')
    .set({ scheduledSubmissionId: null })
    .where('accountId', '=', accountId)
    .where('id', '=', draftId)
    .where('draft', '=', true)
    .execute();
}

export class MailSubmissionsStore {
  public constructor(
    private readonly database: DatabaseManager,
    private readonly accounts: Pick<MailStore, 'listAccounts' | 'getAccount'>,
  ) {}

  public async getSubmissionByIdempotencyKey(
    accountId: string,
    idempotencyKey: string,
  ): Promise<MailStoredSubmission | undefined> {
    const row = await this.database
      .query()
      .selectFrom<SubmissionRow>('mailSubmissions')
      .selectAll()
      .where('accountId', '=', accountId)
      .where('idempotencyKey', '=', idempotencyKey)
      .executeTakeFirst<SubmissionRow>();
    return row ? fromSubmissionRow(row) : undefined;
  }

  public async countSubmissions(
    userId: string,
    bulkOnly = false,
    groupByBatch = false,
  ): Promise<number> {
    let query = this.database
      .query()
      .selectFrom<SubmissionRow>('mailSubmissions')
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
    if (groupByBatch) query = whereLogEntry(query, bulkOnly);
    else if (bulkOnly) query = query.where('idempotencyKey', 'like', 'bulk:%');
    const row = await query.executeTakeFirst<{
      readonly count: number | string;
    }>();
    return Number(row?.count ?? 0);
  }

  public async listSubmissions(
    userId: string,
    bulkOnly = false,
    offset = 0,
    groupByBatch = false,
    limit: number = groupByBatch ? 20 : 100,
  ): Promise<readonly MailStoredSubmission[]> {
    validateLogPagination(offset, limit);
    let query = this.database
      .query()
      .selectFrom<SubmissionRow>('mailSubmissions')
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
      );
    if (groupByBatch) {
      // sendBulk persists recipient zero first, making it the stable batch anchor; a single send is its own entry.
      const entries = await whereLogEntry(query, bulkOnly)
        .orderBy('createdAt', 'desc')
        .orderBy('id', 'desc')
        .offset(offset)
        .limit(limit)
        .execute<SubmissionRow>();
      const anchors = entries.filter((entry) =>
        isBulkKey(entry.idempotencyKey),
      );
      const rows: SubmissionRow[] = [];
      for (const batch of chunks(anchors, 2))
        rows.push(
          ...(await query
            .where((builder) =>
              builder.or(
                batch.map((anchor) => {
                  const prefix = anchor.idempotencyKey.slice(0, -1);
                  return builder.and([
                    builder('accountId', '=', anchor.accountId),
                    builder(
                      'idempotencyKey',
                      'in',
                      Array.from(
                        { length: 100 },
                        (_, index) => `${prefix}${index}`,
                      ),
                    ),
                  ]);
                }),
              ),
            )
            .orderBy('createdAt', 'asc')
            .orderBy('id', 'asc')
            .execute<SubmissionRow>()),
        );
      return entries.flatMap((anchor) => {
        if (!isBulkKey(anchor.idempotencyKey))
          return [fromSubmissionRow(anchor)];
        const prefix = anchor.idempotencyKey.slice(0, -1);
        return rows
          .filter(
            (row) =>
              row.accountId === anchor.accountId &&
              row.idempotencyKey.startsWith(prefix),
          )
          .map(fromSubmissionRow);
      });
    }
    if (bulkOnly) query = query.where('idempotencyKey', 'like', 'bulk:%');
    const rows = await query
      .orderBy('createdAt', 'desc')
      .orderBy('id', 'desc')
      .offset(offset)
      .limit(limit)
      .execute<SubmissionRow>();
    return rows.map(fromSubmissionRow);
  }

  public async listAllSubmissions(
    pageToken: string | undefined,
    limit: number,
    filter: MailManagedLogFilter = {},
  ): Promise<MailPage<MailStoredSubmission>> {
    validateLogPagination(0, limit);
    const memberAccountIds = await accountIdsOfMember(this.accounts, filter);
    if (memberAccountIds?.length === 0) return { items: [], total: 0 };
    const [rows, count, latest] = await Promise.all([
      applyLogCursor(
        applyManagedLogFilter(
          this.database
            .query()
            .selectFrom<SubmissionRow>('mailSubmissions')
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
        .execute<SubmissionRow>(),
      applyManagedLogFilter(
        this.database
          .query()
          .selectFrom<SubmissionRow>('mailSubmissions')
          .select(({ fn }) => [fn.countAll().as('count')]),
        filter,
        memberAccountIds,
      ).executeTakeFirst<{ readonly count: number | string }>(),
      // A plain column read, not max(), so every dialect returns the time as ISO text.
      applyManagedLogFilter(
        this.database
          .query()
          .selectFrom<SubmissionRow>('mailSubmissions')
          .select('updatedAt'),
        filter,
        memberAccountIds,
      )
        .orderBy('updatedAt', 'desc')
        .limit(1)
        .executeTakeFirst<{ readonly updatedAt: string }>(),
    ]);
    const items = rows.slice(0, limit).map(fromSubmissionRow);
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

  public async deleteFinishedSubmissionsBefore(
    before: string,
    limit: number,
  ): Promise<number> {
    const ids = await this.database
      .query()
      .selectFrom<SubmissionRow>('mailSubmissions')
      .select('id')
      .where('createdAt', '<', before)
      .where('status', 'in', [...FINISHED_SUBMISSION_STATUSES])
      .orderBy('createdAt', 'asc')
      .orderBy('id', 'asc')
      .limit(limit)
      .pluck<string>('id');
    let total = 0;
    for (const batch of chunks(ids, 200)) {
      const result = await this.database
        .query()
        .deleteFrom<SubmissionRow>('mailSubmissions')
        .where('id', 'in', batch)
        .where('status', 'in', [...FINISHED_SUBMISSION_STATUSES])
        .execute();
      total += result.deletedCount ?? 0;
    }
    return total;
  }

  public async createSubmission(
    submission: MailSubmission,
    idempotencyKey: string,
    requestFingerprint: string,
    actorId?: string,
    input?: MailComposeInput,
  ): Promise<MailStoredSubmission> {
    const now = new Date().toISOString();
    try {
      await this.database.transaction(async ({ query }) => {
        await lockWritableAccount(query, submission.accountId);
        // An autosave may already exist when the sender still knows only its key.
        let draftMessageId = input?.draftMessageId;
        if (!draftMessageId && input?.draftKey) {
          const draft = await query
            .selectFrom<MessageRow>('mailMessages')
            .select('id')
            .where('accountId', '=', submission.accountId)
            .where('draft', '=', true)
            .where('providerMessageId', '=', `local-draft:${input.draftKey}`)
            .executeTakeFirst<MessageRow>();
          draftMessageId = draft?.id;
        }
        if (draftMessageId)
          await reserveDraft(
            query,
            submission.accountId,
            draftMessageId,
            submission.id,
          );
        await query
          .insertInto<SubmissionRow>('mailSubmissions')
          .values({
            ...submission,
            idempotencyKey,
            requestFingerprint,
            requestedBy: actorId,
            composeInput: input ? input : null,
            draftMessageId: draftMessageId ?? null,
            error: jsonOrNull(submission.error),
            createdAt: now,
            updatedAt: now,
          })
          .execute();
      });
    } catch (error) {
      const existing = await this.getSubmissionByIdempotencyKey(
        submission.accountId,
        idempotencyKey,
      );
      if (existing) return existing;
      throw error;
    }
    return {
      ...submission,
      requestFingerprint,
      createdAt: now,
      updatedAt: now,
    };
  }

  public async createScheduledSubmission(
    submission: MailSubmission,
    idempotencyKey: string,
    requestFingerprint: string,
    actorId: string,
    input: MailComposeInput,
    draftSnapshot?: NormalizedMailMessage,
  ): Promise<MailStoredSubmission> {
    const scheduledAt = submission.scheduledAt;
    if (!scheduledAt) throw new Error('Scheduled submission time is required.');
    const now = new Date().toISOString();
    try {
      await this.database.transaction(async (connection): Promise<void> => {
        await lockWritableAccount(connection.query, submission.accountId);
        let deliveryInput = input;
        if (draftSnapshot) {
          if (input.draftMessageId) {
            await assertDraftEditable(
              connection.query,
              submission.accountId,
              input.draftMessageId,
            );
            const existingDraft = await connection.query
              .selectFrom<MessageRow>('mailMessages')
              .selectAll()
              .where('id', '=', input.draftMessageId)
              .where('accountId', '=', submission.accountId)
              .where('draft', '=', true)
              .executeTakeFirst<MessageRow>();
            if (!existingDraft) throw new Error('Mail draft was not found.');
            await connection.query
              .updateTable<MessageRow>('mailMessages')
              .set({ providerMessageId: draftSnapshot.providerMessageId })
              .where('id', '=', existingDraft.id)
              .execute();
          }
          await upsertMessages(connection.query, submission.accountId, [
            draftSnapshot,
          ]);
          const savedDraft = await connection.query
            .selectFrom<MessageRow>('mailMessages')
            .selectAll()
            .where('accountId', '=', submission.accountId)
            .where('providerMessageId', '=', draftSnapshot.providerMessageId)
            .executeTakeFirst<MessageRow>();
          if (!savedDraft) throw new Error('Scheduled draft was not saved.');
          deliveryInput = {
            ...input,
            draftMessageId: savedDraft.id,
            deliverySnapshot:
              input.deliverySnapshot ?? toMailMessage(savedDraft, [], []),
            retainedAttachmentIds: [],
            forwardBodyIncluded: true,
            replyBodyIncluded: true,
          };
        }
        const draftMessageId =
          deliveryInput.draftMessageId ?? input.sourceDraft?.messageId;
        if (
          draftMessageId &&
          (!input.sourceDraft ||
            input.sourceDraft.submissionKeys[0] === idempotencyKey)
        )
          await reserveDraft(
            connection.query,
            submission.accountId,
            draftMessageId,
            submission.id,
          );
        await connection.query
          .insertInto<SubmissionRow>('mailSubmissions')
          .values({
            ...submission,
            idempotencyKey,
            requestFingerprint,
            scheduledAt,
            requestedBy: actorId,
            composeInput: deliveryInput,
            draftMessageId: draftMessageId ?? null,
            error: jsonOrNull(submission.error),
            createdAt: now,
            updatedAt: now,
          })
          .execute();
        await connection.query
          .insertInto<OutboxRow>('mailOutbox')
          .values({
            id: randomUUID(),
            type: 'sendScheduledMail',
            aggregateId: submission.id,
            deduplicationKey: `scheduled-send:${submission.id}`,
            payload: {
              version: 1,
              submissionId: submission.id,
            },
            status: 'pending',
            attempts: 0,
            availableAt: scheduledAt,
            createdAt: now,
          })
          .execute();
      });
    } catch (error) {
      const existing = await this.getSubmissionByIdempotencyKey(
        submission.accountId,
        idempotencyKey,
      );
      if (existing) return existing;
      throw error;
    }
    return {
      ...submission,
      requestFingerprint,
      createdAt: now,
      updatedAt: now,
    };
  }

  public async getScheduledSubmission(
    submissionId: string,
  ): Promise<MailScheduledSubmission | undefined> {
    const row = await this.database
      .query()
      .selectFrom<SubmissionRow>('mailSubmissions')
      .selectAll()
      .where('id', '=', submissionId)
      .executeTakeFirst<SubmissionRow>();
    if (!row?.requestedBy || !row.composeInput) return undefined;
    return {
      actorId: row.requestedBy,
      input: parseJson<MailComposeInput>(row.composeInput, 'scheduled input'),
      submission: fromSubmissionRow(row),
    };
  }

  public async clearScheduledSubmission(submissionId: string): Promise<void> {
    await this.database
      .query()
      .updateTable<SubmissionRow>('mailSubmissions')
      .set({ requestedBy: null, composeInput: null })
      .where('id', '=', submissionId)
      .execute();
  }

  public async retryScheduledSubmission(
    { submissionId, retry = 0, eventId }: MailScheduledSendTaskPayload,
    availableAt: string,
  ): Promise<void> {
    const key = `retry-send:${submissionId}:${eventId ?? 'legacy'}`;
    await this.database.transaction(async ({ query }) => {
      // Serialize duplicate deliveries before checking the parent event's retry.
      const pending = await query
        .updateTable<SubmissionRow>('mailSubmissions')
        .set({ updatedAt: new Date().toISOString() })
        .where('id', '=', submissionId)
        .where('status', '=', 'pending')
        .execute();
      if (pending.updatedCount !== 1) return;
      if (
        await query
          .selectFrom('mailOutbox')
          .select('id')
          .where('deduplicationKey', '=', key)
          .executeTakeFirst()
      )
        return;
      await query
        .insertInto<OutboxRow>('mailOutbox')
        .values({
          id: randomUUID(),
          type: 'sendScheduledMail',
          aggregateId: submissionId,
          deduplicationKey: key,
          payload: { version: 1, submissionId, retry: retry + 1 },
          status: 'pending',
          attempts: 0,
          availableAt,
          createdAt: new Date().toISOString(),
        })
        .execute();
    });
  }

  public async failScheduledSubmission(
    submissionId: string,
    error: MailProviderError,
  ): Promise<void> {
    const existing = await this.getScheduledSubmission(submissionId);
    if (!existing) return;
    await this.database.transaction(async ({ query }) => {
      await lockWritableAccount(query, existing.submission.accountId);
      const result = await query
        .updateTable<SubmissionRow>('mailSubmissions')
        .set({
          status: 'failed',
          error: error,
          draftMessageId:
            existing.input.draftMessageId ??
            existing.input.sourceDraft?.messageId ??
            null,
          updatedAt: new Date().toISOString(),
        })
        .where('id', '=', submissionId)
        .where('status', '=', 'pending')
        .execute();
      const draftId =
        existing.input.draftMessageId ?? existing.input.sourceDraft?.messageId;
      if (result.updatedCount === 1 && draftId)
        await releaseDraft(
          query,
          existing.submission.accountId,
          draftId,
          existing.input.sourceDraft,
        );
    });
  }

  public async transitionSubmission(
    submissionId: string,
    action: 'retry' | 'cancel' | 'cancelDraft',
  ): Promise<MailStoredSubmission> {
    const now = new Date().toISOString();
    return this.database.transaction(async (connection) => {
      const current = await connection.query
        .selectFrom<SubmissionRow>('mailSubmissions')
        .select(['accountId', 'draftMessageId', 'composeInput'])
        .where('id', '=', submissionId)
        .executeTakeFirst<SubmissionRow>();
      if (!current)
        throw mailNotFound(
          'MAIL_SUBMISSION_NOT_FOUND',
          'Mail submission was not found.',
          'submissionId',
        );
      await lockWritableAccount(connection.query, current.accountId);
      const input = current.composeInput
        ? parseJson<MailComposeInput>(current.composeInput, 'submission input')
        : undefined;
      const batch = input?.sourceDraft;
      const draftId =
        current.draftMessageId ?? input?.draftMessageId ?? batch?.messageId;
      if (action === 'cancelDraft' && batch) {
        const { query } = connection;
        const keys = [...batch.submissionKeys];
        const rows = await query
          .selectFrom<SubmissionRow>('mailSubmissions')
          .select(['id', 'status'])
          .where('accountId', '=', current.accountId)
          .where('draftMessageId', '=', batch.messageId)
          .where('idempotencyKey', 'in', keys)
          .execute<SubmissionRow>();
        if (rows.length !== keys.length)
          throw mailFailedPrecondition(
            'MAIL_SUBMISSION_STATE_INVALID',
            'The batch is incomplete.',
          );
        const pending = rows
          .filter((row) => row.status === 'pending')
          .map((row) => row.id);
        if (pending.length)
          await query
            .updateTable<SubmissionRow>('mailSubmissions')
            .set({ status: 'cancelled', updatedAt: now })
            .where('id', 'in', pending)
            .where('status', '=', 'pending')
            .execute();
        await releaseDraft(query, current.accountId, batch.messageId);
        // A stale draft can outlive the first acceptance in the browser.
        const outcome =
          rows.find((row) => row.status === 'accepted') ??
          rows.find(
            (row) => row.status === 'unknown' || row.status === 'submitting',
          );
        const row = await query
          .selectFrom<SubmissionRow>('mailSubmissions')
          .selectAll()
          .where('id', '=', outcome?.id ?? submissionId)
          .executeTakeFirst<SubmissionRow>();
        if (!row) throw new Error('Mail submission was not found.');
        return fromSubmissionRow(row);
      }
      const result = await connection.query
        .updateTable<SubmissionRow>('mailSubmissions')
        .set({
          draftMessageId: draftId ?? null,
          status: action === 'retry' ? 'pending' : 'cancelled',
          error: null,
          updatedAt: now,
        })
        .where('id', '=', submissionId)
        .where(
          'status',
          'in',
          action === 'retry' ? ['failed'] : ['pending', 'failed'],
        )
        .where('composeInput', 'is not', null)
        .execute();
      if (result.updatedCount !== 1) {
        throw mailFailedPrecondition(
          'MAIL_SUBMISSION_STATE_INVALID',
          'The mail submission cannot perform this action in its current state.',
        );
      }
      if (draftId) {
        if (action === 'retry')
          await reserveDraft(
            connection.query,
            current.accountId,
            draftId,
            submissionId,
            true,
            batch,
          );
        else await releaseDraft(connection.query, current.accountId, draftId);
      } else if (action !== 'retry') {
        await connection.query
          .updateTable<MessageRow>('mailMessages')
          .set({ scheduledSubmissionId: null })
          .where('scheduledSubmissionId', '=', submissionId)
          .execute();
      }
      if (action === 'retry') {
        await connection.query
          .insertInto<OutboxRow>('mailOutbox')
          .values({
            id: randomUUID(),
            type: 'sendScheduledMail',
            aggregateId: submissionId,
            deduplicationKey: `retry-send:${submissionId}:${randomUUID()}`,
            payload: { version: 1, submissionId },
            status: 'pending',
            attempts: 0,
            availableAt: now,
            createdAt: now,
          })
          .execute();
      }
      const row = await connection.query
        .selectFrom<SubmissionRow>('mailSubmissions')
        .selectAll()
        .where('id', '=', submissionId)
        .executeTakeFirst<SubmissionRow>();
      if (!row) throw new Error('Mail submission was not found.');
      return fromSubmissionRow(row);
    });
  }

  public async claimSubmission(
    submissionId: string,
    leaseToken: string,
    leaseExpiresAt: string,
  ): Promise<boolean> {
    return this.database.transaction(async ({ query }) => {
      const submission = await query
        .selectFrom<SubmissionRow>('mailSubmissions')
        .select('accountId')
        .where('id', '=', submissionId)
        .executeTakeFirst<Pick<SubmissionRow, 'accountId'>>();
      if (!submission) return false;
      const writable = await query
        .updateTable('mailAccounts')
        .set({ id: submission.accountId })
        .where('id', '=', submission.accountId)
        .where('status', '=', 'active')
        .execute();
      if (writable.updatedCount !== 1) return false;
      const result = await query
        .updateTable<SubmissionRow>('mailSubmissions')
        .set({
          status: 'submitting',
          leaseToken,
          leaseExpiresAt,
          updatedAt: new Date().toISOString(),
        })
        .where('id', '=', submissionId)
        .where('status', '=', 'pending')
        .execute();
      return result.updatedCount === 1;
    });
  }

  public async renewSubmissionLease(
    id: string,
    token: string,
    expires: string,
  ): Promise<boolean> {
    const result = await this.database
      .query()
      .updateTable<SubmissionRow>('mailSubmissions')
      .set({ leaseExpiresAt: expires })
      .where('id', '=', id)
      .where('status', '=', 'submitting')
      .where('leaseToken', '=', token)
      .execute();
    return result.updatedCount === 1;
  }
  public async recoverExpiredSubmissions(now: string): Promise<number> {
    const expired = await this.database
      .query()
      .selectFrom<SubmissionRow>('mailSubmissions')
      .selectAll()
      .where('status', '=', 'submitting')
      .where('leaseExpiresAt', '<=', now)
      .execute<SubmissionRow>();
    let count = 0;
    for (const row of expired) {
      await this.database.transaction(async ({ query }) => {
        if (!(await tryLockWritableAccount(query, row.accountId))) return;
        const result = await query
          .updateTable<SubmissionRow>('mailSubmissions')
          .set({
            status: 'unknown',
            error: {
              code: 'MAIL_SEND_RESULT_UNKNOWN',
              message:
                'The Provider result is unknown after sender interruption.',
              category: 'unknown',
              retryable: false,
            } satisfies MailProviderError,
            leaseExpiresAt: null,
            leaseToken: null,
            updatedAt: now,
          })
          .where('id', '=', row.id)
          .where('status', '=', 'submitting')
          .where('leaseExpiresAt', '<=', now)
          .execute();
        if (result.updatedCount !== 1) return;
        count++;
        if (row.composeInput) {
          const input = parseJson<MailComposeInput>(
            row.composeInput,
            'outgoing content',
          );
          await closeDrafts(
            query,
            row.accountId,
            input.draftMessageId ?? input.sourceDraft?.messageId,
            input.draftKey,
          );
        }
      });
    }
    return count;
  }

  public async finishSubmission(
    submission: MailSubmission,
    leaseToken: string,
  ): Promise<MailSubmission> {
    const account = await this.accounts.getAccount(submission.accountId);
    if (!account || account.status === 'removing') return submission;
    const writable = await this.database.transaction(
      async (connection): Promise<boolean> => {
        const writable = await connection.query
          .updateTable('mailAccounts')
          .set({ id: submission.accountId })
          .where('id', '=', submission.accountId)
          .where('status', '!=', 'removing')
          .execute();
        if (writable.updatedCount !== 1) return false;
        const updated = await connection.query
          .updateTable<SubmissionRow>('mailSubmissions')
          .set({
            status: submission.status,
            providerMessageId: submission.providerMessageId ?? null,
            error: jsonOrNull(submission.error),
            leaseToken: null,
            leaseExpiresAt: null,
            updatedAt: new Date().toISOString(),
          })
          .where('id', '=', submission.id)
          .where('status', '=', 'submitting')
          .where('leaseToken', '=', leaseToken)
          .execute();
        if (
          updated.updatedCount === 1 &&
          ['accepted', 'failed', 'unknown'].includes(submission.status)
        ) {
          const stored = await connection.query
            .selectFrom<SubmissionRow>('mailSubmissions')
            .select(['composeInput', 'draftMessageId'])
            .where('id', '=', submission.id)
            .executeTakeFirst<SubmissionRow>();
          if (stored?.composeInput) {
            const input = parseJson<MailComposeInput>(
              stored.composeInput,
              'outgoing content',
            );
            const draftId =
              stored.draftMessageId ??
              input.draftMessageId ??
              input.sourceDraft?.messageId;
            if (submission.status === 'failed') {
              // Schedules created before the indexed draft link only have the JSON snapshot.
              if (draftId && !stored.draftMessageId)
                await connection.query
                  .updateTable<SubmissionRow>('mailSubmissions')
                  .set({ draftMessageId: draftId })
                  .where('id', '=', submission.id)
                  .execute();
              if (draftId)
                await releaseDraft(
                  connection.query,
                  submission.accountId,
                  draftId,
                  input.sourceDraft,
                );
            } else
              await closeDrafts(
                connection.query,
                submission.accountId,
                draftId,
                input.draftKey,
              );
          }
        }
        if (updated.updatedCount === 1 && submission.status === 'accepted') {
          // Persist refresh requests with acceptance so a restart cannot lose them.
          const now = Date.now();
          await connection.query
            .insertInto<OutboxRow>('mailOutbox')
            .values(
              [0, 5_000, 30_000].map((delay) => ({
                id: randomUUID(),
                type: 'requestMailboxSync' as const,
                aggregateId: submission.id,
                deduplicationKey: `sent-sync:${submission.id}:${delay}`,
                payload: {
                  version: 1,
                  accountId: submission.accountId,
                },
                status: 'pending' as const,
                attempts: 0,
                availableAt: new Date(now + delay).toISOString(),
                createdAt: new Date(now).toISOString(),
              })),
            )
            .execute();
        }
        return true;
      },
    );
    if (!writable) return submission;
    const row = await this.database
      .query()
      .selectFrom<SubmissionRow>('mailSubmissions')
      .selectAll()
      .where('id', '=', submission.id)
      .executeTakeFirst<SubmissionRow>();
    if (!row) return submission;
    return fromSubmissionRow(row);
  }
}

/** Whether a submission belongs to a bulk send, whose idempotency key is `bulk:<batch>:<recipient index>`. */
function isBulkKey(idempotencyKey: string): boolean {
  return idempotencyKey.startsWith('bulk:');
}

/**
 * Narrows a submission query to the entries of a history grouped by batch: each bulk send's anchor (recipient zero) and,
 * unless `bulkOnly`, every single send, scheduled ones included.
 */
function whereLogEntry<TQuery extends SelectQuery>(
  query: TQuery,
  bulkOnly: boolean,
): TQuery {
  return (
    bulkOnly
      ? (query as SelectQuery).where('idempotencyKey', 'like', 'bulk:%:0')
      : (query as SelectQuery).where((builder) =>
          builder.or([
            builder('idempotencyKey', 'not like', 'bulk:%'),
            builder('idempotencyKey', 'like', 'bulk:%:0'),
          ]),
        )
  ) as TQuery;
}
