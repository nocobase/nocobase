import { acceptDraftWrite } from './draft-states.js';
import { assertDraftEditable } from './scheduled-drafts.js';
import { type QueryAdapter, type Row, type SelectQuery } from '@nocobase/db';
import { randomUUID } from 'node:crypto';
import { MAIL_LOCAL_DRAFT_FOLDER_ID } from '../../shared/mail.js';
import { type NormalizedMailMessage } from '../contracts/provider.js';
import { toMessageRow } from './mappers.js';
import {
  type FolderRow,
  type ImapLocationRow,
  type MessageFolderRow,
  type MessageLabelRow,
  type MessageRow,
} from './rows.js';
import type {
  ImapCopyEvidence,
  ImapLocationChange,
  ImapStoredLocation,
  ImapLocationTuple,
  ImapIdSource,
} from '../adapters/imap-smtp/types.js';
import { chunks } from './serialization.js';
import {
  deleteMessageParticipants,
  replaceMessageParticipants,
} from './message-participants.js';

export function syncedMessages(
  query: QueryAdapter,
  accountId: string,
): SelectQuery<MessageRow, Row> {
  return query
    .selectFrom<MessageRow>('mailMessages')
    .where('accountId', '=', accountId)
    .where('draft', '=', false)
    .where('imapIdSource', 'is not', null);
}

export async function imapFolderTypes(
  query: QueryAdapter,
  accountId: string,
): Promise<ReadonlyMap<string, FolderRow['type']>> {
  const rows = await query
    .selectFrom<FolderRow>('mailFolders')
    .select(['providerFolderId', 'type'])
    .where('accountId', '=', accountId)
    .execute<Pick<FolderRow, 'providerFolderId' | 'type'>>();
  return new Map(rows.map((row) => [row.providerFolderId, row.type]));
}

export function submittedMessages(
  query: QueryAdapter,
  accountId: string,
  ids: string[],
): Promise<Pick<MessageRow, 'id' | 'providerMessageId'>[]> {
  return query
    .selectFrom<MessageRow>('mailMessages')
    .select(['id', 'providerMessageId'])
    .where('accountId', '=', accountId)
    .where('providerMessageId', 'in', ids)
    .whereRef('providerMessageId', '=', 'internetMessageId')
    .where('draft', '=', false)
    .where('imapIdSource', 'is', null)
    .where('scheduledSubmissionId', 'is', null)
    .where((builder) =>
      builder.not(
        builder.exists(
          builder
            .selectFrom(IMAP_LOCATIONS)
            .select('id')
            .whereRef(`${IMAP_LOCATIONS}.messageId`, '=', 'mailMessages.id'),
        ),
      ),
    )
    .execute<Pick<MessageRow, 'id' | 'providerMessageId'>>();
}

export async function upsertMessages(
  query: QueryAdapter,
  accountId: string,
  messages: readonly NormalizedMailMessage[],
  preserveUpdatedAfter?: string,
  replaceFolders = true,
): Promise<void> {
  const uniqueMessages = [
    ...new Map(
      messages.map((message) => [message.providerMessageId, message]),
    ).values(),
  ];
  if (uniqueMessages.length > 200) {
    for (const batch of chunks(uniqueMessages, 200))
      await upsertMessages(
        query,
        accountId,
        batch,
        preserveUpdatedAfter,
        replaceFolders,
      );
    return;
  }
  if (uniqueMessages.length === 0) return;
  const now = new Date().toISOString();
  const existingRows = await query
    .selectFrom<MessageRow>('mailMessages')
    .select([
      'id',
      'providerMessageId',
      'createdAt',
      'updatedAt',
      'contentStatus',
      'note',
      'todo',
    ])
    .where('accountId', '=', accountId)
    .where(
      'providerMessageId',
      'in',
      uniqueMessages.map((message) => message.providerMessageId),
    )
    .execute<
      Pick<
        MessageRow,
        | 'id'
        | 'providerMessageId'
        | 'createdAt'
        | 'updatedAt'
        | 'contentStatus'
        | 'note'
        | 'todo'
      >
    >();
  const existingByProviderId = new Map(
    existingRows.map((row) => [row.providerMessageId, row]),
  );
  // IMAP can deliver the sent copy before SMTP acceptance is persisted.
  // IMAP's own writes still need to refresh content and flags.
  const submittedIds = replaceFolders
    ? uniqueMessages
        .filter(
          (message) =>
            !message.draft &&
            message.providerMessageId === message.internetMessageId,
        )
        .map((message) => message.providerMessageId)
    : [];
  const synced = new Set(
    submittedIds.length
      ? (
          await syncedMessages(query, accountId)
            .select('internetMessageId')
            .where('internetMessageId', 'in', submittedIds)
            .execute<{ internetMessageId: string }>()
        ).map((row) => row.internetMessageId)
      : [],
  );
  const rows: MessageRow[] = [];
  const draftIds = uniqueMessages
    .filter((message) => message.draft)
    .map((message) => message.providerMessageId);
  const acceptedDrafts = draftIds.length
    ? await query
        .selectFrom('mailSubmissions')
        .select('providerMessageId')
        .where('accountId', '=', accountId)
        .where('status', '=', 'accepted')
        .where('providerMessageId', 'in', draftIds)
        .execute<{ providerMessageId: string }>()
    : [];
  const acceptedIds = new Set(
    acceptedDrafts.map((row) => row.providerMessageId),
  );
  for (const message of uniqueMessages) {
    if (synced.has(message.providerMessageId)) continue;
    // Graph can still return its pre-send draft briefly after accepting delivery.
    if (message.draft && acceptedIds.has(message.providerMessageId)) continue;
    if (
      message.draft &&
      !(await acceptDraftWrite(
        query,
        accountId,
        message.providerMessageId,
        message.draftRevision,
      ))
    )
      continue;
    const existing = existingByProviderId.get(message.providerMessageId);
    if (
      existing &&
      ((preserveUpdatedAfter && existing.updatedAt >= preserveUpdatedAfter) ||
        (existing.contentStatus === 'complete' &&
          message.contentStatus &&
          message.contentStatus !== 'complete'))
    )
      continue;
    const row = toMessageRow(
      accountId,
      message,
      existing?.id ?? randomUUID(),
      existing?.createdAt ?? now,
      now,
      existing,
    );
    rows.push(row);
    if (existing) {
      await assertDraftEditable(query, accountId, existing.id);
      await query
        .updateTable<MessageRow>('mailMessages')
        .set(row)
        .where('id', '=', existing.id)
        .execute();
    }
  }
  const newRows = rows.filter(
    (row) => !existingByProviderId.has(row.providerMessageId),
  );
  for (const batch of chunks(newRows, 25)) {
    await query.insertInto<MessageRow>('mailMessages').values(batch).execute();
  }
  if (rows.length === 0) return;
  await replaceMessageParticipants(query, rows);
  // IMAP derives folders from every stored copy instead of the latest one.
  if (!replaceFolders) return;
  const messageIds = rows.map((row) => row.id);
  await query
    .deleteFrom<MessageFolderRow>('mailMessageFolders')
    .where('messageId', 'in', messageIds)
    .execute();
  const foldersByProviderMessageId = new Map(
    uniqueMessages.map((message) => [
      message.providerMessageId,
      message.providerFolderIds,
    ]),
  );
  const folderRows = rows.flatMap((row) =>
    [
      ...new Set(foldersByProviderMessageId.get(row.providerMessageId) ?? []),
    ].map((providerFolderId): MessageFolderRow => ({
      accountId,
      messageId: row.id,
      providerFolderId,
    })),
  );
  for (const batch of chunks(folderRows, 100)) {
    await query
      .insertInto<MessageFolderRow>('mailMessageFolders')
      .values(batch)
      .execute();
  }
}

export async function removeStaleMessageFolders(
  query: QueryAdapter,
  accountId: string,
  completeProviderFolderIds: readonly string[],
): Promise<void> {
  let deleteQuery = query
    .deleteFrom<MessageFolderRow>('mailMessageFolders')
    .where('accountId', '=', accountId)
    .where('providerFolderId', '!=', MAIL_LOCAL_DRAFT_FOLDER_ID)
    .where((builder) =>
      builder.not(
        builder.exists(
          builder
            .selectFrom('mailMessageImapLocations')
            .select('id')
            .whereRef(
              'mailMessageImapLocations.messageId',
              '=',
              'mailMessageFolders.messageId',
            )
            .where('mailMessageImapLocations.status', '=', 'pending')
            .where(
              'mailMessageImapLocations.invalidationReason',
              'like',
              'move-%',
            ),
        ),
      ),
    );
  if (completeProviderFolderIds.length > 0) {
    deleteQuery = deleteQuery.where(
      'providerFolderId',
      'not in',
      completeProviderFolderIds,
    );
  }
  await deleteQuery.execute();
}

export async function upsertFolders(
  query: QueryAdapter,
  accountId: string,
  folders: readonly import('../contracts/provider.js').NormalizedMailFolder[],
): Promise<void> {
  for (const folder of folders) {
    const existing = await query
      .selectFrom<FolderRow>('mailFolders')
      .select('id')
      .where('accountId', '=', accountId)
      .where('providerFolderId', '=', folder.providerFolderId)
      .executeTakeFirst<Pick<FolderRow, 'id'>>();
    const row: FolderRow = {
      id: existing?.id ?? randomUUID(),
      accountId,
      ...folder,
    };
    if (existing) {
      await query
        .updateTable<FolderRow>('mailFolders')
        .set(row)
        .where('id', '=', existing.id)
        .execute();
    } else {
      await query.insertInto<FolderRow>('mailFolders').values(row).execute();
    }
  }
}

export async function deleteMessages(
  query: QueryAdapter,
  accountId: string,
  providerMessageIds: readonly string[],
): Promise<void> {
  if (providerMessageIds.length === 0) return;
  for (const providerIds of chunks(providerMessageIds, 100)) {
    const messages = await query
      .selectFrom<MessageRow>('mailMessages')
      .select('id')
      .where('accountId', '=', accountId)
      .where('providerMessageId', 'in', providerIds)
      .execute<Pick<MessageRow, 'id'>>();
    if (messages.length > 0) {
      const messageIds = messages.map((message) => message.id);
      await deleteMessageParticipants(query, messageIds, accountId);
      for (const ids of chunks(messageIds, 100)) {
        await query
          .deleteFrom<MessageFolderRow>('mailMessageFolders')
          .where('messageId', 'in', ids)
          .execute();
        await query
          .deleteFrom<MessageLabelRow>('mailMessageLabels')
          .where('messageId', 'in', ids)
          .execute();
      }
      await query
        .deleteFrom<MessageRow>('mailMessages')
        .where('accountId', '=', accountId)
        .where('providerMessageId', 'in', providerIds)
        .execute();
    }
  }
}

export async function removeMessagesFromFolders(
  query: QueryAdapter,
  accountId: string,
  removals: readonly import('../contracts/provider.js').MailProviderFolderRemoval[],
): Promise<void> {
  for (const removal of removals) {
    const row = await query
      .selectFrom<MessageRow>('mailMessages')
      .select('id')
      .where('accountId', '=', accountId)
      .where('providerMessageId', '=', removal.providerMessageId)
      .executeTakeFirst<Pick<MessageRow, 'id'>>();
    if (!row) continue;
    await query
      .deleteFrom<MessageFolderRow>('mailMessageFolders')
      .where('messageId', '=', row.id)
      .where('providerFolderId', '=', removal.providerFolderId)
      .execute();
  }
}

const IMAP_LOCATIONS = 'mailMessageImapLocations';

export function validateImapLocation(
  tuple: ImapLocationTuple,
  source?: ImapIdSource,
): void {
  if (
    typeof tuple.folder !== 'string' ||
    !tuple.folder.length ||
    tuple.folder.length > 500 ||
    !Number.isSafeInteger(tuple.uid) ||
    tuple.uid < 1 ||
    tuple.uid > 4294967295 ||
    typeof tuple.uidValidity !== 'string' ||
    !/^[1-9]\d{0,9}$/.test(tuple.uidValidity) ||
    BigInt(tuple.uidValidity) > 4294967295n ||
    (source !== undefined &&
      !['objectid', 'x-gm-msgid', 'rfc-message-id', 'locator'].includes(source))
  ) {
    throw new Error('Invalid IMAP location evidence.');
  }
}

function unchanged(
  row: ImapLocationRow | undefined,
  observed: ImapStoredLocation | undefined,
): boolean {
  return row
    ? Boolean(
        observed &&
        row.id === observed.id &&
        row.messageId === observed.messageId &&
        row.providerFolderId === observed.folder &&
        row.uidValidity === observed.uidValidity &&
        Number(row.uid) === observed.uid &&
        new Date(row.updatedAt).toISOString() === observed.updatedAt &&
        row.status === observed.status,
      )
    : !observed;
}

function validImapIdentity(value: unknown, source?: ImapIdSource): boolean {
  if (typeof value !== 'string' || !value || value.length > 500) return false;
  if (source === 'objectid') return /^[A-Za-z0-9_-]{1,255}$/.test(value);
  if (source === 'x-gm-msgid')
    return (
      /^(0|[1-9]\d{0,19})$/.test(value) &&
      BigInt(value) <= 18446744073709551615n
    );
  return true;
}

export function validateImapStoredLocation(location: ImapStoredLocation): void {
  validateImapLocation(location, location.source);
  if (
    !['valid', 'pending', 'invalid'].includes(location.status) ||
    !location.id ||
    !location.messageId ||
    !validImapIdentity(location.providerMessageId, location.source) ||
    !Number.isFinite(Date.parse(location.updatedAt))
  )
    throw new Error('Invalid stored IMAP location.');
}

export function validateImapCopyEvidence(copy: ImapCopyEvidence): void {
  validateImapLocation(copy, copy.source);
  if (
    typeof copy.locationId !== 'string' ||
    !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(copy.locationId) ||
    !validImapIdentity(copy.providerMessageId, copy.source) ||
    !['objectid', 'x-gm-msgid', 'rfc-message-id', 'locator'].includes(
      copy.source,
    ) ||
    (copy.flagsOnly !== undefined && typeof copy.flagsOnly !== 'boolean') ||
    (copy.flagsOnly && !copy.observed) ||
    typeof copy.read !== 'boolean' ||
    typeof copy.starred !== 'boolean' ||
    (copy.receivedAt !== undefined &&
      (typeof copy.receivedAt !== 'string' ||
        !Number.isFinite(Date.parse(copy.receivedAt))))
  )
    throw new Error('Invalid IMAP copy evidence.');
}

/**
 * Write one sync step's IMAP copies: one business message per identity, a
 * location per copy, and aggregates derived from every verified copy.
 */
export async function upsertImapMessages(
  query: QueryAdapter,
  accountId: string,
  messages: readonly NormalizedMailMessage[],
  copies: readonly ImapCopyEvidence[],
  runId: string,
  moveCutoff: number,
  changes: readonly ImapLocationChange[],
  preserveUpdatedAfter?: string,
): Promise<void> {
  const protections = await query
    .selectFrom<ImapLocationRow>(IMAP_LOCATIONS)
    .selectAll()
    .where('accountId', '=', accountId)
    .where('status', '=', 'pending')
    .where('invalidationReason', 'like', 'move-%')
    .execute<ImapLocationRow>();
  // A stale source without COPYUID can be reconciled from a verified remote copy.
  // Never issue another MOVE or delete a remote message based on this observation.
  const destinations = new Set(
    protections.map((row) => row.invalidationReason),
  );
  const observed = new Map(copies.map((copy) => [copy.observed?.id, copy]));
  const missing = new Set(
    changes
      .filter((change) => change.reason === 'uid-missing')
      .map((change) => change.id),
  );
  const active = protections.filter((row) => {
    const reason = row.invalidationReason;
    if (
      !reason?.startsWith('move-source:') ||
      destinations.has(reason.replace('move-source:', 'move-destination:')) ||
      Date.parse(row.updatedAt) > moveCutoff
    )
      return true;
    if (missing.has(row.id)) return false;
    const copy = observed.get(row.id);
    return !copy || !unchanged(row, copy.observed) || copy.flagsOnly;
  });
  const movingOwners = new Set(protections.map((row) => row.messageId));
  const reconciling = new Set<string>();
  const protectedIds = new Set(active.map((row) => row.messageId));
  const protectedLocations = new Set(active.map((row) => row.id));
  const safe: ImapCopyEvidence[] = [];
  const mirrors = new Map<string, string>();
  // Reuse the folder catalog needed to refresh the messages below.
  const folders = copies.length
    ? await imapFolderTypes(query, accountId)
    : undefined;
  const unboundSent = new Set(
    copies.filter(
      (copy) => !copy.observed && folders?.get(copy.folder) === 'sent',
    ),
  );
  const sentIds = new Set(
    [...unboundSent].map((copy) => copy.providerMessageId),
  );
  const internetIds = new Map<string, string>();
  for (const message of messages) {
    if (
      sentIds.has(message.providerMessageId) &&
      !message.draft &&
      message.internetMessageId
    )
      internetIds.set(message.providerMessageId, message.internetMessageId);
  }
  const submitted = new Map<string, string>();
  for (const ids of chunks([...new Set(internetIds.values())], 100)) {
    for (const row of await submittedMessages(query, accountId, ids))
      submitted.set(row.providerMessageId, row.id);
  }
  for (const copy of copies) {
    validateImapCopyEvidence(copy);
    const row = await query
      .selectFrom<ImapLocationRow>(IMAP_LOCATIONS)
      .selectAll()
      .where('accountId', '=', accountId)
      .where('providerFolderId', '=', copy.folder)
      .where('uidValidity', '=', copy.uidValidity)
      .where('uid', '=', copy.uid)
      .executeTakeFirst<ImapLocationRow>();
    if (row && protectedLocations.has(row.id)) continue;
    if (!unchanged(row, copy.observed))
      throw Object.assign(
        new Error('The IMAP copy changed during synchronization.'),
        { code: 'IMAP_MESSAGE_COPY_CHANGED' },
      );
    const candidates = await query
      .selectFrom<MessageRow>('mailMessages')
      .selectAll()
      .where('accountId', '=', accountId)
      .where((builder) =>
        builder.or([
          builder('providerMessageId', '=', copy.providerMessageId),
          builder('providerDraftMessageId', '=', copy.providerMessageId),
        ]),
      )
      .execute<MessageRow>();
    if (candidates.length > 1)
      throw new Error('The IMAP identity has conflicting owners.');
    const owner = candidates[0];
    // Only an unbound copy without a different owner can claim a local submission.
    const internetId = unboundSent.has(copy)
      ? internetIds.get(copy.providerMessageId)
      : undefined;
    const localId = internetId && submitted.get(internetId);
    if (!row && internetId && localId && (!owner || owner.id === localId)) {
      await query
        .updateTable<MessageRow>('mailMessages')
        .set({
          providerMessageId: copy.providerMessageId,
          imapIdSource: copy.source,
        })
        .where('id', '=', localId)
        .where('accountId', '=', accountId)
        .execute();
      submitted.delete(internetId);
      safe.push(copy);
      continue;
    }
    if (owner && protectedIds.has(owner.id)) continue;
    // Reconcile locations without overwriting the protected message or its local metadata.
    if (owner && movingOwners.has(owner.id))
      reconciling.add(copy.providerMessageId);
    const mirror =
      owner?.providerMessageId.startsWith('local-draft:') &&
      owner.providerDraftMessageId === copy.providerMessageId;
    const source = mirror
      ? owner.providerDraftMessageIdSource
      : owner?.imapIdSource;
    if (owner && source !== copy.source)
      throw new Error(
        'The IMAP identity source conflicts with a stored message.',
      );
    if (row && owner?.id !== row.messageId)
      throw new Error('The IMAP copy belongs to another message.');
    if (mirror) mirrors.set(copy.providerMessageId, owner.id);
    if (owner?.scheduledSubmissionId) continue;
    safe.push(copy);
  }
  copies = safe;
  const fullIds = new Set(
    safe
      .filter((copy) => !copy.flagsOnly)
      .map((copy) => copy.providerMessageId),
  );
  const representatives = new Map<string, NormalizedMailMessage>();
  for (const message of messages) {
    // A remote draft mirror never overwrites locally authored content or UUID.
    if (
      reconciling.has(message.providerMessageId) ||
      mirrors.has(message.providerMessageId) ||
      !fullIds.has(message.providerMessageId)
    )
      continue;
    const current = representatives.get(message.providerMessageId);
    // An incomplete copy never replaces complete content from another copy.
    if (
      !current ||
      (current.contentStatus !== undefined &&
        current.contentStatus !== 'complete' &&
        (message.contentStatus ?? 'complete') === 'complete')
    )
      representatives.set(message.providerMessageId, message);
  }
  await upsertMessages(
    query,
    accountId,
    [...representatives.values()],
    preserveUpdatedAfter,
    false,
  );
  const owners = new Map<string, string>(mirrors);
  for (const ids of chunks(
    [...new Set(copies.map((copy) => copy.providerMessageId))],
    100,
  )) {
    const rows = await query
      .selectFrom<MessageRow>('mailMessages')
      .select(['id', 'providerMessageId'])
      .where('accountId', '=', accountId)
      .where('providerMessageId', 'in', ids)
      .execute<Pick<MessageRow, 'id' | 'providerMessageId'>>();
    for (const row of rows) owners.set(row.providerMessageId, row.id);
  }
  const now = new Date().toISOString();
  const touched = new Set<string>();
  for (const copy of copies) {
    const messageId = owners.get(copy.providerMessageId);
    // Skipped writes, such as a closed or accepted draft, keep no location.
    if (!messageId) continue;
    const existing = await query
      .selectFrom<ImapLocationRow>(IMAP_LOCATIONS)
      .selectAll()
      .where('accountId', '=', accountId)
      .where('providerFolderId', '=', copy.folder)
      .where('uidValidity', '=', copy.uidValidity)
      .where('uid', '=', copy.uid)
      .executeTakeFirst<ImapLocationRow>();
    // A stored copy keeps its owner; a new identity never takes it over.
    if (existing && existing.messageId !== messageId) continue;
    const values = {
      status: 'valid' as const,
      invalidationReason: null,
      read: copy.read,
      starred: copy.starred,
      receivedAt: copy.flagsOnly
        ? (existing?.receivedAt ?? null)
        : (copy.receivedAt ?? null),
      updatedAt: existing
        ? new Date(
            Math.max(Date.now(), Date.parse(existing.updatedAt) + 1),
          ).toISOString()
        : now,
    };
    if (existing) {
      await query
        .updateTable<ImapLocationRow>(IMAP_LOCATIONS)
        .set(values)
        .where('id', '=', existing.id)
        .execute();
    } else {
      await query
        .insertInto<ImapLocationRow>(IMAP_LOCATIONS)
        .values({
          id: copy.locationId,
          accountId,
          messageId,
          providerFolderId: copy.folder,
          uidValidity: copy.uidValidity,
          uid: copy.uid,
          ...values,
          createdAt: now,
        })
        .execute();
    }
    await query
      .updateTable<MessageRow>('mailMessages')
      .set(
        mirrors.has(copy.providerMessageId)
          ? { providerDraftMessageIdSource: copy.source }
          : { imapIdSource: copy.source },
      )
      .where('id', '=', messageId)
      .execute();
    touched.add(messageId);
  }
  await refreshImapMessages(
    query,
    accountId,
    [...touched],
    runId,
    undefined,
    folders,
  );
}

/** Apply verified status changes of stored copies. */
export async function applyImapLocationChanges(
  query: QueryAdapter,
  accountId: string,
  changes: readonly ImapLocationChange[],
  runId: string,
  moveCutoff: number,
): Promise<void> {
  const touched = new Set<string>();
  for (const change of changes) {
    validateImapStoredLocation(change.observed);
    if (
      change.id !== change.observed.id ||
      !['valid', 'pending', 'invalid'].includes(change.status) ||
      (change.reason !== undefined &&
        ![
          'uid-missing',
          'folder-unavailable',
          'generation-changed',
          'generation-replaced',
        ].includes(change.reason))
    )
      throw new Error('Invalid IMAP location change.');
    const row = await query
      .selectFrom<ImapLocationRow>(IMAP_LOCATIONS)
      .selectAll()
      .where('accountId', '=', accountId)
      .where('id', '=', change.id)
      .executeTakeFirst<ImapLocationRow>();
    if (
      row?.status === 'pending' &&
      row.invalidationReason?.startsWith('move-')
    ) {
      if (
        !row.invalidationReason.startsWith('move-source:') ||
        change.reason !== 'uid-missing' ||
        Date.parse(row.updatedAt) > moveCutoff
      )
        continue;
      const mapped = await query
        .selectFrom<ImapLocationRow>(IMAP_LOCATIONS)
        .select('id')
        .where('accountId', '=', accountId)
        .where('messageId', '=', row.messageId)
        .where(
          'invalidationReason',
          '=',
          row.invalidationReason.replace('move-source:', 'move-destination:'),
        )
        .executeTakeFirst();
      if (mapped) continue;
    }
    if (!unchanged(row, change.observed))
      throw new Error('The IMAP copy changed during verification.');
    if (!row) continue;
    const owner = await query
      .selectFrom<MessageRow>('mailMessages')
      .selectAll()
      .where('accountId', '=', accountId)
      .where('id', '=', row.messageId)
      .executeTakeFirst<MessageRow>();
    const remote = owner?.providerMessageId.startsWith('local-draft:')
      ? owner.providerDraftMessageId
      : owner?.providerMessageId;
    const source =
      remote === owner?.providerDraftMessageId
        ? owner?.providerDraftMessageIdSource
        : owner?.imapIdSource;
    if (
      !owner ||
      remote !== change.observed.providerMessageId ||
      source !== change.observed.source
    )
      throw new Error('The IMAP identity changed during verification.');
    await query
      .updateTable<ImapLocationRow>(IMAP_LOCATIONS)
      .set({
        status: change.status,
        invalidationReason: change.reason ?? null,
        updatedAt: new Date(
          Math.max(Date.now(), Date.parse(row.updatedAt) + 1),
        ).toISOString(),
      })
      .where('id', '=', change.id)
      .execute();
    touched.add(row.messageId);
  }
  await refreshImapMessages(query, accountId, [...touched], runId);
}

/**
 * Derive message state from its copies: read when every verified copy is read,
 * starred when any is, received at the earliest verified copy. A message with
 * no verified copy keeps its state and is marked as an orphan of this run.
 */
export async function refreshImapMessages(
  query: QueryAdapter,
  accountId: string,
  messageIds: readonly string[],
  runId?: string,
  updatedAt?: string,
  knownFolders?: ReadonlyMap<string, FolderRow['type']>,
): Promise<void> {
  if (messageIds.length === 0) return;
  const folders = knownFolders ?? (await imapFolderTypes(query, accountId));
  for (const ids of chunks(messageIds, 100)) {
    const locations = await query
      .selectFrom<ImapLocationRow>(IMAP_LOCATIONS)
      .select(['messageId', 'providerFolderId', 'status', 'read', 'starred'])
      .select(['receivedAt', 'invalidationReason'])
      .where('accountId', '=', accountId)
      .where('messageId', 'in', ids)
      .execute<ImapLocationRow>();
    const messages = await query
      .selectFrom<MessageRow>('mailMessages')
      .select(['id', 'receivedAt', 'sentAt', 'createdAt', 'providerMessageId'])
      .where('accountId', '=', accountId)
      .where('id', 'in', ids)
      .execute<
        Pick<
          MessageRow,
          'id' | 'receivedAt' | 'sentAt' | 'createdAt' | 'providerMessageId'
        >
      >();
    for (const message of messages) {
      const own = locations.filter(
        (location) => location.messageId === message.id,
      );
      const valid = own.filter((location) => location.status === 'valid');
      const times = valid
        .map((location) =>
          location.receivedAt ? Date.parse(String(location.receivedAt)) : NaN,
        )
        .filter((time) => Number.isFinite(time));
      const receivedAt =
        !message.providerMessageId.startsWith('local-draft:') && times.length
          ? new Date(Math.min(...times)).toISOString()
          : message.receivedAt;
      const values: Partial<MessageRow> = valid.length
        ? {
            read: valid.every((location) => Boolean(location.read)),
            starred: valid.some((location) => Boolean(location.starred)),
            receivedAt,
            sortAt: receivedAt ?? message.sentAt ?? message.createdAt,
            imapOrphanRunId: null,
          }
        : runId
          ? { imapOrphanRunId: runId }
          : {};
      if (updatedAt) values.updatedAt = updatedAt;
      if (Object.keys(values).length > 0)
        await query
          .updateTable<MessageRow>('mailMessages')
          .set(values)
          .where('id', '=', message.id)
          .execute();
      // Unconfirmed copies keep their folder until verification decides.
      const folderIds = new Set(
        own
          .filter(
            (location) =>
              location.status === 'valid' ||
              (location.status === 'pending' &&
                (folders.has(location.providerFolderId) ||
                  location.invalidationReason?.startsWith('move-'))),
          )
          .map((location) => location.providerFolderId),
      );
      await query
        .deleteFrom<MessageFolderRow>('mailMessageFolders')
        .where('messageId', '=', message.id)
        .where('providerFolderId', '!=', MAIL_LOCAL_DRAFT_FOLDER_ID)
        .execute();
      if (folderIds.size > 0)
        await query
          .insertInto<MessageFolderRow>('mailMessageFolders')
          .values(
            [...folderIds].map((providerFolderId) => ({
              accountId,
              messageId: message.id,
              providerFolderId,
            })),
          )
          .execute();
    }
  }
}

/**
 * Delete IMAP messages with no valid or pending copy after a complete,
 * twice-verified run. Local, submitted and scheduled messages are never IMAP
 * orphans: they carry no IMAP identity source or are locked by a schedule.
 */
export async function deleteImapOrphans(
  query: QueryAdapter,
  accountId: string,
  runId: string,
): Promise<void> {
  const orphans = await query
    .selectFrom<MessageRow>('mailMessages')
    .select(['id', 'providerMessageId'])
    .where('accountId', '=', accountId)
    .where('imapIdSource', 'is not', null)
    .where('imapOrphanRunId', '=', runId)
    .where('providerMessageId', 'not like', 'local-draft:%')
    .where('scheduledSubmissionId', 'is', null)
    .where((builder) =>
      builder.not(
        builder.exists(
          builder
            .selectFrom(IMAP_LOCATIONS)
            .select('id')
            .whereRef(`${IMAP_LOCATIONS}.messageId`, '=', 'mailMessages.id')
            .where(`${IMAP_LOCATIONS}.status`, 'in', ['valid', 'pending']),
        ),
      ),
    )
    .execute<Pick<MessageRow, 'id' | 'providerMessageId'>>();
  await deleteMessages(
    query,
    accountId,
    orphans.map((row) => row.providerMessageId),
  );
}

/** Messages a folder selection keeps: in a selected folder, local, scheduled, or with a copy still being moved. */
function outsideSyncFolders(
  query: QueryAdapter,
  accountId: string,
  syncFolderIds: readonly string[],
) {
  const kept = [...new Set([...syncFolderIds, MAIL_LOCAL_DRAFT_FOLDER_ID])];
  return query
    .selectFrom<MessageRow>('mailMessages')
    .where('mailMessages.accountId', '=', accountId)
    .where('mailMessages.providerMessageId', 'not like', 'local-draft:%')
    .where('mailMessages.scheduledSubmissionId', 'is', null)
    .where((builder) =>
      builder.not(
        builder.exists(
          builder
            .selectFrom('mailMessageFolders')
            .select('mailMessageFolders.messageId')
            .whereRef('mailMessageFolders.messageId', '=', 'mailMessages.id')
            .where('mailMessageFolders.providerFolderId', 'in', kept),
        ),
      ),
    )
    .where((builder) =>
      builder.not(
        builder.exists(
          builder
            .selectFrom(IMAP_LOCATIONS)
            .select(`${IMAP_LOCATIONS}.id`)
            .whereRef(`${IMAP_LOCATIONS}.messageId`, '=', 'mailMessages.id')
            .where((inner) =>
              inner.or([
                inner.eb.and([
                  inner.eb(`${IMAP_LOCATIONS}.status`, '=', 'pending'),
                  inner.eb(
                    `${IMAP_LOCATIONS}.invalidationReason`,
                    'like',
                    'move-%',
                  ),
                ]),
                ...(syncFolderIds.length > 0
                  ? [
                      inner.eb.and([
                        inner.eb(`${IMAP_LOCATIONS}.status`, 'in', [
                          'valid',
                          'pending',
                        ]),
                        inner.eb(`${IMAP_LOCATIONS}.providerFolderId`, 'in', [
                          ...syncFolderIds,
                        ]),
                      ]),
                    ]
                  : []),
              ]),
            ),
        ),
      ),
    );
}

/** Count the local messages {@link pruneMessagesOutsideSyncFolders} would delete for this folder selection. */
export async function countMessagesOutsideSyncFolders(
  query: QueryAdapter,
  accountId: string,
  syncFolderIds: readonly string[],
): Promise<number> {
  const row = await outsideSyncFolders(query, accountId, syncFolderIds)
    .select(({ fn }) => [fn.countAll().as('count')])
    .executeTakeFirst<{ count: number | string }>();
  return Number(row?.count ?? 0);
}

const PRUNE_BATCH_SIZE = 500;

/**
 * Delete local data outside an account's folder selection when a run starts under it: folder links and IMAP copies in
 * unselected folders, then every message left in no selected folder, in batches. Local drafts, scheduled drafts and
 * copies being moved keep their messages, links and copies.
 */
export async function pruneMessagesOutsideSyncFolders(
  query: QueryAdapter,
  accountId: string,
  syncFolderIds: readonly string[],
): Promise<void> {
  const kept = [...new Set([...syncFolderIds, MAIL_LOCAL_DRAFT_FOLDER_ID])];
  await query
    .deleteFrom<MessageFolderRow>('mailMessageFolders')
    .where('accountId', '=', accountId)
    .where('providerFolderId', 'not in', kept)
    .where((builder) =>
      builder.not(
        builder.exists(
          builder
            .selectFrom('mailMessages')
            .select('mailMessages.id')
            .whereRef('mailMessages.id', '=', 'mailMessageFolders.messageId')
            .where((inner) =>
              inner.or([
                inner.eb(
                  'mailMessages.providerMessageId',
                  'like',
                  'local-draft:%',
                ),
                inner.eb('mailMessages.scheduledSubmissionId', 'is not', null),
              ]),
            ),
        ),
      ),
    )
    .where((builder) =>
      builder.not(
        builder.exists(
          builder
            .selectFrom(IMAP_LOCATIONS)
            .select(`${IMAP_LOCATIONS}.id`)
            .whereRef(
              `${IMAP_LOCATIONS}.messageId`,
              '=',
              'mailMessageFolders.messageId',
            )
            .where(`${IMAP_LOCATIONS}.status`, '=', 'pending')
            .where(`${IMAP_LOCATIONS}.invalidationReason`, 'like', 'move-%'),
        ),
      ),
    )
    .execute();
  let locations = query
    .deleteFrom<ImapLocationRow>(IMAP_LOCATIONS)
    .where('accountId', '=', accountId)
    .where((builder) =>
      builder.or([
        builder.eb('status', '!=', 'pending'),
        builder.eb('invalidationReason', 'is', null),
        builder.eb('invalidationReason', 'not like', 'move-%'),
      ]),
    )
    .where((builder) =>
      builder.not(
        builder.exists(
          builder
            .selectFrom('mailMessages')
            .select('mailMessages.id')
            .whereRef('mailMessages.id', '=', `${IMAP_LOCATIONS}.messageId`)
            .where((inner) =>
              inner.or([
                inner.eb(
                  'mailMessages.providerMessageId',
                  'like',
                  'local-draft:%',
                ),
                inner.eb('mailMessages.scheduledSubmissionId', 'is not', null),
              ]),
            ),
        ),
      ),
    );
  if (syncFolderIds.length > 0)
    locations = locations.where('providerFolderId', 'not in', [
      ...syncFolderIds,
    ]);
  await locations.execute();
  await deleteMessagesOutsideSyncFolders(query, accountId, syncFolderIds);
}

/**
 * Delete messages left in no selected folder, with the same protections; only the given messages when
 * `providerMessageIds` is set. Messages are read and deleted in batches.
 */
export async function deleteMessagesOutsideSyncFolders(
  query: QueryAdapter,
  accountId: string,
  syncFolderIds: readonly string[],
  providerMessageIds?: readonly string[],
): Promise<void> {
  if (providerMessageIds) {
    for (const ids of chunks([...new Set(providerMessageIds)], 100)) {
      const rows = await outsideSyncFolders(query, accountId, syncFolderIds)
        .select('mailMessages.providerMessageId')
        .where('mailMessages.providerMessageId', 'in', ids)
        .execute<Pick<MessageRow, 'providerMessageId'>>();
      await deleteMessages(
        query,
        accountId,
        rows.map((row) => row.providerMessageId),
      );
    }
    return;
  }
  // Deleted rows leave the result, so each batch reads from the start; kept rows are filtered out by the query.
  for (;;) {
    const rows = await outsideSyncFolders(query, accountId, syncFolderIds)
      .select('mailMessages.providerMessageId')
      .orderBy('mailMessages.id', 'asc')
      .limit(PRUNE_BATCH_SIZE)
      .execute<Pick<MessageRow, 'providerMessageId'>>();
    if (rows.length === 0) return;
    await deleteMessages(
      query,
      accountId,
      rows.map((row) => row.providerMessageId),
    );
    if (rows.length < PRUNE_BATCH_SIZE) return;
  }
}

/** Provider message ids of the account's messages linked to any of the given folders, read in batches. */
export async function listMessagesInFolders(
  query: QueryAdapter,
  accountId: string,
  providerFolderIds: readonly string[],
): Promise<readonly string[]> {
  const ids: string[] = [];
  let after: string | undefined;
  for (;;) {
    let page = query
      .selectFrom<MessageRow>('mailMessages')
      .select(['mailMessages.id', 'mailMessages.providerMessageId'])
      .where('mailMessages.accountId', '=', accountId)
      .where((builder) =>
        builder.exists(
          builder
            .selectFrom('mailMessageFolders')
            .select('mailMessageFolders.messageId')
            .whereRef('mailMessageFolders.messageId', '=', 'mailMessages.id')
            .where('mailMessageFolders.providerFolderId', 'in', [
              ...providerFolderIds,
            ]),
        ),
      );
    if (after !== undefined) page = page.where('mailMessages.id', '>', after);
    const rows = await page
      .orderBy('mailMessages.id', 'asc')
      .limit(PRUNE_BATCH_SIZE)
      .execute<Pick<MessageRow, 'id' | 'providerMessageId'>>();
    ids.push(...rows.map((row) => row.providerMessageId));
    if (rows.length < PRUNE_BATCH_SIZE) return ids;
    after = rows[rows.length - 1].id;
  }
}

/** Remove the Provider folder links of messages the Provider reported in no selected folder. */
export async function unlinkProviderFolders(
  query: QueryAdapter,
  accountId: string,
  providerMessageIds: readonly string[],
): Promise<void> {
  for (const ids of chunks([...new Set(providerMessageIds)], 100)) {
    const rows = await query
      .selectFrom<MessageRow>('mailMessages')
      .select('id')
      .where('accountId', '=', accountId)
      .where('providerMessageId', 'in', ids)
      .where('providerMessageId', 'not like', 'local-draft:%')
      .where('scheduledSubmissionId', 'is', null)
      .execute<Pick<MessageRow, 'id'>>();
    if (rows.length === 0) continue;
    await query
      .deleteFrom<MessageFolderRow>('mailMessageFolders')
      .where(
        'messageId',
        'in',
        rows.map((row) => row.id),
      )
      .where('providerFolderId', '!=', MAIL_LOCAL_DRAFT_FOLDER_ID)
      .execute();
  }
}
