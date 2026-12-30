import type { MailOutboundAttachmentStorage } from '../../shared/mail.js';
import { mailLogError } from '../../server/logging.js';
import { mailPushTiming } from '../../server/runtime/push-timing.js';
import { EventEmitter } from 'node:events';
import type { ImapFlow } from 'imapflow';
import * as imapConnection from '../../server/adapters/imap-smtp/connection.js';
import {
  createTestDatabase,
  type TestDatabase,
} from '@nocobase/app-testing/server';
import { MailAccountRemovals } from '../../server/runtime/account-removals.js';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { UserAdministrationService } from '@nocobase/app-plugin-authentication';

import { type DatabaseManager } from '@nocobase/db';
import { createJobExecutorService, Job } from '@nocobase/jobs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createDatabaseMailCredentialVault } from '../../server/credentials.js';
import { responseError } from '../../server/adapters/gmail/http.js';
import { SendMailOperation } from '../../server/operations/send-mail.js';
import { SyncMailboxOperation } from '../../server/operations/sync-mailbox.js';
import { createMailProviderRegistry } from '../../server/registry.js';
import {
  createMailRuntime,
  isAutomaticSyncDue,
  type MailRuntime,
} from '../../server/runtime.js';
import { DefaultMailService } from '../../server/service.js';
import { createDatabaseMailStore } from '../../server/store.js';
import { MAIL_LOCAL_DRAFT_FOLDER_ID } from '../../server/types.js';
import type {
  MailAccount,
  MailCredentialVault,
  MailProviderConfig,
  MailProviderAdapter,
  MailProviderAdapterResolver,
  MailProviderDefinition,
  MailStore,
  NormalizedMailMessage,
} from '../../server/types.js';
import { InlineJobExecutor } from '../helpers/inline-job-executor.js';

const ACCOUNT_ID = '10000000-0000-4000-8000-000000000001';
const OTHER_ACCOUNT_ID = '10000000-0000-4000-8000-000000000002';
const PAUSED_ACCOUNT_ID = '10000000-0000-4000-8000-000000000003';
const SAME_OWNER_ACCOUNT_ID = '10000000-0000-4000-8000-000000000004';
const OTHER_USER_ACCOUNT_ID = '10000000-0000-4000-8000-000000000005';
const MISSING_ACCOUNT_ID = '10000000-0000-4000-8000-000000000006';
const UNKNOWN_ACCOUNT_ID = '10000000-0000-4000-8000-000000000007';
const IDENTITY_ID = '20000000-0000-4000-8000-000000000001';
const SUPPORT_IDENTITY_ID = '20000000-0000-4000-8000-000000000002';
const SIGNATURE_ID = '30000000-0000-4000-8000-000000000001';
const OTHER_USER_SUBMISSION_ID = '40000000-0000-4000-8000-000000000001';
const EXPIRED_SUBMISSION_ID = '40000000-0000-4000-8000-000000000002';
const OTHER_SUBMISSION_ID = '40000000-0000-4000-8000-000000000003';
const FAILED_SYNC_RUN_ID = '50000000-0000-4000-8000-000000000001';
const COMPLETED_SYNC_RUN_ID = '50000000-0000-4000-8000-000000000002';
const PUSH_SYNC_RUN_ID = '50000000-0000-4000-8000-000000000003';
const REMOVAL_SYNC_RUN_ID = '50000000-0000-4000-8000-000000000004';
const INACTIVE_SYNC_RUN_ID = '50000000-0000-4000-8000-000000000005';
const OTHER_SYNC_RUN_ID = '50000000-0000-4000-8000-000000000006';
const FOLDER_SYNC_RUN_ID = '50000000-0000-4000-8000-000000000007';
const UPLOAD_ID = '60000000-0000-4000-8000-000000000001';
const RETAINED_UPLOAD_ID = '60000000-0000-4000-8000-000000000002';
const EXPIRED_UPLOAD_ID = '60000000-0000-4000-8000-000000000003';
const COPIED_UPLOAD_ID = '60000000-0000-4000-8000-000000000004';

// Only the final UUID bytes vary, so tied-time fixture order agrees across SQL Server and string/native UUID dialects.
function orderedFixtureIds(length: number): string[] {
  return Array.from(
    { length },
    (_, index) =>
      `70000000-0000-4000-8000-${(index + 1).toString(16).padStart(12, '0')}`,
  );
}

describe('[SRV][DATA] mail runtime, synchronization, sending, and consistency', () => {
  let fixture: TestDatabase;
  let database: DatabaseManager;
  let store: MailStore;
  let executor: InlineJobExecutor | undefined;
  let runtime: MailRuntime | undefined;

  it('does not remove a renewed upload from a stale cleanup page', async () => {
    const id = randomUUID();
    const remove = vi.fn(async () => {});
    await store.createOutboundAttachment({
      id,
      userId: 'user-1',
      disk: 'local',
      key: id,
      fileName: 'a',
      contentType: 'text/plain',
      size: 1,
      createdAt: '2000-01-01T00:00:00.000Z',
      expiresAt: '2000-01-02T00:00:00.000Z',
    });
    const now = new Date().toISOString();
    expect(await store.listExpiredOutboundAttachments(now, 100)).toHaveLength(
      1,
    );
    await store.extendOutboundAttachments(
      'user-1',
      [id],
      '2099-01-01T00:00:00.000Z',
    );
    expect(await store.deleteOutboundAttachment(id, now, remove)).toBe(false);
    expect(remove).not.toHaveBeenCalled();
  });
  it('stores structured submission content once and fences recovery by account and lease', async () => {
    const id = randomUUID();
    await store.createSubmission(
      { id, accountId: ACCOUNT_ID, status: 'pending' },
      id,
      id,
      'user-1',
      {
        accountId: ACCOUNT_ID,
        idempotencyKey: id,
        identityId: id,
        to: [],
        subject: 'a',
        text: 'x'.repeat(5000),
      },
    );
    const row = await database
      .query()
      .selectFrom('mailSubmissions')
      .select('composeInput')
      .where('id', '=', id)
      .executeTakeFirst();
    expect(row?.composeInput).toMatchObject({ text: 'x'.repeat(5000) });
    const now = new Date().toISOString();
    expect(await store.claimSubmission(id, id, now)).toBe(true);
    expect(await store.renewSubmissionLease(id, randomUUID(), now)).toBe(false);
    expect(
      await store.renewSubmissionLease(id, id, '2099-01-01T00:00:00.000Z'),
    ).toBe(true);
    expect(await store.recoverExpiredSubmissions(now)).toBe(0);
    await store.renewSubmissionLease(id, id, now);
    await store.markAccountRemoving(ACCOUNT_ID, 'user-1');
    expect(await store.recoverExpiredSubmissions(now)).toBe(0);
  });
  beforeEach(async () => {
    fixture = await createTestDatabase({
      template: true,
      migrations: [
        {
          directory: join(import.meta.dirname, '../../database/migrations'),
          packageName: '@nocobase/app-plugin-mail',
        },
      ],
    });
    database = fixture.database;
    store = createDatabaseMailStore(database);
    await store.saveAccount(account());
    await store.replaceIdentities(ACCOUNT_ID, [
      {
        id: IDENTITY_ID,
        accountId: ACCOUNT_ID,
        address: 'sender@example.com',
        isPrimary: true,
        canSend: true,
      },
    ]);
  });

  it('imports IDLE arrivals between automatic syncs and closes INBOX on account suspension', async () => {
    const connected = {
      ...account(),
      provider: { type: 'imap-smtp', name: 'imap' },
    };
    await store.saveAccount(connected);
    const client = Object.assign(new EventEmitter(), {
      capabilities: new Set(['IDLE']),
      connect: vi.fn(async () => undefined),
      mailboxOpen: vi.fn(async () => undefined),
      idle: vi.fn(() => new Promise<boolean>(() => undefined)),
      close: vi.fn(),
    });
    vi.spyOn(imapConnection, 'createImapClient').mockReturnValue(
      client as unknown as ImapFlow,
    );
    let arriving = false;
    const adapter = {
      ...baseAdapter(),
      getCurrentSyncCursor: async () => ({
        ok: true as const,
        value: { value: 'idle-cursor' },
      }),
      listMessages: async () => ({
        ok: true as const,
        value: { messages: [] },
      }),
      listChanges: vi.fn(async () => ({
        ok: true as const,
        value: {
          messages: arriving
            ? [message('idle-arrival', 'Arrived via IDLE')]
            : [],
          deletedProviderMessageIds: [],
          nextCursor: { value: 'idle-cursor' },
          hasMore: false,
        },
      })),
    };
    const adapters = resolver(adapter);
    executor = new InlineJobExecutor();
    runtime = createMailRuntime({
      store,
      adapters,
      executor,
      relayIntervalMs: 10,
      credentials: {
        get: async () => ({ username: 'u', password: 'p' }),
      } as unknown as MailCredentialVault,
      resolveImapConfig: () => ({
        type: 'imap-smtp',
        name: 'imap',
        imap: { host: 'imap.example.com', port: 993, secure: true },
        smtp: { host: 'smtp.example.com', port: 465, secure: true },
      }),
    });
    const service = new DefaultMailService({
      store,
      adapters,
      outbox: runtime,
    });
    await runtime.start();
    await vi.waitFor(
      async () => {
        expect(client.idle).toHaveBeenCalledOnce();
        expect(await store.getLastSyncedAt!(ACCOUNT_ID)).toBeDefined();
        expect(await store.findActiveSyncRun(ACCOUNT_ID)).toBeUndefined();
      },
      { timeout: 10_000 },
    );
    const lastSync = await store.getLastSyncedAt!(ACCOUNT_ID);
    expect(isAutomaticSyncDue(lastSync)).toBe(false);
    arriving = true;
    client.emit('exists', { path: 'INBOX', count: 1, prevCount: 0 });
    await vi.waitFor(
      async () => {
        expect(
          (
            await service.listMessages(
              { actorId: 'user-1' },
              { accountIds: [ACCOUNT_ID] },
            )
          ).items,
        ).toMatchObject([{ subject: 'Arrived via IDLE' }]);
      },
      { timeout: 10_000 },
    );
    await service.updateAccount(
      { actorId: 'user-1' },
      { accountId: ACCOUNT_ID, status: 'suspended' },
    );
    expect(client.close).toHaveBeenCalledOnce();
  });

  async function drainRemoval(
    accountId: string,
    options: Partial<import('../../server/runtime.js').MailRuntimeOptions> = {},
  ): Promise<void> {
    const remover = new MailAccountRemovals({
      store,
      adapters: resolver(baseAdapter()),
      ...options,
    });
    for (
      let index = 0;
      index < 30 && (await store.getAccount(accountId));
      index++
    )
      await remover.runBatch();
    expect(await store.getAccount(accountId)).toBeUndefined();
  }

  afterEach(async () => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    await runtime?.close();
    await executor?.shutdown();
    await fixture.destroy();
  });

  // Team mail cannot reach a member's drafts at all; see the Team mail privacy case.
  it('deletes local drafts without sending local IDs to a Provider', async () => {
    const removeRemote = vi.fn<
      NonNullable<MailProviderAdapter['deleteMessage']>
    >(async () => ({
      ok: false,
      error: {
        code: 'OFFLINE',
        category: 'network',
        message: 'offline',
        retryable: true,
      },
    }));
    const close = vi.fn(async () => undefined);
    const adapter = resolver({
      ...baseAdapter(),
      deleteMessage: removeRemote,
      close,
    });
    const resolve = vi.spyOn(adapter, 'resolve');
    const service = new DefaultMailService({
      store,
      adapters: adapter,
      outbox: { kick: vi.fn() },
    });
    for (const remote of [undefined, 'remote-draft']) {
      const draft = await store.saveMessage(ACCOUNT_ID, {
        ...message(`local-draft:${remote ?? 'only-local'}`, 'Draft'),
        draft: true,
        providerDraftMessageId: remote,
        providerFolderIds: [MAIL_LOCAL_DRAFT_FOLDER_ID],
      });
      await service.deleteMessage(
        { actorId: 'user-1' },
        { accountId: ACCOUNT_ID, messageId: draft.id },
      );
      expect(
        await store.getMessageForAccount(ACCOUNT_ID, draft.id),
      ).toBeUndefined();
    }
    expect(resolve).toHaveBeenCalledTimes(1);
    expect(removeRemote).toHaveBeenCalledExactlyOnceWith(
      'remote-draft',
      true,
      undefined,
    );
    expect(close).toHaveBeenCalledOnce();
  });

  it.each(['persisting', 'activating'] as const)(
    'drains push work while %s before closing the runtime',
    async (phase) => {
      executor = await InlineJobExecutor.ready();
      runtime = createMailRuntime({
        store,
        adapters: resolver(baseAdapter()),
        executor,
      });
      const entered = Promise.withResolvers<void>();
      const release = Promise.withResolvers<void>();
      if (phase === 'persisting') {
        const original = store.markPushSyncPendingBatch.bind(store);
        vi.spyOn(store, 'markPushSyncPendingBatch').mockImplementationOnce(
          async (...args) => {
            entered.resolve();
            await release.promise;
            await original(...args);
          },
        );
      } else {
        const original = store.getAccount.bind(store);
        vi.spyOn(store, 'getAccount').mockImplementationOnce(
          async (...args) => {
            entered.resolve();
            await release.promise;
            return original(...args);
          },
        );
      }
      const scheduled = runtime.schedulePushSyncBatch([account()]);
      await entered.promise;
      let closed = false;
      const closing = runtime.close().then(() => {
        closed = true;
      });
      await Promise.resolve();
      expect(closed).toBe(false);
      release.resolve();
      await scheduled;
      await closing;
      expect(closed).toBe(true);
      const getAccount = vi.spyOn(store, 'getAccount');
      getAccount.mockClear();
      expect(await runtime.schedulePushSync(ACCOUNT_ID)).toBe(false);
      expect(await runtime.createAutomaticSyncRuns()).toBe(0);
      await runtime.publishPending();
      expect(getAccount).not.toHaveBeenCalled();
    },
  );

  it.each(['accepted', 'submission_unknown'] as const)(
    'consumes drafts for %s and rejects late autosaves with the same key',
    async (status) => {
      const sendMessage = vi.fn<MailProviderAdapter['sendMessage']>(async () =>
        status === 'accepted'
          ? { status, providerMessageId: 'sent' }
          : {
              status,
              error: {
                code: 'TEST',
                category: 'network',
                message: 'Result unavailable',
                retryable: false,
              },
            },
      );
      const service = new DefaultMailService({
        store,
        adapters: resolver({ ...baseAdapter(), sendMessage }),
      });
      const input = {
        accountId: ACCOUNT_ID,
        identityId: IDENTITY_ID,
        to: [{ address: 'recipient@example.com' }],
        subject: 'Latest',
        text: 'Latest body',
        draftKey: 'stable-compose-key',
        idempotencyKey: 'send-once',
      };
      const result = await service.sendMessage({ actorId: 'user-1' }, input);
      expect(result.status).toBe(
        status === 'submission_unknown' ? 'unknown' : status,
      );
      await expect(
        service.saveDraft(
          { actorId: 'user-1' },
          {
            ...input,
            idempotencyKey: 'save-late',
            draftRevision: 1,
            text: 'Old autosave',
          },
        ),
      ).rejects.toThrow(/not found/);
      expect(
        (
          await store.listMessages('user-1', {
            folderIds: [MAIL_LOCAL_DRAFT_FOLDER_ID],
          })
        ).items,
      ).toEqual([]);
      expect(
        (await store.getScheduledSubmission(result.id))?.input,
      ).toMatchObject({ subject: 'Latest', text: 'Latest body' });
      await service.sendMessage({ actorId: 'user-1' }, input);
      expect(sendMessage).toHaveBeenCalledTimes(1);
    },
  );

  it('keeps increasing revisions across reopening and cannot resurrect a deleted draft', async () => {
    const service = new DefaultMailService({
      store,
      adapters: resolver(baseAdapter()),
    });
    const input = {
      accountId: ACCOUNT_ID,
      identityId: IDENTITY_ID,
      to: [],
      subject: 'Draft',
      text: 'First',
      draftKey: 'revision-key',
      idempotencyKey: 'revision-key',
    };
    const first = await service.saveDraft(
      { actorId: 'user-1' },
      { ...input, draftRevision: 1 },
    );
    const latest = await service.saveDraft(
      { actorId: 'user-1' },
      { ...input, draftMessageId: first.id, draftRevision: 3, text: 'Latest' },
    );
    expect(latest.draftRevision).toBe(3);
    await expect(
      service.saveDraft(
        { actorId: 'user-1' },
        { ...input, draftRevision: 2, text: 'Stale' },
      ),
    ).rejects.toThrow(/revision is outdated/);
    await expect(
      service.saveDraft(
        { actorId: 'user-1' },
        {
          ...input,
          draftMessageId: first.id,
          draftRevision: 3,
          text: 'Same revision with other edits',
        },
      ),
    ).rejects.toThrow(/revision is outdated/);
    expect((await store.getMessage('user-1', ACCOUNT_ID, first.id))?.text).toBe(
      'Latest',
    );
    await store.deleteMessage(ACCOUNT_ID, first.id);
    await expect(
      service.saveDraft({ actorId: 'user-1' }, { ...input, draftRevision: 4 }),
    ).rejects.toThrow(/not found/);
    expect(
      (
        await store.listMessages('user-1', {
          folderIds: [MAIL_LOCAL_DRAFT_FOLDER_ID],
        })
      ).items,
    ).toEqual([]);
  });

  it('excludes suspended mail before pagination and counting while retaining management access', async () => {
    await store.saveAccount({
      ...account(),
      id: PAUSED_ACCOUNT_ID,
      address: 'paused@example.com',
    });
    const visible = await store.saveMessage(
      ACCOUNT_ID,
      message('visible', 'Visible mail'),
    );
    const hidden = await store.saveMessage(PAUSED_ACCOUNT_ID, {
      ...message('hidden', 'Paused mail'),
      receivedAt: '2026-09-04T00:00:00.000Z',
    });
    const service = new DefaultMailService({
      store,
      adapters: resolver(baseAdapter()),
      outbox: { kick: vi.fn() },
    });
    await service.updateAccount(
      { actorId: 'user-1' },
      { accountId: PAUSED_ACCOUNT_ID, status: 'suspended' },
    );
    const page = await store.listMessages('user-1', {
      limit: 1,
      withTotal: true,
    });
    expect(page.items.map((item) => item.id)).toEqual([visible.id]);
    expect(page.total).toBe(1);
    expect(page.nextCursor).toBeUndefined();
    expect(
      (await store.listMessages('user-1', { accountIds: [PAUSED_ACCOUNT_ID] }))
        .items,
    ).toEqual([]);
    expect(await service.getUnreadCount({ actorId: 'user-1' })).toBe(1);
    expect(
      (
        await service.listManagedMessages(
          { actorId: 'user-1' },
          { accountIds: [PAUSED_ACCOUNT_ID] },
        )
      ).items.map((item) => item.id),
    ).toEqual([hidden.id]);
    expect(
      await service.getManagedMessage(
        { actorId: 'user-1' },
        PAUSED_ACCOUNT_ID,
        hidden.id,
      ),
    ).toMatchObject({ id: hidden.id });
    await service.updateAccount(
      { actorId: 'user-1' },
      { accountId: PAUSED_ACCOUNT_ID, status: 'active' },
    );
    expect((await store.listMessages('user-1', {})).items).toHaveLength(2);
    expect(await service.getUnreadCount({ actorId: 'user-1' })).toBe(2);
  });

  it('resolves account owner usernames in batches with name and missing-user fallbacks', async () => {
    const accountIds = Array.from({ length: 102 }, () => randomUUID());
    for (let index = 0; index < 102; index += 1) {
      await store.saveAccount({
        ...account(),
        id: accountIds[index],
        userId: `owner-${index}`,
        address: `owned-${index}@example.com`,
      });
    }
    await store.saveAccount({
      ...account(),
      id: SAME_OWNER_ACCOUNT_ID,
      userId: 'owner-0',
      address: 'same-owner@example.com',
    });
    const list = vi.fn<UserAdministrationService['list']>(async (input) => ({
      items: (input?.userIds ?? [])
        .filter((id) => id !== 'owner-101')
        .map((id) => ({
          id,
          name: `Name ${id}`,
          username: id === 'owner-0' ? 'alice' : undefined,
          email: `${id}@private.example.com`,
          emailVerified: true,
          disabledAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        })),
      total: input?.userIds?.length ?? 0,
      page: 1,
      pageSize: 100,
    }));
    const service = new DefaultMailService({
      store,
      adapters: resolver(baseAdapter()),
      outbox: { kick: vi.fn() },
      users: { list },
    });
    const accounts = await service.listManagedAccounts({
      actorId: 'administrator',
    });
    expect(accounts.find((item) => item.id === accountIds[0])?.ownerName).toBe(
      'alice',
    );
    expect(
      accounts.find((item) => item.id === SAME_OWNER_ACCOUNT_ID)?.ownerName,
    ).toBe('alice');
    expect(
      accounts.find((item) => item.id === accountIds[100])?.ownerName,
    ).toBe('Name owner-100');
    expect(
      accounts.find((item) => item.id === accountIds[101])?.ownerName,
    ).toBeUndefined();
    expect(list).toHaveBeenCalledTimes(2);
    const ids = list.mock.calls.flatMap(([input]) => input?.userIds ?? []);
    expect(ids).toHaveLength(103);
    expect(new Set(ids).size).toBe(103);
    expect(JSON.stringify(accounts)).not.toContain('private.example.com');
  });

  it('paginates delivery history beyond the recent-record limit without crossing owners', async () => {
    await store.saveAccount({
      ...account(),
      id: OTHER_USER_ACCOUNT_ID,
      userId: 'other-user',
      address: 'other@example.com',
    });
    const submissionIds = orderedFixtureIds(125);
    for (let index = 0; index < 125; index += 1) {
      await store.createSubmission(
        {
          id: submissionIds[index],
          accountId: ACCOUNT_ID,
          status: 'accepted',
        },
        `paged-${index}`,
        'fingerprint',
      );
    }
    await store.createSubmission(
      {
        id: OTHER_USER_SUBMISSION_ID,
        accountId: OTHER_USER_ACCOUNT_ID,
        status: 'accepted',
      },
      'other-submission',
      'fingerprint',
    );
    await database
      .query()
      .updateTable('mailSubmissions')
      .set({ createdAt: '2026-09-01T00:00:00.000Z' })
      .allowAllRows()
      .execute();
    const service = new DefaultMailService({
      store,
      adapters: resolver(baseAdapter()),
    });
    const pages = [];
    for (let offset = 0; offset < 125; offset += 20) {
      const page = await service.listSubmissions(
        { actorId: 'user-1' },
        false,
        offset,
        false,
        20,
      );
      expect(page).toHaveLength(Math.min(20, 125 - offset));
      pages.push(...page);
    }
    expect(pages.map((row) => row.id)).toEqual([...submissionIds].reverse());
    const counted = await service.listSubmissionsPage(
      { actorId: 'user-1' },
      false,
      120,
      false,
      20,
    );
    expect(counted.total).toBe(125);
    expect(counted.items).toHaveLength(5);
    expect(
      (await service.listSubmissionsPage({ actorId: 'other-user' })).total,
    ).toBe(1);
    expect(
      (await service.listSubmissionsPage({ actorId: 'unknown-user' })).total,
    ).toBe(0);
    await expect(
      service.listSubmissions({ actorId: 'user-1' }, false, 140, false, 20),
    ).resolves.toEqual([]);
    await expect(
      store.listSubmissions('user-1', false, -1, false, 20),
    ).rejects.toThrow('offset');
    await expect(
      store.listSubmissions('user-1', false, 0, false, 101),
    ).rejects.toThrow('limit');
  });

  it('paginates synchronization logs stably when creation times match', async () => {
    const syncRunIds = orderedFixtureIds(25);
    for (let index = 0; index < 25; index += 1) {
      const id = syncRunIds[index];
      await store.createSyncRun({
        id,
        accountId: ACCOUNT_ID,
        requestedBy: 'user-1',
        mode: 'incremental',
        policy: {},
      });
      await store.cancelSyncRun(id);
    }
    await database
      .query()
      .updateTable('mailSyncRuns')
      .set({ createdAt: '2026-09-01T00:00:00.000Z' })
      .allowAllRows()
      .execute();
    const service = new DefaultMailService({
      store,
      adapters: resolver(baseAdapter()),
    });
    const first = await service.listSyncRuns({ actorId: 'user-1' }, 0, 20);
    const second = await service.listSyncRuns({ actorId: 'user-1' }, 20, 20);
    expect(first).toHaveLength(20);
    expect(second).toHaveLength(5);
    const counted = await service.listSyncRunsPage(
      { actorId: 'user-1' },
      20,
      20,
    );
    expect(counted.total).toBe(25);
    expect(counted.items).toEqual(second);
    expect(
      (await service.listSyncRunsPage({ actorId: 'other-user' })).total,
    ).toBe(0);
    expect([...first, ...second].map((row) => row.id)).toEqual(
      [...syncRunIds].reverse(),
    );
    await expect(
      service.listSyncRuns({ actorId: 'other-user' }, 0, 20),
    ).resolves.toEqual([]);
    await expect(store.listSyncRuns('user-1', 0, 0)).rejects.toThrow('limit');
  });

  it('paginates whole batches while preserving all recipient rows and a lookahead batch', async () => {
    const submissionIds = orderedFixtureIds(66);
    for (let batch = 0; batch < 22; batch += 1) {
      for (let recipient = 0; recipient < 3; recipient += 1) {
        const key = `bulk:page-${String(batch).padStart(2, '0')}:${recipient}`;
        await store.createSubmission(
          {
            id: submissionIds[batch * 3 + recipient],
            accountId: ACCOUNT_ID,
            status: 'accepted',
          },
          key,
          'fingerprint',
        );
      }
    }
    await database
      .query()
      .updateTable('mailSubmissions')
      .set({ createdAt: '2026-09-01T00:00:00.000Z' })
      .allowAllRows()
      .execute();
    const first = await store.listSubmissions('user-1', true, 0, true, 21);
    const second = await store.listSubmissions('user-1', true, 20, true, 21);
    expect(await store.countSubmissions('user-1', true, true)).toBe(22);
    expect(await store.countSubmissions('user-1', true, false)).toBe(66);
    expect(await store.countSubmissions('other-user', true, true)).toBe(0);
    expect(first).toHaveLength(63);
    expect(second).toHaveLength(6);
    expect(first.slice(0, 3).map((row) => row.id)).toEqual(
      submissionIds.slice(63),
    );
    expect(
      new Set([...first.slice(0, 60), ...second].map((row) => row.id)).size,
    ).toBe(66);
  });

  it('logs delivery results without message payloads and preserves accepted delivery on cleanup and logger failures', async () => {
    const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const sendMessage = vi.fn<MailProviderAdapter['sendMessage']>(async () => ({
      status: 'accepted',
      providerMessageId: 'sent',
    }));
    const cleanupError = new Error('cleanup unavailable');
    const service = new DefaultMailService({
      store,
      logger,
      adapters: resolver({ ...baseAdapter(), sendMessage }),
      outbox: {
        kick: () => {
          throw cleanupError;
        },
      },
    });
    const input = {
      accountId: ACCOUNT_ID,
      identityId: IDENTITY_ID,
      to: [{ address: 'private@example.com' }],
      subject: 'private subject',
      text: 'private body',
      idempotencyKey: 'logged-send',
    };
    const result = await service.sendMessage({ actorId: 'user-1' }, input);
    expect(result.status).toBe('accepted');
    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'mail.send.result',
        accountId: ACCOUNT_ID,
        submissionId: result.id,
        status: 'accepted',
        durationMs: expect.any(Number),
      }),
      'Mail submission result.',
    );
    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'mail.send.sync_kick_failed',
        submissionId: result.id,
        err: mailLogError(cleanupError),
      }),
      expect.any(String),
    );
    const serialized = JSON.stringify([
      logger.info.mock.calls,
      logger.error.mock.calls,
    ]);
    for (const value of [
      'private@example.com',
      'private subject',
      'private body',
      'secret:test',
    ])
      expect(serialized).not.toContain(value);
    logger.info.mockImplementation(() => {
      throw new Error('transport failed');
    });
    logger.error.mockImplementation(() => {
      throw new Error('transport failed');
    });
    expect(
      (
        await service.sendMessage(
          { actorId: 'user-1' },
          { ...input, idempotencyKey: 'logged-send-2' },
        )
      ).status,
    ).toBe('accepted');
    expect(sendMessage).toHaveBeenCalledTimes(2);
  });

  it.each(['failed', 'submission_unknown', 'throw'] as const)(
    'logs provider send outcome %s with its submission identity',
    async (outcome) => {
      const logger = { error: vi.fn() };
      const failure = new Error('SMTP unavailable');
      const sendMessage = vi.fn<MailProviderAdapter['sendMessage']>(
        async () => {
          if (outcome === 'throw') throw failure;
          return {
            status: outcome,
            error: {
              code: 'SMTP_FAILED',
              category: 'network',
              message: failure.message,
              retryable: false,
            },
          };
        },
      );
      const service = new DefaultMailService({
        store,
        logger,
        adapters: resolver({ ...baseAdapter(), sendMessage }),
        outbox: { kick: vi.fn() },
      });
      const result = await service.sendMessage(
        { actorId: 'user-1' },
        {
          accountId: ACCOUNT_ID,
          identityId: IDENTITY_ID,
          to: [{ address: 'recipient@example.com' }],
          subject: 'Test',
          text: 'Body',
          idempotencyKey: 'failed-send',
        },
      );
      expect(logger.error).toHaveBeenCalledWith(
        expect.objectContaining({
          event: 'mail.send.result',
          submissionId: result.id,
          status: outcome === 'failed' ? 'failed' : 'unknown',
          errorCode:
            outcome === 'throw' ? 'MAIL_SEND_RESULT_UNKNOWN' : 'SMTP_FAILED',
        }),
        expect.any(String),
      );
      if (outcome === 'throw')
        expect(logger.error).toHaveBeenCalledWith(
          expect.objectContaining({
            event: 'mail.send.exception',
            err: mailLogError(failure),
          }),
          expect.any(String),
        );
    },
  );

  it.each([true, false])(
    'logs synchronization failure with retryable=%s after saving its state',
    async (retryable) => {
      vi.spyOn(Math, 'random').mockReturnValue(0);
      const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
      const provider = {
        ...baseAdapter(),
        getCurrentSyncCursor: async () => ({
          ok: false as const,
          error: {
            code: 'SYNC_FAILED',
            category: 'network' as const,
            message: 'Provider unavailable',
            retryable,
            retryAfterMs: 1234,
          },
        }),
        listMessages: async () => ({
          ok: true as const,
          value: { messages: [] },
        }),
      };
      const run = await store.createSyncRun({
        id: FAILED_SYNC_RUN_ID,
        accountId: ACCOUNT_ID,
        requestedBy: 'user-1',
        mode: 'initial',
        policy: {
          receivedAfter: '2026-09-01T00:00:00.000Z',
          batchSize: 10,
        },
      });
      const operation = new SyncMailboxOperation({
        store,
        adapters: resolver(provider),
        logger,
      });
      await operation.execute({
        syncRunId: run.id,
        expectedRevision: run.revision,
        expectedPhase: run.phase,
      });
      expect(await store.getSyncRun(run.id)).toMatchObject({
        status: retryable ? 'pending' : 'failed',
      });
      expect(logger[retryable ? 'warn' : 'error']).toHaveBeenCalledWith(
        expect.objectContaining({
          event: retryable ? 'mail.sync.retry_scheduled' : 'mail.sync.failed',
          accountId: ACCOUNT_ID,
          syncRunId: run.id,
          errorCode: 'SYNC_FAILED',
          retryable,
          durationMs: expect.any(Number),
          ...(retryable ? { retryAfterMs: 1234 } : {}),
        }),
        expect.any(String),
      );
    },
  );

  it('logs persisted synchronization completion with counts', async () => {
    const logger = { info: vi.fn(), warn: vi.fn() };
    const provider: MailProviderAdapter = {
      ...baseAdapter(),
      getCurrentSyncCursor: async () => ({
        ok: true,
        value: { value: 'initial' },
      }),
      listMessages: async () => ({
        ok: true,
        value: { messages: [message('logged-message', 'Secret subject')] },
      }),
      listChanges: async () => ({
        ok: true,
        value: {
          messages: [],
          deletedProviderMessageIds: [],
          nextCursor: { value: 'next' },
          hasMore: false,
        },
      }),
    };
    let run = await store.createSyncRun({
      id: COMPLETED_SYNC_RUN_ID,
      accountId: ACCOUNT_ID,
      requestedBy: 'user-1',
      mode: 'initial',
      policy: {
        receivedAfter: '2026-09-01T00:00:00.000Z',
        batchSize: 10,
      },
    });
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime('2026-09-02T00:00:00.000Z');
    const committedRevisions: number[] = [];
    const loggedAfterCommit: boolean[] = [];
    const commit = store.commitSyncStep.bind(store);
    vi.spyOn(store, 'commitSyncStep').mockImplementation(async (input) => {
      const result = await commit(input);
      committedRevisions.push(result.revision);
      vi.setSystemTime(Date.now() + 25);
      return result;
    });
    logger.info.mockImplementation((data) => {
      if (
        data.event === 'mail.sync.progress' ||
        data.event === 'mail.sync.completed'
      ) {
        loggedAfterCommit.push(
          committedRevisions.includes(data.revision) &&
            data.committedAt === new Date().toISOString(),
        );
      }
    });
    const operation = new SyncMailboxOperation({
      store,
      adapters: resolver(provider),
      logger,
    });
    for (let step = 0; step < 3; step += 1) {
      await operation.execute({
        syncRunId: run.id,
        expectedRevision: run.revision,
        expectedPhase: run.phase,
      });
      run = (await store.getSyncRun(run.id))!;
    }
    expect(run.status).toBe('completed');
    expect(committedRevisions).toHaveLength(3);
    expect(loggedAfterCommit).toEqual([true, true, true]);
    expect(
      logger.info.mock.calls
        .filter(([data]) => data.committedAt)
        .map(([data]) => data.commitDurationMs),
    ).toEqual([25, 25, 25]);
    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'mail.sync.started',
        claimedAt: '2026-09-02T00:00:00.000Z',
        claimDurationMs: 0,
      }),
      expect.any(String),
    );
    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'mail.sync.progress',
        importedMessages: 1,
        previousPhase: 'history',
        previousRevision: 1,
        committedAt: '2026-09-02T00:00:00.050Z',
      }),
      expect.any(String),
    );
    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'mail.sync.completed',
        syncRunId: run.id,
        status: 'completed',
        processedMessages: 1,
      }),
      expect.any(String),
    );
    expect(JSON.stringify(logger.info.mock.calls)).not.toContain(
      'Secret subject',
    );
  });

  it('preserves background exception details even if the logging transport fails', async () => {
    const error = new Error('outbox database unavailable');
    const logger = { error: vi.fn() };
    vi.spyOn(store, 'claimOutbox').mockRejectedValue(error);
    executor = await InlineJobExecutor.ready();
    runtime = createMailRuntime({
      store,
      adapters: resolver(baseAdapter()),
      executor,
      logger,
    });
    runtime.kick();
    await vi.waitFor(() =>
      expect(logger.error).toHaveBeenCalledWith(
        { err: mailLogError(error) },
        'Mail Outbox Relay failed.',
      ),
    );
    logger.error.mockImplementation(() => {
      throw new Error('transport failed');
    });
    runtime.kick();
    await vi.waitFor(() => expect(logger.error).toHaveBeenCalledTimes(2));
    await expect(runtime.close()).resolves.toBeUndefined();
  });

  // MAIL-SEND-009/010 and MAIL-BULK-003: idempotent and scheduled delivery.
  it('sends once for a repeated idempotency key', async () => {
    const sendMessage = vi.fn<MailProviderAdapter['sendMessage']>(async () => ({
      status: 'accepted',
      providerMessageId: 'provider-sent-1',
    }));
    const adapters = resolver({ ...baseAdapter(), sendMessage });
    const service = new DefaultMailService({
      store,
      adapters,
      outbox: { kick: vi.fn() },
    });
    const input = {
      accountId: ACCOUNT_ID,
      identityId: IDENTITY_ID,
      to: [{ address: 'recipient@example.com' }],
      subject: 'Hello',
      text: 'Mail body',
      idempotencyKey: 'request-1',
    } as const;

    const first = await service.sendMessage({ actorId: 'user-1' }, input);
    const second = await service.sendMessage({ actorId: 'user-1' }, input);
    const accounts = await service.listAccounts({ actorId: 'user-1' });

    expect(first).toMatchObject({
      status: 'accepted',
      providerMessageId: 'provider-sent-1',
    });
    expect(second).toEqual(first);
    expect(sendMessage).toHaveBeenCalledTimes(1);
    expect(accounts[0]).not.toHaveProperty('credentialReference');
    await expect(
      service.listSubmissions({ actorId: 'user-1' }),
    ).resolves.toMatchObject([
      {
        id: first.id,
        accountId: ACCOUNT_ID,
        status: 'accepted',
        providerMessageId: 'provider-sent-1',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      },
    ]);
  });

  it('persists partial acceptance in scheduled-send history and never resends accepted recipients', async () => {
    const recipientError = {
      code: 'SMTP_RECIPIENTS_REJECTED',
      message: 'Private server detail',
      category: 'recipient' as const,
      retryable: false,
      recipients: {
        accepted: ['first@example.com'],
        rejected: ['second@example.com'],
      },
    };
    const sendMessage = vi
      .fn<NonNullable<MailProviderAdapter['sendMessage']>>()
      .mockResolvedValue({
        status: 'accepted',
        providerMessageId: 'partial-id',
        recipientError,
      });
    const adapters = resolver({ ...baseAdapter(), sendMessage });
    const service = new DefaultMailService({ store, adapters });
    const input = {
      accountId: ACCOUNT_ID,
      identityId: IDENTITY_ID,
      to: [{ address: 'first@example.com' }, { address: 'second@example.com' }],
      subject: 'Partial',
      text: 'Body',
      idempotencyKey: 'partial',
      scheduledAt: '2099-01-01T00:00:00Z',
    };
    const queued = await service.sendMessage({ actorId: 'user-1' }, input);
    const scheduled = await store.getScheduledSubmission(queued.id);
    await new SendMailOperation({ store, adapters }).execute(
      { actorId: 'user-1' },
      scheduled!.input,
      { scheduledDelivery: true },
    );
    const retried = await service.sendMessage({ actorId: 'user-1' }, input);
    expect(retried).toMatchObject({
      status: 'accepted',
      error: {
        code: 'SMTP_RECIPIENTS_REJECTED',
        recipients: recipientError.recipients,
      },
    });
    expect(retried.error).not.toHaveProperty('message');
    expect(sendMessage).toHaveBeenCalledTimes(1);
    const [log] = await service.listSubmissions({ actorId: 'user-1' });
    expect(log).toMatchObject({
      status: 'accepted',
      canRetry: false,
      error: { retryable: false, recipients: recipientError.recipients },
    });
    await expect(
      service.retrySubmission({ actorId: 'user-1' }, queued.id),
    ).rejects.toThrow();
  });

  it.each(['accepted', 'failed', 'unknown', 'edited'] as const)(
    'consumes the source draft when the batch is queued (%s)',
    async (outcome) => {
      const sendMessage = vi.fn<MailProviderAdapter['sendMessage']>(
        async () => ({ status: 'accepted', providerMessageId: 'sent-first' }),
      );
      const adapters = resolver({
        ...baseAdapter(),
        capabilities: { ...baseAdapter().capabilities, drafts: false },
        sendMessage,
      });
      const service = new DefaultMailService({
        store,
        adapters,
        outbox: { kick: vi.fn() },
      });
      const base = {
        accountId: ACCOUNT_ID,
        identityId: IDENTITY_ID,
        to: [{ address: 'one@example.com' }],
        subject: 'Batch',
        text: 'Body',
        idempotencyKey: 'draft-batch',
      };
      const draft = await service.saveDraft({ actorId: 'user-1' }, base);
      const input = {
        ...base,
        recipients: [...base.to, { address: 'two@example.com' }],
        sourceDraftMessageId: draft.id,
        idempotencyKey: 'batch',
      };
      const tasks = await service.sendBulk({ actorId: 'user-1' }, input);
      expect(await service.sendBulk({ actorId: 'user-1' }, input)).toEqual(
        tasks,
      );
      const operation = new SendMailOperation({ store, adapters });
      const first = await store.getScheduledSubmission(tasks[0].id);
      await operation.execute({ actorId: 'user-1' }, first!.input, {
        scheduledDelivery: true,
      });
      expect(
        await store.getMessage('user-1', ACCOUNT_ID, draft.id),
      ).toBeUndefined();
      if (outcome === 'edited')
        await expect(
          service.saveDraft(
            { actorId: 'user-1' },
            { ...base, draftMessageId: draft.id, text: 'New edits' },
          ),
        ).rejects.toThrow(/not found/);
      if (outcome === 'failed' || outcome === 'unknown')
        sendMessage.mockResolvedValue({
          status: outcome,
          error: {
            code: 'TEST',
            message: 'Delivery unavailable',
            category: 'network',
            retryable: false,
          },
        });
      const second = await store.getScheduledSubmission(tasks[1].id);
      await operation.execute({ actorId: 'user-1' }, second!.input, {
        scheduledDelivery: true,
      });
      const remaining = await store.getMessage('user-1', ACCOUNT_ID, draft.id);
      expect(remaining).toBeUndefined();
    },
  );

  it('restores reply headers after saving and reopening a draft twice', async () => {
    const parent = await store.saveMessage(ACCOUNT_ID, {
      ...message('parent', 'Original'),
      internetMessageId: '<parent@example.com>',
      references: ['<root@example.com>'],
      providerConversationId: 'thread-1',
    });
    const sendMessage = vi.fn<MailProviderAdapter['sendMessage']>(async () => ({
      status: 'accepted',
      providerMessageId: 'sent-reply',
    }));
    const adapters = resolver({
      ...baseAdapter(),
      capabilities: { ...baseAdapter().capabilities, drafts: false },
      sendMessage,
    });
    const service = new DefaultMailService({ store, adapters });
    const base = {
      accountId: ACCOUNT_ID,
      identityId: IDENTITY_ID,
      to: [{ address: 'recipient@example.com' }],
      subject: 'Re: Original',
      text: 'Reply',
      idempotencyKey: 'reply-draft',
    };
    const first = await service.saveDraft(
      { actorId: 'user-1' },
      { ...base, inReplyToMessageId: parent.id },
    );
    const reopened = await service.saveDraft(
      { actorId: 'user-1' },
      { ...base, draftMessageId: first.id, text: 'Edited reply' },
    );
    expect(reopened.draftSource?.replyToMessageId).toBe(parent.id);
    sendMessage.mockResolvedValueOnce({
      status: 'failed',
      error: {
        code: 'REJECTED',
        category: 'recipient',
        retryable: false,
        message: 'Rejected',
      },
    });
    const refused = await service.sendMessage(
      { actorId: 'user-1' },
      {
        ...base,
        draftMessageId: reopened.id,
        idempotencyKey: 'refused-reply',
        to: [{ address: 'missing@example.test' }],
      },
    );
    expect(refused.status).toBe('failed');
    expect(
      (await store.getMessage('user-1', ACCOUNT_ID, reopened.id))?.draftSource
        ?.replyToMessageId,
    ).toBe(parent.id);
    await service.sendMessage(
      { actorId: 'user-1' },
      { ...base, draftMessageId: reopened.id, text: 'Final reply' },
    );
    expect(sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.objectContaining({
          text: 'Final reply',
          inReplyTo: '<parent@example.com>',
          references: ['<root@example.com>', '<parent@example.com>'],
          replyToProviderMessageId: 'parent',
        }),
      }),
    );
    expect(
      await store.getMessage('user-1', ACCOUNT_ID, first.id),
    ).toBeUndefined();
  });

  it.each([
    'direct',
    'draft',
    'resend',
    'scheduled',
    'retry',
    'missing',
    'oversize',
    'bulk',
  ])(
    'snapshots IMAP forward attachments before submission (%s)',
    async (mode) => {
      await store.saveAccount({
        ...account(),
        provider: { type: 'imap-smtp', name: 'imap' },
      });
      await store.saveFolder(ACCOUNT_ID, {
        providerFolderId: 'sent',
        name: 'Sent',
        kind: 'folder',
        type: 'sent',
      });
      const actor = { actorId: 'user-1' };
      const file = {
        fileName: '交付说明.txt',
        contentType: 'text/plain',
        size: 12,
        inline: false,
      };
      const source = await store.saveMessage(ACCOUNT_ID, {
        ...message('parent', 'Original'),
        attachments: [
          { ...file, providerAttachmentId: 'one' },
          { ...file, providerAttachmentId: 'two' },
          {
            ...file,
            providerAttachmentId: 'image',
            inline: true,
            contentId: 'logo',
            contentType: 'image/png',
            fileName: 'logo.png',
          },
        ],
      });
      const bytes = new Map<string, string>();
      const outboundAttachments: MailOutboundAttachmentStorage = {
        create: async (userId, input) => {
          const id = randomUUID();
          bytes.set(id, await new Response(input.stream).text());
          const record = {
            id,
            userId,
            disk: 'local',
            key: id,
            fileName: input.fileName,
            contentType: input.contentType,
            size: input.size,
            createdAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 86400000).toISOString(),
          };
          await store.createOutboundAttachment(record);
          return record;
        },
        open: async (userId, id) => ({
          attachment: (await store.getOutboundAttachment(userId, id))!,
          stream: streamOf(bytes.get(id)!),
        }),
      };
      const manual = await outboundAttachments.create(actor.actorId, {
        ...file,
        size: mode === 'oversize' ? 25 * 1024 * 1024 : 3,
        stream: streamOf('new'),
      });
      const getAttachment = vi.fn<
        NonNullable<MailProviderAdapter['getAttachment']>
      >(async (_, id) => {
        if (mode === 'missing') throw new Error('Unavailable');
        return { ok: true, value: { ...file, stream: streamOf(id) } };
      });
      const sendMessage = vi.fn<MailProviderAdapter['sendMessage']>(
        async () => ({ status: 'accepted', providerMessageId: 'forwarded' }),
      );
      if (mode === 'retry' || mode === 'resend')
        sendMessage.mockResolvedValueOnce({
          status: 'failed',
          error: {
            code: 'TEMP',
            category: 'network',
            retryable: true,
            message: 'Temporary',
          },
        });
      const deps = {
        store,
        adapters: resolver({ ...baseAdapter(), getAttachment, sendMessage }),
        outboundAttachments,
      };
      const service = new DefaultMailService(deps);
      const input = {
        accountId: ACCOUNT_ID,
        identityId: IDENTITY_ID,
        to: [{ address: 'recipient@example.com' }],
        subject: 'Forward',
        text: 'Comment',
        html: '<img src="cid:logo">',
        forwardOfMessageId: source.id,
        idempotencyKey: 'forward-test',
      };
      const extend = vi.spyOn(store, 'extendOutboundAttachments');
      if (mode === 'bulk') {
        const batch = {
          ...input,
          recipients: ['a', 'b', 'c'].map((name) => ({
            address: name + '@example.com',
          })),
        };
        const queue = vi.spyOn(store, 'createScheduledSubmission');
        const failure = new Error('Transfer interrupted');
        getAttachment
          .mockResolvedValueOnce({
            ok: true,
            value: { ...file, stream: streamOf('one') },
          })
          .mockRejectedValueOnce(failure);
        await expect(service.sendBulk(actor, batch)).rejects.toMatchObject({
          cause: failure,
        });
        expect(queue).not.toHaveBeenCalled();
        getAttachment.mockClear();
        const submissions = await service.sendBulk(actor, batch);
        expect(getAttachment).toHaveBeenCalledTimes(3);
        expect(submissions).toHaveLength(3);
        const scheduled = await Promise.all(
          submissions.map((item) => store.getScheduledSubmission(item.id)),
        );
        expect(scheduled.map((item) => item!.input.to)).toEqual(
          batch.recipients.map((recipient) => [recipient]),
        );
        const ids = scheduled[0]!.input.attachmentIds;
        expect(ids).toHaveLength(3);
        for (const item of scheduled)
          expect(item!.input.attachmentIds).toEqual(ids);
        expect(await service.sendBulk(actor, batch)).toEqual(submissions);
        expect(getAttachment).toHaveBeenCalledTimes(3);
        return;
      }
      const draft =
        mode === 'draft' ||
        mode === 'resend' ||
        mode === 'missing' ||
        mode === 'oversize'
          ? await service.saveDraft(actor, input)
          : undefined;
      const sending = service.sendMessage(actor, {
        ...input,
        attachmentIds: [manual.id],
        draftMessageId: draft?.id,
        forwardOfMessageId: draft ? undefined : source.id,
        scheduledAt: mode === 'scheduled' ? '2099-01-01T00:00:00Z' : undefined,
      });
      if (mode === 'missing' || mode === 'oversize') {
        await expect(sending).rejects.toThrow(
          mode === 'missing' ? /original attachment/ : /25 MB/,
        );
        expect(extend).not.toHaveBeenCalled();
        expect(sendMessage).not.toHaveBeenCalled();
        expect(
          await store.getMessage(actor.actorId, ACCOUNT_ID, draft!.id),
        ).toMatchObject({ text: 'Comment' });
        return;
      }
      const submission = await sending;
      if (mode === 'resend') {
        expect(submission.status).toBe('failed');
        expect(
          (await store.getMessage(actor.actorId, ACCOUNT_ID, draft!.id))
            ?.draftSource?.forwardOfMessageId,
        ).toBe(source.id);
        await service.sendMessage(actor, {
          ...input,
          forwardOfMessageId: undefined,
          draftMessageId: draft!.id,
          attachmentIds: [manual.id],
          idempotencyKey: 'corrected-forward',
        });
      }
      if (mode === 'retry') await service.retrySubmission(actor, submission.id);
      if (mode === 'scheduled' || mode === 'retry') {
        getAttachment.mockRejectedValue(new Error('Source deleted'));
        const scheduled = await store.getScheduledSubmission(submission.id);
        await new SendMailOperation(deps).execute(actor, scheduled!.input, {
          scheduledDelivery: true,
        });
      }
      expect(sendMessage).toHaveBeenCalledTimes(
        mode === 'retry' || mode === 'resend' ? 2 : 1,
      );
      const sent = sendMessage.mock.calls.at(-1)![0].message.attachments;
      expect(sent).toHaveLength(4);
      expect(sent.find((item) => item.inline)).toMatchObject({
        contentId: 'logo',
        size: 5,
      });
      expect(
        (
          await Promise.all(
            sent.map(async (item) => new Response(await item.open()).text()),
          )
        ).sort(),
      ).toEqual(['image', 'new', 'one', 'two']);
      const copy = (await store.listMessages(actor.actorId, {})).items.find(
        (item) => item.providerMessageId === 'forwarded',
      );
      expect(
        (await store.getMessage(actor.actorId, ACCOUNT_ID, copy!.id))
          ?.attachments,
      ).toHaveLength(4);
    },
  );

  it.each(['gmail', 'microsoft'])(
    'retains the %s forward source through scheduled delivery and retry',
    async (type) => {
      await store.saveAccount({ ...account(), provider: { type, name: type } });
      const parent = await store.saveMessage(
        ACCOUNT_ID,
        message('forward-parent', 'Original'),
      );
      const sendMessage = vi
        .fn<MailProviderAdapter['sendMessage']>()
        .mockResolvedValueOnce({
          status: 'failed',
          error: {
            code: 'TEMP',
            category: 'network',
            retryable: true,
            message: 'Temporary',
          },
        })
        .mockResolvedValue({
          status: 'accepted',
          providerMessageId: 'sent-forward',
        });
      const adapters = resolver({ ...baseAdapter(), sendMessage });
      const service = new DefaultMailService({ store, adapters });
      const actor = { actorId: 'user-1' };
      const queued = await service.sendMessage(actor, {
        accountId: ACCOUNT_ID,
        identityId: IDENTITY_ID,
        to: [{ address: 'recipient@example.com' }],
        subject: 'Fwd: Original',
        text: 'Comment',
        forwardOfMessageId: parent.id,
        idempotencyKey: 'scheduled-forward',
        scheduledAt: '2099-01-01T00:00:00Z',
      });
      const deliver = async () =>
        new SendMailOperation({ store, adapters }).execute(
          actor,
          (await store.getScheduledSubmission(queued.id))!.input,
          { scheduledDelivery: true },
        );
      await deliver();
      expect
        .soft(sendMessage.mock.calls[0]?.[0].message.forwardOfProviderMessageId)
        .toBe('forward-parent');
      await service.retrySubmission(actor, queued.id);
      await deliver();
      expect(
        sendMessage.mock.calls[1]?.[0].message.forwardOfProviderMessageId,
      ).toBe('forward-parent');
    },
  );

  it('preserves a reopened forward source without requesting duplicate quoted content', async () => {
    const parent = await store.saveMessage(
      ACCOUNT_ID,
      message('forward-parent', 'Original'),
    );
    const sendMessage = vi.fn<MailProviderAdapter['sendMessage']>(async () => ({
      status: 'accepted',
      providerMessageId: 'sent-forward',
    }));
    const adapters = resolver({
      ...baseAdapter(),
      capabilities: { ...baseAdapter().capabilities, drafts: false },
      sendMessage,
    });
    const service = new DefaultMailService({ store, adapters });
    const input = {
      accountId: ACCOUNT_ID,
      identityId: IDENTITY_ID,
      to: [{ address: 'recipient@example.com' }],
      subject: 'Fwd: Original',
      text: 'Comment and quoted body',
      forwardOfMessageId: parent.id,
      forwardBodyIncluded: true,
      idempotencyKey: 'forward-draft',
    };
    const first = await service.saveDraft({ actorId: 'user-1' }, input);
    const { forwardOfMessageId: _source, ...reopenedInput } = input;
    const reopened = await service.saveDraft(
      { actorId: 'user-1' },
      { ...reopenedInput, draftMessageId: first.id },
    );
    expect(reopened.draftSource?.forwardOfMessageId).toBe(parent.id);
    await service.sendMessage(
      { actorId: 'user-1' },
      {
        ...reopenedInput,
        forwardBodyIncluded: undefined,
        draftMessageId: first.id,
      },
    );
    expect(sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.objectContaining({
          forwardOfProviderMessageId: 'forward-parent',
          forwardBodyIncluded: true,
          text: input.text,
        }),
      }),
    );
  });

  it('keeps a slow send leased until the provider returns and stops renewing on acceptance', async () => {
    vi.useFakeTimers({ now: new Date() });
    const entered = Promise.withResolvers<void>();
    const release = Promise.withResolvers<void>();
    const service = new DefaultMailService({
      store,
      adapters: resolver({
        ...baseAdapter(),
        sendMessage: async () => {
          entered.resolve();
          await release.promise;
          return { status: 'accepted', providerMessageId: 'slow-send' };
        },
      }),
    });
    const renew = vi.spyOn(store, 'renewSubmissionLease');
    const sending = service.sendMessage(
      { actorId: 'user-1' },
      {
        accountId: ACCOUNT_ID,
        identityId: IDENTITY_ID,
        to: [{ address: 'recipient@example.com' }],
        subject: 'Slow',
        text: 'Body',
        idempotencyKey: 'slow-send',
      },
    );
    await entered.promise;
    await vi.advanceTimersByTimeAsync(40000);
    expect(renew).toHaveBeenCalledOnce();
    await renew.mock.results[0].value;
    expect(
      await store.recoverExpiredSubmissions(
        new Date(Date.now() + 85000).toISOString(),
      ),
    ).toBe(0);
    release.resolve();
    await expect(sending).resolves.toMatchObject({ status: 'accepted' });
    await vi.advanceTimersByTimeAsync(40000);
    expect(renew).toHaveBeenCalledOnce();
  });

  it('reuses persisted schedule times when a bulk request is retried', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-09-08T00:00:00.000Z'));
    const service = new DefaultMailService({
      store,
      adapters: resolver(baseAdapter()),
      outbox: { kick: vi.fn() },
    });
    const input = {
      accountId: ACCOUNT_ID,
      identityId: IDENTITY_ID,
      recipients: [
        { address: 'first@example.com' },
        { address: 'second@example.com' },
      ],
      subject: 'Private update',
      text: 'Mail body',
      idempotencyKey: 'bulk-request-1',
    } as const;

    const first = await service.sendBulk({ actorId: 'user-1' }, input);
    vi.setSystemTime(new Date('2026-09-08T00:01:00.000Z'));
    const second = await service.sendBulk({ actorId: 'user-1' }, input);

    expect(second).toEqual(first);
    expect(first).toHaveLength(2);
    expect(first.every((submission) => submission.status === 'pending')).toBe(
      true,
    );
  });

  it('records old invalid scheduled recipients as a nonretryable input failure without resolving a provider', async () => {
    const adapters = { resolve: vi.fn(async () => baseAdapter()) };
    executor = await InlineJobExecutor.ready();
    runtime = createMailRuntime({ store, adapters, executor });
    const service = new DefaultMailService({
      store,
      adapters,
      outbox: runtime,
    });
    const submission = await service.sendMessage(
      { actorId: 'user-1' },
      {
        accountId: ACCOUNT_ID,
        identityId: IDENTITY_ID,
        to: [{ address: 'recipient@example.com' }],
        subject: 'Legacy recipient validation',
        text: 'Body',
        scheduledAt: new Date(Date.now() + 60_000).toISOString(),
        idempotencyKey: 'old-invalid-input',
      },
    );
    const getScheduled = store.getScheduledSubmission.bind(store);
    vi.spyOn(store, 'getScheduledSubmission').mockImplementation(async (id) => {
      const saved = await getScheduled(id);
      return saved
        ? {
            ...saved,
            input: {
              ...saved.input,
              to: [{ address: 'Old Name <recipient@example.com>' }],
            },
          }
        : undefined;
    });
    const due = await store.claimOutbox(
      new Date(Date.now() + 61_000).toISOString(),
      'due-lease',
      new Date(Date.now() + 90_000).toISOString(),
      1,
    );
    await store.releaseOutbox(
      due[0].id,
      due[0].leaseToken ?? '',
      new Date().toISOString(),
    );
    adapters.resolve.mockClear();
    await runtime.publishPending();
    expect(adapters.resolve).not.toHaveBeenCalled();
    expect(
      await store.getSubmissionByIdempotencyKey(
        ACCOUNT_ID,
        'old-invalid-input',
      ),
    ).toMatchObject({
      id: submission.id,
      status: 'failed',
      error: {
        code: 'INVALID_MAIL_REQUEST',
        category: 'content',
        retryable: false,
      },
    });
  });

  it('persists a scheduled message and sends it only after its due time', async () => {
    const sendMessage = vi.fn<MailProviderAdapter['sendMessage']>(async () => ({
      status: 'accepted',
      providerMessageId: 'provider-scheduled-1',
    }));
    const adapters = resolver({ ...baseAdapter(), sendMessage });
    executor = await InlineJobExecutor.ready();
    runtime = createMailRuntime({
      store,
      adapters,
      executor,
    });
    const service = new DefaultMailService({
      store,
      adapters,
      outbox: runtime,
    });
    const signature = await service.saveSignature(
      { actorId: 'user-1' },
      {
        accountId: ACCOUNT_ID,
        name: 'Scheduled',
        text: 'Original signature',
      },
    );
    const scheduledAt = new Date(Date.now() + 60_000).toISOString();

    const submission = await service.sendMessage(
      { actorId: 'user-1' },
      {
        accountId: ACCOUNT_ID,
        identityId: IDENTITY_ID,
        signatureId: signature.id,
        to: [{ address: 'recipient@example.com' }],
        subject: 'Later',
        text: 'Scheduled body',
        scheduledAt,
        idempotencyKey: 'scheduled-request-1',
      },
    );

    expect(submission).toMatchObject({ status: 'pending', scheduledAt });
    await service.saveSignature(
      { actorId: 'user-1' },
      {
        id: signature.id,
        accountId: ACCOUNT_ID,
        name: signature.name,
        text: 'Changed after scheduling',
      },
    );
    await runtime.publishPending();
    expect(sendMessage).not.toHaveBeenCalled();
    const due = await store.claimOutbox(
      new Date(Date.now() + 61_000).toISOString(),
      'due-lease',
      new Date(Date.now() + 90_000).toISOString(),
      1,
    );
    expect(due).toHaveLength(1);
    expect(due[0]).toMatchObject({
      type: 'sendScheduledMail',
      aggregateId: submission.id,
    });
    await store.releaseOutbox(
      due[0].id,
      due[0].leaseToken ?? '',
      new Date().toISOString(),
    );
    await runtime.publishPending();

    expect(sendMessage).toHaveBeenCalledTimes(1);
    expect(sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.objectContaining({
          text: 'Scheduled body\n\n-- \nOriginal signature',
        }),
      }),
    );
    await expect(
      service.listSubmissions({ actorId: 'user-1' }),
    ).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: submission.id,
          status: 'accepted',
          providerMessageId: 'provider-scheduled-1',
        }),
      ]),
    );
  });

  it('bounds scheduled retries and deduplicates repeated delivery of a failed job', async () => {
    executor = await InlineJobExecutor.ready();
    const sendMessage = vi.fn(baseAdapter().sendMessage);
    const adapters = resolver({ ...baseAdapter(), sendMessage });
    runtime = createMailRuntime({ store, adapters, executor });
    const service = new DefaultMailService({
      store,
      adapters,
      outbox: { kick: vi.fn() },
    });
    const scheduledAt = new Date(Date.now() + 60000).toISOString();
    const scheduled = await service.sendMessage(
      { actorId: 'user-1' },
      {
        accountId: ACCOUNT_ID,
        identityId: IDENTITY_ID,
        to: [{ address: 'recipient@example.com' }],
        subject: 'Retries',
        text: 'body',
        scheduledAt,
        idempotencyKey: 'bounded',
      },
    );
    vi.spyOn(store, 'claimSubmission').mockRejectedValue(
      new Error('temporary failure'),
    );
    for (let attempt = 0; attempt < 4; attempt++) {
      const events = await store.claimOutbox(
        '2098-01-01T00:00:00.000Z',
        randomUUID(),
        '2099-01-01T00:00:00.000Z',
        10,
      );
      expect(events).toHaveLength(1);
      const event = events[0];
      await store.releaseOutbox(
        event.id,
        event.leaseToken!,
        new Date().toISOString(),
      );
      await runtime.publishPending();
      if (!attempt)
        await store.retryScheduledSubmission(
          { version: 1, submissionId: scheduled.id, eventId: event.id },
          scheduledAt,
        );
    }
    expect(
      (await store.getScheduledSubmission(scheduled.id))?.submission,
    ).toMatchObject({ status: 'failed', error: { retryable: true } });
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it('runs a due scheduled message on the memory jobs backend once started', async () => {
    const storagePath = await mkdtemp(join(tmpdir(), 'mail-jobs-'));
    const jobs = createJobExecutorService(undefined, {
      appName: 'mail-test',
      storagePath,
    });
    const memoryExecutor = jobs.getJobExecutor('@nocobase/app-plugin-mail');
    try {
      const sendMessage = vi.fn<MailProviderAdapter['sendMessage']>(
        async () => ({
          status: 'accepted',
          providerMessageId: 'provider-memory-jobs-1',
        }),
      );
      const adapters = resolver({ ...baseAdapter(), sendMessage });
      runtime = createMailRuntime({
        store,
        adapters,
        executor: memoryExecutor,
        relayIntervalMs: 10,
      });
      const service = new DefaultMailService({
        store,
        adapters,
        outbox: runtime,
      });
      await runtime.start();
      const submission = await service.sendMessage(
        { actorId: 'user-1' },
        {
          accountId: ACCOUNT_ID,
          identityId: IDENTITY_ID,
          to: [{ address: 'recipient@example.com' }],
          subject: 'Later',
          text: 'Scheduled body',
          scheduledAt: new Date(Date.now() + 60_000).toISOString(),
          idempotencyKey: 'scheduled-memory-jobs-1',
        },
      );
      const due = await store.claimOutbox(
        new Date(Date.now() + 61_000).toISOString(),
        'due-lease',
        new Date(Date.now() + 90_000).toISOString(),
        1,
      );
      expect(due).toHaveLength(1);
      await store.releaseOutbox(
        due[0].id,
        due[0].leaseToken ?? '',
        new Date().toISOString(),
      );

      // This executor runs a job once. A transient pre-claim failure needs another outbox event.
      const claim = vi
        .spyOn(store, 'claimSubmission')
        .mockRejectedValueOnce(new Error('temporary database failure'));
      // The relay only submits the task; the executor runs it after publishing returns.
      await vi.waitFor(
        async () => {
          expect(sendMessage).toHaveBeenCalledTimes(1);
          await expect(
            service.listSubmissions({ actorId: 'user-1' }),
          ).resolves.toEqual(
            expect.arrayContaining([
              expect.objectContaining({
                id: submission.id,
                status: 'accepted',
              }),
            ]),
          );
        },
        { timeout: 15000 },
      );

      expect(claim).toHaveBeenCalledTimes(2);
      await runtime.close();
      await expect(
        memoryExecutor.addJob(
          new (class extends Job<null> {
            public static readonly jobName: string = 'after-close';
            public async execute(): Promise<void> {}
          })(null),
        ),
      ).rejects.toThrow('shut down');
    } finally {
      await runtime?.close();
      await jobs.shutdown();
      await rm(storagePath, { recursive: true, force: true });
    }
  });

  // MAIL-SYNC-003/004/012/013/014: automatic synchronization and Push.
  it('schedules automatic mailbox sync without duplicating an active run', async () => {
    executor = await InlineJobExecutor.ready();
    runtime = createMailRuntime({
      store,
      adapters: resolver(baseAdapter()),
      executor,
      syncBatchSize: 37,
    });

    await expect(runtime.createAutomaticSyncRuns()).resolves.toBe(1);
    await expect(runtime.createAutomaticSyncRuns()).resolves.toBe(0);

    await expect(store.findActiveSyncRun(ACCOUNT_ID)).resolves.toMatchObject({
      accountId: ACCOUNT_ID,
      requestedBy: 'user-1',
      mode: 'initial',
      policy: { batchSize: 37 },
    });
  });

  it('reads the batch size on use and leaves accounts of a disabled Provider alone', async () => {
    executor = await InlineJobExecutor.ready();
    let available = false;
    let batchSize = 37;
    runtime = createMailRuntime({
      store,
      adapters: resolver(baseAdapter()),
      executor,
      syncBatchSize: () => batchSize,
      isProviderAvailable: () => available,
    });

    await expect(runtime.createAutomaticSyncRuns()).resolves.toBe(0);
    available = true;
    batchSize = 50;
    await expect(runtime.createAutomaticSyncRuns()).resolves.toBe(1);
    await expect(store.findActiveSyncRun(ACCOUNT_ID)).resolves.toMatchObject({
      policy: { batchSize: 50 },
    });
  });

  it('waits for the folder selection before automatic or push synchronization', async () => {
    executor = await InlineJobExecutor.ready();
    runtime = createMailRuntime({
      store,
      adapters: resolver(baseAdapter()),
      executor,
      syncBatchSize: 37,
    });
    await store.updateAccountSyncFolders(ACCOUNT_ID, []);

    await expect(runtime.createAutomaticSyncRuns()).resolves.toBe(0);
    await expect(runtime.schedulePushSync(ACCOUNT_ID)).resolves.toBe(false);
    await expect(store.findActiveSyncRun(ACCOUNT_ID)).resolves.toBeUndefined();

    await store.updateAccountSyncFolders(ACCOUNT_ID, ['INBOX']);
    await expect(runtime.createAutomaticSyncRuns()).resolves.toBe(1);
    await expect(store.findActiveSyncRun(ACCOUNT_ID)).resolves.toMatchObject({
      policy: { batchSize: 37, syncFolderIds: ['INBOX'] },
    });
  });

  it.each([
    'recoverSyncRuns',
    'cleanupExpiredAttachments',
    'deleteExpiredAuthorizationTransactions',
    'deleteExpiredCredentials',
    'deletePublishedOutbox',
  ] as const)(
    'continues maintenance and automatic sync after %s fails',
    async (failedTask) => {
      const credentials = createDatabaseMailCredentialVault(database);
      const outboundAttachments = {
        create: vi.fn(),
        open: vi.fn(),
        cleanupExpired: vi.fn(async () => 0),
      };
      const tasks = {
        recoverSyncRuns: vi
          .spyOn(store, 'recoverSyncRuns')
          .mockResolvedValue(0),
        cleanupExpiredAttachments: outboundAttachments.cleanupExpired,
        deleteExpiredAuthorizationTransactions: vi
          .spyOn(store, 'deleteExpiredAuthorizationTransactions')
          .mockResolvedValue(0),
        deleteExpiredCredentials: vi
          .spyOn(credentials, 'deleteExpired')
          .mockResolvedValue(0),
        deletePublishedOutbox: vi
          .spyOn(store, 'deletePublishedOutboxBefore')
          .mockResolvedValue(0),
      };
      const error = new Error('maintenance unavailable');
      tasks[failedTask].mockRejectedValueOnce(error);
      const logger = { error: vi.fn() };
      executor = await InlineJobExecutor.ready();
      runtime = createMailRuntime({
        store,
        adapters: resolver(baseAdapter()),
        executor,
        credentials,
        outboundAttachments,
        logger,
      });
      // Keep created runs pending so we can inspect scheduling independently of delivery.
      vi.spyOn(runtime, 'kick').mockImplementation(() => {});
      const sweep = vi.spyOn(runtime, 'createAutomaticSyncRuns');
      runtime.scheduleAutomaticSync();
      await vi.waitFor(() => expect(sweep).toHaveBeenCalledTimes(1));
      await sweep.mock.results[0]!.value;
      await expect(store.findActiveSyncRun(ACCOUNT_ID)).resolves.toMatchObject({
        accountId: ACCOUNT_ID,
      });
      for (const task of Object.values(tasks))
        expect(task).toHaveBeenCalledTimes(1);
      expect(logger.error).toHaveBeenCalledWith(
        expect.objectContaining({
          event: 'mail.maintenance.failed',
          task: failedTask,
          err: expect.objectContaining({ message: error.message }),
        }),
        'Mail maintenance task failed.',
      );
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      runtime.scheduleAutomaticSync();
      await vi.waitFor(() => expect(sweep).toHaveBeenCalledTimes(2));
      await sweep.mock.results[1]!.value;
      for (const task of Object.values(tasks))
        expect(task).toHaveBeenCalledTimes(2);
      expect(logger.error).toHaveBeenCalledTimes(1);
    },
  );

  it('continues with other accounts when reading one account sync time fails', async () => {
    const second = {
      ...account(),
      id: OTHER_ACCOUNT_ID,
      address: 'second@example.com',
    };
    await store.saveAccount(second);
    vi.spyOn(store, 'listAllAccounts').mockResolvedValue([account(), second]);
    const readSyncTime = vi
      .spyOn(store, 'getLastSyncedAt')
      .mockImplementation(async (accountId) => {
        if (accountId === ACCOUNT_ID)
          throw new Error('account sync time unavailable');
        return undefined;
      });
    const logger = { error: vi.fn() };
    executor = await InlineJobExecutor.ready();
    runtime = createMailRuntime({
      store,
      adapters: resolver(baseAdapter()),
      executor,
      logger,
    });
    vi.spyOn(runtime, 'kick').mockImplementation(() => {});
    await expect(runtime.createAutomaticSyncRuns()).resolves.toBe(1);
    await expect(store.findActiveSyncRun(second.id)).resolves.toMatchObject({
      accountId: second.id,
    });
    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({ accountId: ACCOUNT_ID }),
      'Automatic Mail synchronization could not be scheduled.',
    );
    readSyncTime.mockResolvedValue(undefined);
    await expect(runtime.createAutomaticSyncRuns()).resolves.toBe(1);
    await expect(store.findActiveSyncRun(ACCOUNT_ID)).resolves.toMatchObject({
      accountId: ACCOUNT_ID,
    });
  });

  it('only schedules an automatic sync after the configured interval elapses', () => {
    const now = Date.parse('2026-09-15T00:00:00.000Z');
    expect(
      isAutomaticSyncDue('2026-09-15T00:00:00.000Z', 30 * 60_000, now),
    ).toBe(false);
    expect(
      isAutomaticSyncDue('2026-09-14T23:30:00.000Z', 30 * 60_000, now),
    ).toBe(true);
    expect(isAutomaticSyncDue(undefined, 30 * 60_000, now)).toBe(true);
  });

  it.each([
    {
      intervalMs: 30 * 60_000,
      legacyMinutes: 1,
      elapsedMs: 10 * 60_000,
      expected: 0,
    },
    {
      intervalMs: 60_000,
      legacyMinutes: 45,
      elapsedMs: 2 * 60_000,
      expected: 1,
    },
    {
      intervalMs: undefined,
      legacyMinutes: 1,
      elapsedMs: 2 * 60_000,
      expected: 0,
    },
    {
      intervalMs: undefined,
      legacyMinutes: 45,
      elapsedMs: 6 * 60_000,
      expected: 1,
    },
    { intervalMs: 90_001, legacyMinutes: 45, elapsedMs: 90_000, expected: 0 },
    { intervalMs: 90_001, legacyMinutes: 45, elapsedMs: 90_001, expected: 1 },
  ])(
    'uses config interval $intervalMs instead of the stored account interval $legacyMinutes',
    async ({ intervalMs, legacyMinutes, elapsedMs, expected }) => {
      const now = Date.parse('2026-09-15T00:00:00.000Z');
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(now);
      await store.saveAccount({
        ...account(),
        automaticSyncIntervalMinutes: legacyMinutes,
      });
      vi.spyOn(store, 'getLastSyncedAt').mockResolvedValue(
        new Date(now - elapsedMs).toISOString(),
      );
      executor = await InlineJobExecutor.ready();
      runtime = createMailRuntime({
        store,
        adapters: resolver(baseAdapter()),
        executor,
        automaticSyncIntervalMs: intervalMs,
      });

      await expect(runtime.createAutomaticSyncRuns()).resolves.toBe(expected);
    },
  );

  it('updates account status without changing its legacy sync interval', async () => {
    await store.saveAccount({ ...account(), automaticSyncIntervalMinutes: 45 });
    const service = new DefaultMailService({
      store,
      adapters: resolver(baseAdapter()),
      outbox: { kick: vi.fn() },
    });

    await expect(
      service.updateAccount(
        { actorId: 'user-1' },
        { accountId: ACCOUNT_ID, status: 'suspended' },
      ),
    ).resolves.toMatchObject({ status: 'suspended' });
    await expect(store.getAccount(ACCOUNT_ID)).resolves.toMatchObject({
      automaticSyncIntervalMinutes: 45,
    });
  });

  it.each([false, true])(
    'imports provider signatures without a default and schedules initial sync (signature=%s)',
    async (hasSignature) => {
      const values = new Map<string, unknown>();
      let nextReference = 0;
      const credentials: MailCredentialVault = {
        put: async (value) => {
          const reference = `mail-credential-${++nextReference}`;
          values.set(reference, value);
          return reference;
        },
        get: async <T>(reference: string) => {
          const value = values.get(reference);
          if (value === undefined)
            throw new Error('Mail credential not found.');
          return value as T;
        },
        replace: async (reference, value) => {
          values.set(reference, value);
        },
        getOrRefresh: async <T>(reference, isFresh, refresh) => {
          const value = await credentials.get<T>(reference);
          return isFresh(value) ? value : refresh(value);
        },
        delete: async (reference) => {
          values.delete(reference);
        },
      };
      const microsoft: MailProviderDefinition = {
        type: 'microsoft',
        label: 'Microsoft 365',
        capabilities: baseAdapter().capabilities,
        authorization: {
          start: async () => ({
            ok: true,
            value: {
              authorizationUrl: 'https://login.microsoftonline.com/authorize',
              state: 'provider-state',
            },
          }),
          complete: async () => ({
            ok: true,
            value: {
              address: 'outlook@example.com',
              authorizationSubject: 'outlook-subject',
              identities: hasSignature
                ? [
                    {
                      address: 'outlook@example.com',
                      isPrimary: true,
                      canSend: true,
                      signatureText: 'Provider regards',
                      signatureHtml: '<p>Provider regards</p>',
                    },
                  ]
                : undefined,
              credentialReference: 'mail-account-credential',
              scopes: ['Mail.ReadWrite'],
            },
          }),
        },
        createAdapter: vi.fn(),
      };
      const kick = vi.fn();
      const service = new DefaultMailService({
        store,
        adapters: resolver(baseAdapter()),
        outbox: { kick },
        credentials,
        providerContext: { publicBasePath: '/main', credentials },
        registry: createMailProviderRegistry().register(microsoft),
        resolveProviderConfig: (provider): MailProviderConfig => provider,
      });

      const authorization = await service.startAuthorization(
        { actorId: 'user-1' },
        {
          provider: { type: 'microsoft', name: 'work' },
          redirectUri: 'https://app.example.com/main/mail/oauth/callback',
          initialSyncReceivedAfter: '2026-09-01T00:00:00.000Z',
          browserBinding: 'browser-token',
        },
      );
      const account = await service.completeAuthorization({
        state: authorization.state,
        browserBinding: 'browser-token',
        sessionUserId: 'user-1',
        code: 'authorization-code',
      });

      expect(await store.findActiveSyncRun(account.id)).toMatchObject({
        accountId: account.id,
        requestedBy: 'user-1',
        mode: 'initial',
        policy: { receivedAfter: '2026-09-01T00:00:00.000Z' },
      });
      expect(kick).toHaveBeenCalledTimes(1);
      expect(await store.listSignatures(account.id)).toEqual(
        hasSignature
          ? [
              expect.objectContaining({
                text: 'Provider regards',
                isDefault: false,
              }),
            ]
          : [],
      );
    },
  );

  it('creates and renews push subscriptions during the automatic sweep', async () => {
    const upsertPushSubscription = vi
      .fn<NonNullable<MailProviderAdapter['upsertPushSubscription']>>()
      .mockResolvedValueOnce({
        ok: true,
        value: {
          providerSubscriptionId: 'provider-subscription-1',
          renewAfter: '2099-01-01T00:00:00.000Z',
          expiresAt: '2099-01-02T00:00:00.000Z',
        },
      })
      .mockResolvedValueOnce({
        ok: true,
        value: {
          providerSubscriptionId: 'provider-subscription-1',
          renewAfter: '2099-01-03T00:00:00.000Z',
          expiresAt: '2099-01-04T00:00:00.000Z',
        },
      });
    const close = vi.fn(async () => undefined);
    const deletePushSubscription = vi.fn<
      NonNullable<MailProviderAdapter['deletePushSubscription']>
    >(async () => ({ ok: true, value: undefined }));
    executor = await InlineJobExecutor.ready();
    runtime = createMailRuntime({
      store,
      adapters: resolver({
        ...baseAdapter(),
        capabilities: {
          ...baseAdapter().capabilities,
          pushNotifications: true,
        },
        upsertPushSubscription,
        deletePushSubscription,
        close,
      }),
      executor,
      pushWebhookUrl: 'https://mail.example.com/main/mail/webhooks',
      pushWebhookSecret: 'a'.repeat(32),
    });

    await runtime.createAutomaticSyncRuns();
    expect(upsertPushSubscription).toHaveBeenCalledWith({
      notificationUrl: `https://mail.example.com/main/mail/webhooks/test/test/${'a'.repeat(32)}`,
      clientState: 'a'.repeat(32),
      providerSubscriptionId: undefined,
    });
    await expect(store.getPushSubscription(ACCOUNT_ID)).resolves.toMatchObject({
      providerSubscriptionId: 'provider-subscription-1',
      renewAfter: '2099-01-01T00:00:00.000Z',
    });

    await store.savePushSubscription({
      accountId: ACCOUNT_ID,
      provider: account().provider,
      providerSubscriptionId: 'provider-subscription-1',
      configurationFingerprint: 'stale-fingerprint',
      renewAfter: '2000-01-01T00:00:00.000Z',
      expiresAt: '2000-01-02T00:00:00.000Z',
      updatedAt: '2000-01-01T00:00:00.000Z',
    });
    await runtime.createAutomaticSyncRuns();

    expect(upsertPushSubscription).toHaveBeenLastCalledWith(
      expect.objectContaining({
        providerSubscriptionId: undefined,
      }),
    );
    expect(upsertPushSubscription).toHaveBeenCalledTimes(2);
    expect(deletePushSubscription).toHaveBeenCalledExactlyOnceWith(
      'provider-subscription-1',
    );
    expect(deletePushSubscription.mock.invocationCallOrder[0]).toBeLessThan(
      upsertPushSubscription.mock.invocationCallOrder[1],
    );
    expect(close.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it('stops a recreated same-ID watch when the account is removed during rotation', async () => {
    await store.savePushSubscription({
      accountId: ACCOUNT_ID,
      provider: account().provider,
      providerSubscriptionId: 'user@example.com',
      configurationFingerprint: 'stale-fingerprint',
      renewAfter: '2000-01-01T00:00:00.000Z',
      expiresAt: '2000-01-02T00:00:00.000Z',
      updatedAt: '2000-01-01T00:00:00.000Z',
    });
    const deletePushSubscription = vi.fn<
      NonNullable<MailProviderAdapter['deletePushSubscription']>
    >(async () => ({ ok: true, value: undefined }));
    const upsertPushSubscription = vi.fn<
      NonNullable<MailProviderAdapter['upsertPushSubscription']>
    >(async () => {
      await store.markAccountRemoving(ACCOUNT_ID, 'user-1');
      await drainRemoval(ACCOUNT_ID);
      return {
        ok: true,
        value: {
          providerSubscriptionId: 'user@example.com',
          renewAfter: '2099-01-01T00:00:00.000Z',
          expiresAt: '2099-01-02T00:00:00.000Z',
        },
      };
    });
    executor = await InlineJobExecutor.ready();
    runtime = createMailRuntime({
      store,
      adapters: resolver({
        ...baseAdapter(),
        capabilities: {
          ...baseAdapter().capabilities,
          pushNotifications: true,
        },
        upsertPushSubscription,
        deletePushSubscription,
      }),
      executor,
      pushWebhookUrl: 'https://mail.example.com/main/mail/webhooks',
      pushWebhookSecret: 'a'.repeat(32),
    });

    await runtime.createAutomaticSyncRuns();

    expect(deletePushSubscription).toHaveBeenCalledTimes(2);
    expect(deletePushSubscription).toHaveBeenNthCalledWith(
      1,
      'user@example.com',
    );
    expect(deletePushSubscription).toHaveBeenNthCalledWith(
      2,
      'user@example.com',
    );
    await expect(
      store.getPushSubscription(ACCOUNT_ID),
    ).resolves.toBeUndefined();
  });

  it('preserves a complete subscription for remote cleanup while removal starts', async () => {
    await store.savePushSubscription({
      accountId: ACCOUNT_ID,
      provider: account().provider,
      providerSubscriptionId: 'subscription-before-removal',
      configurationFingerprint: 'removal-fingerprint',
      renewAfter: '2000-01-01T00:00:00.000Z',
      expiresAt: '2099-01-01T00:00:00.000Z',
      updatedAt: '2000-01-01T00:00:00.000Z',
    });
    await store.markAccountRemoving(ACCOUNT_ID, 'user-1');

    await expect(
      store.claimPushSubscriptionMaintenance(
        account(),
        'removal-race-lease',
        new Date().toISOString(),
        new Date(Date.now() + 60_000).toISOString(),
      ),
    ).resolves.toBeUndefined();
    await expect(store.getPushSubscription(ACCOUNT_ID)).resolves.toMatchObject({
      providerSubscriptionId: 'subscription-before-removal',
    });
  });

  it('logs persisted push tokens and actual run creation separately from reused runs and scheduling completion', async () => {
    executor = await InlineJobExecutor.ready();
    const logger = { info: vi.fn() };
    runtime = createMailRuntime({
      store,
      adapters: resolver(baseAdapter()),
      executor,
      logger,
    });
    vi.spyOn(runtime, 'kick').mockImplementation(() => undefined);
    const writes = vi.spyOn(store, 'markPushSyncPending');
    const reads = vi.spyOn(store, 'getSyncRun');
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime('2026-03-02T00:00:00.000Z');
    const create = store.createSyncRun.bind(store);
    vi.spyOn(store, 'createSyncRun').mockImplementation(async (input) => {
      const result = await create(input);
      vi.setSystemTime('2026-03-02T00:00:00.025Z');
      return result;
    });
    const timing = {
      notificationId: 'notification-one',
      receivedAt: '2026-03-02T00:00:00.000Z',
      source: 'exists' as const,
    };
    await expect(
      mailPushTiming.run(timing, () => runtime!.schedulePushSync(ACCOUNT_ID)),
    ).resolves.toBe(true);
    const created = logger.info.mock.calls
      .map(([data]) => data)
      .find((data) => data.event === 'mail.sync.run_created')!;
    expect(created).toMatchObject({
      ...timing,
      created: true,
      requestToken: expect.any(String),
      syncRunId: expect.any(String),
      runCreatedAt: '2026-03-02T00:00:00.000Z',
      observedAt: '2026-03-02T00:00:00.025Z',
    });
    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'mail.sync.push_persisted',
        ...timing,
        requestToken: created.requestToken,
        persistedAt: '2026-03-02T00:00:00.000Z',
      }),
      expect.any(String),
    );
    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'mail.sync.push_scheduled',
        created: true,
        schedulingMs: 25,
        scheduledAt: '2026-03-02T00:00:00.025Z',
      }),
      expect.any(String),
    );
    vi.setSystemTime('2026-03-02T00:00:01.000Z');
    await expect(
      mailPushTiming.run(
        { ...timing, notificationId: 'notification-two' },
        () => runtime!.schedulePushSync(ACCOUNT_ID),
      ),
    ).resolves.toBe(false);
    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'mail.sync.run_reused',
        notificationId: 'notification-two',
        syncRunId: created.syncRunId,
        created: false,
        runCreatedAt: created.runCreatedAt,
        observedAt: '2026-03-02T00:00:01.000Z',
      }),
      expect.any(String),
    );
    expect(writes).toHaveBeenCalledTimes(2);
    expect(reads).not.toHaveBeenCalled(); // Timing adds no run lookup.
    expect(
      logger.info.mock.calls.filter(
        ([data]) => data.event === 'mail.sync.run_created',
      ),
    ).toHaveLength(1);
    expect(JSON.stringify(logger.info.mock.calls)).not.toMatch(
      /user-1|@example|secret:test/,
    );
  });

  it('deduplicates push-triggered synchronization', async () => {
    executor = await InlineJobExecutor.ready();
    runtime = createMailRuntime({
      store,
      adapters: resolver(baseAdapter()),
      executor,
    });

    const active = await store.createSyncRun({
      id: PUSH_SYNC_RUN_ID,
      accountId: ACCOUNT_ID,
      requestedBy: 'user-1',
      mode: 'incremental',
      policy: { maxMessages: 10_000, batchSize: 200 },
    });
    await expect(runtime.schedulePushSync(ACCOUNT_ID)).resolves.toBe(false);
    await store.clearPushSyncPending(ACCOUNT_ID, 'stale-request-token');

    const claimed = await store.claimSyncRun(
      active.id,
      active.revision,
      active.phase,
      'push-race-lease',
      new Date(Date.now() + 30_000).toISOString(),
    );
    if (!claimed) throw new Error('Expected to claim push synchronization.');
    const committed = await store.commitSyncStep({
      run: claimed,
      messages: [],
      phase: 'completed',
      status: 'completed',
      changeCursor: { value: 'after-first-push' },
      createNextTask: false,
    });

    expect(committed).toMatchObject({
      status: 'running',
      phase: 'preparing',
      revision: 1,
    });
    const next = await store.claimOutbox(
      new Date().toISOString(),
      'push-follow-up-outbox',
      new Date(Date.now() + 30_000).toISOString(),
      10,
    );
    expect(next).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          aggregateId: active.id,
          payload: expect.objectContaining({
            expectedRevision: 1,
            expectedPhase: 'preparing',
          }),
        }),
      ]),
    );
  });

  // MAIL-SEND-007, MAIL-CENTER-008/010, and MAIL-ACTION-001/005/007: messages.
  it('resolves a reply against the owned stored message', async () => {
    await store.commitSyncBatch({
      accountId: ACCOUNT_ID,
      folders: [],
      messages: [
        {
          ...message('provider-parent', 'Original'),
          internetMessageId: '<parent@example.com>',
          providerConversationId: 'thread-1',
          references: ['<root@example.com>'],
        },
      ],
      deletedProviderMessageIds: [],
      nextCursor: { value: 'reply-test' },
    });
    const stored = await store.listMessages('user-1', {});
    const sendMessage = vi.fn<MailProviderAdapter['sendMessage']>(async () => ({
      status: 'accepted',
      providerMessageId: 'provider-reply',
    }));
    const service = new DefaultMailService({
      store,
      adapters: resolver({ ...baseAdapter(), sendMessage }),
      outbox: { kick: vi.fn() },
    });

    await service.sendMessage(
      { actorId: 'user-1' },
      {
        accountId: ACCOUNT_ID,
        identityId: IDENTITY_ID,
        to: [{ address: 'recipient@example.com' }],
        subject: 'Re: Original',
        text: 'Reply body',
        inReplyToMessageId: stored.items[0].id,
        idempotencyKey: 'reply-request-1',
      },
    );

    expect(sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.objectContaining({
          inReplyTo: '<parent@example.com>',
          references: ['<root@example.com>', '<parent@example.com>'],
          providerConversationId: 'thread-1',
          replyToProviderMessageId: 'provider-parent',
        }),
      }),
    );
  });

  it('passes the editable forward body to the provider and fingerprints its mode', async () => {
    await store.commitSyncBatch({
      accountId: ACCOUNT_ID,
      folders: [],
      messages: [message('provider-parent', 'Original')],
      deletedProviderMessageIds: [],
      nextCursor: { value: 'forward-test' },
    });
    const stored = await store.listMessages('user-1', {});
    const sendMessage = vi.fn<MailProviderAdapter['sendMessage']>(async () => ({
      status: 'accepted',
      providerMessageId: 'provider-forward',
    }));
    const service = new DefaultMailService({
      store,
      adapters: resolver({ ...baseAdapter(), sendMessage }),
      outbox: { kick: vi.fn() },
    });
    const input = {
      accountId: ACCOUNT_ID,
      identityId: IDENTITY_ID,
      to: [{ address: 'recipient@example.com' }],
      subject: 'Fwd: Original',
      text: 'Edited original',
      forwardOfMessageId: stored.items[0].id,
      forwardBodyIncluded: true,
      idempotencyKey: 'forward-1',
    };
    await service.sendMessage({ actorId: 'user-1' }, input);
    expect(sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.objectContaining({
          text: 'Edited original',
          forwardOfProviderMessageId: 'provider-parent',
          forwardBodyIncluded: true,
        }),
      }),
    );
    await expect(
      service.sendMessage(
        { actorId: 'user-1' },
        { ...input, forwardBodyIncluded: false },
      ),
    ).rejects.toThrow();
  });

  it('loads only summary fields for the mailbox list', async () => {
    await store.commitSyncBatch({
      accountId: ACCOUNT_ID,
      folders: [],
      messages: [
        {
          ...message('provider-summary', 'Summary'),
          text: 'A large message body that the mailbox list does not need.',
          html: '<p>A large message body</p>',
          attachments: [
            {
              providerAttachmentId: 'provider-summary-attachment',
              fileName: 'report.pdf',
              contentType: 'application/pdf',
              size: 10,
              inline: false,
            },
          ],
        },
      ],
      deletedProviderMessageIds: [],
      nextCursor: { value: 'summary-test' },
    });

    const result = await store.listMessages('user-1', {});

    expect(result.items[0]).toMatchObject({
      providerMessageId: 'provider-summary',
      hasAttachments: true,
    });
    expect(result.items[0]).not.toHaveProperty('text');
    expect(result.items[0]).not.toHaveProperty('html');
    expect(result.items[0]).not.toHaveProperty('attachments');
  });

  it('updates Provider and local message state, then deletes the message', async () => {
    await store.commitSyncBatch({
      accountId: ACCOUNT_ID,
      folders: [],
      messages: [message('provider-mutable', 'Mutable')],
      deletedProviderMessageIds: [],
      nextCursor: { value: 'mutation-test' },
    });
    const stored = await store.listMessages('user-1', {});
    const setRead = vi.fn<NonNullable<MailProviderAdapter['setRead']>>(
      async () => ({ ok: true, value: undefined }),
    );
    const setStarred = vi.fn<NonNullable<MailProviderAdapter['setStarred']>>(
      async () => ({ ok: true, value: undefined }),
    );
    const deleteMessage = vi.fn<
      NonNullable<MailProviderAdapter['deleteMessage']>
    >(async () => ({ ok: true, value: undefined }));
    const service = new DefaultMailService({
      store,
      adapters: resolver({
        ...baseAdapter(),
        setRead,
        setStarred,
        deleteMessage,
      }),
      outbox: { kick: vi.fn() },
    });

    const updated = await service.updateMessage(
      { actorId: 'user-1' },
      {
        accountId: ACCOUNT_ID,
        messageId: stored.items[0].id,
        read: true,
        starred: true,
      },
    );
    expect(updated).toMatchObject({ read: true, starred: true });
    expect(setRead).toHaveBeenCalledWith('provider-mutable', true, undefined);
    expect(setStarred).toHaveBeenCalledWith(
      'provider-mutable',
      true,
      undefined,
    );

    await service.deleteMessage(
      { actorId: 'user-1' },
      {
        accountId: ACCOUNT_ID,
        messageId: stored.items[0].id,
        permanently: true,
      },
    );
    expect(deleteMessage).toHaveBeenCalledWith(
      'provider-mutable',
      true,
      undefined,
    );
    await expect(store.listMessages('user-1', {})).resolves.toMatchObject({
      items: [],
    });
  });

  it('reads managed details across owners while preserving personal ownership and account scoping', async () => {
    await store.commitSyncBatch({
      accountId: ACCOUNT_ID,
      folders: [],
      messages: [message('managed-detail', 'Managed detail')],
      deletedProviderMessageIds: [],
      nextCursor: { value: 'details' },
    });
    const stored = await store.listMessages('user-1', {});
    const id = stored.items[0].id;
    const service = new DefaultMailService({
      store,
      adapters: resolver(baseAdapter()),
      outbox: { kick: vi.fn() },
    });
    await expect(
      service.getManagedMessage({ actorId: 'other-user' }, ACCOUNT_ID, id),
    ).resolves.toMatchObject({ subject: 'Managed detail' });
    await expect(
      service.getMessage({ actorId: 'other-user' }, ACCOUNT_ID, id),
    ).resolves.toBeUndefined();
    await expect(
      service.getManagedMessage(
        { actorId: 'other-user' },
        MISSING_ACCOUNT_ID,
        id,
      ),
    ).resolves.toBeUndefined();
    await expect(
      service.getManagedAttachment(
        { actorId: 'other-user' },
        MISSING_ACCOUNT_ID,
        id,
        'missing',
      ),
    ).rejects.toThrow('Mail account was not found.');
    await expect(
      service.getManagedAttachment(
        { actorId: 'other-user' },
        ACCOUNT_ID,
        id,
        'missing',
      ),
    ).rejects.toThrow('Mail attachment was not found.');
  });

  it("keeps members' unsent drafts and private notes, to-dos and labels out of Team mail", async () => {
    await store.commitSyncBatch({
      accountId: ACCOUNT_ID,
      folders: [],
      messages: [message('managed-private', 'Shared mail')],
      deletedProviderMessageIds: [],
      nextCursor: { value: 'managed-private' },
    });
    const service = new DefaultMailService({
      store,
      adapters: resolver(baseAdapter()),
      outbox: { kick: vi.fn() },
    });
    const owner = { actorId: 'user-1' };
    const received = (await store.listMessages('user-1', {})).items[0];
    const label = await service.createLabel(owner, {
      name: 'Private',
      color: 'red',
    });
    await service.updateMessageLabels(owner, {
      accountId: ACCOUNT_ID,
      messageId: received.id,
      addLabelIds: [label.id],
    });
    await service.updateMessage(owner, {
      accountId: ACCOUNT_ID,
      messageId: received.id,
      note: 'Only mine',
      todo: true,
    });
    const draft = await service.saveDraft(owner, {
      accountId: ACCOUNT_ID,
      identityId: IDENTITY_ID,
      to: [],
      subject: 'Unsent draft',
      text: 'Not for the team',
      draftKey: 'managed-draft',
      idempotencyKey: 'managed-draft',
      draftRevision: 1,
    });
    const team = { actorId: 'other-user' };

    const page = await service.listManagedMessages(team, { withTotal: true });
    expect(page.items.map((item) => item.id)).toEqual([received.id]);
    expect(page.total).toBe(1);
    expect(page.items[0]).toMatchObject({ labelIds: [], todo: false });
    expect(page.items[0]).not.toHaveProperty('note');
    const detail = await service.getManagedMessage(
      team,
      ACCOUNT_ID,
      received.id,
    );
    expect(detail).toMatchObject({ labelIds: [], todo: false });
    expect(detail).not.toHaveProperty('note');
    await expect(
      service.getManagedMessage(team, ACCOUNT_ID, draft.id),
    ).resolves.toBeUndefined();
    await expect(
      service.getManagedAttachment(team, ACCOUNT_ID, draft.id, 'any'),
    ).rejects.toThrow('Mail message was not found.');
    await expect(
      service.manageMessages(team, {
        action: 'star',
        items: [{ accountId: ACCOUNT_ID, messageId: draft.id }],
      }),
    ).resolves.toMatchObject({ succeeded: 0, failed: 1 });
    expect(
      (await store.getMessage('user-1', ACCOUNT_ID, draft.id))?.starred,
    ).toBe(false);
  });

  it('executes management actions per message and preserves partial failures', async () => {
    await store.commitSyncBatch({
      accountId: ACCOUNT_ID,
      folders: [],
      messages: [
        message('provider-management-success', 'Success'),
        message('provider-management-failure', 'Failure'),
      ],
      deletedProviderMessageIds: [],
      nextCursor: { value: 'management-action-test' },
    });
    const stored = await store.listMessages('user-1', {});
    const setRead = vi.fn<NonNullable<MailProviderAdapter['setRead']>>(
      async (providerMessageId) =>
        providerMessageId === 'provider-management-failure'
          ? {
              ok: false,
              error: {
                code: 'MAIL_PROVIDER_TEMPORARY_FAILURE',
                message: 'Provider unavailable',
                category: 'network',
                retryable: true,
              },
            }
          : { ok: true, value: undefined },
    );
    const service = new DefaultMailService({
      store,
      adapters: resolver({ ...baseAdapter(), setRead }),
      outbox: { kick: vi.fn() },
    });

    const result = await service.manageMessages(
      { actorId: 'admin-1' },
      {
        action: 'markRead',
        items: [...stored.items]
          .sort((left, right) =>
            right.providerMessageId.localeCompare(left.providerMessageId),
          )
          .map((item) => ({
            accountId: item.accountId,
            messageId: item.id,
          })),
      },
    );

    expect(result).toMatchObject({ succeeded: 1, failed: 1 });
    expect(result.items).toEqual([
      expect.objectContaining({
        status: 'succeeded',
        messageId: expect.any(String),
      }),
      expect.objectContaining({
        status: 'failed',
        error: {
          code: 'MAIL_PROVIDER_TEMPORARY_FAILURE',
          category: 'network',
          retryable: true,
        },
      }),
    ]);
    const updated = await store.listMessages('user-1', {});
    expect(updated.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          providerMessageId: 'provider-management-success',
          read: true,
        }),
        expect.objectContaining({
          providerMessageId: 'provider-management-failure',
          read: false,
        }),
      ]),
    );
  });

  it('stores private notes and todo state without losing them on Provider sync', async () => {
    await store.commitSyncBatch({
      accountId: ACCOUNT_ID,
      folders: [],
      messages: [message('provider-note', 'Remember this')],
      deletedProviderMessageIds: [],
      nextCursor: { value: 'note-test-1' },
    });
    const stored = (await store.listMessages('user-1', {})).items[0];
    const service = new DefaultMailService({
      store,
      adapters: resolver(baseAdapter()),
      outbox: { kick: vi.fn() },
    });

    await expect(
      service.updateMessage(
        { actorId: 'user-1' },
        {
          accountId: ACCOUNT_ID,
          messageId: stored.id,
          note: 'Follow up on Friday',
          todo: true,
        },
      ),
    ).resolves.toMatchObject({ note: 'Follow up on Friday', todo: true });
    await store.commitSyncBatch({
      accountId: ACCOUNT_ID,
      folders: [],
      messages: [
        { ...message('provider-note', 'Updated subject'), read: true },
      ],
      deletedProviderMessageIds: [],
      nextCursor: { value: 'note-test-2' },
    });

    await expect(store.listMessages('user-1', {})).resolves.toMatchObject({
      items: [
        expect.objectContaining({
          note: 'Follow up on Friday',
          todo: true,
          subject: 'Updated subject',
        }),
      ],
    });
    await expect(service.getUnreadCount({ actorId: 'user-1' })).resolves.toBe(
      0,
    );
  });

  it('creates and applies NocoBase labels without calling a Provider', async () => {
    await store.commitSyncBatch({
      accountId: ACCOUNT_ID,
      folders: [],
      messages: [message('provider-label', 'Label me')],
      deletedProviderMessageIds: [],
      nextCursor: { value: 'label-test' },
    });
    const stored = (await store.listMessages('user-1', {})).items[0];
    const service = new DefaultMailService({
      store,
      adapters: resolver(baseAdapter()),
      outbox: { kick: vi.fn() },
    });

    const label = await service.createLabel(
      { actorId: 'user-1' },
      { name: 'Project', color: 'violet' },
    );
    expect(label).toMatchObject({ name: 'Project', color: 'violet' });
    await expect(
      service.updateLabel(
        { actorId: 'user-1' },
        { id: label.id, name: 'Projects', color: 'red' },
      ),
    ).resolves.toMatchObject({ name: 'Projects', color: 'red' });
    await expect(
      service.updateMessageLabels(
        { actorId: 'user-1' },
        {
          accountId: ACCOUNT_ID,
          messageId: stored.id,
          addLabelIds: [label.id],
        },
      ),
    ).resolves.toMatchObject({
      folderIds: ['inbox'],
      labelIds: [label.id],
    });
    await expect(store.listLabels('user-1')).resolves.toEqual([
      expect.objectContaining({
        id: label.id,
        name: 'Projects',
        color: 'red',
      }),
    ]);
    await service.deleteLabel({ actorId: 'user-1' }, label.id);
    await expect(store.listMessages('user-1', {})).resolves.toMatchObject({
      items: [expect.objectContaining({ labelIds: [] })],
    });
  });

  it('selects a managed signature and supports cancelling and retrying sync', async () => {
    await store.replaceIdentities(ACCOUNT_ID, [
      {
        id: IDENTITY_ID,
        accountId: ACCOUNT_ID,
        address: 'sender@example.com',
        isPrimary: true,
        canSend: true,
      },
      {
        id: SUPPORT_IDENTITY_ID,
        accountId: ACCOUNT_ID,
        address: 'support@example.com',
        isPrimary: false,
        canSend: true,
      },
    ]);
    const setupService = new DefaultMailService({
      store,
      adapters: resolver(baseAdapter()),
      outbox: { kick: vi.fn() },
    });
    const signature = await setupService.saveSignature(
      { actorId: 'user-1' },
      {
        accountId: ACCOUNT_ID,
        name: 'Sales',
        text: 'Sales team',
      },
    );
    expect(signature).toMatchObject({
      isDefault: false,
      createdAt: expect.any(String),
    });
    const sendMessage = vi.fn<NonNullable<MailProviderAdapter['sendMessage']>>(
      async () => ({ status: 'accepted' }),
    );
    const service = new DefaultMailService({
      store,
      adapters: resolver({ ...baseAdapter(), sendMessage }),
      outbox: { kick: vi.fn() },
    });
    await service.sendMessage(
      { actorId: 'user-1' },
      {
        accountId: ACCOUNT_ID,
        identityId: SUPPORT_IDENTITY_ID,
        signatureId: signature.id,
        to: [{ address: 'reader@example.com' }],
        subject: 'Signed',
        text: 'Hello',
        idempotencyKey: 'signed-message',
      },
    );
    expect(sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.objectContaining({ text: 'Hello\n\n-- \nSales team' }),
      }),
    );
    const alternate = await service.saveSignature(
      { actorId: 'user-1' },
      {
        accountId: ACCOUNT_ID,
        name: 'Support',
        text: 'Support team',
      },
    );
    await service.sendMessage(
      { actorId: 'user-1' },
      {
        accountId: ACCOUNT_ID,
        identityId: IDENTITY_ID,
        signatureId: alternate.id,
        to: [{ address: 'reader@example.com' }],
        subject: 'Switched signature',
        text: 'Hello\n\n-- \nSales team',
        idempotencyKey: 'switched-signature',
      },
    );
    expect(sendMessage).toHaveBeenLastCalledWith(
      expect.objectContaining({
        message: expect.objectContaining({
          text: 'Hello\n\n-- \nSupport team',
        }),
      }),
    );
    await store.replaceIdentities(ACCOUNT_ID, [
      {
        id: IDENTITY_ID,
        accountId: ACCOUNT_ID,
        address: 'sender@example.com',
        isPrimary: true,
        canSend: true,
      },
    ]);
    await expect(store.listSignatures(ACCOUNT_ID)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: signature.id, accountId: ACCOUNT_ID }),
        expect.objectContaining({ id: alternate.id, accountId: ACCOUNT_ID }),
      ]),
    );

    const run = await service.startSync(
      { actorId: 'user-1' },
      { accountId: ACCOUNT_ID },
    );
    await expect(
      service.cancelSyncRun({ actorId: 'user-1' }, run.id),
    ).resolves.toMatchObject({ status: 'cancelled' });
    await expect(
      service.retrySyncRun({ actorId: 'user-1' }, run.id),
    ).resolves.toMatchObject({ status: 'pending', accountId: ACCOUNT_ID });
    // Another member's run answers exactly like one that does not exist.
    const notFound = {
      status: 'NOT_FOUND',
      reason: 'MAIL_SYNC_RUN_NOT_FOUND',
      field: 'syncRunId',
    };
    for (const id of [run.id, randomUUID()])
      for (const act of [service.retrySyncRun, service.cancelSyncRun])
        await expect(
          act.call(service, { actorId: 'other-user' }, id),
        ).rejects.toMatchObject(notFound);
  });

  it("refuses a batch on another member's account before reading its idempotency keys", async () => {
    const service = new DefaultMailService({
      store,
      adapters: resolver(baseAdapter()),
      outbox: { kick: vi.fn() },
    });
    const lookup = vi.spyOn(store, 'getSubmissionByIdempotencyKey');
    await expect(
      service.sendBulk(
        { actorId: 'other-user' },
        {
          accountId: ACCOUNT_ID,
          identityId: IDENTITY_ID,
          recipients: [{ address: 'one@example.com' }],
          to: [],
          subject: 'Probe',
          text: 'Body',
          idempotencyKey: 'probe',
        },
      ),
    ).rejects.toMatchObject({ reason: 'MAIL_ACCOUNT_NOT_FOUND' });
    expect(lookup).not.toHaveBeenCalled();
  });

  it('moves a soft-deleted message to the local trash folder', async () => {
    await store.commitSyncBatch({
      accountId: ACCOUNT_ID,
      folders: [
        {
          providerFolderId: 'trash',
          type: 'trash',
          name: 'Trash',
          kind: 'folder',
        },
      ],
      messages: [message('provider-soft-delete', 'Soft delete')],
      deletedProviderMessageIds: [],
      nextCursor: { value: 'soft-delete-test' },
    });
    const stored = await store.listMessages('user-1', {});
    const moveMessage = vi.fn<NonNullable<MailProviderAdapter['moveMessage']>>(
      async () => ({
        ok: true,
        value: { providerMessageId: 'provider-soft-delete-moved' },
      }),
    );
    const deleteMessage = vi.fn<
      NonNullable<MailProviderAdapter['deleteMessage']>
    >(async () => ({ ok: true, value: undefined }));
    const service = new DefaultMailService({
      store,
      adapters: resolver({
        ...baseAdapter(),
        capabilities: { ...baseAdapter().capabilities, moveMessage: true },
        moveMessage,
        deleteMessage,
      }),
      outbox: { kick: vi.fn() },
    });

    await service.deleteMessage(
      { actorId: 'user-1' },
      { accountId: ACCOUNT_ID, messageId: stored.items[0].id },
    );

    expect(moveMessage).toHaveBeenCalledWith(
      'provider-soft-delete',
      'trash',
      undefined,
    );
    expect(deleteMessage).not.toHaveBeenCalled();
    await expect(
      store.listMessages('user-1', { folderIds: ['trash'] }),
    ).resolves.toMatchObject({
      items: [
        expect.objectContaining({
          providerMessageId: 'provider-soft-delete-moved',
          folderIds: ['trash'],
        }),
      ],
    });
  });

  it.each(['personal', 'management'] as const)(
    'downloads only an attachment belonging to the %s message',
    async (scope) => {
      await store.commitSyncBatch({
        accountId: ACCOUNT_ID,
        folders: [],
        messages: [
          {
            ...message('provider-with-attachment', 'Attachment'),
            attachments: [
              {
                providerAttachmentId: 'provider-attachment-1',
                fileName: 'report.pdf',
                contentType: 'application/pdf',
                size: 3,
                inline: false,
              },
            ],
          },
        ],
        deletedProviderMessageIds: [],
        nextCursor: { value: 'attachment-test' },
      });
      const stored = await store.listMessages('user-1', {});
      const messageDetails = await store.getMessage(
        'user-1',
        ACCOUNT_ID,
        stored.items[0].id,
      );
      const getAttachment = vi.fn<
        NonNullable<MailProviderAdapter['getAttachment']>
      >(async () => ({
        ok: true,
        value: {
          fileName: 'provider-name',
          contentType: 'application/octet-stream',
          size: 3,
          stream: streamOf('pdf'),
        },
      }));
      const close = vi.fn(async () => undefined);
      const service = new DefaultMailService({
        store,
        adapters: resolver({ ...baseAdapter(), getAttachment, close }),
        outbox: { kick: vi.fn() },
      });

      const getContent =
        scope === 'management'
          ? service.getManagedAttachment.bind(service)
          : service.getAttachment.bind(service);
      const actorId = scope === 'management' ? 'admin-user' : 'user-1';
      await expect(
        service.getAttachment(
          { actorId: 'admin-user' },
          ACCOUNT_ID,
          stored.items[0].id,
          messageDetails?.attachments[0].id ?? '',
        ),
      ).rejects.toThrow('Mail account was not found.');
      const content = await getContent(
        { actorId },
        ACCOUNT_ID,
        stored.items[0].id,
        messageDetails?.attachments[0].id ?? '',
      );

      expect(content).toMatchObject({
        fileName: 'report.pdf',
        contentType: 'application/pdf',
        size: 3,
      });
      expect(close).not.toHaveBeenCalled();
      expect(await new Response(content.stream).text()).toBe('pdf');
      expect(close).toHaveBeenCalledTimes(1);
      expect(getAttachment).toHaveBeenCalledWith(
        'provider-with-attachment',
        'provider-attachment-1',
        undefined,
      );
      await expect(
        getContent(
          { actorId },
          ACCOUNT_ID,
          stored.items[0].id,
          'other-attachment',
        ),
      ).rejects.toThrow('not found');
    },
  );

  // MAIL-DRAFT-001A/001B and MAIL-DRAFT-SRV-001/002: local-first drafts.
  it('saves a local draft without writing to the provider', async () => {
    const saveDraft = vi.fn<NonNullable<MailProviderAdapter['saveDraft']>>(
      async (input) => ({
        ok: true,
        value: {
          providerMessageId: 'provider-draft-1',
          providerFolderIds: ['drafts'],
          from: input.identity,
          to: input.message.to,
          cc: input.message.cc,
          bcc: input.message.bcc,
          replyTo: [],
          references: [],
          subject: input.message.subject,
          text: input.message.text,
          read: true,
          starred: false,
          draft: true,
          attachments: [],
        },
      }),
    );
    const service = new DefaultMailService({
      store,
      adapters: resolver({
        ...baseAdapter(),
        capabilities: { ...baseAdapter().capabilities, drafts: true },
        saveDraft,
      }),
      outbox: { kick: vi.fn() },
    });

    const draft = await service.saveDraft(
      { actorId: 'user-1' },
      {
        accountId: ACCOUNT_ID,
        identityId: IDENTITY_ID,
        to: [],
        subject: 'Draft subject',
        text: 'Draft body',
        idempotencyKey: 'draft-request-1',
      },
    );

    expect(draft).toMatchObject({
      providerMessageId: expect.stringMatching(/^local-draft:/u),
      providerDraftMessageId: undefined,
      subject: 'Draft subject',
      draft: true,
    });
    await expect(store.listMessages('user-1', {})).resolves.toEqual({
      items: [],
    });
    await expect(
      store.listMessages('user-1', { folderIds: [MAIL_LOCAL_DRAFT_FOLDER_ID] }),
    ).resolves.toMatchObject({
      items: [
        expect.objectContaining({
          providerDraftMessageId: undefined,
          providerMessageId: expect.stringMatching(/^local-draft:/u),
        }),
      ],
    });
  });

  it.each([undefined, [ACCOUNT_ID]])(
    'excludes local and synchronized drafts before paginating personal all mail (accounts: %j)',
    async (accountIds) => {
      await store.commitSyncBatch({
        accountId: ACCOUNT_ID,
        folders: [
          {
            providerFolderId: 'drafts',
            type: 'drafts',
            name: 'Drafts',
            kind: 'folder',
          },
        ],
        messages: [],
        deletedProviderMessageIds: [],
        nextCursor: { value: 'cursor-1' },
      });
      for (const [id, day, draft, folder] of [
        ['received', '01', false, 'inbox'],
        ['sent', '02', false, 'sent'],
        ['remote-draft', '03', true, 'drafts'],
        ['local-draft:local', '04', true, MAIL_LOCAL_DRAFT_FOLDER_ID],
      ] as const) {
        await store.saveMessage(ACCOUNT_ID, {
          ...message(id, id),
          providerFolderIds: [folder],
          conversationId: 'conversation-with-draft',
          receivedAt: `2026-09-03T00:00:${day}.000Z`,
          draft,
        });
      }

      const first = await store.listMessages('user-1', {
        accountIds,
        limit: 1,
      });
      expect(first.items.map((item) => item.providerMessageId)).toEqual([
        'sent',
      ]);
      expect(first.nextCursor).toBeDefined();
      const second = await store.listMessages('user-1', {
        accountIds,
        limit: 1,
        cursor: first.nextCursor,
      });
      expect(second.items.map((item) => item.providerMessageId)).toEqual([
        'received',
      ]);
      expect(second.nextCursor).toBeUndefined();
      const drafts = await store.listMessages('user-1', {
        folderIds: [MAIL_LOCAL_DRAFT_FOLDER_ID],
      });
      expect(drafts.items.map((item) => item.providerMessageId)).toEqual([
        'local-draft:local',
        'remote-draft',
      ]);
      const providerDrafts = await store.listMessages('user-1', {
        folderIds: ['drafts'],
      });
      expect(
        providerDrafts.items.map((item) => item.providerMessageId).sort(),
      ).toEqual(['local-draft:local', 'remote-draft']);
      // Team mail sees neither kind of draft.
      expect((await store.listAllMessages({})).items).toHaveLength(2);
    },
  );

  it.each(
    [
      ['inbox'],
      ['sent'],
      ['trash'],
      ['junk'],
      ['archive'],
      ['custom'],
      ['inbox', 'sent'],
      ['__nocobase_default_inbox__'],
      ['__nocobase_default_sent__'],
      ['__nocobase_default_trash__'],
      ['__nocobase_default_junk__'],
      ['__nocobase_default_archive__'],
    ].map((folderIds) => ({ folderIds })),
  )(
    'excludes drafts from non-draft folders before pagination ($folderIds)',
    async ({ folderIds }) => {
      const types = [
        'inbox',
        'sent',
        'trash',
        'junk',
        'archive',
        'custom',
      ] as const;
      await store.commitSyncBatch({
        accountId: ACCOUNT_ID,
        folders: types.map((type) => ({
          providerFolderId: type,
          type,
          name: type,
          kind: 'folder',
        })),
        messages: [
          { ...message('received', 'Received'), providerFolderIds: types },
          {
            ...message('remote-draft', 'Draft'),
            providerFolderIds: types,
            draft: true,
            receivedAt: '2026-09-04T00:00:00.000Z',
          },
          {
            ...message('local-draft:local', 'Local draft'),
            providerFolderIds: types,
            draft: true,
            receivedAt: '2026-09-05T00:00:00.000Z',
          },
        ],
        deletedProviderMessageIds: [],
        nextCursor: { value: 'cursor-1' },
      });

      const page = await store.listMessages('user-1', {
        folderIds,
        limit: 1,
        withTotal: true,
      });
      expect(page.total).toBe(1);
      const managed = await store.listAllMessages({
        folderIds,
        limit: 1,
        withTotal: true,
      });
      expect(managed.total).toBe(1);
      expect(page.items.map((item) => item.providerMessageId)).toEqual([
        'received',
      ]);
      expect(page.nextCursor).toBeUndefined();
    },
  );

  it('allows drafts only through a matching draft folder in the same account', async () => {
    await store.saveAccount({
      ...account(),
      id: OTHER_ACCOUNT_ID,
      address: 'second@example.com',
    });
    for (const accountId of [ACCOUNT_ID, OTHER_ACCOUNT_ID]) {
      await store.commitSyncBatch({
        accountId,
        folders: [
          {
            providerFolderId: 'shared-folder',
            type: accountId === ACCOUNT_ID ? 'drafts' : 'custom',
            name: 'Shared',
            kind: 'folder',
          },
          {
            providerFolderId: 'inbox',
            type: 'inbox',
            name: 'Inbox',
            kind: 'folder',
          },
        ],
        messages: [
          {
            ...message('draft-in-both', 'Draft'),
            draft: true,
            providerFolderIds: ['shared-folder', 'inbox'],
          },
          { ...message('draft-in-inbox', 'Draft'), draft: true },
          message('received', 'Received'),
        ],
        deletedProviderMessageIds: [],
        nextCursor: { value: 'cursor-1' },
      });
    }

    const page = await store.listMessages('user-1', {
      folderIds: ['shared-folder', 'inbox'],
    });
    expect(page.items.filter((item) => item.draft)).toMatchObject([
      { accountId: ACCOUNT_ID, providerMessageId: 'draft-in-both' },
    ]);
    expect(page.items.filter((item) => !item.draft)).toHaveLength(2);
    expect(
      (
        await store.listMessages('user-1', {
          folderIds: [MAIL_LOCAL_DRAFT_FOLDER_ID],
        })
      ).items,
    ).toHaveLength(4);
    expect((await store.listAllMessages({})).items).toHaveLength(2);
  });

  it('keeps a local draft when the Provider has no draft capability', async () => {
    const service = new DefaultMailService({
      store,
      adapters: resolver(baseAdapter()),
      outbox: { kick: vi.fn() },
    });

    const draft = await service.saveDraft(
      { actorId: 'user-1' },
      {
        accountId: ACCOUNT_ID,
        identityId: IDENTITY_ID,
        to: [],
        subject: 'Local draft',
        text: 'Saved locally',
        idempotencyKey: 'local-draft-request-1',
      },
    );

    expect(draft.providerMessageId).toMatch(/^local-draft:/u);
    expect(draft.folderIds).toEqual([MAIL_LOCAL_DRAFT_FOLDER_ID]);
    await expect(
      store.listMessages('user-1', { folderIds: [MAIL_LOCAL_DRAFT_FOLDER_ID] }),
    ).resolves.toMatchObject({
      items: [expect.objectContaining({ id: draft.id })],
    });
  });

  it.each([
    { scheduled: false, legacy: false, inline: false },
    { scheduled: false, legacy: false, inline: true },
    { scheduled: true, legacy: false, inline: true },
    { scheduled: true, legacy: false },
    { scheduled: false, legacy: true },
    { scheduled: true, legacy: true },
  ])(
    'sends retained local draft attachment bytes (scheduled: $scheduled, legacy: $legacy)',
    async ({ scheduled, legacy, inline = false }) => {
      const content = new TextEncoder().encode('draft attachment');
      const metadata = {
        id: UPLOAD_ID,
        userId: 'user-1',
        disk: 'local',
        key: 'mail/upload-1',
        fileName: 'note.txt',
        contentType: inline ? 'image/png' : 'text/plain',
        size: content.length,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 86400000).toISOString(),
      };
      await store.createOutboundAttachment(metadata);
      const sendMessage = vi.fn<MailProviderAdapter['sendMessage']>(
        async () => ({
          status: 'accepted',
        }),
      );
      const attachmentStorage = {
        create: vi.fn(),
        cleanupExpired: vi.fn(),
        open: vi.fn(async () => ({
          attachment: metadata,
          stream: new ReadableStream<Uint8Array>({
            start(controller) {
              controller.enqueue(content);
              controller.close();
            },
          }),
        })),
      };
      const service = new DefaultMailService({
        store,
        adapters: resolver({ ...baseAdapter(), sendMessage }),
        outboundAttachments: attachmentStorage,
      });
      const input = {
        accountId: ACCOUNT_ID,
        identityId: IDENTITY_ID,
        to: [{ address: 'recipient@example.com' }],
        subject: 'Attachment',
        text: 'Body',
        html: inline
          ? '<img src="cid:nocobase-60000000-0000-4000-8000-000000000001@mail.inline" width="320" height="160">'
          : undefined,
        idempotencyKey: 'draft-with-attachment',
        attachmentIds: [UPLOAD_ID],
      };
      const draft = await service.saveDraft({ actorId: 'user-1' }, input);
      expect(draft.attachments).toHaveLength(1);
      expect(draft.attachments[0].inline).toBe(inline);
      if (inline) expect(draft.html).toBe(input.html);
      if (legacy) {
        await store.saveMessage(ACCOUNT_ID, {
          ...message(draft.providerMessageId, draft.subject),
          draft: true,
          attachments: draft.attachments.map(
            ({ outboundAttachmentId: _outboundAttachmentId, ...attachment }) =>
              attachment,
          ),
        });
      }
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(Date.now() + 86400000 + 1000);
      expect(
        await store.getOutboundAttachment('user-1', UPLOAD_ID),
      ).toBeDefined();
      expect(
        await store.listExpiredOutboundAttachments(
          new Date().toISOString(),
          100,
        ),
      ).toEqual([]);
      const reopened = await store.getMessage('user-1', ACCOUNT_ID, draft.id);
      const downloaded = await service.getAttachment(
        { actorId: 'user-1' },
        ACCOUNT_ID,
        draft.id,
        reopened!.attachments[0].id,
      );
      expect(await new Response(downloaded.stream).text()).toBe(
        'draft attachment',
      );
      let result = await service.sendMessage(
        { actorId: 'user-1' },
        {
          ...input,
          scheduledAt: scheduled
            ? new Date(Date.now() + 2 * 86400000).toISOString()
            : undefined,
          idempotencyKey: 'send-draft-with-attachment',
          draftMessageId: draft.id,
          attachmentIds: [],
          retainedAttachmentIds: reopened!.attachments.map((item) => item.id),
        },
      );
      if (scheduled) {
        expect(result.status).toBe('pending');
        expect(sendMessage).not.toHaveBeenCalled();
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(Date.now() + 2 * 86400000 + 1000);
        const persisted = await store.getScheduledSubmission(result.id);
        result = await new SendMailOperation({
          store,
          adapters: resolver({ ...baseAdapter(), sendMessage }),
          outboundAttachments: attachmentStorage,
        }).execute({ actorId: 'user-1' }, persisted!.input, {
          scheduledDelivery: true,
        });
      }
      expect(result.status).toBe('accepted');
      const sent = sendMessage.mock.calls[0][0].message;
      expect(sent.attachments).toHaveLength(1);
      expect(sent.attachments[0].inline).toBe(inline);
      if (inline) expect(sent.html).toContain('width="320" height="160"');
      if (inline)
        expect(sent.attachments[0].contentId).toBe(
          'nocobase-60000000-0000-4000-8000-000000000001@mail.inline',
        );
      expect(sent.retainedProviderAttachmentIds).toEqual([]);
      expect(await new Response(await sent.attachments[0].open()).text()).toBe(
        'draft attachment',
      );
    },
  );

  it('pages cleanup past retained uploads and releases them when the draft is deleted', async () => {
    const now = new Date().toISOString();
    const upload = {
      id: RETAINED_UPLOAD_ID,
      userId: 'user-1',
      disk: 'local',
      key: 'a',
      fileName: 'a.txt',
      contentType: 'text/plain',
      size: 1,
      createdAt: now,
      expiresAt: now,
    };
    await store.createOutboundAttachment(upload);
    await store.createOutboundAttachment({
      ...upload,
      id: EXPIRED_UPLOAD_ID,
      key: 'b',
    });
    const draft = await store.saveMessage(ACCOUNT_ID, {
      ...message('local-draft:cleanup', 'Retained upload'),
      draft: true,
      attachments: [
        {
          providerAttachmentId: upload.id,
          outboundAttachmentId: upload.id,
          fileName: upload.fileName,
          contentType: upload.contentType,
          size: upload.size,
          inline: false,
        },
      ],
    });
    expect(
      await store.getOutboundAttachment('user-1', upload.id),
    ).toBeDefined();
    expect(
      await store.getOutboundAttachment('other-user', upload.id),
    ).toBeUndefined();
    expect(await store.listExpiredOutboundAttachments(now, 1)).toEqual([
      expect.objectContaining({ id: EXPIRED_UPLOAD_ID }),
    ]);
    await store.deleteMessage(ACCOUNT_ID, draft.id);
    expect(
      await store.getOutboundAttachment('user-1', upload.id),
    ).toBeUndefined();
    expect(await store.listExpiredOutboundAttachments(now, 1)).toEqual([
      expect.objectContaining({ id: RETAINED_UPLOAD_ID }),
    ]);
  });

  it('saves locally even when provider draft operations are unavailable', async () => {
    const saveDraft = vi.fn<NonNullable<MailProviderAdapter['saveDraft']>>(
      async () => ({
        ok: false,
        error: {
          code: 'TEST_DRAFT_MIRROR_FAILED',
          message: 'Remote drafts are temporarily unavailable.',
          category: 'network',
          retryable: true,
        },
      }),
    );
    const adapter = {
      ...baseAdapter(),
      capabilities: { ...baseAdapter().capabilities, drafts: true },
      saveDraft,
    };
    const service = new DefaultMailService({
      store,
      adapters: resolver(adapter),
      outbox: { kick: vi.fn() },
    });

    const draft = await service.saveDraft(
      { actorId: 'user-1' },
      {
        accountId: ACCOUNT_ID,
        identityId: IDENTITY_ID,
        to: [],
        subject: 'Mirror failure',
        text: 'Keep this locally',
        idempotencyKey: 'local-draft-request-2',
      },
    );

    expect(draft.providerMessageId).toMatch(/^local-draft:/u);
    expect(draft.text).toBe('Keep this locally');
    expect(saveDraft).not.toHaveBeenCalled();
  });

  it('uses remote draft IDs for mutations and keeps local-only draft state local', async () => {
    const setStarred = vi.fn<NonNullable<MailProviderAdapter['setStarred']>>(
      async () => ({ ok: true, value: undefined }),
    );
    const moveMessage = vi.fn<NonNullable<MailProviderAdapter['moveMessage']>>(
      async () => ({ ok: true, value: { providerMessageId: 'moved-remote' } }),
    );
    const adapters = resolver({
      ...baseAdapter(),
      setStarred,
      moveMessage,
      capabilities: { ...baseAdapter().capabilities, moveMessage: true },
    });
    const service = new DefaultMailService({
      store,
      adapters,
      outbox: { kick: vi.fn() },
    });
    for (const remote of [undefined, 'current-remote']) {
      const draft = await store.saveMessage(ACCOUNT_ID, {
        ...message(`local-draft:${remote ?? 'new'}`, 'Draft'),
        draft: true,
        providerDraftMessageId: remote,
      });
      const updated = await service.updateMessage(
        { actorId: 'user-1' },
        { accountId: ACCOUNT_ID, messageId: draft.id, starred: true },
      );
      expect(updated.starred).toBe(true);
      if (remote) {
        expect(setStarred).toHaveBeenCalledWith(remote, true, undefined);
        await store.saveFolder(ACCOUNT_ID, {
          providerFolderId: 'drafts',
          name: 'Drafts',
          type: 'drafts',
          kind: 'folder',
        });
        const moved = await service.moveMessage(
          { actorId: 'user-1' },
          {
            accountId: ACCOUNT_ID,
            messageId: draft.id,
            providerFolderId: 'drafts',
          },
        );
        expect(moveMessage).toHaveBeenCalledWith(remote, 'drafts', undefined);
        expect(moved.providerMessageId).toBe(draft.providerMessageId);
        expect(moved.providerDraftMessageId).toBe('moved-remote');
      } else expect(setStarred).not.toHaveBeenCalled();
    }
  });

  it('localizes imported Gmail drafts without remote writes or duplicate sync copies', async () => {
    let remote: NormalizedMailMessage = {
      ...message('gmail-0', 'Original'),
      from: { address: 'sender@example.com' },
      draft: true,
      providerDraftId: 'stable-draft',
      attachments: [
        {
          providerAttachmentId: 'part-0',
          fileName: 'file.txt',
          contentType: 'text/plain',
          size: 3,
          inline: false,
        },
      ],
    };
    const initial = await store.saveMessage(ACCOUNT_ID, remote);
    let revision = 0;
    const updateDraft = vi.fn<NonNullable<MailProviderAdapter['updateDraft']>>(
      async (draftId, input) => {
        expect(draftId).toBe('stable-draft');
        expect(input.message.draftProviderMessageId).toBe(
          remote.providerMessageId,
        );
        expect(input.message.retainedProviderAttachmentIds).toEqual([
          `part-${revision}`,
        ]);
        revision += 1;
        remote = {
          ...remote,
          providerMessageId: `gmail-${revision}`,
          subject: input.message.subject,
          text: input.message.text,
          attachments: [
            {
              ...remote.attachments[0],
              providerAttachmentId: `part-${revision}`,
            },
          ],
        };
        return { ok: true, value: remote };
      },
    );
    const getMessage = vi.fn<NonNullable<MailProviderAdapter['getMessage']>>(
      async (id) => {
        expect(id).toBe(remote.providerMessageId);
        return { ok: true, value: remote };
      },
    );
    const getAttachment = vi.fn<
      NonNullable<MailProviderAdapter['getAttachment']>
    >(async (id, part) => {
      expect(id).toBe(remote.providerMessageId);
      expect(part).toBe(`part-${revision}`);
      return {
        ok: true,
        value: {
          fileName: 'file.txt',
          contentType: 'text/plain',
          size: 3,
          stream: new ReadableStream({
            start(controller) {
              controller.enqueue(new TextEncoder().encode('abc'));
              controller.close();
            },
          }),
        },
      };
    });
    const sendMessage = vi.fn<NonNullable<MailProviderAdapter['sendMessage']>>(
      async (input) => {
        expect(input.message.draftProviderMessageId).toBeUndefined();
        expect(input.message.retainedProviderAttachmentIds).toEqual([]);
        expect(
          await new Response(await input.message.attachments[0].open()).text(),
        ).toBe('abc');
        return { status: 'accepted', providerMessageId: 'sent-message' };
      },
    );
    const adapters = resolver({
      ...baseAdapter(),
      capabilities: { ...baseAdapter().capabilities, drafts: true },
      saveDraft: async () => ({ ok: true, value: remote }),
      updateDraft,
      sendMessage,
      getMessage,
      getAttachment,
    });
    const service = new DefaultMailService({
      store,
      adapters,
      outbox: { kick: vi.fn() },
    });
    const input = {
      accountId: ACCOUNT_ID,
      identityId: IDENTITY_ID,
      to: remote.to,
      subject: 'Edited',
      text: 'Body',
      draftMessageId: initial.id,
      idempotencyKey: 'edit',
    };
    for (let index = 1; index <= 2; index++) {
      const saved = await service.saveDraft({ actorId: 'user-1' }, input);
      expect(updateDraft).not.toHaveBeenCalled();
      expect(saved.id).toBe(initial.id);
      expect(saved.providerDraftMessageId).toBe('gmail-0');
      expect(saved.attachments[0].providerAttachmentId).toBe('part-0');
      await store.commitSyncBatch({
        accountId: ACCOUNT_ID,
        folders: [],
        messages: [remote],
        deletedProviderMessageIds: [`gmail-${index - 1}`],
        nextCursor: { value: String(index) },
      });
      expect(
        (
          await store.listMessages('user-1', {
            folderIds: [MAIL_LOCAL_DRAFT_FOLDER_ID],
          })
        ).items.map((item) => item.id),
      ).toEqual([initial.id]);
      expect(
        await store.getMessage('user-1', ACCOUNT_ID, initial.id),
      ).toBeDefined();
    }
    const content = await service.getAttachment(
      { actorId: 'user-1' },
      ACCOUNT_ID,
      initial.id,
      'part-0',
    );
    expect(await new Response(content.stream).text()).toBe('abc');
    const prepared = await new SendMailOperation({
      store,
      adapters,
    }).prepareProviderMessage({ actorId: 'user-1' }, input);
    expect(prepared.draftProviderMessageId).toBe('gmail-0');
    expect(prepared.retainedProviderAttachmentIds).toEqual(['part-0']);
    const sent = await new SendMailOperation({
      store,
      adapters,
      outboundAttachments: {
        create: async (_userId, file) => {
          const upload = {
            id: COPIED_UPLOAD_ID,
            userId: 'user-1',
            fileName: file.fileName,
            contentType: file.contentType,
            size: file.size,
            disk: 'local',
            key: 'copied-import',
            createdAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 86400000).toISOString(),
          };
          await store.createOutboundAttachment(upload);
          return upload;
        },
        open: async () => ({
          attachment: (await store.getOutboundAttachment(
            'user-1',
            COPIED_UPLOAD_ID,
          ))!,
          stream: new ReadableStream({
            start(controller) {
              controller.enqueue(new TextEncoder().encode('abc'));
              controller.close();
            },
          }),
        }),
        cleanupExpired: async () => 0,
      },
    }).execute(
      { actorId: 'user-1' },
      {
        ...input,
        to: [{ address: 'recipient@example.com' }],
        idempotencyKey: 'send-revised-draft',
      },
    );
    expect(sent.status).toBe('accepted');
    expect(sendMessage).toHaveBeenCalledOnce();
    expect(
      await store.getMessage('user-1', ACCOUNT_ID, initial.id),
    ).toBeUndefined();
  });

  it.each(['html', 'signature'] as const)(
    'saves a %s draft locally without remote conflict checks',
    async (kind) => {
      let remote: NormalizedMailMessage;
      const write = vi.fn<NonNullable<MailProviderAdapter['saveDraft']>>(
        async (input) => {
          remote = {
            ...message('remote-draft-1', input.message.subject),
            from: { address: input.identity.address },
            to: input.message.to,
            cc: input.message.cc,
            bcc: input.message.bcc,
            text: kind === 'html' ? undefined : input.message.text,
            html: input.message.html,
            draft: true,
            providerDraftId: 'remote-draft-1',
          };
          return { ok: true, value: remote };
        },
      );
      const updateDraft = vi.fn<
        NonNullable<MailProviderAdapter['updateDraft']>
      >(async (_id, input) => write(input));
      const adapters = resolver({
        ...baseAdapter(),
        capabilities: { ...baseAdapter().capabilities, drafts: true },
        saveDraft: write,
        updateDraft,
        getMessage: async () => ({ ok: true, value: remote }),
      });
      const service = new DefaultMailService({
        store,
        adapters,
        outbox: { kick: vi.fn() },
      });
      if (kind === 'signature')
        await service.saveSignature(
          { actorId: 'user-1' },
          {
            accountId: ACCOUNT_ID,
            name: 'Default',
            text: 'Signature',
            isDefault: true,
          },
        );
      const input = {
        accountId: ACCOUNT_ID,
        identityId: IDENTITY_ID,
        to: [],
        subject: 'Local',
        text: 'Body',
        html: kind === 'html' ? '<p>Body</p>' : undefined,
        idempotencyKey: 'draft',
      };
      const initial = await service.saveDraft({ actorId: 'user-1' }, input);
      // Recreate both the service and store to prove the baseline survives a restart.
      const resumed = new DefaultMailService({
        store: createDatabaseMailStore(database),
        adapters,
        outbox: { kick: vi.fn() },
      });
      const edited = await resumed.saveDraft(
        { actorId: 'user-1' },
        {
          ...input,
          text: 'Edited',
          html: kind === 'html' ? '<p>Edited</p>' : undefined,
          draftMessageId: initial.id,
        },
      );
      expect(edited.draftConflict).toBeUndefined();
      expect(updateDraft).not.toHaveBeenCalled();
      remote = { ...remote!, subject: 'External edit' };
      const conflicted = await resumed.saveDraft(
        { actorId: 'user-1' },
        { ...input, draftMessageId: initial.id },
      );
      expect(conflicted.draftConflict).toBeUndefined();
      expect(updateDraft).not.toHaveBeenCalled();
      const resolved = await resumed.saveDraft(
        { actorId: 'user-1' },
        { ...input, draftMessageId: initial.id },
      );
      expect(resolved.draftConflict).toBeUndefined();
      expect(updateDraft).not.toHaveBeenCalled();
    },
  );

  it('keeps editing locally when the provider draft changes', async () => {
    const saveDraft = vi.fn<NonNullable<MailProviderAdapter['saveDraft']>>(
      async (input) => ({
        ok: true,
        value: {
          providerMessageId: 'remote-draft-message-1',
          providerDraftId: 'remote-draft-1',
          providerFolderIds: ['drafts'],
          from: input.identity,
          to: input.message.to,
          cc: input.message.cc,
          bcc: input.message.bcc,
          replyTo: [],
          references: [],
          subject: input.message.subject,
          text: input.message.text,
          read: true,
          starred: false,
          draft: true,
          attachments: [],
        },
      }),
    );
    const updateDraft = vi.fn<NonNullable<MailProviderAdapter['updateDraft']>>(
      async () => {
        throw new Error('should not overwrite the remote conflict');
      },
    );
    const getMessage = vi.fn<NonNullable<MailProviderAdapter['getMessage']>>(
      async () => ({
        ok: true,
        value: {
          ...message('remote-draft-message-1', 'Remote subject'),
          providerDraftId: 'remote-draft-1',
          draft: true,
          text: 'Remote body',
        },
      }),
    );
    const adapter = {
      ...baseAdapter(),
      capabilities: { ...baseAdapter().capabilities, drafts: true },
      saveDraft,
      updateDraft,
      getMessage,
    };
    const service = new DefaultMailService({
      store,
      adapters: resolver(adapter),
      outbox: { kick: vi.fn() },
    });
    const initial = await service.saveDraft(
      { actorId: 'user-1' },
      {
        accountId: ACCOUNT_ID,
        identityId: IDENTITY_ID,
        to: [],
        subject: 'Local subject',
        text: 'Local body',
        idempotencyKey: 'conflict-initial',
      },
    );

    const conflicted = await service.saveDraft(
      { actorId: 'user-1' },
      {
        accountId: ACCOUNT_ID,
        identityId: IDENTITY_ID,
        to: [],
        subject: 'New local subject',
        text: 'New local body',
        draftMessageId: initial.id,
        idempotencyKey: 'conflict-update',
      },
    );

    expect(conflicted.subject).toBe('New local subject');
    expect(conflicted.draftConflict).toBeUndefined();
    expect(updateDraft).not.toHaveBeenCalled();
    expect(conflicted.subject).toBe('New local subject');
  });

  // MAIL-ACCOUNT-013/015/016/017 and MAIL-MANAGE-001/005: account lifecycle.
  it('updates account lifecycle and removes an account without account defaults', async () => {
    await store.saveAccount({
      ...account(),
      id: OTHER_ACCOUNT_ID,
      address: 'secondary@example.com',
      credentialReference: 'secret:secondary',
    });
    const deleteCredential = vi.fn(async () => undefined);
    const deletePushSubscription = vi.fn<
      NonNullable<MailProviderAdapter['deletePushSubscription']>
    >(async () => ({ ok: true, value: undefined }));
    const credentials = {
      delete: deleteCredential,
    } as unknown as MailCredentialVault;
    const service = new DefaultMailService({
      store,
      adapters: resolver({ ...baseAdapter(), deletePushSubscription }),
      outbox: { kick: vi.fn() },
      credentials,
    });

    await expect(
      service.updateAccount(
        { actorId: 'user-1' },
        { accountId: ACCOUNT_ID, status: 'suspended' },
      ),
    ).resolves.toMatchObject({ status: 'suspended' });
    await expect(
      service.updateAccount(
        { actorId: 'user-1' },
        { accountId: ACCOUNT_ID, status: 'active' },
      ),
    ).resolves.toMatchObject({ status: 'active' });
    await store.saveAccount({
      ...account(),
      initialSyncReceivedAfter: '2026-02-01T00:00:00.000Z',
    });
    const accountSync = await service.startSync(
      { actorId: 'user-1' },
      { accountId: ACCOUNT_ID },
    );
    expect(accountSync.policy.receivedAfter).toBe('2026-02-01T00:00:00.000Z');
    await store.savePushSubscription({
      accountId: OTHER_ACCOUNT_ID,
      provider: account().provider,
      providerSubscriptionId: 'push-account-2',
      configurationFingerprint: 'disconnect-fingerprint',
      renewAfter: '2099-01-01T00:00:00.000Z',
      expiresAt: '2099-01-02T00:00:00.000Z',
      updatedAt: '2026-09-07T00:00:00.000Z',
    });

    await service.removeAccount({ actorId: 'user-1' }, OTHER_ACCOUNT_ID);
    await drainRemoval(OTHER_ACCOUNT_ID, {
      credentials,
      adapters: resolver({ ...baseAdapter(), deletePushSubscription }),
    });

    expect(deletePushSubscription).toHaveBeenCalledWith(
      'push-account-2',
      expect.any(AbortSignal),
    );
    expect(deleteCredential).toHaveBeenCalledWith('secret:secondary');
    await expect(service.listAccounts({ actorId: 'user-1' })).resolves.toEqual([
      expect.objectContaining({ id: ACCOUNT_ID }),
    ]);
  });

  it('removes an account while cancelling its pending synchronization', async () => {
    const run = await store.createSyncRun({
      id: REMOVAL_SYNC_RUN_ID,
      accountId: ACCOUNT_ID,
      requestedBy: 'user-1',
      mode: 'initial',
      policy: { maxMessages: 100, batchSize: 10 },
    });
    const cancelSyncRun = vi.spyOn(store, 'cancelSyncRun');
    const deleteCredential = vi.fn(async () => undefined);
    const credentials = {
      delete: deleteCredential,
    } as unknown as MailCredentialVault;
    const service = new DefaultMailService({
      store,
      adapters: resolver(baseAdapter()),
      outbox: { kick: vi.fn() },
      credentials,
    });

    await expect(
      service.removeAccount({ actorId: 'user-1' }, ACCOUNT_ID),
    ).resolves.toMatchObject({ id: ACCOUNT_ID, status: 'removing' });

    await drainRemoval(ACCOUNT_ID, { credentials });
    expect(cancelSyncRun).toHaveBeenCalledWith(run.id);
    const cancellation = cancelSyncRun.mock.results[0];
    expect(cancellation?.type).toBe('return');
    if (cancellation?.type === 'return') {
      await expect(cancellation.value).resolves.toMatchObject({
        status: 'cancelled',
      });
    }
    await expect(store.getAccount(ACCOUNT_ID)).resolves.toBeUndefined();
    await expect(store.getSyncRun(run.id)).resolves.toBeUndefined();
    expect(deleteCredential).toHaveBeenCalledWith('secret:test');
  });

  it('does not schedule synchronization after account removal starts', async () => {
    await expect(store.markAccountRemoving(ACCOUNT_ID, 'user-1')).resolves.toBe(
      true,
    );
    await expect(store.markAccountRemoving(ACCOUNT_ID, 'user-1')).resolves.toBe(
      true,
    );

    await expect(
      store.createSyncRun({
        id: INACTIVE_SYNC_RUN_ID,
        accountId: ACCOUNT_ID,
        requestedBy: 'user-1',
        mode: 'initial',
        policy: { maxMessages: 100, batchSize: 10 },
      }),
    ).rejects.toThrow('Mail account is not active.');
  });

  it('lets an in-flight synchronization finish quietly after account removal', async () => {
    const entered = Promise.withResolvers<void>();
    const providerGate = Promise.withResolvers<void>();
    const adapters = resolver({
      ...baseAdapter(),
      getCurrentSyncCursor: async () => {
        entered.resolve();
        await providerGate.promise;
        return { ok: true, value: { value: 'watermark-after-removal' } };
      },
      listMessages: async () => ({ ok: true, value: { messages: [] } }),
    });
    const service = new DefaultMailService({
      store,
      adapters,
      outbox: { kick: vi.fn() },
    });
    const created = await service.startSync(
      { actorId: 'user-1' },
      { accountId: ACCOUNT_ID },
    );
    const outbox = await store.claimOutbox(
      new Date().toISOString(),
      'remove-in-flight-lease',
      new Date(Date.now() + 10_000).toISOString(),
      1,
    );
    await store.markOutboxPublished(
      outbox[0].id,
      outbox[0].leaseToken ?? '',
      new Date().toISOString(),
    );
    const operation = new SyncMailboxOperation({ store, adapters });
    const running = operation.execute(outbox[0].payload);

    await entered.promise;
    await service.removeAccount({ actorId: 'user-1' }, ACCOUNT_ID);
    await drainRemoval(ACCOUNT_ID);
    providerGate.resolve();

    await expect(running).resolves.toBeUndefined();
    await expect(store.getAccount(ACCOUNT_ID)).resolves.toBeUndefined();
    await expect(store.getSyncRun(created.id)).resolves.toBeUndefined();
  });

  it('does not resurrect a removed account after an in-flight auth failure', async () => {
    const entered = Promise.withResolvers<void>();
    const providerGate = Promise.withResolvers<void>();
    const adapters = resolver({
      ...baseAdapter(),
      getCurrentSyncCursor: async () => {
        entered.resolve();
        await providerGate.promise;
        return {
          ok: false,
          error: {
            code: 'TEST_OAUTH_INVALID_GRANT',
            message: 'The refresh token was revoked.',
            category: 'authentication',
            retryable: false,
          },
        } as const;
      },
      listMessages: async () => ({ ok: true, value: { messages: [] } }),
    });
    const service = new DefaultMailService({
      store,
      adapters,
      outbox: { kick: vi.fn() },
    });
    const created = await service.startSync(
      { actorId: 'user-1' },
      { accountId: ACCOUNT_ID },
    );
    const outbox = await store.claimOutbox(
      new Date().toISOString(),
      'remove-auth-failure-lease',
      new Date(Date.now() + 10_000).toISOString(),
      1,
    );
    await store.markOutboxPublished(
      outbox[0].id,
      outbox[0].leaseToken ?? '',
      new Date().toISOString(),
    );
    const operation = new SyncMailboxOperation({ store, adapters });
    const running = operation.execute(outbox[0].payload);

    await entered.promise;
    await service.removeAccount({ actorId: 'user-1' }, ACCOUNT_ID);
    await drainRemoval(ACCOUNT_ID);
    providerGate.resolve();

    await expect(running).resolves.toBeUndefined();
    await expect(store.getAccount(ACCOUNT_ID)).resolves.toBeUndefined();
    await expect(store.getSyncRun(created.id)).resolves.toBeUndefined();
  });

  it('lists every account for management without granting cross-user sync', async () => {
    await store.saveAccount({
      ...account(),
      id: OTHER_ACCOUNT_ID,
      userId: 'user-2',
      address: 'other@example.com',
    });
    const service = new DefaultMailService({
      store,
      adapters: resolver(baseAdapter()),
      outbox: { kick: vi.fn() },
    });
    await store.createSyncRun({
      id: OTHER_SYNC_RUN_ID,
      accountId: OTHER_ACCOUNT_ID,
      requestedBy: 'user-2',
      mode: 'initial',
      policy: { maxMessages: 100, batchSize: 20 },
    });
    await store.createSubmission(
      {
        id: OTHER_SUBMISSION_ID,
        accountId: OTHER_ACCOUNT_ID,
        status: 'accepted',
      },
      'operation-log-test',
      'operation-log-test-fingerprint',
    );

    await expect(
      service.listManagedAccounts({ actorId: 'user-1' }),
    ).resolves.toEqual([
      expect.objectContaining({
        id: ACCOUNT_ID,
        userId: 'user-1',
        canSync: true,
      }),
      expect.objectContaining({
        id: OTHER_ACCOUNT_ID,
        userId: 'user-2',
        canSync: false,
      }),
    ]);
    await expect(
      service.listManagedSyncRunsPage({ actorId: 'user-1' }, undefined, 20),
    ).resolves.toEqual({
      items: [
        expect.objectContaining({
          accountId: OTHER_ACCOUNT_ID,
          canManage: false,
        }),
      ],
      total: 1,
      latestUpdatedAt: expect.any(String),
    });
    await expect(
      service.listManagedSubmissionsPage({ actorId: 'user-1' }, undefined, 20),
    ).resolves.toEqual({
      items: [expect.objectContaining({ accountId: OTHER_ACCOUNT_ID })],
      total: 1,
      latestUpdatedAt: expect.any(String),
    });
    await expect(
      service.listManagedFolders({ actorId: 'user-1' }, UNKNOWN_ACCOUNT_ID),
    ).rejects.toMatchObject({
      status: 'NOT_FOUND',
      reason: 'MAIL_ACCOUNT_NOT_FOUND',
    });
  });

  // MAIL-SEND-SRV-001/002, MAIL-API-008/009, and MAIL-DATA-004: recovery fences.
  it('resumes a pending submission after interruption before claiming', async () => {
    const sendMessage = vi.fn<MailProviderAdapter['sendMessage']>(async () => ({
      status: 'accepted',
      providerMessageId: 'provider-sent-after-resume',
    }));
    const claim = vi.spyOn(store, 'claimSubmission');
    claim.mockResolvedValueOnce(false);
    const service = new DefaultMailService({
      store,
      adapters: resolver({ ...baseAdapter(), sendMessage }),
      outbox: { kick: vi.fn() },
    });
    const input = {
      accountId: ACCOUNT_ID,
      identityId: IDENTITY_ID,
      to: [{ address: 'recipient@example.com' }],
      subject: 'Resume me',
      text: 'Mail body',
      idempotencyKey: 'interrupted-before-claim',
    } as const;

    const interrupted = await service.sendMessage({ actorId: 'user-1' }, input);
    const resumed = await service.sendMessage({ actorId: 'user-1' }, input);

    expect(interrupted.status).toBe('pending');
    expect(resumed).toMatchObject({
      status: 'accepted',
      providerMessageId: 'provider-sent-after-resume',
    });
    expect(sendMessage).toHaveBeenCalledTimes(1);
  });

  it('rejects reuse of an idempotency key for different content', async () => {
    const sendMessage = vi.fn<MailProviderAdapter['sendMessage']>(async () => ({
      status: 'accepted',
      providerMessageId: 'provider-sent-1',
    }));
    const service = new DefaultMailService({
      store,
      adapters: resolver({ ...baseAdapter(), sendMessage }),
      outbox: { kick: vi.fn() },
    });
    const input = {
      accountId: ACCOUNT_ID,
      identityId: IDENTITY_ID,
      to: [{ address: 'recipient@example.com' }],
      subject: 'First content',
      text: 'Mail body',
      idempotencyKey: 'request-conflict',
    } as const;

    await service.sendMessage({ actorId: 'user-1' }, input);

    await expect(
      service.sendMessage(
        { actorId: 'user-1' },
        { ...input, subject: 'Different content' },
      ),
    ).rejects.toThrow('idempotency key');
    expect(sendMessage).toHaveBeenCalledTimes(1);
  });

  it('treats a changed signature as different idempotent content', async () => {
    const sendMessage = vi.fn<MailProviderAdapter['sendMessage']>(async () => ({
      status: 'accepted',
      providerMessageId: 'provider-sent-1',
    }));
    const service = new DefaultMailService({
      store,
      adapters: resolver({ ...baseAdapter(), sendMessage }),
      outbox: { kick: vi.fn() },
    });
    const input = {
      accountId: ACCOUNT_ID,
      identityId: IDENTITY_ID,
      signatureId: null,
      to: [{ address: 'recipient@example.com' }],
      subject: 'Same content',
      text: 'Mail body',
      idempotencyKey: 'signature-conflict',
    } as const;

    await service.sendMessage({ actorId: 'user-1' }, input);

    await expect(
      service.sendMessage(
        { actorId: 'user-1' },
        { ...input, signatureId: SIGNATURE_ID },
      ),
    ).rejects.toThrow('idempotency key');
    expect(sendMessage).toHaveBeenCalledTimes(1);
  });

  it('distinguishes the default signature from explicitly selecting none', async () => {
    const sendMessage = vi.fn<MailProviderAdapter['sendMessage']>(async () => ({
      status: 'accepted',
      providerMessageId: 'provider-sent-1',
    }));
    const service = new DefaultMailService({
      store,
      adapters: resolver({ ...baseAdapter(), sendMessage }),
      outbox: { kick: vi.fn() },
    });
    const input = {
      accountId: ACCOUNT_ID,
      identityId: IDENTITY_ID,
      to: [{ address: 'recipient@example.com' }],
      subject: 'Same content',
      text: 'Mail body',
      idempotencyKey: 'default-signature-conflict',
    } as const;

    await service.sendMessage({ actorId: 'user-1' }, input);
    await expect(
      service.sendMessage(
        { actorId: 'user-1' },
        { ...input, signatureId: null },
      ),
    ).rejects.toThrow('idempotency key');
    expect(sendMessage).toHaveBeenCalledTimes(1);
  });

  it('does not allow an expired sender lease to overwrite recovery', async () => {
    const created = await store.createSubmission(
      {
        id: EXPIRED_SUBMISSION_ID,
        accountId: ACCOUNT_ID,
        status: 'pending',
      },
      'lease-test',
      'fingerprint',
    );
    await store.claimSubmission(
      created.id,
      'expired-sender',
      new Date(Date.now() - 1_000).toISOString(),
    );
    await store.recoverExpiredSubmissions(new Date().toISOString());

    const finished = await store.finishSubmission(
      { ...created, status: 'accepted', providerMessageId: 'too-late' },
      'expired-sender',
    );

    expect(finished).toMatchObject({ status: 'unknown' });
    expect(finished.providerMessageId).toBeUndefined();
  });

  it('rejects sending and synchronization for an inactive account', async () => {
    await store.saveAccount({ ...account(), status: 'revoked' });
    const service = new DefaultMailService({
      store,
      adapters: resolver(baseAdapter()),
      outbox: { kick: vi.fn() },
    });

    await expect(
      service.sendMessage(
        { actorId: 'user-1' },
        {
          accountId: ACCOUNT_ID,
          identityId: IDENTITY_ID,
          to: [{ address: 'recipient@example.com' }],
          subject: 'Hello',
          text: 'Mail body',
          idempotencyKey: 'inactive-account',
        },
      ),
    ).rejects.toThrow('not active');
    await expect(
      service.startSync({ actorId: 'user-1' }, { accountId: ACCOUNT_ID }),
    ).rejects.toThrow('not active');
  });

  // MAIL-SYNC-001/005/006/007/008/009/011: resumable sync consistency.
  it('imports history in pages and catches up from the starting watermark', async () => {
    const listMessages = vi
      .fn<NonNullable<MailProviderAdapter['listMessages']>>()
      .mockResolvedValueOnce({
        ok: true,
        value: {
          messages: [message('history-1', 'First')],
          nextCursor: 'page-2',
        },
      })
      .mockResolvedValueOnce({
        ok: true,
        value: { messages: [message('history-2', 'Second')] },
      });
    const listChanges = vi.fn<NonNullable<MailProviderAdapter['listChanges']>>(
      async (_input) => ({
        ok: true,
        value: {
          messages: [
            message('history-2', 'Second, updated'),
            message('new-1', 'New'),
          ],
          deletedProviderMessageIds: [],
          nextCursor: { value: 'watermark-2' },
          hasMore: false,
        },
      }),
    );
    const adapters = resolver({
      ...baseAdapter(),
      getCurrentSyncCursor: async () => ({
        ok: true,
        value: { value: 'watermark-1' },
      }),
      listMessages,
      listChanges,
    });
    executor = await InlineJobExecutor.ready();
    runtime = createMailRuntime({
      store,
      adapters,
      executor,
    });
    const service = new DefaultMailService({
      store,
      adapters,
      outbox: { kick: vi.fn() },
      syncBatchSize: 1,
    });
    const created = await service.startSync(
      { actorId: 'user-1' },
      { accountId: ACCOUNT_ID },
    );

    for (let step = 0; step < 5; step += 1) {
      await runtime.publishPending();
    }

    const completed = await store.getSyncRun(created.id);
    const messages = await service.listMessages(
      { actorId: 'user-1' },
      { accountIds: [ACCOUNT_ID], limit: 20 },
    );
    expect(completed).toMatchObject({
      status: 'completed',
      phase: 'completed',
      processedMessages: 6,
      changeCursor: { value: 'watermark-2' },
    });
    expect(messages.items).toHaveLength(3);
    expect(messages.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          providerMessageId: 'history-2',
          subject: 'Second, updated',
        }),
      ]),
    );
    expect(listMessages).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ cursor: 'page-2', limit: 1 }),
    );
    expect(listChanges).toHaveBeenCalledWith({
      cursor: { value: 'watermark-1' },
      limit: 1,
      signal: expect.any(AbortSignal),
    });
    expect(await store.getSyncCursor(ACCOUNT_ID)).toEqual({
      value: 'watermark-2',
    });
    await expect(
      service.listSyncRuns({ actorId: 'user-1' }),
    ).resolves.toMatchObject([
      {
        id: created.id,
        accountId: ACCOUNT_ID,
        status: 'completed',
      },
    ]);

    const next = await service.startSync(
      { actorId: 'user-1' },
      { accountId: ACCOUNT_ID },
    );
    expect(next.mode).toBe('incremental');
  });

  it('rescans history before catching up when an initial cursor expires', async () => {
    const getCurrentSyncCursor = vi
      .fn<NonNullable<MailProviderAdapter['getCurrentSyncCursor']>>()
      .mockResolvedValueOnce({
        ok: true,
        value: { value: 'watermark-before-import' },
      })
      .mockResolvedValueOnce({
        ok: true,
        value: { value: 'watermark-after-import' },
      });
    const listChanges = vi
      .fn<NonNullable<MailProviderAdapter['listChanges']>>()
      .mockResolvedValueOnce({
        ok: false,
        error: {
          code: 'TEST_SYNC_CURSOR_INVALID',
          message: 'The cursor expired.',
          category: 'provider',
          retryable: false,
        },
      })
      .mockResolvedValueOnce({
        ok: true,
        value: {
          messages: [],
          deletedProviderMessageIds: [],
          nextCursor: { value: 'watermark-after-import' },
          hasMore: false,
        },
      });
    const adapters = resolver({
      ...baseAdapter(),
      getCurrentSyncCursor,
      listMessages: vi.fn(async () => ({
        ok: true as const,
        value: { messages: [message('rescanned', 'Recovered')] },
      })),
      listChanges,
    });
    executor = await InlineJobExecutor.ready();
    runtime = createMailRuntime({
      store,
      adapters,
      executor,
    });
    const service = new DefaultMailService({
      store,
      adapters,
      outbox: { kick: vi.fn() },
      syncBatchSize: 100,
    });
    const created = await service.startSync(
      { actorId: 'user-1' },
      { accountId: ACCOUNT_ID },
    );

    for (let step = 0; step < 6; step += 1) {
      await runtime.publishPending();
    }

    expect(await store.getSyncRun(created.id)).toMatchObject({
      status: 'completed',
      phase: 'completed',
      changeCursor: { value: 'watermark-after-import' },
    });
    expect(getCurrentSyncCursor).toHaveBeenCalledTimes(2);
    expect(listChanges).toHaveBeenNthCalledWith(1, {
      cursor: { value: 'watermark-before-import' },
      limit: 100,
      signal: expect.any(AbortSignal),
    });
    expect(listChanges).toHaveBeenNthCalledWith(2, {
      cursor: { value: 'watermark-after-import' },
      limit: 100,
      signal: expect.any(AbortSignal),
    });
  });

  it('filters synchronized messages by folder and provider conversation', async () => {
    await store.commitSyncBatch({
      accountId: ACCOUNT_ID,
      folders: [
        {
          providerFolderId: 'inbox',
          type: 'inbox',
          name: 'Inbox',
          kind: 'folder',
        },
        {
          providerFolderId: 'sent',
          type: 'sent',
          name: 'Sent',
          kind: 'folder',
        },
      ],
      messages: [
        {
          ...message('thread-message-1', 'Project update'),
          providerConversationId: 'conversation-1',
        },
        {
          ...message('thread-message-2', 'Re: Project update'),
          providerConversationId: 'conversation-1',
          providerFolderIds: ['sent'],
          receivedAt: '2026-09-04T00:00:00.000Z',
        },
        {
          ...message('thread-message-3', 'Re: Project update'),
          providerConversationId: 'conversation-1',
          providerFolderIds: ['sent'],
          receivedAt: '2026-09-05T00:00:00.000Z',
        },
        message('standalone-message', 'Standalone'),
      ],
      deletedProviderMessageIds: [],
      nextCursor: { value: 'cursor-1' },
    });

    const inbox = await store.listMessages('user-1', {
      accountIds: [ACCOUNT_ID],
      folderIds: ['inbox'],
    });
    const syntheticInbox = await store.listMessages('user-1', {
      accountIds: [ACCOUNT_ID],
      folderIds: ['__nocobase_default_inbox__'],
    });
    const conversation = await store.listConversationMessages(
      'user-1',
      ACCOUNT_ID,
      'conversation-1',
    );

    expect(inbox.items.map((item) => item.providerMessageId)).toEqual(
      expect.arrayContaining(['thread-message-1', 'standalone-message']),
    );
    expect(inbox.items).toHaveLength(2);
    expect(syntheticInbox.items.map((item) => item.providerMessageId)).toEqual(
      expect.arrayContaining(['thread-message-1', 'standalone-message']),
    );
    expect(
      inbox.items.find((item) => item.providerMessageId === 'thread-message-1')
        ?.subjectCount,
    ).toBe(3);
    expect(conversation.items.map((item) => item.providerMessageId)).toEqual([
      'thread-message-1',
      'thread-message-2',
      'thread-message-3',
    ]);
  });

  it('searches subject, preview, sender, and recipient fields without searching the body', async () => {
    await store.commitSyncBatch({
      accountId: ACCOUNT_ID,
      folders: [
        {
          providerFolderId: 'inbox',
          type: 'inbox',
          name: 'Inbox',
          kind: 'folder',
        },
      ],
      messages: [
        {
          ...message('sender-fields', 'Ordinary subject'),
          from: { name: 'Alice Sender', address: 'alice@example.com' },
          text: 'secret-body-only',
        },
        {
          ...message('recipient-fields', 'Recipient subject'),
          to: [{ name: 'Bob Recipient', address: 'bob@example.com' }],
        },
      ],
      deletedProviderMessageIds: [],
      nextCursor: { value: 'cursor-search-fields' },
    });

    await expect(
      store.listMessages('user-1', { query: 'Alice Sender' }),
    ).resolves.toMatchObject({
      items: [expect.objectContaining({ providerMessageId: 'sender-fields' })],
    });
    await expect(
      store.listMessages('user-1', { query: 'alice@example.com' }),
    ).resolves.toMatchObject({
      items: [expect.objectContaining({ providerMessageId: 'sender-fields' })],
    });
    await expect(
      store.listMessages('user-1', { query: 'Bob Recipient' }),
    ).resolves.toMatchObject({
      items: [
        expect.objectContaining({ providerMessageId: 'recipient-fields' }),
      ],
    });
    await expect(
      store.listMessages('user-1', { query: 'bob@example.com' }),
    ).resolves.toMatchObject({
      items: [
        expect.objectContaining({ providerMessageId: 'recipient-fields' }),
      ],
    });
    await expect(
      store.listMessages('user-1', { query: 'secret-body-only' }),
    ).resolves.toMatchObject({ items: [] });
  });

  it('uses stable keyset cursors for mailbox and conversation pages', async () => {
    await store.commitSyncBatch({
      accountId: ACCOUNT_ID,
      folders: [],
      messages: [
        {
          ...message('thread-message-1', 'Project update'),
          providerConversationId: 'conversation-1',
          receivedAt: '2026-09-01T00:00:00.000Z',
        },
        {
          ...message('thread-message-2', 'Re: Project update'),
          providerConversationId: 'conversation-1',
          receivedAt: '2026-09-02T00:00:00.000Z',
        },
        {
          ...message('thread-message-3', 'Re: Project update'),
          providerConversationId: 'conversation-1',
          receivedAt: '2026-09-03T00:00:00.000Z',
        },
      ],
      deletedProviderMessageIds: [],
      nextCursor: { value: 'cursor-1' },
    });

    const mailboxFirst = await store.listMessages('user-1', {
      accountIds: [ACCOUNT_ID],
      limit: 1,
    });
    const mailboxSecond = await store.listMessages('user-1', {
      accountIds: [ACCOUNT_ID],
      cursor: mailboxFirst.nextCursor,
      limit: 1,
    });
    const conversationFirst = await store.listConversationMessages(
      'user-1',
      ACCOUNT_ID,
      'conversation-1',
      { limit: 1 },
    );
    const conversationSecond = await store.listConversationMessages(
      'user-1',
      ACCOUNT_ID,
      'conversation-1',
      { cursor: conversationFirst.nextCursor, limit: 1 },
    );

    expect([
      mailboxFirst.items[0].providerMessageId,
      mailboxSecond.items[0].providerMessageId,
    ]).toEqual(['thread-message-3', 'thread-message-2']);
    const mailboxThird = await store.listMessages('user-1', {
      accountIds: [ACCOUNT_ID],
      offset: 2,
      limit: 1,
    });
    expect(mailboxThird.items.map((item) => item.providerMessageId)).toEqual([
      'thread-message-1',
    ]);
    expect(mailboxThird.nextCursor).toBeUndefined();
    expect(mailboxFirst.total).toBeUndefined();
    const counted = await store.listAllMessages({
      offset: 2,
      limit: 1,
      withTotal: true,
    });
    expect(counted.total).toBe(3);
    expect(
      await store.listAllMessages({
        accountIds: [UNKNOWN_ACCOUNT_ID],
        withTotal: true,
      }),
    ).toEqual({ items: [], total: 0 });
    expect(counted.items).toEqual(mailboxThird.items);
    expect(
      (await store.listMessages('another-user', { withTotal: true })).total,
    ).toBe(0);
    expect(
      (await store.listMessages('user-1', { query: 'Re:', withTotal: true }))
        .total,
    ).toBe(2);
    expect(
      (
        await store.listMessages('user-1', {
          cursor: mailboxFirst.nextCursor,
          withTotal: true,
        })
      ).total,
    ).toBe(3);
    const allSecond = await store.listAllMessages({ offset: 1, limit: 1 });
    expect(allSecond.items.map((item) => item.id)).toEqual(
      mailboxSecond.items.map((item) => item.id),
    );
    expect(
      (await store.listMessages('another-user', { offset: 1, limit: 1 })).items,
    ).toEqual([]);
    for (const offset of [-1, 0.5, Number.MAX_SAFE_INTEGER + 1]) {
      await expect(
        store.listMessages('user-1', { offset }),
      ).rejects.toMatchObject({
        status: 'INVALID_ARGUMENT',
        reason: 'INVALID_MAIL_REQUEST',
      });
    }
    await expect(
      store.listMessages('user-1', {
        offset: 0,
        cursor: mailboxFirst.nextCursor,
      }),
    ).rejects.toMatchObject({ status: 'INVALID_ARGUMENT' });
    expect(mailboxFirst.items[0].subjectCount).toBe(3);
    expect(mailboxSecond.items[0].subjectCount).toBe(3);
    expect([
      conversationFirst.items[0].providerMessageId,
      conversationSecond.items[0].providerMessageId,
    ]).toEqual(['thread-message-3', 'thread-message-2']);
    await expect(
      store.listMessages('user-1', { cursor: 'not-a-cursor' }),
    ).rejects.toMatchObject({
      status: 'INVALID_ARGUMENT',
      reason: 'INVALID_MAIL_REQUEST',
      field: 'pageToken',
    });
  });

  it('keeps message folder JSON aligned after folder reconciliation', async () => {
    await store.commitSyncBatch({
      accountId: ACCOUNT_ID,
      folders: [
        {
          providerFolderId: 'inbox',
          type: 'inbox',
          name: 'Inbox',
          kind: 'folder',
        },
        {
          providerFolderId: 'archive',
          type: 'archive',
          name: 'Archive',
          kind: 'folder',
        },
      ],
      messages: [
        {
          ...message('message-1', 'Project update'),
          providerFolderIds: ['inbox', 'archive'],
        },
      ],
      deletedProviderMessageIds: [],
      nextCursor: { value: 'cursor-1' },
    });
    const pending = await store.createSyncRun({
      id: FOLDER_SYNC_RUN_ID,
      accountId: ACCOUNT_ID,
      requestedBy: 'user-1',
      mode: 'initial',
      policy: { maxMessages: 100, batchSize: 10 },
    });
    const running = await store.claimSyncRun(
      pending.id,
      pending.revision,
      pending.phase,
      'folder-reconciliation-lease',
      new Date(Date.now() + 10_000).toISOString(),
    );
    expect(running).toBeDefined();
    await store.commitSyncStep({
      run: running!,
      folders: [],
      completeProviderFolderIds: ['inbox'],
      messages: [],
      phase: 'history',
      status: 'running',
      createNextTask: false,
    });

    const stored = await store.listMessages('user-1', {
      accountIds: [ACCOUNT_ID],
    });
    expect(stored.items[0].folderIds).toEqual(['inbox']);
  });

  it('persists a retry Outbox without advancing the failed page checkpoint', async () => {
    const adapters = resolver({
      ...baseAdapter(),
      getCurrentSyncCursor: async () => ({
        ok: false,
        error: {
          code: 'PROVIDER_RATE_LIMITED',
          message: 'Try again later.',
          category: 'rate_limit',
          retryable: true,
          retryAfterMs: 1_000,
        },
      }),
      listMessages: async () => ({ ok: true, value: { messages: [] } }),
    });
    const service = new DefaultMailService({
      store,
      adapters,
      outbox: { kick: vi.fn() },
    });
    const created = await service.startSync(
      { actorId: 'user-1' },
      { accountId: ACCOUNT_ID },
    );
    const original = await store.claimOutbox(
      new Date().toISOString(),
      'original-lease',
      new Date(Date.now() + 10_000).toISOString(),
      10,
    );
    await Promise.all(
      original.map((record) =>
        store.markOutboxPublished(
          record.id,
          record.leaseToken ?? '',
          new Date().toISOString(),
        ),
      ),
    );
    const operation = new SyncMailboxOperation({ store, adapters });

    await operation.execute(original[0].payload);

    const run = await store.getSyncRun(created.id);
    expect(run).toMatchObject({
      status: 'pending',
      phase: 'preparing',
      processedPages: 0,
      error: { code: 'PROVIDER_RATE_LIMITED' },
    });
    expect(await store.getAccount(ACCOUNT_ID)).toMatchObject({
      status: 'active',
    });
    const claimed = await store.claimOutbox(
      new Date(Date.now() + 2_000).toISOString(),
      'test-lease',
      new Date(Date.now() + 10_000).toISOString(),
      10,
    );
    expect(claimed).toHaveLength(1);
    expect(claimed[0].deduplicationKey).toContain(':retry:');
  });

  it.each([
    {
      reason: 'rateLimitExceeded',
      status: 403,
      category: 'rate_limit',
      runStatus: 'pending',
      accountStatus: 'active',
    },
    {
      reason: 'userRateLimitExceeded',
      status: 403,
      category: 'rate_limit',
      runStatus: 'pending',
      accountStatus: 'active',
    },
    {
      reason: 'dailyLimitExceeded',
      status: 403,
      category: 'provider',
      runStatus: 'failed',
      accountStatus: 'active',
    },
    {
      reason: 'domainPolicy',
      status: 403,
      category: 'provider',
      runStatus: 'failed',
      accountStatus: 'active',
    },
    {
      reason: 'accessNotConfigured',
      status: 403,
      category: 'provider',
      runStatus: 'failed',
      accountStatus: 'active',
    },
    {
      reason: 'authError',
      status: 401,
      category: 'authentication',
      runStatus: 'failed',
      accountStatus: 'reauthorizationRequired',
    },
    {
      reason: 'insufficientPermissions',
      status: 403,
      category: 'authentication',
      runStatus: 'failed',
      accountStatus: 'reauthorizationRequired',
    },
    {
      reason: undefined,
      status: 429,
      category: 'rate_limit',
      runStatus: 'pending',
      accountStatus: 'active',
    },
    {
      reason: undefined,
      status: 503,
      category: 'provider',
      runStatus: 'pending',
      accountStatus: 'active',
    },
  ] as const)(
    'applies Gmail $status $reason to synchronization and account state',
    async ({ reason, status, category, runStatus, accountStatus }) => {
      const providerError = await responseError(
        'GMAIL',
        Response.json(
          {
            error: {
              ...(reason ? { errors: [{ reason }] } : {}),
              message: 'Private provider diagnostic',
            },
          },
          { status, headers: { 'retry-after': '1' } },
        ),
      );
      const adapters = resolver({
        ...baseAdapter(),
        getCurrentSyncCursor: async () => ({
          ok: false,
          error: providerError,
        }),
        listMessages: async () => ({ ok: true, value: { messages: [] } }),
      });
      const service = new DefaultMailService({
        store,
        adapters,
        outbox: { kick: vi.fn() },
      });
      const created = await service.startSync(
        { actorId: 'user-1' },
        { accountId: ACCOUNT_ID },
      );
      const original = await store.claimOutbox(
        new Date().toISOString(),
        'gmail-error-original-lease',
        new Date(Date.now() + 10_000).toISOString(),
        1,
      );
      expect(original).toHaveLength(1);
      await store.markOutboxPublished(
        original[0].id,
        original[0].leaseToken ?? '',
        new Date().toISOString(),
      );

      await new SyncMailboxOperation({ store, adapters }).execute(
        original[0].payload,
      );

      const run = await store.getSyncRun(created.id);
      expect(run).toMatchObject({
        status: runStatus,
        processedPages: 0,
        error: { code: `GMAIL_HTTP_${status}`, category },
      });
      expect(run?.error?.reasonCode).toBe(providerError.reasonCode);
      expect(await store.getAccount(ACCOUNT_ID)).toMatchObject({
        status: accountStatus,
      });
      const retryJobs = await store.claimOutbox(
        new Date(Date.now() + 60_000).toISOString(),
        'gmail-error-retry-lease',
        new Date(Date.now() + 70_000).toISOString(),
        1,
      );
      expect(retryJobs).toHaveLength(runStatus === 'pending' ? 1 : 0);
    },
  );

  it('renews the sync-run lease while a Provider request is still running', async () => {
    const entered = Promise.withResolvers<void>();
    const providerGate = Promise.withResolvers<void>();
    const adapters = resolver({
      ...baseAdapter(),
      getCurrentSyncCursor: async () => {
        entered.resolve();
        await providerGate.promise;
        return { ok: true, value: { value: 'watermark-1' } };
      },
      listMessages: async () => ({ ok: true, value: { messages: [] } }),
    });
    const service = new DefaultMailService({
      store,
      adapters,
      outbox: { kick: vi.fn() },
    });
    await service.startSync({ actorId: 'user-1' }, { accountId: ACCOUNT_ID });
    const outbox = await store.claimOutbox(
      new Date().toISOString(),
      'heartbeat-outbox-lease',
      new Date(Date.now() + 10_000).toISOString(),
      1,
    );
    await store.markOutboxPublished(
      outbox[0].id,
      outbox[0].leaseToken ?? '',
      new Date().toISOString(),
    );
    const renew = vi.spyOn(store, 'renewSyncRunLease');
    vi.useFakeTimers({ now: new Date() });
    const operation = new SyncMailboxOperation({
      store,
      adapters,
      leaseMs: 3_000,
    });

    const running = operation.execute(outbox[0].payload);
    await entered.promise;
    await vi.advanceTimersByTimeAsync(1_000);

    expect(renew).toHaveBeenCalledTimes(1);
    providerGate.resolve();
    await running;
  });

  it('clears an expired Provider cursor so the next sync can rebootstrap', async () => {
    await store.commitSyncBatch({
      accountId: ACCOUNT_ID,
      folders: [],
      messages: [],
      deletedProviderMessageIds: [],
      nextCursor: { value: 'expired-cursor' },
    });
    const adapters = resolver({
      ...baseAdapter(),
      listFolders: async () => ({
        ok: true,
        value: { folders: [], completeProviderFolderIds: [] },
      }),
      listChanges: async () => ({
        ok: false,
        error: {
          code: 'TEST_SYNC_CURSOR_INVALID',
          message: 'The cursor expired.',
          category: 'provider',
          retryable: false,
        },
      }),
    });
    const service = new DefaultMailService({
      store,
      adapters,
      outbox: { kick: vi.fn() },
    });
    const created = await service.startSync(
      { actorId: 'user-1' },
      { accountId: ACCOUNT_ID },
    );
    const task = await store.claimOutbox(
      new Date().toISOString(),
      'cursor-outbox-lease',
      new Date(Date.now() + 10_000).toISOString(),
      1,
    );
    await store.markOutboxPublished(
      task[0].id,
      task[0].leaseToken ?? '',
      new Date().toISOString(),
    );
    const operation = new SyncMailboxOperation({ store, adapters });

    await operation.execute(task[0].payload);
    const nextTask = await store.claimOutbox(
      new Date().toISOString(),
      'cursor-next-outbox-lease',
      new Date(Date.now() + 10_000).toISOString(),
      1,
    );
    await operation.execute(nextTask[0].payload);

    expect(await store.getSyncRun(created.id)).toMatchObject({
      status: 'running',
      phase: 'preparing',
      recovering: true,
      mode: 'initial',
    });
    expect(await store.getSyncCursor(ACCOUNT_ID)).toBeUndefined();
    const restarted = await service.startSync(
      { actorId: 'user-1' },
      { accountId: ACCOUNT_ID },
    );
    expect(restarted.mode).toBe('initial');
  });

  it('marks an account for reauthorization after a terminal auth failure', async () => {
    const sendMessage = vi.fn<MailProviderAdapter['sendMessage']>(async () => ({
      status: 'failed',
      error: {
        code: 'TEST_OAUTH_INVALID_GRANT',
        message: 'The refresh token was revoked.',
        category: 'authentication',
        retryable: false,
      },
    }));
    const service = new DefaultMailService({
      store,
      adapters: resolver({ ...baseAdapter(), sendMessage }),
      outbox: { kick: vi.fn() },
    });

    await service.sendMessage(
      { actorId: 'user-1' },
      {
        accountId: ACCOUNT_ID,
        identityId: IDENTITY_ID,
        to: [{ address: 'recipient@example.com' }],
        subject: 'Authentication failure',
        text: 'Mail body',
        idempotencyKey: 'auth-failure',
      },
    );

    expect(await store.getAccount(ACCOUNT_ID)).toMatchObject({
      status: 'reauthorizationRequired',
    });
  });

  it('ignores a redelivered task after its sync step advanced', async () => {
    const listMessages = vi.fn<
      NonNullable<MailProviderAdapter['listMessages']>
    >(async () => ({ ok: true, value: { messages: [] } }));
    const adapters = resolver({
      ...baseAdapter(),
      getCurrentSyncCursor: async () => ({
        ok: true,
        value: { value: 'watermark-1' },
      }),
      listMessages,
      listChanges: async () => ({
        ok: true,
        value: {
          messages: [],
          deletedProviderMessageIds: [],
          nextCursor: { value: 'watermark-1' },
          hasMore: false,
        },
      }),
    });
    const service = new DefaultMailService({
      store,
      adapters,
      outbox: { kick: vi.fn() },
    });
    const created = await service.startSync(
      { actorId: 'user-1' },
      { accountId: ACCOUNT_ID },
    );
    const first = await store.claimOutbox(
      new Date().toISOString(),
      'first-outbox-lease',
      new Date(Date.now() + 10_000).toISOString(),
      1,
    );
    await store.markOutboxPublished(
      first[0].id,
      first[0].leaseToken ?? '',
      new Date().toISOString(),
    );
    const operation = new SyncMailboxOperation({ store, adapters });

    await operation.execute(first[0].payload);
    await operation.execute(first[0].payload);

    expect(listMessages).not.toHaveBeenCalled();
    expect(await store.getSyncRun(created.id)).toMatchObject({
      phase: 'history',
      revision: 1,
      processedPages: 1,
    });
  });

  it('fences Outbox completion by lease token', async () => {
    const service = new DefaultMailService({
      store,
      adapters: resolver(baseAdapter()),
      outbox: { kick: vi.fn() },
    });
    await service.startSync({ actorId: 'user-1' }, { accountId: ACCOUNT_ID });
    const first = await store.claimOutbox(
      new Date().toISOString(),
      'old-lease',
      new Date(Date.now() - 1_000).toISOString(),
      1,
    );
    const second = await store.claimOutbox(
      new Date().toISOString(),
      'new-lease',
      new Date(Date.now() + 10_000).toISOString(),
      1,
    );

    expect(
      await store.markOutboxPublished(
        first[0].id,
        'old-lease',
        new Date().toISOString(),
      ),
    ).toBe(false);
    expect(
      await store.markOutboxPublished(
        second[0].id,
        'new-lease',
        new Date().toISOString(),
      ),
    ).toBe(true);
  });
});

function account(): MailAccount {
  return {
    id: ACCOUNT_ID,
    userId: 'user-1',
    provider: { type: 'test', name: 'test' },
    address: 'sender@example.com',
    credentialReference: 'secret:test',
    scopes: [],
    status: 'active',
    initialSyncReceivedAfter: '2026-09-01T00:00:00.000Z',
  };
}

function resolver(adapter: MailProviderAdapter): MailProviderAdapterResolver {
  return { resolve: async () => adapter };
}

function baseAdapter(): MailProviderAdapter {
  return {
    identity: { type: 'test', name: 'test' },
    capabilities: {
      receive: true,
      send: true,
      incrementalSync: true,
      pushNotifications: false,
      folders: false,
      labels: false,
      drafts: false,
      moveMessage: false,
      aliases: false,
    },
  };
}

function message(
  providerMessageId: string,
  subject: string,
): NormalizedMailMessage {
  return {
    providerMessageId,
    providerFolderIds: ['inbox'],
    to: [{ address: 'sender@example.com' }],
    cc: [],
    bcc: [],
    replyTo: [],
    references: [],
    subject,
    receivedAt: '2026-09-03T00:00:00.000Z',
    read: false,
    starred: false,
    draft: false,
    attachments: [],
  };
}

function streamOf(value: string): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(value));
      controller.close();
    },
  });
}
