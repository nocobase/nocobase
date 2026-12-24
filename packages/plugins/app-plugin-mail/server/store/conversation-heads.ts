import { type DatabaseManager, type QueryAdapter } from '@nocobase/db';
import { encodeMessageCursor, type MessageCursor } from './message-cursor.js';
import {
  filterMessages,
  notOlderThan,
  olderThan,
  type MessageFilter,
  type MessageListing,
} from './message-listing.js';
import { type MessageRow } from './rows.js';
import { chunks } from './serialization.js';

/** The most messages one query of a scan reads. */
const MAX_SCAN_BATCH = 2000;

type HeadRow = Pick<
  MessageRow,
  'id' | 'accountId' | 'providerConversationId' | 'sortAt' | 'draft'
>;

/**
 * One page of the messages that head a row of the mail list, newest first: the newest matching message of each
 * conversation, and every matching draft or message without a conversation, as `mailMessageListRowKey` groups them.
 * Each account's messages are read in order only until the page is full, so a page costs the same in a large mailbox.
 */
export async function selectConversationHeads(
  database: DatabaseManager,
  listing: MessageListing,
  offset = 0,
): Promise<{
  readonly heads: readonly HeadRow[];
  readonly nextCursor?: string;
}> {
  const end = offset + listing.limit;
  const connection = database.connection();
  const compareIds =
    connection.dialect === 'mssql'
      ? (left: string, right: string) =>
          compare(mssqlUuidOrder(left), mssqlUuidOrder(right))
      : compare;
  const isNewer = (left: HeadRow, right: HeadRow): boolean =>
    (Date.parse(left.sortAt) - Date.parse(right.sortAt) ||
      compareIds(left.id, right.id)) > 0;
  const scans = listing.accountIds.map((accountId) =>
    scanAccountHeads(connection.query, listing, accountId, end + 1),
  );
  const next = await Promise.all(scans.map((scan) => scan.next()));
  const heads: HeadRow[] = [];
  while (heads.length <= end) {
    let newest = -1;
    for (const [index, { value }] of next.entries())
      if (value && (newest < 0 || isNewer(value, next[newest].value!)))
        newest = index;
    if (newest < 0) break;
    heads.push(next[newest].value!);
    if (heads.length <= end) next[newest] = await scans[newest].next();
  }
  const page = heads.slice(offset, end);
  const last = page.at(-1);
  return {
    heads: page,
    nextCursor:
      heads.length > end && last ? encodeMessageCursor(last) : undefined,
  };
}

/** The rows of the whole list: matching conversations, and drafts and messages without a conversation. */
export async function countConversationRows(
  query: QueryAdapter,
  listing: MessageListing,
): Promise<number> {
  const matching = filterMessages(
    query.selectFrom('mailMessages'),
    listing.filters(),
  );
  const [conversations, single] = await Promise.all([
    matching
      .where(inConversation)
      .select(({ fn }) => [
        fn.count('mailMessages.providerConversationId').distinct().as('count'),
      ])
      // Conversation IDs are the Provider's and unique within an account only.
      .groupBy('mailMessages.accountId')
      .execute<{ readonly count: number | string }>(),
    matching
      .where((builder) =>
        builder.or([
          builder('mailMessages.draft', '=', true),
          builder('mailMessages.providerConversationId', 'is', null),
          builder('mailMessages.providerConversationId', '=', ''),
        ]),
      )
      .select(({ fn }) => [fn.countAll().as('count')])
      .execute<{ readonly count: number | string }>(),
  ]);
  return [...conversations, ...single].reduce(
    (total, row) => total + Number(row.count),
    0,
  );
}

const inConversation: MessageFilter = (builder) =>
  builder.and([
    builder('mailMessages.draft', '=', false),
    builder('mailMessages.providerConversationId', 'is not', null),
    builder('mailMessages.providerConversationId', '!=', ''),
  ]);

async function* scanAccountHeads(
  query: QueryAdapter,
  listing: MessageListing,
  accountId: string,
  wanted: number,
): AsyncGenerator<HeadRow, undefined> {
  const filters = listing.filters([accountId]);
  const seen = new Set<string>();
  let position = listing.cursor;
  // Several messages usually share a conversation; reading more at once than wanted saves most pages a second query.
  let size = Math.min(wanted * 4, MAX_SCAN_BATCH);
  while (true) {
    let select = filterMessages(
      query
        .selectFrom('mailMessages')
        .select([
          'mailMessages.id',
          'mailMessages.accountId',
          'mailMessages.providerConversationId',
          'mailMessages.sortAt',
          'mailMessages.draft',
        ]),
      filters,
    );
    if (position) select = select.where(olderThan(position));
    const rows = await select
      .orderBy('mailMessages.sortAt', 'desc')
      .orderBy('mailMessages.id', 'desc')
      .limit(size)
      .execute<HeadRow>();
    if (listing.cursor) {
      const met = new Set(
        rows
          .flatMap((row) => conversationOf(row) ?? [])
          .filter((id) => !seen.has(id)),
      );
      for (const id of await listedConversations(
        query,
        filters,
        [...met],
        listing.cursor,
      ))
        seen.add(id);
    }
    for (const row of rows) {
      const conversation = conversationOf(row);
      if (conversation) {
        if (seen.has(conversation)) continue;
        seen.add(conversation);
      }
      yield row;
    }
    const last = rows.at(-1);
    if (!last || rows.length < size) return undefined;
    position = { sortAt: last.sortAt, id: last.id };
    size = Math.min(size * 2, MAX_SCAN_BATCH);
  }
}

/** Those of the account's conversations whose row stands on an earlier page than the one after the cursor. */
async function listedConversations(
  query: QueryAdapter,
  filters: readonly MessageFilter[],
  conversationIds: readonly string[],
  cursor: MessageCursor,
): Promise<readonly string[]> {
  const listed: string[] = [];
  for (const ids of chunks(conversationIds, 200))
    listed.push(
      ...(await filterMessages(query.selectFrom('mailMessages'), filters)
        .distinct()
        .where('mailMessages.draft', '=', false)
        .where('mailMessages.providerConversationId', 'in', ids)
        .where(notOlderThan(cursor))
        .pluck<string>('mailMessages.providerConversationId')),
    );
  return listed;
}

function conversationOf(row: HeadRow): string | undefined {
  return row.draft ? undefined : row.providerConversationId || undefined;
}

function compare(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

/** A string that sorts as SQL Server sorts the `uniqueidentifier`: by its last group first, and bytes reversed in the first three. */
function mssqlUuidOrder(id: string): string {
  const groups = id.toLowerCase().split('-');
  const reversed = (group: string) =>
    (group.match(/../g) ?? []).reverse().join('');
  return [
    groups[4],
    groups[3],
    reversed(groups[2]),
    reversed(groups[1]),
    reversed(groups[0]),
  ].join('-');
}
