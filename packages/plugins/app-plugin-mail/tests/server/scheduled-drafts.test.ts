import {
  createMailTestDatabase,
  destroyMailTestDatabase,
} from '../helpers/database.js';
import { type DatabaseManager } from '@nocobase/db';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { createDatabaseMailStore } from '../../server/store.js';
import { DefaultMailService } from '../../server/service.js';
import { SendMailOperation } from '../../server/operations/send-mail.js';
import { MAIL_LOCAL_DRAFT_FOLDER_ID } from '../../shared/mail.js';
import type {
  MailComposeInput,
  MailProviderAdapter,
  MailStore,
} from '../../server/types.js';

describe('scheduled draft lifecycle', () => {
  let database: DatabaseManager;
  let store: MailStore;
  let service: DefaultMailService;
  let operation: SendMailOperation;
  let send: ReturnType<
    typeof vi.fn<NonNullable<MailProviderAdapter['sendMessage']>>
  >;
  const actor = { actorId: 'user' };
  const input: MailComposeInput = {
    accountId: '10000000-0000-4000-8000-000000000001',
    identityId: '20000000-0000-4000-8000-000000000001',
    idempotencyKey: 'first',
    to: [{ address: 'to@example.com' }],
    cc: [{ address: 'cc@example.com' }],
    bcc: [{ address: 'bcc@example.com' }],
    subject: 'Later',
    text: 'Body',
    html: '<p>Body</p>',
    scheduledAt: '2099-01-01T10:00:00Z',
  };
  beforeEach(async () => {
    database = await createMailTestDatabase();
    store = createDatabaseMailStore(database);
    await store.saveAccount({
      id: '10000000-0000-4000-8000-000000000001',
      userId: 'user',
      provider: { type: 'test', name: 'test' },
      address: 'me@example.com',
      credentialReference: 'test',
      scopes: [],
      status: 'active',
    });
    await store.replaceIdentities('10000000-0000-4000-8000-000000000001', [
      {
        id: '20000000-0000-4000-8000-000000000001',
        accountId: '10000000-0000-4000-8000-000000000001',
        address: 'me@example.com',
        isPrimary: true,
        canSend: true,
      },
    ]);
    await store.commitSyncBatch({
      accountId: '10000000-0000-4000-8000-000000000001',
      folders: [
        {
          providerFolderId: 'sent',
          type: 'sent',
          kind: 'folder',
          name: 'Sent',
        },
      ],
      messages: [],
      deletedProviderMessageIds: [],
      nextCursor: { value: 'initial' },
    });
    send = vi.fn(async () => ({
      status: 'accepted' as const,
      providerMessageId: 'sent-message',
    }));
    const adapter: MailProviderAdapter = {
      identity: { type: 'test', name: 'test' },
      capabilities: {
        receive: true,
        send: true,
        incrementalSync: false,
        pushNotifications: false,
        folders: true,
        labels: false,
        drafts: false,
        moveMessage: false,
        aliases: false,
      },
      sendMessage: send,
    };
    const deps = {
      store,
      adapters: { resolve: async () => adapter },
      outbox: { kick: vi.fn() },
    };
    service = new DefaultMailService(deps);
    operation = new SendMailOperation(deps);
  });
  afterEach(async () => {
    await destroyMailTestDatabase(database);
  });
  const drafts = () =>
    store.listMessages('user', { folderIds: [MAIL_LOCAL_DRAFT_FOLDER_ID] });
  it('saves unfinished and empty drafts, then leaves them editable after failed validation', async () => {
    const draft = await service.saveDraft(actor, {
      ...input,
      scheduledAt: undefined,
      to: [{ address: '"Doe, Jane" <' }],
      text: '',
      html: '',
    });
    expect(draft.to).toEqual([{ address: '"Doe, Jane" <' }]);
    await expect(
      service.sendMessage(actor, {
        ...input,
        scheduledAt: undefined,
        draftMessageId: draft.id,
        to: draft.to,
      }),
    ).rejects.toMatchObject({
      status: 'INVALID_ARGUMENT',
      field: 'to.0.address',
    });
    expect(
      (await store.getMessage('user', input.accountId, draft.id))?.draft,
    ).toBe(true);
    expect(
      await store.getSubmissionByIdempotencyKey(
        input.accountId,
        input.idempotencyKey,
      ),
    ).toBeUndefined();
    expect(send).not.toHaveBeenCalled();
    const saved = await service.saveDraft(actor, {
      ...input,
      scheduledAt: undefined,
      draftMessageId: draft.id,
      to: [],
      text: '',
      html: '',
    });
    expect(saved.to).toEqual([]);
    await expect(
      service.sendMessage(actor, {
        ...input,
        scheduledAt: undefined,
        draftMessageId: draft.id,
        to: [{ name: 'Doe, Jane', address: 'jane@example.com' }],
      }),
    ).resolves.toMatchObject({ status: 'accepted' });
    expect(send).toHaveBeenCalledOnce();
  });
  it('rejects old invalid scheduled input before claiming or resolving the provider', async () => {
    const queued = await service.sendMessage(actor, input);
    const scheduled = await store.getScheduledSubmission(queued.id);
    const claim = vi.spyOn(store, 'claimSubmission');
    await expect(
      operation.execute(
        actor,
        {
          ...scheduled!.input,
          to: [{ address: 'Old Name <old@example.com>' }],
        },
        { scheduledDelivery: true },
      ),
    ).rejects.toMatchObject({
      status: 'INVALID_ARGUMENT',
      field: 'to.0.address',
    });
    expect(claim).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });
  async function deliver(id: string) {
    const scheduled = await store.getScheduledSubmission(id);
    if (!scheduled) throw new Error('Missing scheduled input');
    return operation.execute(actor, scheduled.input, {
      scheduledDelivery: true,
    });
  }

  it('keeps a single locked draft with time, recipients and body, then cancels and reschedules it', async () => {
    const submission = await service.sendMessage(actor, input);
    await expect(service.sendMessage(actor, input)).resolves.toMatchObject({
      id: submission.id,
    });
    expect(send).not.toHaveBeenCalled();
    await store.commitSyncBatch({
      accountId: '10000000-0000-4000-8000-000000000001',
      folders: [
        {
          providerFolderId: 'provider-drafts',
          type: 'drafts',
          kind: 'folder',
          name: 'Drafts',
        },
      ],
      messages: [],
      deletedProviderMessageIds: [],
      nextCursor: { value: 'next' },
    });
    expect(
      (
        await store.listMessages('user', {
          accountIds: ['10000000-0000-4000-8000-000000000001'],
          folderIds: ['provider-drafts'],
        })
      ).items,
    ).toEqual([
      expect.objectContaining({
        scheduledSend: expect.objectContaining({ id: submission.id }),
      }),
    ]);
    const page = await drafts();
    expect(page.items).toHaveLength(1);
    const id = page.items[0].id;
    expect(page.items[0]).toMatchObject({
      draft: true,
      subject: 'Later',
      scheduledSend: {
        id: submission.id,
        status: 'pending',
        scheduledAt: '2099-01-01T10:00:00.000Z',
      },
    });
    expect(
      await store.getMessage(
        'user',
        '10000000-0000-4000-8000-000000000001',
        id,
      ),
    ).toMatchObject({
      text: 'Body',
      html: '<p>Body</p>',
      cc: input.cc,
      bcc: input.bcc,
    });
    await expect(
      service.saveDraft(actor, {
        ...input,
        scheduledAt: undefined,
        draftMessageId: id,
      }),
    ).rejects.toThrow(/Cancel/);
    await expect(
      service.sendMessage(actor, {
        ...input,
        scheduledAt: undefined,
        draftMessageId: id,
        idempotencyKey: 'duplicate',
      }),
    ).rejects.toThrow(/Cancel/);
    await expect(
      store.deleteMessage('10000000-0000-4000-8000-000000000001', id),
    ).rejects.toThrow(/Cancel/);
    await expect(
      service.cancelSubmission({ actorId: 'another-user' }, submission.id),
    ).rejects.toThrow(/not found/);
    await service.cancelSubmission(actor, submission.id);
    expect((await drafts()).items[0].scheduledSend).toBeUndefined();
    await expect(deliver(submission.id)).resolves.toMatchObject({
      status: 'cancelled',
    });
    expect(send).not.toHaveBeenCalled();
    const edited = await service.saveDraft(actor, {
      ...input,
      draftMessageId: id,
      scheduledAt: undefined,
      subject: 'Changed',
    });
    expect(edited.id).toBe(id);
    const next = await service.sendMessage(actor, {
      ...input,
      draftMessageId: id,
      subject: 'Changed',
      idempotencyKey: 'second',
    });
    expect((await drafts()).items).toHaveLength(1);
    await deliver(next.id);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.objectContaining({ subject: 'Changed' }),
      }),
    );
    expect((await drafts()).items).toEqual([]);
    expect(
      (await store.listMessages('user', { folderIds: ['sent'] })).items,
    ).toEqual([expect.objectContaining({ subject: 'Changed', draft: false })]);
  });

  it('updates the same draft with the latest content and blocks stale autosaves', async () => {
    const original = await service.saveDraft(actor, {
      ...input,
      scheduledAt: undefined,
      subject: 'Autosaved version',
    });
    const queued = await service.sendMessage(actor, {
      ...input,
      draftMessageId: original.id,
      subject: 'Latest edits',
    });
    expect((await drafts()).items).toEqual([
      expect.objectContaining({
        id: original.id,
        subject: 'Latest edits',
        scheduledSend: expect.objectContaining({ id: queued.id }),
      }),
    ]);
    await expect(
      service.sendMessage(actor, {
        ...input,
        draftMessageId: original.id,
        idempotencyKey: 'second-schedule',
      }),
    ).rejects.toThrow(/Cancel/);
    await expect(
      store.saveMessage('10000000-0000-4000-8000-000000000001', {
        providerMessageId: original.providerMessageId,
        providerFolderIds: [MAIL_LOCAL_DRAFT_FOLDER_ID],
        to: input.to,
        cc: [],
        bcc: [],
        replyTo: [],
        references: [],
        subject: 'Stale autosave',
        text: 'Stale',
        read: true,
        starred: false,
        draft: true,
        attachments: [],
      }),
    ).rejects.toThrow(/Cancel/);
    await service.cancelSubmission(actor, queued.id);
    expect(
      (
        await store.getMessage(
          'user',
          '10000000-0000-4000-8000-000000000001',
          original.id,
        )
      )?.subject,
    ).toBe('Latest edits');
  });

  it('cancels while a stale worker is preparing the send, so its claim cannot deliver', async () => {
    const submission = await service.sendMessage(actor, input);
    const prepare = operation.prepareProviderMessage.bind(operation);
    vi.spyOn(operation, 'prepareProviderMessage').mockImplementationOnce(
      async (...args) => {
        const message = await prepare(...args);
        await service.cancelSubmission(actor, submission.id);
        return message;
      },
    );
    await expect(deliver(submission.id)).resolves.toMatchObject({
      status: 'cancelled',
    });
    expect(send).not.toHaveBeenCalled();
    expect((await drafts()).items[0].scheduledSend).toBeUndefined();
  });

  it('rejects cancellation after sending starts and unlocks failed drafts', async () => {
    const submission = await service.sendMessage(actor, input);
    send.mockImplementationOnce(async () => {
      await expect(
        service.cancelSubmission(actor, submission.id),
      ).rejects.toThrow(/current state/);
      expect((await drafts()).items[0].scheduledSend?.status).toBe(
        'submitting',
      );
      return {
        status: 'failed',
        error: {
          code: 'TEST_REJECTED',
          category: 'content',
          message: 'Rejected',
          retryable: false,
        },
      };
    });
    await expect(deliver(submission.id)).resolves.toMatchObject({
      status: 'failed',
    });
    expect((await drafts()).items[0]).toMatchObject({ subject: input.subject });
    expect((await drafts()).items[0].scheduledSend).toBeUndefined();
    expect(
      (await store.getScheduledSubmission(submission.id))?.input.text,
    ).toBe(input.text);
    await service.retrySubmission(actor, submission.id);
    expect((await drafts()).items[0].scheduledSend?.status).toBe('pending');
    await expect(deliver(submission.id)).resolves.toMatchObject({
      status: 'accepted',
    });
    expect((await drafts()).items).toEqual([]);
  });

  const refusal = {
    status: 'failed',
    error: {
      code: 'REJECTED',
      category: 'recipient',
      message: 'Rejected',
      retryable: false,
    },
  } as const;

  it.each(['gmail', 'microsoft', 'imap-smtp'] as const)(
    'protects a corrected %s draft against a simultaneous activity retry',
    async (type) => {
      const account = await store.getAccount(input.accountId);
      await store.saveAccount({ ...account!, provider: { type, name: type } });
      const immediate = { ...input, scheduledAt: undefined };
      const draft = await service.saveDraft(actor, immediate);
      const original = { ...immediate, draftMessageId: draft.id };
      send.mockResolvedValueOnce(refusal);
      const failed = await service.sendMessage(actor, original);
      expect(failed.status).toBe('failed');
      expect((await drafts()).items[0].id).toBe(draft.id);
      send.mockImplementationOnce(async () => {
        await expect(
          service.retrySubmission(actor, failed.id),
        ).rejects.toThrow();
        return { status: 'accepted', providerMessageId: 'corrected' };
      });
      const corrected = {
        ...original,
        to: [{ address: 'correct@example.test' }],
        idempotencyKey: 'corrected',
      };
      expect((await service.sendMessage(actor, corrected)).status).toBe(
        'accepted',
      );
      await expect(service.retrySubmission(actor, failed.id)).rejects.toThrow();
      expect((await drafts()).items).toEqual([]);
      expect(send).toHaveBeenCalledTimes(2);
    },
  );

  it('keeps a cancelled failure editable and blocks sending while activity owns a retry', async () => {
    const immediate = { ...input, scheduledAt: undefined };
    const draft = await service.saveDraft(actor, immediate);
    const original = { ...immediate, draftMessageId: draft.id };
    send.mockResolvedValueOnce(refusal).mockResolvedValueOnce(refusal);
    const first = await service.sendMessage(actor, original);
    await service.cancelSubmission(actor, first.id);
    expect((await drafts()).items[0].id).toBe(draft.id);
    const second = await service.sendMessage(actor, {
      ...original,
      idempotencyKey: 'second',
    });
    await service.retrySubmission(actor, second.id);
    const third = { ...original, idempotencyKey: 'third' };
    await expect(service.sendMessage(actor, third)).rejects.toThrow();
    expect((await deliver(second.id)).status).toBe('accepted');
    await expect(service.sendMessage(actor, third)).rejects.toThrow();
    expect(send).toHaveBeenCalledTimes(3);
    expect((await drafts()).items).toEqual([]);
  });

  async function schedulePair() {
    const recipients = [...input.to, ...input.cc!];
    const message = { ...input, to: recipients, cc: [], bcc: [] };
    const draft = await service.saveDraft(actor, {
      ...message,
      scheduledAt: undefined,
    });
    return service.sendBulk(actor, {
      ...message,
      recipients,
      sourceDraftMessageId: draft.id,
    });
  }

  it('cancels every pending delivery from the scheduled draft', async () => {
    const batch = await schedulePair();
    await service.cancelSubmission(
      actor,
      (await drafts()).items[0].scheduledSend!.id,
      'draft',
    );
    for (const child of batch) {
      expect(
        (await store.getScheduledSubmission(child.id))?.submission.status,
      ).toBe('cancelled');
      expect(
        await store.claimSubmission(child.id, 'worker', input.scheduledAt!),
      ).toBe(false);
    }
    expect((await drafts()).items[0].scheduledSend).toBeUndefined();
  });

  it('reports acceptance when cancelling the remaining deliveries from a stale draft', async () => {
    const [first, second] = await schedulePair();
    await deliver(first.id);
    await expect(
      service.cancelSubmission(actor, first.id, 'draft'),
    ).resolves.toMatchObject({ status: 'accepted' });
    expect(
      (await store.getScheduledSubmission(second.id))?.submission.status,
    ).toBe('cancelled');
    expect((await drafts()).items).toHaveLength(0);
  });

  it('retires a pre-upgrade scheduled failure when the draft is resent', async () => {
    const queued = await service.sendMessage(actor, input);
    const draft = (await drafts()).items[0];
    await database
      .query()
      .updateTable('mailSubmissions')
      .set({ draftMessageId: null })
      .where('id', '=', queued.id)
      .execute();
    send.mockResolvedValueOnce(refusal);
    await deliver(queued.id);
    await service.sendMessage(actor, {
      ...input,
      scheduledAt: undefined,
      draftMessageId: draft.id,
      idempotencyKey: 'corrected',
    });
    await expect(service.retrySubmission(actor, queued.id)).rejects.toThrow();
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('queues sibling retries together while keeping the source draft locked', async () => {
    const batch = await schedulePair();
    send.mockResolvedValueOnce(refusal).mockResolvedValueOnce(refusal);
    for (const child of batch) await deliver(child.id);
    for (const child of batch) await service.retrySubmission(actor, child.id);
    await service.cancelSubmission(actor, batch[0].id);
    expect((await drafts()).items[0].scheduledSend?.id).toBe(batch[1].id);
    await deliver(batch[1].id);
    expect((await drafts()).items).toHaveLength(0);
  });
  it('unlocks a batch only after every child fails', async () => {
    const recipients = [...input.to, ...input.cc!];
    const immediate = {
      ...input,
      to: recipients,
      cc: [],
      bcc: [],
      scheduledAt: undefined,
    };
    const draft = await service.saveDraft(actor, immediate);
    send.mockResolvedValueOnce(refusal).mockResolvedValueOnce(refusal);
    const enqueue = store.createScheduledSubmission.bind(store);
    vi.spyOn(store, 'createScheduledSubmission').mockImplementationOnce(
      async (...args) => {
        const first = await enqueue(...args);
        await deliver(first.id);
        await expect(
          service.saveDraft(actor, { ...immediate, draftMessageId: draft.id }),
        ).rejects.toThrow();
        return first;
      },
    );
    const batch = await service.sendBulk(actor, {
      ...immediate,
      recipients,
      sourceDraftMessageId: draft.id,
    });
    await expect(
      service.saveDraft(actor, { ...immediate, draftMessageId: draft.id }),
    ).rejects.toThrow();
    await deliver(batch[1].id);
    expect((await drafts()).items[0].scheduledSend).toBeUndefined();
    await service.sendMessage(actor, {
      ...immediate,
      draftMessageId: draft.id,
      idempotencyKey: 'corrected',
    });
    for (const child of batch)
      await expect(service.retrySubmission(actor, child.id)).rejects.toThrow();
    expect(send).toHaveBeenCalledTimes(3);
  });

  it('preserves uncertain outgoing content without a draft or unsafe retry', async () => {
    const submission = await service.sendMessage(actor, input);
    send.mockResolvedValueOnce({
      status: 'submission_unknown',
      error: {
        code: 'UNKNOWN',
        category: 'unknown',
        message: 'Unknown',
        retryable: false,
      },
    });
    await deliver(submission.id);
    expect((await drafts()).items).toEqual([]);
    expect(
      (await store.getScheduledSubmission(submission.id))?.submission.status,
    ).toBe('unknown');
    await expect(
      service.cancelSubmission(actor, submission.id),
    ).rejects.toThrow(/current state/);
    await expect(service.retrySubmission(actor, submission.id)).rejects.toThrow(
      /current state/,
    );
  });

  it('preserves uploaded attachments through cancellation and edited resubmission', async () => {
    await store.createOutboundAttachment({
      id: '60000000-0000-4000-8000-000000000001',
      userId: 'user',
      fileName: 'file.txt',
      contentType: 'text/plain',
      size: 4,
      disk: 'test',
      key: 'file',
      createdAt: '2026-01-01T00:00:00Z',
      expiresAt: '2099-01-02T00:00:00Z',
    });
    const deps = {
      store,
      adapters: {
        resolve: async () => ({
          identity: { type: 'test', name: 'test' },
          capabilities: {
            receive: true,
            send: true,
            incrementalSync: false,
            pushNotifications: false,
            folders: false,
            labels: false,
            drafts: false,
            moveMessage: false,
            aliases: false,
          },
          sendMessage: send,
        }),
      },
      outboundAttachments: {
        open: async () => ({
          attachment: (await store.getOutboundAttachment(
            'user',
            '60000000-0000-4000-8000-000000000001',
          ))!,
          stream: new ReadableStream<Uint8Array>({
            start(controller) {
              controller.enqueue(new TextEncoder().encode('data'));
              controller.close();
            },
          }),
        }),
      },
    };
    // The operation only needs the read side of attachment storage for this scenario.
    const attachedOperation = new SendMailOperation({
      ...deps,
      outboundAttachments: { ...deps.outboundAttachments, create: vi.fn() },
    });
    const queued = await attachedOperation.execute(actor, {
      ...input,
      attachmentIds: ['60000000-0000-4000-8000-000000000001'],
    });
    const scheduled = await store.getScheduledSubmission(queued.id);
    const id = scheduled!.input.draftMessageId!;
    const draft = await store.getMessage(
      'user',
      '10000000-0000-4000-8000-000000000001',
      id,
    );
    expect(draft?.attachments).toEqual([
      expect.objectContaining({
        outboundAttachmentId: '60000000-0000-4000-8000-000000000001',
        fileName: 'file.txt',
      }),
    ]);
    await service.cancelSubmission(actor, queued.id);
    await expect(
      store.listExpiredOutboundAttachments('2100-01-01T00:00:00Z', 20),
    ).resolves.toEqual([]);
    await attachedOperation.execute(actor, {
      ...input,
      draftMessageId: id,
      attachmentIds: [],
      scheduledAt: undefined,
      idempotencyKey: 'send-now',
    });
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.objectContaining({
          attachments: [expect.objectContaining({ fileName: 'file.txt' })],
        }),
      }),
    );
  });
});
