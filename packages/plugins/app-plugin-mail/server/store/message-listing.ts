import {
  type Expression,
  type ExpressionBuilder,
  type QueryAdapter,
  type Row,
  type SelectQuery,
  type SqlBool,
} from '@nocobase/db';
import {
  MAIL_LOCAL_DRAFT_FOLDER_ID,
  MAIL_VIRTUAL_FOLDER_IDS,
  type MailAccount,
  type MailFolder,
  type MailListMessagesInput,
} from '../../shared/mail.js';
import { parseMailParticipant } from '../../shared/participant.js';
import { mailInvalidArgument } from '../services/errors.js';
import { parseMessageCursor, type MessageCursor } from './message-cursor.js';

const SYNTHETIC_FOLDER_TYPES: Readonly<Record<string, MailFolder['type']>> = {
  [MAIL_VIRTUAL_FOLDER_IDS.inbox]: 'inbox',
  [MAIL_VIRTUAL_FOLDER_IDS.sent]: 'sent',
  [MAIL_VIRTUAL_FOLDER_IDS.drafts]: 'drafts',
  [MAIL_VIRTUAL_FOLDER_IDS.trash]: 'trash',
  [MAIL_VIRTUAL_FOLDER_IDS.junk]: 'junk',
  [MAIL_VIRTUAL_FOLDER_IDS.archive]: 'archive',
};

/**
 * Team mail across more accounts than this names neither accounts nor folders in its conditions, which some databases
 * limit in number, and matches folders by subquery instead.
 */
const MAX_NAMED_ACCOUNTS = 200;

/** A condition on the row of the query it is added to. */
export type MessageFilter = (builder: ExpressionBuilder) => Expression<SqlBool>;

export interface MessageListing {
  /** The accounts that can have a matching message. */
  readonly accountIds: readonly string[];
  readonly cursor?: MessageCursor;
  readonly limit: number;
  /** The conditions on `mailMessages` a listed message meets, for all the accounts or only the given ones. */
  filters(accountIds?: readonly string[]): readonly MessageFilter[];
}

export function filterMessages(
  query: SelectQuery<Row, Row>,
  filters: readonly MessageFilter[],
): SelectQuery<Row, Row> {
  return filters.reduce((current, filter) => current.where(filter), query);
}

/** Messages listed after the cursor, newest first. The first condition repeats the second as an index range. */
export function olderThan(cursor: MessageCursor): MessageFilter {
  return (builder) =>
    builder.and([
      builder('mailMessages.sortAt', '<=', cursor.sortAt),
      builder.or([
        builder('mailMessages.sortAt', '<', cursor.sortAt),
        builder('mailMessages.id', '<', cursor.id),
      ]),
    ]);
}

/** The cursor's own message and those listed before it. */
export function notOlderThan(cursor: MessageCursor): MessageFilter {
  return (builder) =>
    builder.and([
      builder('mailMessages.sortAt', '>=', cursor.sortAt),
      builder.or([
        builder('mailMessages.sortAt', '>', cursor.sortAt),
        builder('mailMessages.id', '>=', cursor.id),
      ]),
    ]);
}

function oneOf(column: string, values: readonly string[]): MessageFilter {
  return (builder) =>
    values.length === 1
      ? builder(column, '=', values[0])
      : builder(column, 'in', values);
}

/**
 * Checks the paging input and turns the filters into conditions on `mailMessages`; undefined lists nothing. Drafts are
 * listed in the drafts folders only, and nowhere with `excludeDrafts`.
 */
export async function prepareMessageListing(
  query: QueryAdapter,
  requested: readonly MailAccount[],
  input: MailListMessagesInput,
  excludeDrafts = false,
): Promise<MessageListing | undefined> {
  if (
    input.offset !== undefined &&
    (!Number.isSafeInteger(input.offset) || input.offset < 0)
  )
    throw mailInvalidArgument(
      'Mail message offset must be a nonnegative integer.',
    );
  if (input.offset !== undefined && input.cursor !== undefined)
    throw mailInvalidArgument(
      'Mail message offset and cursor cannot be combined.',
    );
  const participant =
    input.participant === undefined
      ? undefined
      : parseMailParticipant(input.participant);
  if (input.participant !== undefined && participant === undefined)
    throw mailInvalidArgument(
      'Mail participant must be a full email address or @domain.',
      'participant',
    );
  if (requested.length === 0) return undefined;
  const limit = Math.min(Math.max(input.limit ?? 50, 1), 200);
  const cursor = parseMessageCursor(input.cursor);
  let accountIds = requested.map((account) => account.id);
  // Without requested accounts Team mail lists every account there is, so no condition has to name them.
  const everyAccount =
    excludeDrafts &&
    !input.accountIds &&
    accountIds.length > MAX_NAMED_ACCOUNTS;

  const folderIds = input.folderIds ?? [];
  const requestedFolderId = folderIds.length === 1 ? folderIds[0] : undefined;
  const localDraftsOnly = requestedFolderId === MAIL_LOCAL_DRAFT_FOLDER_ID;
  const syntheticType = requestedFolderId
    ? SYNTHETIC_FOLDER_TYPES[requestedFolderId]
    : undefined;
  // The folders a type is looked up for: those of the virtual folder, or the drafts folders among the requested ones,
  // which also show the local drafts of their accounts.
  const typed: TypedFolders | undefined =
    localDraftsOnly || folderIds.length === 0
      ? undefined
      : everyAccount
        ? correlatedFolders(
            syntheticType ?? 'drafts',
            syntheticType ? undefined : folderIds,
          )
        : await namedFolders(
            query,
            accountIds,
            syntheticType ?? 'drafts',
            syntheticType ? undefined : folderIds,
          );
  if (syntheticType && syntheticType !== 'drafts' && typed?.accountIds) {
    accountIds = accountIds.filter((id) => typed.accountIds!.has(id));
    if (accountIds.length === 0) return undefined;
  }
  const inDraftFolders =
    localDraftsOnly ||
    syntheticType === 'drafts' ||
    (!syntheticType &&
      (folderIds.includes(MAIL_LOCAL_DRAFT_FOLDER_ID) ||
        typed?.among(accountIds) !== undefined));
  const withoutDrafts = excludeDrafts || !inDraftFolders;

  const filters: MessageFilter[] = [];
  if (withoutDrafts)
    filters.push((builder) => builder('mailMessages.draft', '=', false));
  if (localDraftsOnly)
    filters.push((builder) => builder('mailMessages.draft', '=', true));
  if (
    !withoutDrafts &&
    (await hasLocalDraftCopies(query, oneOf('accountId', accountIds)))
  )
    filters.push(isNotSyncedDraftCopy);
  if (input.labelIds?.length)
    filters.push((builder) =>
      builder.exists(
        builder
          .selectFrom('mailMessageLabels')
          .select('messageId')
          .whereRef('mailMessageLabels.messageId', '=', 'mailMessages.id')
          .where('mailMessageLabels.labelId', 'in', input.labelIds!),
      ),
    );
  if (input.conversationId)
    filters.push((builder) =>
      builder('mailMessages.providerConversationId', '=', input.conversationId),
    );
  if (input.unread !== undefined)
    filters.push((builder) => builder('mailMessages.read', '=', !input.unread));
  if (input.starred !== undefined)
    filters.push((builder) =>
      builder('mailMessages.starred', '=', input.starred),
    );
  if (input.query)
    filters.push((builder) =>
      builder.or(
        ['subject', 'preview', 'senderSearch', 'recipientsSearch'].map(
          (field) =>
            builder(`mailMessages.${field}`, 'like', `%${input.query}%`),
        ),
      ),
    );
  if (participant)
    filters.push((builder) =>
      builder.exists(
        builder
          .selectFrom('mailMessageParticipants')
          .select('messageId')
          .whereRef('mailMessageParticipants.messageId', '=', 'mailMessages.id')
          .whereRef(
            'mailMessageParticipants.accountId',
            '=',
            'mailMessages.accountId',
          )
          .where(
            `mailMessageParticipants.${participant.field}`,
            '=',
            participant.value,
          ),
      ),
    );

  /** The folder rows that list a message in the requested folders. */
  const inFolder = (accounts: readonly string[]): MessageFilter => {
    const folders = typed?.among(accounts);
    const isLocal = oneOf('mailMessageFolders.providerFolderId', [
      MAIL_LOCAL_DRAFT_FOLDER_ID,
    ]);
    const isRequested = oneOf('mailMessageFolders.providerFolderId', folderIds);
    return (builder) => {
      if (syntheticType)
        return builder.or([
          ...(syntheticType === 'drafts' ? [isLocal(builder)] : []),
          ...(folders ? [folders.matches(builder)] : []),
        ]);
      return builder.and([
        builder.or([
          isRequested(builder),
          ...(folders
            ? [builder.and([isLocal(builder), folders.inSameAccount(builder)])]
            : []),
        ]),
        ...(withoutDrafts
          ? []
          : [
              builder.or([
                builder('mailMessages.draft', '=', false),
                isLocal(builder),
                ...(folders ? [folders.matches(builder)] : []),
              ]),
            ]),
      ]);
    };
  };

  return {
    accountIds,
    cursor,
    limit,
    filters: (accounts = accountIds) => [
      ...(everyAccount ? [] : [oneOf('mailMessages.accountId', accounts)]),
      ...(folderIds.length > 0 && !localDraftsOnly
        ? [
            ((builder) =>
              builder.exists(
                builder
                  .selectFrom('mailMessageFolders')
                  .select('messageId')
                  .whereRef(
                    'mailMessageFolders.messageId',
                    '=',
                    'mailMessages.id',
                  )
                  .whereRef(
                    'mailMessageFolders.accountId',
                    '=',
                    'mailMessages.accountId',
                  )
                  .where(inFolder(accounts)),
              )) satisfies MessageFilter,
          ]
        : []),
      ...filters,
    ],
  };
}

/** Conditions on a `mailMessageFolders` row about the folders of one type. */
interface FolderConditions {
  /** The row's folder is one of them. */
  readonly matches: MessageFilter;
  /** The row's account has one of them. */
  readonly inSameAccount: MessageFilter;
}

interface TypedFolders {
  /** The accounts with such a folder; undefined when they were not looked up. */
  readonly accountIds?: ReadonlySet<string>;
  /** The conditions for these accounts; undefined when none has such a folder. */
  among(accountIds: readonly string[]): FolderConditions | undefined;
}

/** Looks the folders up, so that the conditions name them and the database can estimate how many messages match. */
async function namedFolders(
  query: QueryAdapter,
  accountIds: readonly string[],
  type: MailFolder['type'],
  folderIds: readonly string[] | undefined,
): Promise<TypedFolders> {
  let folders = query
    .selectFrom('mailFolders')
    .select(['accountId', 'providerFolderId'])
    .where(oneOf('accountId', accountIds))
    .where('type', '=', type);
  if (folderIds) folders = folders.where(oneOf('providerFolderId', folderIds));
  const byAccount = new Map<string, string[]>();
  for (const row of await folders
    .orderBy('providerFolderId')
    .execute<{ accountId: string; providerFolderId: string }>()) {
    const ids = byAccount.get(row.accountId);
    if (ids) ids.push(row.providerFolderId);
    else byAccount.set(row.accountId, [row.providerFolderId]);
  }
  return {
    accountIds: new Set(byAccount.keys()),
    among: (accounts) => {
      const owners = accounts.filter((id) => byAccount.has(id));
      if (owners.length === 0) return undefined;
      // Accounts of one Provider usually share folder IDs, such as INBOX.
      const accountsByFolders = new Map<string, string[]>();
      for (const accountId of owners) {
        const key = JSON.stringify(byAccount.get(accountId));
        const sharing = accountsByFolders.get(key);
        if (sharing) sharing.push(accountId);
        else accountsByFolders.set(key, [accountId]);
      }
      return {
        matches: (builder) =>
          builder.or(
            [...accountsByFolders].map(([key, sharing]) =>
              builder.and([
                oneOf('mailMessageFolders.accountId', sharing)(builder),
                oneOf(
                  'mailMessageFolders.providerFolderId',
                  JSON.parse(key) as string[],
                )(builder),
              ]),
            ),
          ),
        inSameAccount: oneOf('mailMessageFolders.accountId', owners),
      };
    },
  };
}

function correlatedFolders(
  type: MailFolder['type'],
  folderIds: readonly string[] | undefined,
): TypedFolders {
  const folders =
    (sameFolder: boolean): MessageFilter =>
    (builder) => {
      let query = builder
        .selectFrom('mailFolders')
        .select('id')
        .whereRef('mailFolders.accountId', '=', 'mailMessageFolders.accountId')
        .where('mailFolders.type', '=', type);
      if (sameFolder)
        query = query.whereRef(
          'mailFolders.providerFolderId',
          '=',
          'mailMessageFolders.providerFolderId',
        );
      if (folderIds)
        query = query.where(oneOf('mailFolders.providerFolderId', folderIds));
      return builder.exists(query);
    };
  const conditions = { matches: folders(true), inSameAccount: folders(false) };
  return { among: () => conditions };
}

/** Whether a local draft of the accounts stands for a Provider's copy, which a list then leaves out. */
async function hasLocalDraftCopies(
  query: QueryAdapter,
  inAccounts: MessageFilter,
): Promise<boolean> {
  const row = await query
    .selectFrom('mailMessages')
    .select('id')
    .where(inAccounts)
    .where('draft', '=', true)
    .where('providerDraftMessageId', 'is not', null)
    .where('providerMessageId', 'like', 'local-draft:%')
    .limit(1)
    .executeTakeFirst();
  return row !== undefined;
}

/** Keeps the editable local draft visible without also listing its synced copy. */
const isNotSyncedDraftCopy: MessageFilter = (builder) =>
  builder.not(
    builder.exists(
      builder
        .selectFrom('mailMessages as localDraft')
        .select('localDraft.id')
        .whereRef('localDraft.accountId', '=', 'mailMessages.accountId')
        .whereRef(
          'localDraft.providerDraftMessageId',
          '=',
          'mailMessages.providerMessageId',
        )
        .where('localDraft.providerMessageId', 'like', 'local-draft:%')
        .where('localDraft.draft', '=', true)
        .where('mailMessages.draft', '=', true),
    ),
  );
