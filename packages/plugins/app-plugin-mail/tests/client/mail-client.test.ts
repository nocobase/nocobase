import { ApiClientError, type AppClient } from '@nocobase/app-client';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { createElement } from 'react';
import mailPlugin, {
  mailClientToken,
  type MailMessagesQuery,
  type MailManagedMessagesQuery,
} from '@nocobase/app-plugin-mail/client';
import { describe, expect, it, vi } from 'vitest';

import { MailClient, mailErrorMessage } from '../../client/mail-client.js';

describe('MailClient', () => {
  it.each([
    'alice@example.com',
    '  Alice+Tag@Example.com  ',
    '@Example.com',
    '',
    '@',
  ])(
    'serializes optional participant unchanged in personal and managed requests: %j',
    async (participant) => {
      const requests: URLSearchParams[] = [];
      const { app } = await renderWithApp(createElement('span'), {
        plugins: [mailPlugin()],
        fetch: answerApi(({ query }) => {
          requests.push(
            new URLSearchParams(
              Object.entries(query).flatMap(([key, value]) =>
                (Array.isArray(value) ? value : [value]).map((item) => [
                  key,
                  item,
                ]),
              ),
            ),
          );
          return { data: [], meta: { total: 0, page: 1, pageSize: 20 } };
        }),
      });
      const client = app.services.resolve(mailClientToken);
      const personal: MailMessagesQuery = {
        participant,
        q: 'alice@example.com',
        pageToken: 'opaque+token',
        pageSize: 50,
      };
      const managed: MailManagedMessagesQuery = {
        participant,
        q: 'alice@example.com',
        page: 2,
        pageSize: 20,
      };
      await client.listMessages(personal);
      await client.listManagedMessages(managed);
      for (const query of requests) {
        expect(query.get('participant')).toBe(participant);
        expect(query.get('q')).toBe('alice@example.com');
      }
      expect(requests[0].get('pageToken')).toBe('opaque+token');
      expect(requests[1].get('page')).toBe('2');
      requests.length = 0;
      await client.listMessages({ q: 'alice@example.com' });
      await client.listManagedMessages({ q: 'alice@example.com' });
      for (const query of requests) {
        expect(query.has('participant')).toBe(false);
        expect(query.get('q')).toBe('alice@example.com');
      }
    },
  );
  it('shows the server translation of a failure and never its developer message', () => {
    const failure = (payload: unknown) =>
      new ApiClientError('Internal developer text', {
        status: 403,
        payload,
        reason: 'MAIL_ACCESS_DENIED',
        domain: 'mail',
        method: 'GET',
        url: '/api/me/mail/accounts',
      });
    expect(
      mailErrorMessage(
        failure({
          error: {
            reason: 'MAIL_ACCESS_DENIED',
            localizedMessage: {
              locale: 'zh-CN',
              message: '需要邮件访问权限。',
            },
          },
        }),
        'fallback',
      ),
    ).toBe('需要邮件访问权限。');
    expect(mailErrorMessage(failure({ error: {} }), 'fallback')).toBe(
      'fallback',
    );
    expect(mailErrorMessage(new Error('Translated locally'), 'fallback')).toBe(
      'Translated locally',
    );
    expect(mailErrorMessage(new TypeError('Failed to fetch'), 'fallback')).toBe(
      'fallback',
    );
  });

  it('uses management endpoints for message details and attachments', async () => {
    const request = vi.fn(async () => ({ data: { id: 'message/1' } }));
    const app = appClient(request);
    const stream = vi
      .spyOn(app, 'stream')
      .mockResolvedValue(new ReadableStream());
    const client = new MailClient(app);
    await expect(
      client.getManagedMessage('account/1', 'message/1'),
    ).resolves.toEqual({ id: 'message/1' });
    expect(request).toHaveBeenCalledWith({
      path: 'mail/management/accounts/account%2F1/messages/message%2F1',
    });
    await client.downloadManagedAttachment('account/1', 'message/1', 'file/1');
    expect(stream).toHaveBeenCalledWith({
      path: 'mail/management/accounts/account%2F1/messages/message%2F1/attachments/file%2F1',
    });
  });

  it('maps account and authorization calls onto the Mail API', async () => {
    const request = vi.fn(async ({ path }: { path: string }) => {
      if (path === 'me/mail/accounts') return { data: [{ id: 'account-1' }] };
      return {
        data: {
          authorizationUrl: 'https://accounts.example.test/authorize',
          state: 'state-1',
        },
      };
    });
    const client = new MailClient(appClient(request));

    await expect(client.listAccounts()).resolves.toEqual([{ id: 'account-1' }]);
    await client.listManagedAccounts();
    expect(request).toHaveBeenLastCalledWith({
      path: 'mail/settings/accounts',
      query: {
        status: undefined,
        provider: undefined,
        userId: undefined,
        q: undefined,
      },
    });
    await client.listManagedAccounts({
      statuses: ['reauthorizationRequired', 'revoked'],
      provider: 'gmail',
      userId: 'user-2',
      q: 'ana',
    });
    expect(request).toHaveBeenLastCalledWith({
      path: 'mail/settings/accounts',
      query: {
        status: 'reauthorizationRequired,revoked',
        provider: 'gmail',
        userId: 'user-2',
        q: 'ana',
      },
    });
    await client.listManagementAccounts();
    expect(request).toHaveBeenLastCalledWith({
      path: 'mail/management/accounts',
    });
    await client.listManagedFolders('account/1');
    expect(request).toHaveBeenLastCalledWith({
      path: 'mail/management/accounts/account%2F1/folders',
    });
    await client.listManagedSyncRunsPage({ pageToken: 'next', pageSize: 50 });
    expect(request).toHaveBeenLastCalledWith({
      path: 'mail/settings/syncRuns',
      query: { pageToken: 'next', pageSize: 50 },
    });
    await client.listManagedSubmissionsPage();
    expect(request).toHaveBeenLastCalledWith({
      path: 'mail/settings/submissions',
      query: { pageToken: undefined, pageSize: undefined },
    });
    await expect(
      client.startAuthorization({ type: 'gmail', name: 'google' }),
    ).resolves.toMatchObject({ state: 'state-1' });
    expect(request).toHaveBeenLastCalledWith({
      path: 'me/mail/authorizations',
      method: 'POST',
      json: { type: 'gmail', name: 'google' },
    });
    await client.connectAccount({
      type: 'imap-smtp',
      name: 'company-mail',
      address: 'user@example.com',
      username: 'user@example.com',
      password: 'secret',
      displayName: 'User',
    });
    expect(request).toHaveBeenLastCalledWith({
      path: 'me/mail/accounts/connect',
      method: 'POST',
      json: {
        type: 'imap-smtp',
        name: 'company-mail',
        address: 'user@example.com',
        username: 'user@example.com',
        password: 'secret',
        displayName: 'User',
      },
    });
    await client.previewSyncFolders('account/1', ['INBOX']);
    expect(request).toHaveBeenLastCalledWith({
      path: 'me/mail/accounts/account%2F1/previewSyncFolders',
      method: 'POST',
      json: { syncFolderIds: ['INBOX'] },
    });
    await client.listFolders('account/1', { includeUnsynced: true });
    expect(request).toHaveBeenLastCalledWith({
      path: 'me/mail/accounts/account%2F1/folders',
      query: { includeUnsynced: 'true' },
    });
    await client.listFolders('account/1');
    expect(request).toHaveBeenLastCalledWith({
      path: 'me/mail/accounts/account%2F1/folders',
    });
    request.mockResolvedValueOnce({
      data: [{ providerFolderId: 'INBOX', synced: true }],
      meta: { total: 1, complete: false, initialSyncCompleted: true },
    });
    await expect(client.listFolderChoices('account/1')).resolves.toEqual({
      folders: [{ providerFolderId: 'INBOX', synced: true }],
      complete: false,
      failed: false,
      initialSyncCompleted: true,
    });
    // An older server reports no flag; its list is taken as complete and a sync as importing from the start date.
    request.mockResolvedValueOnce({ data: [], meta: { total: 0 } });
    await expect(client.listFolderChoices('account/1')).resolves.toEqual({
      folders: [],
      complete: true,
      failed: false,
      initialSyncCompleted: false,
    });
    request.mockResolvedValueOnce({
      data: [],
      meta: { total: 0, complete: false, failed: true },
    });
    await expect(client.listFolderChoices('account/1')).resolves.toMatchObject({
      complete: false,
      failed: true,
    });
    expect(request).toHaveBeenLastCalledWith({
      path: 'me/mail/accounts/account%2F1/folders',
      query: { includeUnsynced: 'true' },
    });
  });

  it('requests page-numbered log pages and reads the total from meta', async () => {
    const request = vi.fn(async () => ({
      data: [],
      meta: { page: 11, pageSize: 20, total: 205 },
    }));
    const client = new MailClient(appClient(request));
    expect(await client.listSyncRunsPage({ page: 11, pageSize: 20 })).toEqual({
      items: [],
      total: 205,
    });
    expect(request).toHaveBeenLastCalledWith({
      path: 'mail/syncRuns',
      query: { page: 11, pageSize: 20 },
    });
    expect(
      await client.listSubmissionsPage({
        bulkOnly: true,
        groupByBatch: true,
        page: 11,
        pageSize: 20,
      }),
    ).toEqual({ items: [], total: 205 });
    expect(request).toHaveBeenLastCalledWith({
      path: 'mail/submissions',
      query: { bulkOnly: true, groupByBatch: true, page: 11, pageSize: 20 },
    });
  });

  it('encodes message queries and sync requests', async () => {
    const request = vi.fn(async ({ path }: { path: string }) =>
      path === 'mail/messages'
        ? {
            data: [{ id: 'message-1' }],
            meta: { nextPageToken: 'token-2', total: 41 },
          }
        : path === 'mail/management/messages'
          ? { data: [], meta: { page: 3, pageSize: 20, total: 41 } }
          : { data: { id: 'sync-1', status: 'pending' } },
    );
    const client = new MailClient(appClient(request));

    await expect(
      client.listMessages({
        accountId: 'account/1',
        q: 'from:alice',
        folderId: 'inbox',
        labelId: 'label/1',
        conversationId: 'thread/1',
        pageToken: 'token-1',
        unread: true,
        pageSize: 20,
      }),
    ).resolves.toEqual({
      items: [{ id: 'message-1' }],
      total: 41,
      nextCursor: 'token-2',
    });
    expect(request).toHaveBeenLastCalledWith({
      path: 'mail/messages',
      query: {
        accountId: 'account/1',
        q: 'from:alice',
        folderId: 'inbox',
        labelId: 'label/1',
        conversationId: 'thread/1',
        pageToken: 'token-1',
        unread: true,
        pageSize: 20,
      },
    });

    await expect(
      client.listManagedMessages({
        accountId: 'account/1',
        q: 'alice@example.com',
        folderId: 'folder/1',
        page: 3,
        pageSize: 20,
      }),
    ).resolves.toEqual({ items: [], total: 41 });
    expect(request).toHaveBeenLastCalledWith({
      path: 'mail/management/messages',
      query: {
        accountId: 'account/1',
        q: 'alice@example.com',
        folderId: 'folder/1',
        page: 3,
        pageSize: 20,
      },
    });

    await client.manageMessages({
      action: 'move',
      items: [{ accountId: 'account/1', messageId: 'message/1' }],
      providerFolderId: 'archive',
    });
    expect(request).toHaveBeenLastCalledWith({
      path: 'mail/management/messages/batchApply',
      method: 'POST',
      json: {
        action: 'move',
        items: [{ accountId: 'account/1', messageId: 'message/1' }],
        providerFolderId: 'archive',
      },
    });

    await client.startSync({
      accountId: 'account/1',
      mode: 'initial',
      receivedAfter: '2026-01-01T00:00:00.000Z',
      maxMessages: 1000,
    });
    expect(request).toHaveBeenLastCalledWith({
      path: 'me/mail/accounts/account%2F1/sync',
      method: 'POST',
      json: {
        mode: 'initial',
        receivedAfter: '2026-01-01T00:00:00.000Z',
        maxMessages: 1000,
      },
    });
  });

  it('maps P1 mailbox-management calls onto encoded Mail API paths', async () => {
    const request = vi.fn(async ({ path }: { path: string }) => ({
      data:
        path === 'mail/messages/countUnread'
          ? 4
          : path === 'mail/messages/count'
            ? 3
            : {},
    }));
    const client = new MailClient(appClient(request));

    await expect(client.getUnreadCount()).resolves.toBe(4);
    await expect(
      client.countMessages({ folderId: 'inbox', unread: true }),
    ).resolves.toBe(3);
    expect(request).toHaveBeenLastCalledWith({
      path: 'mail/messages/count',
      query: { folderId: 'inbox', unread: true },
    });
    await client.saveSignature({
      id: 'signature/1',
      accountId: 'account/1',
      name: 'Sales',
      text: 'Regards',
      isDefault: true,
    });
    expect(request).toHaveBeenLastCalledWith({
      path: 'me/mail/accounts/account%2F1/signatures/signature%2F1',
      method: 'PATCH',
      json: { name: 'Sales', text: 'Regards', isDefault: true },
    });

    await client.listLabels();
    expect(request).toHaveBeenLastCalledWith({
      path: 'me/mail/labels',
    });
    await client.createLabel('Customers', 'green');
    expect(request).toHaveBeenLastCalledWith({
      path: 'me/mail/labels',
      method: 'POST',
      json: { name: 'Customers', color: 'green' },
    });
    await client.updateLabel({
      id: 'label/1',
      name: 'Customers',
      color: 'violet',
    });
    expect(request).toHaveBeenLastCalledWith({
      path: 'me/mail/labels/label%2F1',
      method: 'PATCH',
      json: { name: 'Customers', color: 'violet' },
    });
    await client.deleteLabel('label/1');
    expect(request).toHaveBeenLastCalledWith({
      path: 'me/mail/labels/label%2F1',
      method: 'DELETE',
    });
    await client.updateMessageLabels({
      accountId: 'account/1',
      messageId: 'message/1',
      addLabelIds: ['Label_1'],
      removeLabelIds: ['Label_2'],
    });
    expect(request).toHaveBeenLastCalledWith({
      path: 'mail/accounts/account%2F1/messages/message%2F1/modifyLabels',
      method: 'POST',
      json: {
        addLabelIds: ['Label_1'],
        removeLabelIds: ['Label_2'],
      },
    });

    await client.retrySyncRun('sync/1');
    expect(request).toHaveBeenLastCalledWith({
      path: 'mail/syncRuns/sync%2F1/retry',
      method: 'POST',
      json: {},
    });
    await client.cancelSyncRun('sync/1');
    expect(request).toHaveBeenLastCalledWith({
      path: 'mail/syncRuns/sync%2F1/cancel',
      method: 'POST',
      json: {},
    });
  });

  it('streams attachment content from the encoded Mail API path', async () => {
    const stream = vi.fn(async () => streamOf('content'));
    const client = new MailClient({
      request: vi.fn(),
      stream: stream as AppClient['stream'],
    });

    const content = await client.downloadAttachment(
      'account/1',
      'message/1',
      'attachment/1',
    );

    expect(await new Response(content).text()).toBe('content');
    expect(stream).toHaveBeenCalledWith({
      path: 'mail/accounts/account%2F1/messages/message%2F1/attachments/attachment%2F1',
    });
  });

  it('uploads outbound attachments as multipart form data', async () => {
    const request = vi.fn(async () => ({
      data: {
        id: 'attachment-1',
        fileName: 'report.txt',
        contentType: 'text/plain',
        size: 6,
        expiresAt: '2026-09-08T00:00:00.000Z',
      },
    }));
    const client = new MailClient(appClient(request));
    const file = new File(['report'], 'report.txt', { type: 'text/plain' });

    await expect(client.uploadAttachment(file)).resolves.toMatchObject({
      id: 'attachment-1',
    });
    const call = request.mock.calls[0]?.[0] as {
      body?: FormData;
      method?: string;
      path?: string;
    };
    expect(call.path).toBe('mail/attachments');
    expect(call.method).toBe('POST');
    expect(call.body?.get('file')).toBe(file);
  });

  it('maps personal template CRUD to the Mail API', async () => {
    const request = vi.fn(async () => ({
      data: {
        id: 'template-1',
        name: 'Welcome',
        subject: 'Hello',
        text: 'Welcome aboard',
        html: '',
        scope: 'private',
        ownerId: 'user-1',
      },
    }));
    const client = new MailClient(appClient(request));

    await client.listTemplates();
    expect(request).toHaveBeenLastCalledWith({ path: 'me/mail/templates' });
    await client.saveTemplate({
      id: 'template-1',
      name: 'Welcome',
      subject: 'Hello',
      text: 'Welcome aboard',
    });
    expect(request).toHaveBeenLastCalledWith({
      path: 'me/mail/templates/template-1',
      method: 'PATCH',
      json: {
        name: 'Welcome',
        subject: 'Hello',
        text: 'Welcome aboard',
      },
    });
    await client.deleteTemplate('template/1');
    expect(request).toHaveBeenLastCalledWith({
      path: 'me/mail/templates/template%2F1',
      method: 'DELETE',
    });
  });

  it('submits bounded bulk mail through the dedicated endpoint', async () => {
    const request = vi.fn(async () => ({ data: [] }));
    const client = new MailClient(appClient(request));
    await client.sendBulk({
      accountId: 'account-1',
      identityId: 'identity-1',
      recipients: [
        { address: 'first@example.com' },
        { address: 'second@example.com' },
      ],
      subject: 'Announcement',
      text: 'Hello',
      idempotencyKey: 'bulk-1',
    });
    expect(request).toHaveBeenLastCalledWith({
      path: 'mail/messages/sendBulk',
      method: 'POST',
      json: expect.objectContaining({
        recipients: [
          { address: 'first@example.com' },
          { address: 'second@example.com' },
        ],
      }),
    });
  });
});

function appClient(request: ReturnType<typeof vi.fn>): AppClient {
  return {
    request: request as unknown as AppClient['request'],
    stream: async () => {
      throw new Error('Not implemented by this test client.');
    },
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

import { mergeMailFolders } from '../../client/lib/mail-folders.js';

describe('mail folder merging', () => {
  it('keeps additional provider folders that share a standard type', () => {
    const folders = mergeMailFolders(
      'account-1',
      [
        {
          id: 'sent-primary',
          accountId: 'account-1',
          providerFolderId: 'Sent',
          type: 'sent',
          name: 'Sent',
          kind: 'folder',
        },
        {
          id: 'sent-secondary',
          accountId: 'account-1',
          providerFolderId: 'Sent Items',
          type: 'sent',
          name: 'Sent Items',
          kind: 'folder',
        },
      ],
      {
        inbox: 'Inbox',
        sent: 'Sent',
        drafts: 'Drafts',
        trash: 'Trash',
        junk: 'Spam',
        archive: 'Archive',
      },
    );

    expect(folders.map((folder) => folder.name)).toContain('Sent');
    expect(folders.map((folder) => folder.name)).toContain('Sent Items');
  });

  it('does not display stale provider aliases as extra custom folders', () => {
    const folders = mergeMailFolders(
      'account-1',
      [
        {
          id: 'inbox-row',
          accountId: 'account-1',
          providerFolderId: 'INBOX',
          type: 'custom',
          name: 'INBOX',
          kind: 'folder',
        },
        {
          id: 'projects',
          accountId: 'account-1',
          providerFolderId: 'Projects',
          type: 'custom',
          name: 'Projects',
          kind: 'folder',
        },
      ],
      {
        inbox: '收件箱',
        sent: '已发送',
        drafts: '草稿箱',
        trash: '垃圾箱',
        junk: '垃圾邮件',
        archive: '归档',
      },
    );
    expect(folders.map((folder) => folder.name)).toContain('收件箱');
    expect(folders.map((folder) => folder.name)).not.toContain('INBOX');
    expect(folders.map((folder) => folder.name)).toContain('Projects');
  });
});

describe('MailClient IMAP source selection', () => {
  it('keeps legacy deletion calls and forwards optional source folder paths', async () => {
    const request = vi.fn().mockResolvedValue({ data: {} });
    const client = new MailClient(appClient(request));
    await client.deleteMessage('account/1', 'message/1');
    expect(request).toHaveBeenLastCalledWith({
      path: 'mail/accounts/account%2F1/messages/message%2F1',
      method: 'DELETE',
      query: { permanently: false },
    });
    await client.deleteMessage('account/1', 'message/1', false, {
      sourceProviderFolderId: '收件箱/A & B',
    });
    expect(request).toHaveBeenLastCalledWith({
      path: 'mail/accounts/account%2F1/messages/message%2F1',
      method: 'DELETE',
      query: { permanently: false, sourceProviderFolderId: '收件箱/A & B' },
    });
    await client.moveMessage({
      accountId: 'account/1',
      messageId: 'message/1',
      providerFolderId: 'Trash',
      sourceProviderFolderId: 'INBOX',
    });
    expect(request).toHaveBeenLastCalledWith({
      path: 'mail/accounts/account%2F1/messages/message%2F1/move',
      method: 'POST',
      json: { providerFolderId: 'Trash', sourceProviderFolderId: 'INBOX' },
    });
  });
});
