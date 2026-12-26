import {
  assertDraftEditable,
  assertDraftDeletable,
} from './scheduled-drafts.js';
import { acceptDraftWrite, closeDrafts } from './draft-states.js';
import { lockWritableAccount } from './account-guard.js';
import { parseAttachmentLocator } from '../adapters/imap-smtp/locators.js';
import { type DatabaseManager, type Row, type SelectQuery } from '@nocobase/db';
import {
  type MailAccount,
  type MailListConversationMessagesInput,
  type MailListMessagesInput,
  type MailMessage,
  type MailMessageFilter,
  type MailMessageSummary,
  type MailPage,
} from '../../shared/mail.js';
import {
  mailMessageListRow,
  mailMessageListRowKey,
  type MailMessageListRow,
} from '../../shared/message-rows.js';
import { type MailStore } from '../contracts/persistence.js';
import { type NormalizedMailMessage } from '../contracts/provider.js';
import { encodeMessageCursor, parseMessageCursor } from './message-cursor.js';
import {
  countConversationRows,
  selectConversationHeads,
} from './conversation-heads.js';
import {
  filterMessages,
  olderThan,
  prepareMessageListing,
  type MessageListing,
} from './message-listing.js';
import {
  conversationGroupKey,
  countMessageConversations,
  loadMailMessages,
  loadMailMessageSummaries,
} from './message-queries.js';
import { syncedMessages, upsertMessages } from './message-writes.js';
import { deleteMessageParticipants } from './message-participants.js';
import {
  type MessageFolderRow,
  type MessageLabelRow,
  type MessageRow,
} from './rows.js';

export class MailMessagesStore {
  public async saveMessageContent(
    accountId: string,
    messageId: string,
    message: NormalizedMailMessage,
  ): Promise<MailMessage> {
    await this.database.transaction(async ({ query }) => {
      await lockWritableAccount(query, accountId);
      const locations = await query
        .selectFrom('mailMessages')
        .leftJoin('mailMessageImapLocations', (join) =>
          join
            .onRef(
              'mailMessageImapLocations.accountId',
              '=',
              'mailMessages.accountId',
            )
            .onRef(
              'mailMessageImapLocations.messageId',
              '=',
              'mailMessages.id',
            ),
        )
        .select([
          'mailMessages.imapIdSource',
          'mailMessageImapLocations.providerFolderId',
          'mailMessageImapLocations.uidValidity',
          'mailMessageImapLocations.uid',
          'mailMessageImapLocations.status',
        ])
        .where('mailMessages.accountId', '=', accountId)
        .where('mailMessages.id', '=', messageId)
        .where('mailMessages.providerMessageId', '=', message.providerMessageId)
        .execute<{
          imapIdSource: MessageRow['imapIdSource'];
          providerFolderId: string | null;
          uidValidity: string | null;
          uid: number | string | null;
          status: string | null;
        }>();
      if (locations.length === 0) return;
      // A late content fetch must not restore attachment locators retired by a move.
      // The account lock serializes this check with move commits, including after
      // pending protection has been released. Other adapters retain their write rules.
      if (
        locations[0]?.imapIdSource &&
        !message.attachments.every((attachment) => {
          const locator = parseAttachmentLocator(
            attachment.providerAttachmentId,
          );
          return (
            locator &&
            locations.some(
              (location) =>
                location.status === 'valid' &&
                location.providerFolderId === locator.folder &&
                location.uidValidity === locator.uidValidity &&
                Number(location.uid) === locator.uid,
            )
          );
        })
      )
        return;
      let update = query
        .updateTable<MessageRow>('mailMessages')
        .set({
          text: message.text ?? null,
          html: message.html ?? null,
          attachments: message.attachments,
          contentStatus: message.contentStatus ?? 'complete',
          contentError: message.contentError ?? null,
          size: message.size ?? null,
        })
        .where('accountId', '=', accountId)
        .where('id', '=', messageId)
        .where('providerMessageId', '=', message.providerMessageId);
      // Incomplete content from one copy never replaces complete content.
      if ((message.contentStatus ?? 'complete') !== 'complete')
        update = update.where('contentStatus', '!=', 'complete');
      await update.execute();
    });
    const saved = await this.getMessageForAccount(accountId, messageId);
    if (!saved)
      throw new Error('Mail message was removed while loading content.');
    return saved;
  }
  public constructor(
    private readonly database: DatabaseManager,
    private readonly accounts: Pick<
      MailStore,
      'listAccounts' | 'listAllAccounts' | 'getAccount'
    >,
  ) {}

  /** Detach an editable draft from provider message IDs that can change on save. */
  public async localizeDraft(
    accountId: string,
    messageId: string,
  ): Promise<MailMessage> {
    await this.database.transaction(async (connection) => {
      await lockWritableAccount(connection.query, accountId);
      const row = await connection.query
        .selectFrom<MessageRow>('mailMessages')
        .selectAll()
        .where('accountId', '=', accountId)
        .where('id', '=', messageId)
        .where('draft', '=', true)
        .executeTakeFirst<MessageRow>();
      if (!row) throw new Error('Mail draft was not found.');
      await assertDraftEditable(connection.query, accountId, messageId);
      if (row.providerMessageId.startsWith('local-draft:')) return;
      // The imported copy owns editing; later provider synchronization cannot
      // introduce a competing draft or overwrite it.
      await acceptDraftWrite(
        connection.query,
        accountId,
        row.providerMessageId,
      );
      await connection.query
        .updateTable('mailDraftStates')
        .set({ closed: true })
        .where('accountId', '=', accountId)
        .where('providerMessageId', '=', row.providerMessageId)
        .execute();
      await connection.query
        .updateTable<MessageRow>('mailMessages')
        .set({
          providerMessageId: `local-draft:${messageId}`,
          providerDraftMessageId:
            row.providerDraftMessageId ?? row.providerMessageId,
          // The remote copy keeps its IMAP identity source under the draft ID.
          providerDraftMessageIdSource:
            (row.providerDraftMessageId
              ? row.providerDraftMessageIdSource
              : row.imapIdSource) ?? null,
          imapIdSource: null,
        })
        .where('accountId', '=', accountId)
        .where('id', '=', messageId)
        .execute();
    });
    const draft = await this.getMessageForAccount(accountId, messageId);
    if (!draft) throw new Error('Mail draft was not found.');
    return draft;
  }

  public async closeDraft(
    accountId: string,
    messageId?: string,
    draftKey?: string,
  ): Promise<void> {
    await this.database.transaction(async ({ query }) => {
      await lockWritableAccount(query, accountId);
      await closeDrafts(query, accountId, messageId, draftKey);
    });
  }

  public async saveMessage(
    accountId: string,
    message: NormalizedMailMessage,
  ): Promise<MailMessage> {
    await this.database.transaction(async (connection): Promise<void> => {
      await lockWritableAccount(connection.query, accountId);
      await upsertMessages(connection.query, accountId, [message]);
    });
    let row = await this.database
      .query()
      .selectFrom<MessageRow>('mailMessages')
      .selectAll()
      .where('accountId', '=', accountId)
      .where('providerMessageId', '=', message.providerMessageId)
      .executeTakeFirst<MessageRow>();
    if (
      !row &&
      !message.draft &&
      message.internetMessageId === message.providerMessageId
    )
      row = await syncedMessages(this.database.query(), accountId)
        .selectAll()
        .where('internetMessageId', '=', message.providerMessageId)
        .executeTakeFirst<MessageRow>();
    if (!row) throw new Error('Saved mail message was not found.');
    return (await loadMailMessages(this.database.query(), [row]))[0];
  }

  public async listImapProviderMessageIds(
    accountId: string,
  ): Promise<readonly string[]> {
    const rows = await this.database
      .query()
      .selectFrom<MessageRow>('mailMessages')
      .select('providerMessageId')
      .where('accountId', '=', accountId)
      .where('providerMessageId', 'like', 'imap:%')
      .execute<Pick<MessageRow, 'providerMessageId'>>();
    return rows.map((row) => row.providerMessageId);
  }

  public async listMessages(
    userId: string,
    input: MailListMessagesInput,
  ): Promise<MailPage<MailMessageSummary>> {
    return this.listMessagesForAccounts(
      await this.listOwnedAccounts(userId, input),
      input,
    );
  }

  /** How many messages `listMessages` lists over all pages. */
  public async countMessages(
    userId: string,
    input: MailMessageFilter,
  ): Promise<number> {
    const listing = await prepareMessageListing(
      this.database.query(),
      await this.listOwnedAccounts(userId, input),
      input,
    );
    return listing ? this.countListing(listing) : 0;
  }

  /**
   * The caller's list rows, paged and counted by row: one per conversation with a matching message, and one per
   * matching draft or message outside a conversation. A row stands where its newest matching message stands and holds
   * every matching message of its conversation, wherever a page boundary falls.
   */
  public async listConversations(
    userId: string,
    input: MailListMessagesInput,
  ): Promise<MailPage<MailMessageListRow>> {
    const query = this.database.query();
    const listing = await prepareMessageListing(
      query,
      await this.listOwnedAccounts(userId, input),
      input,
    );
    if (!listing)
      return { items: [], ...(input.withTotal ? { total: 0 } : {}) };
    const [page, total] = await Promise.all([
      selectConversationHeads(this.database, listing, input.offset),
      input.withTotal ? countConversationRows(query, listing) : undefined,
    ]);
    const loaded = new Map(
      page.heads.length === 0
        ? []
        : (
            await this.selectMessageSummaryRows()
              .where(
                'mailMessages.id',
                'in',
                page.heads.map((head) => head.id),
              )
              .execute<MessageRow>()
          ).map((row) => [row.id, row]),
    );
    const rows = page.heads.flatMap((head) => loaded.get(head.id) ?? []);
    const conversationHeads = rows.filter(
      (row) => !row.draft && row.providerConversationId,
    );
    const members =
      conversationHeads.length === 0
        ? []
        : await filterMessages(
            this.selectMessageSummaryRows(),
            listing.filters(),
          )
            .where('mailMessages.draft', '=', false)
            .where('mailMessages.accountId', 'in', [
              ...new Set(conversationHeads.map((row) => row.accountId)),
            ])
            .where('mailMessages.providerConversationId', 'in', [
              ...new Set(
                conversationHeads.map((row) => row.providerConversationId!),
              ),
            ])
            .orderBy('mailMessages.sortAt', 'desc')
            .orderBy('mailMessages.id', 'desc')
            .execute<MessageRow>();
    const heads = new Set(rows.map((row) => row.id));
    // The query matches accounts and conversations apart; keep only the pairs this page heads.
    const pageConversations = new Set(
      conversationHeads.map((row) =>
        JSON.stringify([row.accountId, row.providerConversationId]),
      ),
    );
    const messages = await this.loadMessageSummaries(listing.accountIds, [
      ...rows,
      ...members.filter(
        (row) =>
          !heads.has(row.id) &&
          pageConversations.has(
            JSON.stringify([row.accountId, row.providerConversationId]),
          ),
      ),
    ]);
    const byKey = new Map<string, MailMessageSummary[]>();
    for (const message of messages) {
      const key = mailMessageListRowKey(message);
      const group = byKey.get(key);
      if (group) group.push(message);
      else byKey.set(key, [message]);
    }
    return {
      ...(total === undefined ? {} : { total }),
      // Each row's messages start with its head, followed by the older matching ones newest first.
      items: messages.slice(0, rows.length).map((head) => {
        const [, ...older] = byKey.get(mailMessageListRowKey(head)) ?? [head];
        return mailMessageListRow([head, ...older]);
      }),
      nextCursor: page.nextCursor,
    };
  }

  /** Every member's messages for Team mail, without the drafts members have not sent. */
  public async listAllMessages(
    input: MailListMessagesInput,
  ): Promise<MailPage<MailMessageSummary>> {
    const accounts = await this.accounts.listAllAccounts();
    const requested = input.accountIds
      ? accounts.filter((account) => input.accountIds?.includes(account.id))
      : accounts;
    return this.listMessagesForAccounts(requested, input, true);
  }

  private async listOwnedAccounts(
    userId: string,
    input: MailListMessagesInput,
  ): Promise<readonly MailAccount[]> {
    const owned = (await this.accounts.listAccounts(userId)).filter(
      (account) => !['suspended', 'removing'].includes(account.status),
    );
    return input.accountIds
      ? owned.filter((account) => input.accountIds?.includes(account.id))
      : owned;
  }

  private async listMessagesForAccounts(
    requested: readonly MailAccount[],
    input: MailListMessagesInput,
    excludeDrafts = false,
  ): Promise<MailPage<MailMessageSummary>> {
    const listing = await prepareMessageListing(
      this.database.query(),
      requested,
      input,
      excludeDrafts,
    );
    if (!listing)
      return { items: [], ...(input.withTotal ? { total: 0 } : {}) };
    const page = await this.selectMessagePage(listing, input);
    return {
      ...(page.total === undefined ? {} : { total: page.total }),
      items: await this.loadMessageSummaries(listing.accountIds, page.rows),
      nextCursor: page.nextCursor,
    };
  }

  /** One page of the matching messages, newest first, by cursor or offset, with their total when asked. */
  private async selectMessagePage(
    listing: MessageListing,
    input: MailListMessagesInput,
  ): Promise<{
    readonly total?: number;
    readonly rows: readonly MessageRow[];
    readonly nextCursor?: string;
  }> {
    const { cursor, limit } = listing;
    const total = input.withTotal
      ? await this.countListing(listing)
      : undefined;
    if (total === 0) return { total, rows: [] };
    let query = filterMessages(
      this.selectMessageSummaryRows(),
      listing.filters(),
    );
    if (cursor) query = query.where(olderThan(cursor));
    if (input.offset !== undefined) query = query.offset(input.offset);
    const rows = await query
      .orderBy('mailMessages.sortAt', 'desc')
      .orderBy('mailMessages.id', 'desc')
      .limit(limit + 1)
      .execute<MessageRow>();
    const items = rows.slice(0, limit);
    const lastItem = items.at(-1);
    return {
      ...(total === undefined ? {} : { total }),
      rows: items,
      nextCursor:
        rows.length > limit && lastItem
          ? encodeMessageCursor(lastItem)
          : undefined,
    };
  }

  private async countListing(listing: MessageListing): Promise<number> {
    const row = await filterMessages(
      this.database.query().selectFrom('mailMessages'),
      listing.filters(),
    )
      .select(({ fn }) => [fn.countAll().as('count')])
      .executeTakeFirst<{ readonly count: number | string }>();
    return Number(row?.count ?? 0);
  }

  /** Summaries of the given rows in their order, each counting the messages of its conversation. */
  private async loadMessageSummaries(
    accountIds: readonly string[],
    rows: readonly MessageRow[],
  ): Promise<MailMessageSummary[]> {
    const loaded = await loadMailMessageSummaries(this.database.query(), rows);
    const conversationCounts = await countMessageConversations(
      this.database.query(),
      accountIds,
      rows,
    );
    return loaded.map((message) => ({
      ...message,
      ...(message.conversationId
        ? {
            subjectCount:
              conversationCounts.get(
                conversationGroupKey(message.accountId, message.conversationId),
              ) ?? 1,
          }
        : {}),
    }));
  }

  private selectMessageSummaryRows(): SelectQuery<Row, Row> {
    return this.database
      .query()
      .selectFrom('mailMessages')
      .select([
        'mailMessages.id',
        'mailMessages.scheduledSubmissionId',
        'mailMessages.accountId',
        'mailMessages.providerMessageId',
        'mailMessages.providerDraftId',
        'mailMessages.providerDraftMessageId',
        'mailMessages.internetMessageId',
        'mailMessages.providerConversationId',
        'mailMessages.sender',
        'mailMessages.recipients',
        'mailMessages.subject',
        'mailMessages.preview',
        'mailMessages.receivedAt',
        'mailMessages.sentAt',
        'mailMessages.sortAt',
        'mailMessages.read',
        'mailMessages.starred',
        'mailMessages.draft',
        'mailMessages.attachments',
        'mailMessages.note',
        'mailMessages.todo',
      ]);
  }

  public async getMessage(
    userId: string,
    accountId: string,
    messageId: string,
  ): Promise<MailMessage | undefined> {
    const account = await this.accounts.getAccount(accountId);
    if (!account || account.userId !== userId) return undefined;
    return this.getMessageForAccount(accountId, messageId);
  }

  public async getMessageForAccount(
    accountId: string,
    messageId: string,
  ): Promise<MailMessage | undefined> {
    const row = await this.database
      .query()
      .selectFrom<MessageRow>('mailMessages')
      .selectAll()
      .where('id', '=', messageId)
      .where('accountId', '=', accountId)
      .executeTakeFirst<MessageRow>();
    return row
      ? (await loadMailMessages(this.database.query(), [row]))[0]
      : undefined;
  }

  public async listConversationMessages(
    userId: string,
    accountId: string,
    conversationId: string,
    input: MailListConversationMessagesInput = {},
  ): Promise<MailPage<MailMessage>> {
    const account = await this.accounts.getAccount(accountId);
    if (!account || account.userId !== userId) return { items: [] };
    const limit = Math.min(Math.max(input.limit ?? 50, 1), 200);
    const cursor = parseMessageCursor(input.cursor);
    let query = this.database
      .query()
      .selectFrom<MessageRow>('mailMessages')
      .selectAll()
      .where('accountId', '=', accountId)
      .where('providerConversationId', '=', conversationId)
      .where('draft', '=', false);
    if (cursor) {
      query = query.where((builder) =>
        builder.eb.or([
          builder.eb('sortAt', '<', cursor.sortAt),
          builder.eb.and([
            builder.eb('sortAt', '=', cursor.sortAt),
            builder.eb('id', '<', cursor.id),
          ]),
        ]),
      );
    }
    const rows = await query
      .orderBy('sortAt', 'desc')
      .orderBy('id', 'desc')
      .limit(limit + 1)
      .execute<MessageRow>();
    const hasMore = rows.length > limit;
    const items = rows.slice(0, limit);
    const lastItem = items.at(-1);
    return {
      items: await loadMailMessages(
        this.database.query(),
        [...items].reverse(),
      ),
      nextCursor:
        hasMore && lastItem ? encodeMessageCursor(lastItem) : undefined,
    };
  }

  public async updateMessageState(
    accountId: string,
    messageId: string,
    state: {
      readonly read?: boolean;
      readonly starred?: boolean;
      readonly note?: string | null;
      readonly todo?: boolean;
    },
  ): Promise<MailMessage | undefined> {
    const values: Partial<MessageRow> = {
      ...(state.read === undefined ? {} : { read: state.read }),
      ...(state.starred === undefined ? {} : { starred: state.starred }),
      ...(state.note === undefined ? {} : { note: state.note }),
      ...(state.todo === undefined ? {} : { todo: state.todo }),
      updatedAt: new Date().toISOString(),
    };
    await this.database.transaction(async ({ query }) => {
      await lockWritableAccount(query, accountId);
      await query
        .updateTable<MessageRow>('mailMessages')
        .set(values)
        .where('id', '=', messageId)
        .where('accountId', '=', accountId)
        .execute();
    });
    const row = await this.database
      .query()
      .selectFrom<MessageRow>('mailMessages')
      .selectAll()
      .where('id', '=', messageId)
      .where('accountId', '=', accountId)
      .executeTakeFirst<MessageRow>();
    return row
      ? (await loadMailMessages(this.database.query(), [row]))[0]
      : undefined;
  }

  public async updateMessageLabels(
    accountId: string,
    messageId: string,
    addLabelIds: readonly string[],
    removeLabelIds: readonly string[],
  ): Promise<MailMessage | undefined> {
    await this.database.transaction(async (connection): Promise<void> => {
      await lockWritableAccount(connection.query, accountId);
      const row = await connection.query
        .selectFrom<MessageRow>('mailMessages')
        .select('id')
        .where('id', '=', messageId)
        .where('accountId', '=', accountId)
        .executeTakeFirst<Pick<MessageRow, 'id'>>();
      if (!row) return;
      await connection.query
        .updateTable<MessageRow>('mailMessages')
        .set({ updatedAt: new Date().toISOString() })
        .where('id', '=', messageId)
        .execute();
      if (removeLabelIds.length > 0) {
        await connection.query
          .deleteFrom<MessageLabelRow>('mailMessageLabels')
          .where('messageId', '=', messageId)
          .where('labelId', 'in', removeLabelIds)
          .execute();
      }
      for (const labelId of addLabelIds) {
        const exists = await connection.query
          .selectFrom<MessageLabelRow>('mailMessageLabels')
          .select('messageId')
          .where('messageId', '=', messageId)
          .where('labelId', '=', labelId)
          .executeTakeFirst();
        if (!exists) {
          await connection.query
            .insertInto<MessageLabelRow>('mailMessageLabels')
            .values({
              messageId,
              labelId,
            })
            .execute();
        }
      }
    });
    const row = await this.database
      .query()
      .selectFrom<MessageRow>('mailMessages')
      .selectAll()
      .where('id', '=', messageId)
      .where('accountId', '=', accountId)
      .executeTakeFirst<MessageRow>();
    return row
      ? (await loadMailMessages(this.database.query(), [row]))[0]
      : undefined;
  }

  public async countUnreadMessages(userId: string): Promise<number> {
    const row = await this.database
      .query()
      .selectFrom<MessageRow>('mailMessages')
      .select((builder) => [builder.fn.countAll<number>().as('count')])
      .where((builder) =>
        builder(
          'accountId',
          'in',
          builder
            .selectFrom('mailAccounts')
            .select('id')
            .where('userId', '=', userId)
            .where('status', 'not in', ['suspended', 'removing']),
        ),
      )
      .where('read', '=', false)
      .executeTakeFirst<{ readonly count: number | string }>();
    return Number(row?.count ?? 0);
  }

  public async moveMessage(
    accountId: string,
    messageId: string,
    providerMessageId: string,
    providerFolderId: string,
  ): Promise<MailMessage | undefined> {
    await this.database.transaction(async (connection): Promise<void> => {
      await lockWritableAccount(connection.query, accountId);
      const existing = await connection.query
        .selectFrom<MessageRow>('mailMessages')
        .select(['providerMessageId', 'draft'])
        .where('accountId', '=', accountId)
        .where('id', '=', messageId)
        .executeTakeFirst<MessageRow>();
      if (!existing) return;
      await assertDraftEditable(connection.query, accountId, messageId);
      const updated = await connection.query
        .updateTable<MessageRow>('mailMessages')
        .set({
          ...(existing.draft &&
          existing.providerMessageId.startsWith('local-draft:')
            ? { providerDraftMessageId: providerMessageId }
            : { providerMessageId }),
          updatedAt: new Date().toISOString(),
        })
        .where('id', '=', messageId)
        .where('accountId', '=', accountId)
        .execute();
      if (updated.updatedCount !== 1) return;
      await connection.query
        .deleteFrom<MessageFolderRow>('mailMessageFolders')
        .where('accountId', '=', accountId)
        .where('messageId', '=', messageId)
        .execute();
      await connection.query
        .insertInto<MessageFolderRow>('mailMessageFolders')
        .values({
          accountId,
          messageId,
          providerFolderId,
        })
        .execute();
    });
    const row = await this.database
      .query()
      .selectFrom<MessageRow>('mailMessages')
      .selectAll()
      .where('id', '=', messageId)
      .where('accountId', '=', accountId)
      .executeTakeFirst<MessageRow>();
    return row
      ? (await loadMailMessages(this.database.query(), [row]))[0]
      : undefined;
  }

  public async deleteMessage(
    accountId: string,
    messageId: string,
    expectedUpdatedAt?: string,
    acceptedSubmissionId?: string,
  ): Promise<boolean> {
    return this.database.transaction(async (connection): Promise<boolean> => {
      await lockWritableAccount(connection.query, accountId);
      await assertDraftDeletable(
        connection.query,
        accountId,
        messageId,
        acceptedSubmissionId,
      );
      if (expectedUpdatedAt !== undefined) {
        await lockWritableAccount(connection.query, accountId);
        const current = await connection.query
          .selectFrom<MessageRow>('mailMessages')
          .selectAll()
          .where('accountId', '=', accountId)
          .where('id', '=', messageId)
          .executeTakeFirst<MessageRow>();
        if (!current?.draft || current.updatedAt !== expectedUpdatedAt)
          return false;
      }
      const draft = await connection.query
        .selectFrom<MessageRow>('mailMessages')
        .select('id')
        .where('accountId', '=', accountId)
        .where('id', '=', messageId)
        .where('draft', '=', true)
        .executeTakeFirst();
      if (draft) {
        await closeDrafts(connection.query, accountId, messageId);
        return true;
      }
      await connection.query
        .deleteFrom<MessageFolderRow>('mailMessageFolders')
        .where('accountId', '=', accountId)
        .where('messageId', '=', messageId)
        .execute();
      await connection.query
        .deleteFrom<MessageLabelRow>('mailMessageLabels')
        .where('messageId', '=', messageId)
        .execute();
      await deleteMessageParticipants(connection.query, [messageId], accountId);
      const deleted = await connection.query
        .deleteFrom<MessageRow>('mailMessages')
        .where('accountId', '=', accountId)
        .where('id', '=', messageId)
        .execute();
      return deleted.deletedCount === 1;
    });
  }
}
