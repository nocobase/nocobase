import { ApiClientError } from '@nocobase/app-client';
import { I18nRuntime } from '@nocobase/i18n';
import { I18nProvider } from '@nocobase/i18n/client';
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MailClient, MailSignature } from '../../client/mail-client.js';
import type {
  MailAccountView,
  MailAttachment,
  MailMessage,
  MailOutboundAttachmentView,
  MailProviderView,
  MailPublicError,
  MailSubmissionView,
} from '../../shared/mail.js';
import {
  EMPTY_MAIL_COMPOSER,
  type MailComposerProps,
  type MailComposerRequest,
  type MailComposerSubmissionSnapshot,
} from '@nocobase/app-plugin-mail/client/components';
import { MailWorkspaceComposer } from '../../client/components/mail-workspace-composer.js';
import { MailComposer } from '../../client/components/mail-composer.js';
import { readComposerRecovery } from '../../client/lib/mail-composer-state.js';
import { useMailComposer } from '../../client/hooks/use-mail-composer.js';
import {
  readPendingDeliveries,
  withoutSubmittedDrafts,
  writePendingDelivery,
} from '../../client/lib/mail-pending-delivery.js';
import {
  defaultScheduleTime,
  isPastDay,
  isPastSchedule,
} from '../../client/lib/mail-schedule.js';
import locales from '../../client/locales/index.js';
import { MAIL_PLUGIN_NS } from '../../client/namespace.js';

// Only the external Mail transport is replaced; the hook, workspace, editor,
// translations, and application-client exports are the production modules.
const mail = vi.hoisted(() => ({
  listIdentities: vi.fn<MailClient['listIdentities']>(),
  listSignatures: vi.fn<MailClient['listSignatures']>(),
  listTemplates: vi.fn<MailClient['listTemplates']>(),
  sendMessage: vi.fn<MailClient['sendMessage']>(),
  sendBulk: vi.fn<MailClient['sendBulk']>(),
  saveDraft: vi.fn<MailClient['saveDraft']>(),
  getMessage: vi.fn<MailClient['getMessage']>(),
  downloadAttachment: vi.fn<MailClient['downloadAttachment']>(),
  uploadAttachment: vi.fn<MailClient['uploadAttachment']>(),
}));
vi.mock('../../client/runtime.js', () => ({ useMailClient: () => mail }));

const accounts: readonly MailAccountView[] = ['account-1', 'account-2'].map(
  (id) => ({
    id,
    userId: 'user-1',
    provider: { type: 'test', name: 'test' },
    address: `${id}@example.com`,
    scopes: [],
    status: 'active',
  }),
);
const providers: readonly MailProviderView[] = [
  {
    type: 'test',
    name: 'test',
    label: 'Test mail',
    capabilities: { send: true, drafts: true },
  },
];
const upload: MailOutboundAttachmentView = {
  id: 'upload-1',
  fileName: 'notes.txt',
  contentType: 'text/plain',
  size: 5,
  expiresAt: '2099-09-08T00:00:00.000Z',
};
const retained: MailAttachment = {
  id: 'retained-1',
  messageId: 'source-message',
  providerAttachmentId: 'provider-attachment',
  fileName: 'original.txt',
  contentType: 'text/plain',
  size: 5,
  inline: false,
};
const rejection: MailPublicError = {
  code: 'RECIPIENT_REJECTED',
  category: 'recipient',
  retryable: false,
  recipients: {
    accepted: ['reader@example.com'],
    rejected: ['rejected@example.com'],
  },
};

function request(accountId = 'account-1'): MailComposerRequest {
  return {
    accountId,
    value: {
      ...EMPTY_MAIL_COMPOSER,
      to: 'reader@example.com',
      subject: `Subject for ${accountId}`,
      text: `Body for ${accountId}`,
      html: `<p>Body for ${accountId}</p>`,
    },
    attachments: [],
  };
}
function submission(
  id = 'submission-1',
  status: MailSubmissionView['status'] = 'accepted',
  accountId = 'account-1',
): MailSubmissionView {
  return { id, accountId, status, providerMessageId: `provider-${id}` };
}
function draft(): MailMessage {
  return {
    id: 'saved-draft',
    accountId: 'account-1',
    providerMessageId: 'local-draft:1',
    folderIds: [],
    labelIds: [],
    to: [],
    cc: [],
    bcc: [],
    subject: 'Saved draft',
    read: true,
    starred: false,
    draft: true,
    hasAttachments: false,
    todo: false,
    replyTo: [],
    references: [],
    attachments: [],
  };
}
function deferred<T>(): {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (error: unknown) => void;
} {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
function props(overrides: Partial<MailComposerProps> = {}): MailComposerProps {
  return {
    request: request(),
    accounts,
    providers,
    onClose: vi.fn(),
    onComplete: vi.fn<MailComposerProps['onComplete']>(),
    ...overrides,
  };
}

let runtime: I18nRuntime;
function Wrapper({ children }: { children: ReactNode }): ReactElement {
  return <I18nProvider runtime={runtime}>{children}</I18nProvider>;
}
async function mountComposer(value: MailComposerProps) {
  const view = renderHook(() => useMailComposer(value), { wrapper: Wrapper });
  await waitFor(() => expect(view.result.current.identityId).not.toBe(''));
  return view;
}

beforeEach(async () => {
  localStorage.clear();
  sessionStorage.clear();
  for (const mock of Object.values(mail)) mock.mockReset();
  mail.listIdentities.mockImplementation(async (accountId) => [
    {
      id: `${accountId}-primary`,
      accountId,
      address: `${accountId}@example.com`,
      isPrimary: true,
      canSend: true,
    },
    {
      id: `${accountId}-alias`,
      accountId,
      address: `alias-${accountId}@example.com`,
      isPrimary: false,
      canSend: true,
    },
  ]);
  mail.listSignatures.mockResolvedValue([]);
  mail.listTemplates.mockResolvedValue([]);
  mail.sendMessage.mockResolvedValue(submission());
  mail.sendBulk.mockResolvedValue([submission('bulk-1', 'pending')]);
  mail.saveDraft.mockResolvedValue(draft());
  mail.uploadAttachment.mockResolvedValue({ ...upload, id: 'copied-upload' });
  mail.downloadAttachment.mockImplementation(
    async () =>
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('hello'));
          controller.close();
        },
      }),
  );
  runtime = new I18nRuntime({
    defaultLocale: 'en-US',
    locales: ['en-US'],
    applicationNamespace: '@test/composer-host',
  });
  runtime.registerNamespace(MAIL_PLUGIN_NS, locales);
  await runtime.init('en-US');
});

const permission = vi.hoisted(() => ({ can: true }));
vi.mock('@nocobase/app-plugin-authorization/client', () => ({
  useCan: () => permission,
}));

describe('Mail composer completion through the actual hook', () => {
  it('asks for a recipient only when sending and reports an address only when leaving its field', async () => {
    const { result } = await mountComposer(
      props({
        request: { ...request(), value: { ...request().value, to: '' } },
      }),
    );
    const type = (field: 'to' | 'cc' | 'bcc', value: string) =>
      act(() =>
        result.current.setComposer((current) => ({
          ...current!,
          [field]: value,
        })),
      );
    const leave = (field: 'to' | 'cc' | 'bcc') =>
      act(() => result.current.validateRecipient(field));

    for (const field of ['to', 'cc', 'bcc'] as const) {
      // Coming back to a field left empty, or left with a good address, starts it afresh.
      for (const left of ['', 'someone@example.com']) {
        type(field, left);
        leave(field);
        expect(result.current.recipientErrors[field]).toBeUndefined();
        type(field, 'a');
        expect(result.current.recipientErrors[field]).toBeUndefined();
      }
      type(field, 'not-an-address');
      leave(field);
      expect(result.current.recipientErrors[field]).toContain('not-an-address');
      // A reported address stays reported until it is right, then the field starts afresh.
      type(field, 'someone@');
      expect(result.current.recipientErrors[field]).toContain('someone@');
      type(field, 'someone@example.com');
      expect(result.current.recipientErrors[field]).toBeUndefined();
      type(field, 'someone@example.com, a');
      expect(result.current.recipientErrors[field]).toBeUndefined();
      leave(field);
      expect(result.current.recipientErrors[field]).toBeTruthy();
      type(field, '');
      leave(field);
      expect(result.current.recipientErrors[field]).toBeUndefined();
    }

    const input = document.body.appendChild(document.createElement('input'));
    result.current.recipientToRef.current = input;
    act(() => result.current.sendComposer());
    expect(result.current.recipientErrors.to).toBe(
      'Add at least one recipient.',
    );
    expect(input).toHaveFocus();
    expect(mail.sendMessage).not.toHaveBeenCalled();
    // Leaving the field as the send left it keeps the answer; editing it takes the answer away.
    leave('to');
    expect(result.current.recipientErrors.to).toBeTruthy();
    for (const field of ['to', 'cc', 'bcc'] as const) {
      type(field, 'a');
      expect(result.current.recipientErrors[field]).toBeUndefined();
    }
    leave('to');
    expect(result.current.recipientErrors.to).toBeTruthy();
    type('to', '');
    leave('to');
    expect(result.current.recipientErrors.to).toBeUndefined();
    input.remove();
  });

  it.each([
    ['no signature', undefined],
    ['a default signature', '<p>Regards</p>'],
    [
      'a default signature with an image',
      '<p>Regards</p><img src="data:image/png;base64,iVBORw0KGgo=">',
    ],
  ])(
    'opens a blank message with %s as unchanged until the person edits it',
    async (_name, html) => {
      const image = deferred<MailOutboundAttachmentView>();
      mail.uploadAttachment.mockReturnValue(image.promise);
      mail.listSignatures.mockResolvedValue(
        html
          ? [
              {
                id: 'signature-1',
                accountId: 'account-1',
                name: 'Sales',
                text: 'Regards',
                html,
                isDefault: true,
              } as MailSignature,
            ]
          : [],
      );
      const changes: boolean[] = [];
      const blank = props({
        request: {
          accountId: 'account-1',
          value: EMPTY_MAIL_COMPOSER,
          attachments: [],
        },
      });
      const { result } = renderHook(
        () => {
          const composer = useMailComposer(blank);
          changes.push(composer.composerHasUnsavedChanges);
          return composer;
        },
        { wrapper: Wrapper },
      );
      await waitFor(() => expect(result.current.signaturesLoaded).toBe(true));
      await waitFor(() => expect(result.current.identityId).not.toBe(''));
      await act(async () => image.resolve({ ...upload, id: 'logo' }));
      if (html)
        await waitFor(() =>
          expect(result.current.composer?.html).toContain('Regards'),
        );
      expect(result.current.composeAttachments).toHaveLength(
        html?.includes('<img') ? 1 : 0,
      );
      // Not even for a moment while the sender, the signature and its image arrive.
      expect(changes).not.toContain(true);

      const subject = (value: string) =>
        act(() =>
          result.current.setComposer((current) => ({
            ...current!,
            subject: value,
          })),
        );
      subject('Hello');
      expect(result.current.composerHasUnsavedChanges).toBe(true);
      subject('');
      expect(result.current.composerHasUnsavedChanges).toBe(false);

      // Closed as it opened, it leaves neither a draft nor an offer to restore it.
      act(() => result.current.closeComposer());
      await act(async () => {});
      expect(mail.saveDraft).not.toHaveBeenCalled();
      expect(readComposerRecovery('account-1')).toBeUndefined();
    },
  );

  it('counts what was typed before the default signature arrived as unsaved', async () => {
    const signatures = deferred<readonly MailSignature[]>();
    mail.listSignatures.mockReturnValue(signatures.promise);
    const { result } = await mountComposer(
      props({
        request: {
          accountId: 'account-1',
          value: EMPTY_MAIL_COMPOSER,
          attachments: [],
        },
      }),
    );
    act(() =>
      result.current.setComposer((current) => ({
        ...current!,
        subject: 'Hello',
      })),
    );
    await act(async () =>
      signatures.resolve([
        {
          id: 'signature-1',
          accountId: 'account-1',
          name: 'Sales',
          text: 'Regards',
          html: '<p>Regards</p>',
          isDefault: true,
        } as MailSignature,
      ]),
    );
    expect(result.current.composer?.html).toContain('Regards');
    expect(result.current.composerHasUnsavedChanges).toBe(true);
  });

  it('keeps drafts available without allowing delivery when send is withheld', async () => {
    permission.can = false;
    try {
      const { result } = await mountComposer(props());
      expect(result.current.composerCanDraft).toBe(true);
      expect(result.current.composerCanSend).toBe(false);
      act(() => result.current.sendComposer());
      expect(mail.sendMessage).not.toHaveBeenCalled();
    } finally {
      permission.can = true;
    }
  });
  it('keeps the template applied last when an earlier one finishes uploading its images later', async () => {
    const image = deferred<MailOutboundAttachmentView>();
    mail.uploadAttachment.mockReturnValue(image.promise);
    const { result } = await mountComposer(props());
    act(() =>
      result.current.applyTemplate({
        subject: 'Launch',
        text: 'Launch day',
        html: '<p>Launch day</p><img src="data:image/png;base64,iVBORw0KGgo=">',
      }),
    );
    await waitFor(() => expect(mail.uploadAttachment).toHaveBeenCalled());
    act(() =>
      result.current.applyTemplate({
        subject: 'Plain',
        text: 'Plain body',
        html: '<p>Plain body</p>',
      }),
    );
    await waitFor(() => expect(result.current.composer?.subject).toBe('Plain'));
    await act(async () => image.resolve({ ...upload, id: 'banner' }));

    expect(result.current.composer).toMatchObject({
      subject: 'Plain',
      html: '<p>Plain body</p>',
    });
    // The replaced template's image does not stay behind as an ordinary attachment.
    expect(result.current.composeAttachments).toEqual([]);
  });
  it('retains the existing separate-send deduplication before its recipient limit', async () => {
    const initial = request();
    const view = await mountComposer(
      props({
        allowBulkSend: true,
        request: {
          ...initial,
          value: {
            ...initial.value,
            to: Array.from({ length: 101 }, () => 'Reader@example.com').join(
              ', ',
            ),
          },
        },
      }),
    );
    act(() => view.result.current.sendComposer('bulk'));
    await waitFor(() => expect(mail.sendBulk).toHaveBeenCalledOnce());
    expect(mail.sendBulk.mock.calls[0]![0].recipients).toEqual([
      { address: 'Reader@example.com' },
    ]);
  });
  it('autosaves unfinished recipient text after validation fails and keeps it editable', async () => {
    const view = await mountComposer(props());
    vi.useFakeTimers();
    try {
      act(() =>
        view.result.current.setComposer((current) => ({
          ...current!,
          to: '"Doe, Jane" <',
          cc: 'bad; unfinished <',
          text: '',
          html: '',
        })),
      );
      act(() => view.result.current.sendComposer());
      expect(mail.sendMessage).not.toHaveBeenCalled();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2_000);
      });
      expect(mail.saveDraft).toHaveBeenCalledWith(
        expect.objectContaining({
          to: [{ address: '"Doe, Jane" <' }],
          cc: [{ address: 'bad; unfinished <' }],
          text: '',
        }),
      );
      expect(view.result.current.composer?.to).toBe('"Doe, Jane" <');
    } finally {
      vi.useRealTimers();
    }
  });
  it('maps a real server field violation back to the recipient field', async () => {
    mail.sendMessage.mockRejectedValueOnce(
      new ApiClientError('Invalid recipient', {
        status: 400,
        reason: 'INVALID_MAIL_REQUEST',
        domain: 'mail',
        method: 'POST',
        url: '/api/mail/messages/send',
        payload: { error: { fieldViolations: [{ field: 'cc.0.address' }] } },
      }),
    );
    const initial = request();
    const view = await mountComposer(
      props({
        request: {
          ...initial,
          value: { ...initial.value, cc: 'valid@example.com' },
        },
      }),
    );
    act(() => view.result.current.sendComposer());
    await waitFor(() =>
      expect(view.result.current.recipientErrors.cc).toBeTruthy(),
    );
    expect(view.result.current.ccVisible).toBe(true);
    expect(view.result.current.composer?.text).toBe(initial.value.text);
  });
  it.each(['normal', 'scheduled', 'bulk'] as const)(
    'sends structured display names for %s',
    async (mode) => {
      const initial = request();
      const view = await mountComposer(
        props({
          allowBulkSend: true,
          request: {
            ...initial,
            value: {
              ...initial.value,
              to: '周晓 <someone@example.com>, "Doe, Jane" <jane@example.com>',
              scheduledAt: mode === 'scheduled' ? '2099-01-01T10:00' : '',
            },
          },
        }),
      );
      act(() =>
        view.result.current.sendComposer(mode === 'bulk' ? 'bulk' : 'normal'),
      );
      await waitFor(() =>
        expect(
          mode === 'bulk' ? mail.sendBulk : mail.sendMessage,
        ).toHaveBeenCalledOnce(),
      );
      const body =
        mode === 'bulk'
          ? mail.sendBulk.mock.calls[0]![0].recipients
          : mail.sendMessage.mock.calls[0]![0].to;
      expect(body).toEqual([
        { name: '周晓', address: 'someone@example.com' },
        { name: 'Doe, Jane', address: 'jane@example.com' },
      ]);
    },
  );
  it.each(['to', 'cc', 'bcc'] as const)(
    'blocks all send modes for invalid %s without losing edits',
    async (field) => {
      const initial = request();
      const view = await mountComposer(
        props({
          allowBulkSend: true,
          request: {
            ...initial,
            uploads: [upload],
            value: { ...initial.value, [field]: 'incomplete <' },
          },
        }),
      );
      act(() => {
        view.result.current.sendComposer();
        view.result.current.sendComposer('bulk');
      });
      expect(mail.sendMessage).not.toHaveBeenCalled();
      expect(mail.sendBulk).not.toHaveBeenCalled();
      expect(view.result.current.recipientErrors[field]).toBeTruthy();
      expect(view.result.current.composeAttachments).toEqual([upload]);
      expect(view.result.current.composer?.text).toBe(initial.value.text);
      act(() =>
        view.result.current.setComposer((current) => ({
          ...current!,
          [field]: 'fixed@example.com',
        })),
      );
      await waitFor(() =>
        expect(view.result.current.recipientErrors[field]).toBeUndefined(),
      );
      act(() => view.result.current.sendComposer());
      await waitFor(() => expect(mail.sendMessage).toHaveBeenCalledOnce());
    },
  );
  it.each([
    ['MailComposer', MailComposer],
    ['MailWorkspaceComposer', MailWorkspaceComposer],
  ] as const)(
    'associates inline errors and focuses a hidden invalid Cc in %s',
    async (_name, Component) => {
      const initial = request();
      render(
        <Component
          {...props({
            request: { ...initial, value: { ...initial.value, cc: 'bad' } },
          })}
        />,
        { wrapper: Wrapper },
      );
      await waitFor(() =>
        expect(
          screen.getByRole('button', { name: 'Send', exact: true }),
        ).toBeEnabled(),
      );
      fireEvent.click(screen.getByRole('button', { name: 'Cc', exact: true }));
      expect(
        screen.queryByRole('textbox', { name: 'Cc', exact: true }),
      ).toBeNull();
      fireEvent.click(
        screen.getByRole('button', { name: 'Send', exact: true }),
      );
      const cc = await screen.findByRole('textbox', {
        name: 'Cc',
        exact: true,
      });
      await waitFor(() => expect(document.activeElement).toBe(cc));
      expect(cc.getAttribute('aria-invalid')).toBe('true');
      expect(
        document.getElementById(cc.getAttribute('aria-describedby')!)
          ?.textContent,
      ).toContain('bad');
      fireEvent.change(cc, { target: { value: '周晓 <someone@example.com>' } });
      await waitFor(() =>
        expect(cc.getAttribute('aria-invalid')).toBe('false'),
      );
      expect(mail.sendMessage).not.toHaveBeenCalled();
    },
  );
  it('creates draft and request UUIDs without randomUUID on HTTP', async () => {
    vi.stubGlobal('crypto', {
      getRandomValues: crypto.getRandomValues.bind(crypto),
    });
    try {
      const view = await mountComposer(props());
      act(() => view.result.current.sendComposer('normal'));
      await waitFor(() => expect(mail.sendMessage).toHaveBeenCalledTimes(1));
      const wire = mail.sendMessage.mock.calls[0]![0];
      const uuidV4 =
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;
      expect(wire.draftKey).toMatch(uuidV4);
      expect(wire.idempotencyKey).toMatch(uuidV4);
      expect(wire.draftKey).not.toBe(wire.idempotencyKey);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('closes before completing with the response ID and a detached exact wire body including signature, quote, copies, and attachments', async () => {
    const response = { ...submission(), error: rejection };
    const pending = deferred<MailSubmissionView>();
    mail.sendMessage.mockReturnValue(pending.promise);
    const onComplete = vi.fn<MailComposerProps['onComplete']>();
    const order: string[] = [];
    const value = props({
      request: {
        ...request(),
        value: {
          ...request().value,
          mode: 'reply',
          relatedMessageId: 'quoted-message',
          cc: 'copy@example.com; second-copy@example.com',
          bcc: 'hidden@example.com',
          text: 'Reply\nSender signature',
          html: '<p>Reply</p><p>Sender signature</p>',
          forwardQuote: {
            kind: 'reply',
            id: 'quoted-message',
            accountId: 'account-1',
            attachments: [],
            text: 'Original quoted body',
            html: '<p>Original quoted body</p>',
          },
        },
        attachments: [retained],
        uploads: [upload],
      },
      onClose: () => {
        order.push('closed');
      },
      onComplete: (...args) => {
        order.push('complete');
        onComplete(...args);
      },
    });
    const view = await mountComposer(value);
    act(() => view.result.current.sendComposer());
    await waitFor(() => expect(mail.sendMessage).toHaveBeenCalledOnce());
    const wire = mail.sendMessage.mock.calls[0]![0];
    const originalWire = structuredClone(wire);
    expect(wire).toMatchObject({
      accountId: 'account-1',
      identityId: 'account-1-primary',
      signatureId: null,
      to: [{ address: 'reader@example.com' }],
      cc: [
        { address: 'copy@example.com' },
        { address: 'second-copy@example.com' },
      ],
      bcc: [{ address: 'hidden@example.com' }],
      text: 'Reply\nSender signature\n\n> Original quoted body',
      attachmentIds: ['upload-1'],
      retainedAttachmentIds: ['retained-1'],
      inReplyToMessageId: 'quoted-message',
      replyBodyIncluded: true,
      draftKey: expect.any(String),
      idempotencyKey: expect.any(String),
    });
    expect(wire.html).toContain('Sender signature');
    expect(wire.html).toContain('<blockquote type="cite">');
    expect(wire.html).toContain('Original quoted body');
    // An API implementation or later editor update cannot mutate the snapshot.
    Object.assign(wire.to[0]!, { address: 'transport-mutated@example.com' });
    act(() =>
      view.result.current.setComposer((current) =>
        current ? { ...current, text: 'Later edit' } : current,
      ),
    );
    await act(async () => pending.resolve(response));
    expect(order).toEqual(['closed', 'complete']);
    expect(view.result.current.composer).toBeUndefined();
    expect(onComplete).toHaveBeenCalledExactlyOnceWith(
      'partial',
      ['rejected@example.com'],
      rejection,
      {
        kind: 'normal',
        input: originalWire,
        submissions: [response],
      },
    );
    const details = onComplete.mock.calls[0]![3]!;
    expect(details.submissions[0]).not.toBe(response);
    expect(details.submissions[0]!.error).not.toBe(response.error);
    Object.assign(response, { id: 'changed-after-completion' });
    expect(details.submissions[0]!.id).toBe('submission-1');
    expect(readPendingDeliveries(['account-1'])).toEqual([]);
    expect(mail.sendMessage).toHaveBeenCalledTimes(1);
  });

  it('reports scheduled with the normalized submitted time and unchanged pending response status', async () => {
    const scheduledAt = '2099-09-08T10:30:00.000Z';
    const response = { ...submission('scheduled-1', 'pending'), scheduledAt };
    mail.sendMessage.mockResolvedValue(response);
    const onComplete = vi.fn<MailComposerProps['onComplete']>();
    const view = await mountComposer(
      props({
        request: {
          ...request(),
          value: { ...request().value, scheduledAt: '2099-09-08T10:30:00Z' },
        },
        onComplete,
      }),
    );
    act(() => view.result.current.sendComposer());
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));
    expect(onComplete).toHaveBeenCalledWith('scheduled', [], undefined, {
      kind: 'normal',
      input: mail.sendMessage.mock.calls[0]![0],
      submissions: [response],
    });
    expect(mail.sendMessage.mock.calls[0]![0].scheduledAt).toBe(scheduledAt);
  });

  it('shows a saved send time in its fields and refuses to send at one that has passed', async () => {
    const user = userEvent.setup();
    const composerProps = props({
      request: {
        ...request(),
        value: { ...request().value, scheduledAt: '2020-03-04T10:30' },
      },
    });
    render(<MailComposer {...composerProps} />, { wrapper: Wrapper });
    expect(screen.getByLabelText('Time')).toHaveValue('10:30');
    expect(
      screen.getByRole('button', { name: 'Send time March 4th, 2020' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Choose a send time in the future.',
    );
    const send = screen.getByRole('button', { name: 'Schedule send' });
    await waitFor(() => expect(send).toBeEnabled());
    await user.click(send);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Choose a send time in the future.',
    );
    expect(mail.sendMessage).not.toHaveBeenCalled();
  });

  it('offers the next half hour with today as the send day, within the day', () => {
    const day = (hour: number, minute: number): Date =>
      new Date(2026, 4, 6, hour, minute);
    expect(defaultScheduleTime(day(0, 0), day(14, 10))).toBe('14:30');
    expect(defaultScheduleTime(day(0, 0), day(14, 30))).toBe('15:00');
    expect(defaultScheduleTime(day(0, 0), day(23, 40))).toBe('23:59');
    expect(defaultScheduleTime(new Date(2026, 4, 7), day(14, 10))).toBe(
      '09:00',
    );
    // Once 23:59 has come, the day has no time left to offer.
    expect(isPastDay(day(0, 0), day(23, 58))).toBe(false);
    expect(isPastDay(day(0, 0), day(23, 59))).toBe(true);
  });

  it.each([
    ['', false],
    ['2099-01-01T09:00', false],
    ['2020-01-01T09:00', true],
    ['not a time', true],
  ])('treats the send time %j as passed: %s', (value, passed) => {
    expect(isPastSchedule(value)).toBe(passed);
  });

  it('keeps the composer open and editable when its send time cannot be read', async () => {
    const onComplete = vi.fn<MailComposerProps['onComplete']>();
    const view = await mountComposer(props({ onComplete }));
    act(() =>
      view.result.current.setComposer((current) =>
        current ? { ...current, scheduledAt: 'not a time' } : current,
      ),
    );
    act(() => view.result.current.sendComposer());
    expect(view.result.current.error).toBe('Choose a send time in the future.');
    expect(view.result.current.sending).toBe(false);
    expect(mail.sendMessage).not.toHaveBeenCalled();
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('sends without the pending record a full browser storage refuses, after removing expired records', async () => {
    const week = 7 * 24 * 60 * 60 * 1_000;
    const write = (key: string, savedAt: number) =>
      writePendingDelivery(
        {
          accountId: 'account-1',
          mode: 'normal',
          input: { ...request().value, idempotencyKey: key } as never,
        },
        savedAt,
      );
    write('old', Date.now() - week - 1);
    write('recent', Date.now() - 1_000);
    const setItem = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new DOMException('Full', 'QuotaExceededError');
      });
    const onComplete = vi.fn<MailComposerProps['onComplete']>();
    try {
      const view = await mountComposer(props({ onComplete }));
      act(() => view.result.current.sendComposer());
      await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));
    } finally {
      setItem.mockRestore();
    }
    expect(onComplete.mock.calls[0]![0]).toBe('accepted');
    expect(mail.sendMessage).toHaveBeenCalledTimes(1);
    expect(
      readPendingDeliveries(['account-1']).map(
        (item) => item.input.idempotencyKey,
      ),
    ).toEqual(['recent']);
  });

  it('shows a draft again once the record of its delivery has expired, without sending anything', () => {
    const week = 7 * 24 * 60 * 60 * 1_000;
    writePendingDelivery(
      {
        accountId: 'account-1',
        mode: 'normal',
        input: {
          ...request().value,
          idempotencyKey: 'expired',
          draftMessageId: 'draft-1',
        } as never,
      },
      Date.now() - week - 24 * 60 * 60 * 1_000,
    );
    const draft = {
      id: 'draft-1',
      accountId: 'account-1',
      draft: true,
      providerMessageId: 'provider-draft-1',
    };
    // Opening Drafts reads the records: the expired one neither hides the draft nor stays in storage.
    expect(withoutSubmittedDrafts([draft])).toEqual([draft]);
    expect(readPendingDeliveries(['account-1'])).toEqual([]);
    expect(
      Object.keys(window.localStorage).filter((key) =>
        key.includes('pending-delivery'),
      ),
    ).toEqual([]);
  });

  it('does not overwrite a refused draft when composing a different message', async () => {
    mail.sendMessage.mockResolvedValueOnce({
      ...submission('failed', 'failed'),
      error: rejection,
    });
    const first = await mountComposer(props());
    act(() => first.result.current.sendComposer());
    await waitFor(() => expect(first.result.current.error).toBeTruthy());
    act(() => first.result.current.closeComposer());
    first.unmount();
    const next = await mountComposer(props());
    expect(next.result.current.recoveryOffer).toBeDefined();
    act(() => next.result.current.discardRecovery());
    act(() => next.result.current.sendComposer());
    await waitFor(() => expect(mail.sendMessage).toHaveBeenCalledTimes(2));
    expect(mail.saveDraft.mock.calls[1][0].draftKey).not.toBe(
      mail.saveDraft.mock.calls[0][0].draftKey,
    );
  });

  it('keeps rejected mail editable and resends the saved draft with a fresh key', async () => {
    mail.sendMessage.mockResolvedValueOnce({
      ...submission('failed', 'failed'),
      error: {
        ...rejection,
        category: 'recipient',
        recipients: { accepted: [], rejected: ['rejected@example.com'] },
      },
    });
    const onComplete = vi.fn<MailComposerProps['onComplete']>();
    const view = await mountComposer(props({ onComplete }));
    act(() => view.result.current.sendComposer());
    await waitFor(() =>
      expect(view.result.current.error).toContain('rejected@example.com'),
    );
    expect(view.result.current.composer?.draftMessageId).toBe('saved-draft');
    expect(onComplete).toHaveBeenCalledWith(
      'failed',
      ['rejected@example.com'],
      expect.objectContaining({ category: 'recipient' }),
      expect.objectContaining({ input: mail.sendMessage.mock.calls[0][0] }),
    );
    act(() => view.result.current.sendComposer());
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(2));
    expect(view.result.current.composer).toBeUndefined();
    expect(mail.sendMessage.mock.calls[1][0].idempotencyKey).not.toBe(
      mail.sendMessage.mock.calls[0][0].idempotencyKey,
    );
  });

  it.each(['accepted', 'unknown', 'partial'] as const)(
    'preserves %s response records and the legacy outcome/error arguments',
    async (outcome) => {
      const response: MailSubmissionView = {
        ...submission(
          'outcome-id',
          outcome === 'partial' ? 'accepted' : outcome,
        ),
        error:
          outcome === 'partial'
            ? rejection
            : outcome === 'accepted'
              ? undefined
              : {
                  code: 'PROVIDER_FAILURE',
                  category: 'provider',
                  retryable: false,
                },
      };
      mail.sendMessage.mockResolvedValue(response);
      const onComplete = vi.fn<MailComposerProps['onComplete']>();
      const view = await mountComposer(props({ onComplete }));
      act(() => view.result.current.sendComposer());
      await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));
      expect(onComplete).toHaveBeenCalledWith(
        outcome,
        outcome === 'partial' ? ['rejected@example.com'] : [],
        response.error,
        {
          kind: 'normal',
          input: mail.sendMessage.mock.calls[0]![0],
          submissions: [response],
        },
      );
      expect(view.result.current.composer).toBeUndefined();
      expect(mail.sendMessage).toHaveBeenCalledTimes(1);
    },
  );

  it('captures the bulk wire only after retained attachments are copied and preserves every pending record', async () => {
    const copying = deferred<MailOutboundAttachmentView>();
    mail.uploadAttachment.mockReturnValue(copying.promise);
    const responses = [
      submission('bulk-a', 'pending'),
      submission('bulk-b', 'pending'),
    ];
    mail.sendBulk.mockResolvedValue(responses);
    const onComplete = vi.fn<MailComposerProps['onComplete']>();
    const view = await mountComposer(
      props({
        allowBulkSend: true,
        request: {
          ...request(),
          value: {
            ...request().value,
            mode: 'edit',
            draftMessageId: 'source-draft',
            to: 'reader@example.com;READER@example.com; other@example.com',
          },
          uploads: [upload],
          attachments: [
            retained,
            {
              ...retained,
              id: 'retained-backed',
              outboundAttachmentId: 'already-uploaded',
            },
          ],
        },
        onComplete,
      }),
    );
    act(() => view.result.current.sendComposer('bulk'));
    await waitFor(() => expect(mail.uploadAttachment).toHaveBeenCalledTimes(1));
    expect(mail.sendBulk).not.toHaveBeenCalled();
    const file = mail.uploadAttachment.mock.calls[0]![0];
    expect(file.name).toBe('original.txt');
    expect(file.type).toBe('text/plain');
    expect(file.size).toBe(5);
    expect(mail.downloadAttachment).toHaveBeenCalledExactlyOnceWith(
      'account-1',
      'source-draft',
      'retained-1',
    );
    act(() => {
      view.result.current.setIdentityId('account-1-alias');
      view.result.current.setComposer((current) =>
        current ? { ...current, text: 'Edited while copying' } : current,
      );
    });
    await act(async () => copying.resolve({ ...upload, id: 'copied-upload' }));
    const wire = mail.sendBulk.mock.calls[0]![0];
    expect(wire).toMatchObject({
      identityId: 'account-1-primary',
      recipients: [
        { address: 'reader@example.com' },
        { address: 'other@example.com' },
      ],
      text: 'Body for account-1',
      attachmentIds: ['upload-1', 'copied-upload', 'already-uploaded'],
      sourceDraftMessageId: 'source-draft',
      draftKey: expect.any(String),
    });
    expect(wire).not.toHaveProperty('retainedAttachmentIds');
    expect(wire).not.toHaveProperty('draftMessageId');
    expect(onComplete).toHaveBeenCalledExactlyOnceWith(
      'accepted',
      [],
      undefined,
      {
        kind: 'bulk',
        input: wire,
        submissions: responses,
      },
    );
    const details = onComplete.mock.calls[0]![3]!;
    expect(details.submissions).not.toBe(responses);
    expect(details.submissions.map((item) => item.status)).toEqual([
      'pending',
      'pending',
    ]);
    expect(mail.sendMessage).not.toHaveBeenCalled();
    expect(mail.sendBulk).toHaveBeenCalledTimes(1);
  });

  it.each(['normal', 'bulk'] as const)(
    'reports transport uncertainty for %s with an empty record list and the recoverable exact wire',
    async (mode) => {
      mail.sendMessage.mockRejectedValue(new Error('Connection lost'));
      mail.sendBulk.mockRejectedValue(new Error('Connection lost'));
      const onComplete = vi.fn<MailComposerProps['onComplete']>();
      const onClose = vi.fn();
      const view = await mountComposer(
        props({ allowBulkSend: true, onComplete, onClose }),
      );
      act(() => view.result.current.sendComposer(mode));
      await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));
      const wire =
        mode === 'normal'
          ? mail.sendMessage.mock.calls[0]![0]
          : mail.sendBulk.mock.calls[0]![0];
      expect(onComplete).toHaveBeenCalledWith('unknown', undefined, undefined, {
        kind: mode,
        input: wire,
        submissions: [],
      });
      expect(readPendingDeliveries(['account-1'])).toEqual([
        {
          accountId: 'account-1',
          mode,
          input: JSON.parse(JSON.stringify(wire)),
        },
      ]);
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(view.result.current.composer).toBeUndefined();
      expect(view.result.current.error).toBeUndefined();
      expect(
        mail.sendMessage.mock.calls.length + mail.sendBulk.mock.calls.length,
      ).toBe(1);
    },
  );

  it('keeps a definitively rejected request editable without reporting a completed or unknown send', async () => {
    mail.sendMessage.mockRejectedValue(
      new ApiClientError('Request refused', {
        status: 400,
        reason: 'INVALID_INPUT',
        domain: 'mail',
        method: 'POST',
        path: '/api/mail/send',
      }),
    );
    const onComplete = vi.fn<MailComposerProps['onComplete']>();
    const onClose = vi.fn();
    const onCompletionError =
      vi.fn<NonNullable<MailComposerProps['onCompletionError']>>();
    const view = await mountComposer(
      props({ onComplete, onClose, onCompletionError }),
    );
    act(() => view.result.current.sendComposer());
    await waitFor(() => expect(view.result.current.error).toBeDefined());
    expect(view.result.current.composer?.text).toBe('Body for account-1');
    expect(view.result.current.sending).toBe(false);
    expect(onComplete).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(onCompletionError).not.toHaveBeenCalled();
    expect(mail.sendMessage).toHaveBeenCalledTimes(1);
    expect(readPendingDeliveries(['account-1'])).toEqual([]);
  });

  it('shows a save that finished during a refused send as saved', async () => {
    const saving = deferred<MailMessage>();
    mail.saveDraft.mockReturnValue(saving.promise);
    const sending = deferred<MailSubmissionView>();
    mail.sendMessage.mockReturnValue(sending.promise);
    const view = await mountComposer(props());
    act(() => view.result.current.saveComposer());
    expect(view.result.current.draftSaveStatus).toBe('saving');
    act(() => view.result.current.sendComposer());
    await act(async () => saving.resolve(draft()));
    await act(async () =>
      sending.reject(
        new ApiClientError('Request refused', {
          status: 400,
          reason: 'INVALID_INPUT',
          domain: 'mail',
          method: 'POST',
          path: '/api/mail/send',
        }),
      ),
    );
    await waitFor(() => expect(view.result.current.sending).toBe(false));
    expect(view.result.current.composer).toBeDefined();
    expect(view.result.current.draftSaveStatus).toBe('saved');
  });

  it('reports an explicit saved draft separately, without treating it as a submitted send', async () => {
    const onComplete = vi.fn<MailComposerProps['onComplete']>();
    const onClose = vi.fn();
    const view = await mountComposer(props({ onComplete, onClose }));
    act(() => view.result.current.saveComposer(true));
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));
    expect(onComplete).toHaveBeenCalledWith('draft', undefined, undefined, {
      kind: 'draft',
      submissions: [],
      draft: { id: 'saved-draft', accountId: 'account-1' },
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(view.result.current.composer).toBeUndefined();
    expect(mail.saveDraft).toHaveBeenCalledTimes(1);
    expect(mail.sendMessage).not.toHaveBeenCalled();
    expect(mail.sendBulk).not.toHaveBeenCalled();
    expect(readPendingDeliveries(['account-1'])).toEqual([]);
  });

  it('still reports the saved draft reference when the close callback mutates its response and throws', async () => {
    const saved = draft();
    mail.saveDraft.mockResolvedValue(saved);
    const closeError = new Error('Draft host close failed');
    const onClose = vi.fn(() => {
      Object.assign(saved, { id: 'mutated-by-close' });
      throw closeError;
    });
    const onComplete = vi.fn<MailComposerProps['onComplete']>();
    const onCompletionError =
      vi.fn<NonNullable<MailComposerProps['onCompletionError']>>();
    const view = await mountComposer(
      props({ onClose, onComplete, onCompletionError }),
    );
    act(() => view.result.current.saveComposer(true));
    await waitFor(() =>
      expect(onComplete).toHaveBeenCalledExactlyOnceWith(
        'draft',
        undefined,
        undefined,
        {
          kind: 'draft',
          submissions: [],
          draft: { id: 'saved-draft', accountId: 'account-1' },
        },
      ),
    );
    expect(onCompletionError).toHaveBeenCalledExactlyOnceWith(closeError);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(mail.saveDraft).toHaveBeenCalledTimes(1);
    expect(mail.sendMessage).not.toHaveBeenCalled();
    expect(mail.sendBulk).not.toHaveBeenCalled();
    expect(view.result.current.composer).toBeUndefined();
  });

  it('keeps interleaved simultaneous operations attached to their own submitted content and response IDs', async () => {
    const first = deferred<MailSubmissionView>();
    const second = deferred<MailSubmissionView>();
    mail.sendMessage
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    const onComplete = vi.fn<MailComposerProps['onComplete']>();
    const firstView = await mountComposer(props({ onComplete }));
    const secondView = await mountComposer(
      props({ request: request('account-2'), onComplete }),
    );
    act(() => firstView.result.current.sendComposer());
    act(() => secondView.result.current.sendComposer());
    await waitFor(() => expect(mail.sendMessage).toHaveBeenCalledTimes(2));
    const firstWire = structuredClone(mail.sendMessage.mock.calls[0]![0]);
    const secondWire = structuredClone(mail.sendMessage.mock.calls[1]![0]);
    expect(firstWire.idempotencyKey).not.toBe(secondWire.idempotencyKey);
    await act(async () =>
      second.resolve(submission('second-id', 'accepted', 'account-2')),
    );
    expect(firstView.result.current.sending).toBe(true);
    expect(secondView.result.current.composer).toBeUndefined();
    await act(async () => first.resolve(submission('first-id')));
    expect(onComplete.mock.calls.map((call) => call[3])).toEqual([
      {
        kind: 'normal',
        input: secondWire,
        submissions: [submission('second-id', 'accepted', 'account-2')],
      },
      {
        kind: 'normal',
        input: firstWire,
        submissions: [submission('first-id')],
      },
    ]);
    expect(mail.sendMessage).toHaveBeenCalledTimes(2);
  });

  it('continues to call an existing three-parameter integration with the same arguments', async () => {
    const legacy =
      vi.fn<
        (
          result: string,
          recipients?: readonly string[],
          error?: MailPublicError,
        ) => void
      >();
    const onComplete: MailComposerProps['onComplete'] = (
      result,
      recipients,
      error,
    ) => legacy(result, recipients, error);
    mail.sendMessage.mockResolvedValue({ ...submission(), error: rejection });
    const view = await mountComposer(props({ onComplete }));
    act(() => view.result.current.sendComposer());
    await waitFor(() => expect(legacy).toHaveBeenCalledTimes(1));
    expect(legacy).toHaveBeenCalledWith(
      'partial',
      ['rejected@example.com'],
      rejection,
    );
  });

  it.each(['sync', 'async'] as const)(
    'allows a legacy %s value-returning callback without treating its return value as a mail outcome',
    async (kind) => {
      const outcomes: string[] = [];
      const onComplete = vi.fn((result: string) =>
        kind === 'sync'
          ? outcomes.push(result)
          : Promise.resolve(outcomes.push(result)),
      );
      const onCompletionError =
        vi.fn<NonNullable<MailComposerProps['onCompletionError']>>();
      const view = await mountComposer(
        props({ onComplete, onCompletionError }),
      );
      act(() => view.result.current.sendComposer());
      await waitFor(() => expect(view.result.current.sending).toBe(false));
      expect(outcomes).toEqual(['accepted']);
      expect(onComplete).toHaveBeenCalledTimes(1);
      expect(onCompletionError).not.toHaveBeenCalled();
      expect(view.result.current.composer).toBeUndefined();
      expect(mail.sendMessage).toHaveBeenCalledTimes(1);
    },
  );

  it.each(['sync', 'async'] as const)(
    'isolates a %s completion error exactly once without retransmission or an unknown/draft outcome',
    async (kind) => {
      const error = new Error('Integration failed');
      const onComplete = vi.fn<MailComposerProps['onComplete']>(() => {
        if (kind === 'sync') throw error;
        return Promise.reject(error);
      });
      const onCompletionError =
        vi.fn<NonNullable<MailComposerProps['onCompletionError']>>();
      const onClose = vi.fn();
      const view = await mountComposer(
        props({ onComplete, onCompletionError, onClose }),
      );
      act(() => view.result.current.sendComposer());
      await waitFor(() =>
        expect(onCompletionError).toHaveBeenCalledExactlyOnceWith(error),
      );
      await act(async () => {});
      expect(onComplete).toHaveBeenCalledExactlyOnceWith(
        'accepted',
        [],
        undefined,
        {
          kind: 'normal',
          input: mail.sendMessage.mock.calls[0]![0],
          submissions: [submission()],
        },
      );
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(mail.sendMessage).toHaveBeenCalledTimes(1);
      expect(mail.saveDraft).toHaveBeenCalledOnce();
      expect(mail.saveDraft).toHaveBeenCalledBefore(mail.sendMessage);
      expect(view.result.current.sending).toBe(false);
      expect(view.result.current.composer).toBeUndefined();
      expect(readPendingDeliveries(['account-1'])).toEqual([]);
    },
  );

  it.each(['accepted', 'unknown'] as const)(
    'still notifies %s exactly once when the application close callback throws',
    async (outcome) => {
      const closeError = new Error('Host close failed');
      const response = submission();
      if (outcome === 'accepted') mail.sendMessage.mockResolvedValue(response);
      else mail.sendMessage.mockRejectedValue(new Error('Transport lost'));
      const onClose = vi.fn(() => {
        Object.assign(response, { id: 'mutated-by-close' });
        throw closeError;
      });
      const onComplete = vi.fn<MailComposerProps['onComplete']>();
      const onCompletionError =
        vi.fn<NonNullable<MailComposerProps['onCompletionError']>>();
      const view = await mountComposer(
        props({ onClose, onComplete, onCompletionError }),
      );
      act(() => view.result.current.sendComposer());
      await waitFor(() =>
        expect(onCompletionError).toHaveBeenCalledExactlyOnceWith(closeError),
      );
      expect(onComplete).toHaveBeenCalledExactlyOnceWith(
        outcome,
        outcome === 'accepted' ? [] : undefined,
        undefined,
        {
          kind: 'normal',
          input: mail.sendMessage.mock.calls[0]![0],
          submissions: outcome === 'accepted' ? [submission()] : [],
        },
      );
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(mail.sendMessage).toHaveBeenCalledTimes(1);
      expect(mail.saveDraft).toHaveBeenCalledOnce();
      expect(mail.saveDraft).toHaveBeenCalledBefore(mail.sendMessage);
      expect(view.result.current.composer).toBeUndefined();
      expect(view.result.current.sending).toBe(false);
    },
  );

  it.each(['draft', 'unknown'] as const)(
    'does not turn a rejected asynchronous %s completion into another outcome',
    async (outcome) => {
      const error = new Error('Async host integration failed');
      const onComplete = vi.fn<MailComposerProps['onComplete']>(async () => {
        throw error;
      });
      const onCompletionError =
        vi.fn<NonNullable<MailComposerProps['onCompletionError']>>();
      if (outcome === 'unknown')
        mail.sendMessage.mockRejectedValue(new Error('Transport lost'));
      const view = await mountComposer(
        props({ onComplete, onCompletionError }),
      );
      act(() => {
        if (outcome === 'draft') view.result.current.saveComposer(true);
        else view.result.current.sendComposer();
      });
      await waitFor(() =>
        expect(onCompletionError).toHaveBeenCalledExactlyOnceWith(error),
      );
      expect(onComplete).toHaveBeenCalledTimes(1);
      expect(onComplete.mock.calls[0]![0]).toBe(outcome);
      expect(view.result.current.composer).toBeUndefined();
      expect(view.result.current.draftSaveStatus).not.toBe('failed');
      expect(mail.sendMessage).toHaveBeenCalledTimes(
        outcome === 'draft' ? 0 : 1,
      );
      expect(mail.saveDraft).toHaveBeenCalledOnce();
    },
  );

  it.each(['sync', 'async'] as const)(
    'contains a %s error-reporter failure and logs no message content',
    async (kind) => {
      const completionFailure = new Error('Private message content');
      const reporterFailure = new Error('Private error handler content');
      const onComplete = vi.fn<MailComposerProps['onComplete']>(async () => {
        throw completionFailure;
      });
      const onCompletionError = vi.fn<
        NonNullable<MailComposerProps['onCompletionError']>
      >(() => {
        if (kind === 'sync') throw reporterFailure;
        return Promise.reject(reporterFailure);
      });
      const log = vi.spyOn(console, 'error').mockImplementation(() => {});
      try {
        const view = await mountComposer(
          props({ onComplete, onCompletionError }),
        );
        act(() => view.result.current.sendComposer());
        await waitFor(() => expect(log).toHaveBeenCalledTimes(1));
        expect(onCompletionError).toHaveBeenCalledExactlyOnceWith(
          completionFailure,
        );
        expect(onComplete).toHaveBeenCalledTimes(1);
        expect(log.mock.calls[0]).toHaveLength(1);
        expect(log.mock.calls[0]![0]).toEqual(expect.any(String));
        expect(log.mock.calls[0]![0]).not.toContain('Private');
        expect(mail.sendMessage).toHaveBeenCalledTimes(1);
        expect(view.result.current.composer).toBeUndefined();
      } finally {
        log.mockRestore();
      }
    },
  );

  it('lets a public-contract consumer upsert every response by ID without changing status or duplicating activity', async () => {
    const activity = new Map<
      string,
      {
        submission: MailSubmissionView;
        snapshot: MailComposerSubmissionSnapshot;
      }
    >();
    const consume = vi.fn<MailComposerProps['onComplete']>(
      (_outcome, _rejected, _error, details) => {
        if (!details || details.kind === 'draft') return;
        for (const item of details.submissions) {
          activity.set(item.id, { submission: item, snapshot: details });
        }
      },
    );
    const records = [
      submission('activity-pending', 'pending'),
      { ...submission('activity-failed', 'failed'), error: rejection },
      submission('activity-unknown', 'unknown'),
    ];
    mail.sendBulk.mockResolvedValue(records);
    const bulk = await mountComposer(
      props({ allowBulkSend: true, onComplete: consume }),
    );
    act(() => bulk.result.current.sendComposer('bulk'));
    await waitFor(() => expect(consume).toHaveBeenCalledTimes(1));
    expect(consume.mock.calls[0]![0]).toBe('unknown');
    expect([...activity.values()].map((item) => item.submission)).toEqual(
      records,
    );
    expect(activity.get('activity-failed')!.submission.error).toEqual(
      rejection,
    );
    for (const item of activity.values()) {
      expect(item.snapshot).toMatchObject({
        kind: 'bulk',
        input: mail.sendBulk.mock.calls[0]![0],
      });
    }
    // Replaying a notification updates the same records, not a second activity.
    consume(...consume.mock.calls[0]!);
    expect(activity.size).toBe(3);
    const beforeNonDelivery = [...activity.entries()];
    const draftView = await mountComposer(props({ onComplete: consume }));
    act(() => draftView.result.current.saveComposer(true));
    await waitFor(() => expect(consume).toHaveBeenCalledTimes(3));
    expect(consume.mock.calls[2]![3]).toMatchObject({
      kind: 'draft',
      submissions: [],
    });
    mail.sendMessage.mockRejectedValue(new Error('No response records'));
    const unknown = await mountComposer(props({ onComplete: consume }));
    act(() => unknown.result.current.sendComposer());
    await waitFor(() => expect(consume).toHaveBeenCalledTimes(4));
    expect(consume.mock.calls[3]![3]).toMatchObject({
      kind: 'normal',
      submissions: [],
    });
    expect([...activity.entries()]).toEqual(beforeNonDelivery);
    expect(activity.has('saved-draft')).toBe(false);
  });

  it('does not await asynchronous integration work before closing or finishing the send', async () => {
    const integration = deferred<void>();
    const onComplete = vi.fn<MailComposerProps['onComplete']>(
      () => integration.promise,
    );
    const onCompletionError =
      vi.fn<NonNullable<MailComposerProps['onCompletionError']>>();
    const view = await mountComposer(props({ onComplete, onCompletionError }));
    act(() => view.result.current.sendComposer());
    await waitFor(() => expect(view.result.current.sending).toBe(false));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(view.result.current.composer).toBeUndefined();
    const error = new Error('Late integration rejection');
    await act(async () => integration.reject(error));
    expect(onCompletionError).toHaveBeenCalledExactlyOnceWith(error);
    expect(mail.sendMessage).toHaveBeenCalledTimes(1);
  });
});

describe('workspace composer account and identity switching', () => {
  it('keeps the first send snapshot when switching accounts and completes the second send first', async () => {
    const first = deferred<MailSubmissionView>();
    const second = deferred<MailSubmissionView>();
    mail.sendMessage
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    const onComplete = vi.fn<MailComposerProps['onComplete']>();
    const onClose = vi.fn();
    const onSelectAccount = vi.fn();
    render(
      <MailWorkspaceComposer
        {...props({ onComplete, onClose })}
        onSelectAccount={onSelectAccount}
      />,
      { wrapper: Wrapper },
    );
    const sender = await screen.findByRole('combobox', {
      name: 'From address',
    });
    // Chooses a sender in the From address list, once both accounts' addresses are offered.
    const chooseSender = async (address: string) => {
      const user = userEvent.setup();
      await waitFor(() => expect(sender).toBeEnabled());
      await user.click(sender);
      await user.click(await screen.findByRole('option', { name: address }));
    };
    await chooseSender('alias-account-1@example.com');
    fireEvent.click(screen.getByRole('button', { name: 'Send', exact: true }));
    await waitFor(() => expect(mail.sendMessage).toHaveBeenCalledTimes(1));
    await chooseSender('alias-account-2@example.com');
    await waitFor(() => expect(screen.getByLabelText('To')).toHaveValue(''));
    fireEvent.change(screen.getByLabelText('To'), {
      target: { value: 'second@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Subject'), {
      target: { value: 'Second account subject' },
    });
    const editor = screen.getByRole('textbox', { name: 'Message body' });
    editor.innerHTML = '<p>Second account body</p>';
    fireEvent.input(editor);
    const send = screen.getByRole('button', { name: 'Send', exact: true });
    await waitFor(() => expect(send).toBeEnabled());
    fireEvent.click(send);
    await waitFor(() => expect(mail.sendMessage).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(mail.sendMessage).toHaveBeenCalledTimes(2));
    const firstWire = mail.sendMessage.mock.calls[0]![0];
    const secondWire = mail.sendMessage.mock.calls[1]![0];
    expect(firstWire).toMatchObject({
      accountId: 'account-1',
      identityId: 'account-1-alias',
      text: 'Body for account-1',
    });
    expect(secondWire).toMatchObject({
      accountId: 'account-2',
      identityId: 'account-2-alias',
      text: 'Second account body',
    });
    await act(async () =>
      second.resolve(submission('workspace-second', 'accepted', 'account-2')),
    );
    await act(async () => first.resolve(submission('workspace-first')));
    expect(onComplete.mock.calls.map((call) => call[3])).toEqual([
      {
        kind: 'normal',
        input: secondWire,
        submissions: [submission('workspace-second', 'accepted', 'account-2')],
      },
      {
        kind: 'normal',
        input: firstWire,
        submissions: [submission('workspace-first')],
      },
    ]);
    expect(onSelectAccount).toHaveBeenCalledWith('account-2');
    // The inactive first session must not close the active workspace twice.
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
