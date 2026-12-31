import { ApiClientError } from '@nocobase/app-client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChatController } from '../../client/chat/controller.js';
import {
  ChatSubmissions,
  type ChatSubmissionApi,
} from '../../client/chat/submissions.js';
import {
  attachmentsGone,
  clearUnsentMessages,
  unsentMessages,
} from '../../client/chat/unsent-messages.js';
import type { ConversationDetail } from '../../shared/conversations.js';
import { sdkController } from '../client/sdk-controller.js';

function queue(api: Partial<ChatSubmissionApi> = {}) {
  return new ChatSubmissions(
    {
      createConversation: vi.fn(),
      messages: vi.fn(),
      sendMessage: vi.fn(),
      ...api,
    } as ChatSubmissionApi,
    () => {},
  );
}
const refused = {
  clientId: 'kept-1',
  createdAt: '2026-11-06T00:00:00.000Z',
  agentId: 'other-agent',
  runnerId: 'chosen-runtime',
  content: 'Hello',
  context: undefined,
  attachments: [
    {
      id: 'f1',
      filename: 'a.txt',
      mimetype: 'text/plain',
      size: 1,
      url: '/f1',
    },
  ] as never,
  conversationId: 'c',
  editorKey: 'panel:c',
  create: {},
  error: { reason: 'CONFLICT' },
};

it('puts a refused message back without sending it', () => {
  const sendMessage = vi.fn();
  const submissions = queue({ sendMessage });
  expect(submissions.restore(refused)).toBe(true);
  const [record] = submissions.snapshot();
  expect(record).toMatchObject({
    clientId: 'kept-1',
    status: 'notSubmitted',
    agentId: 'other-agent',
    attachments: refused.attachments,
    error: refused.error,
  });
  expect(sendMessage).not.toHaveBeenCalled();
  // It holds the conversation's composer until it is put back, as a refusal does.
  expect(submissions.blocked('c', 'panel:c')).toBe(true);
  expect(submissions.editRejected('kept-1')?.content).toBe('Hello');
  expect(submissions.blocked('c', 'panel:c')).toBe(false);
});

it('refuses a known message or a conversation with a message in flight', () => {
  const submissions = queue({ sendMessage: () => new Promise(() => {}) });
  expect(submissions.restore(refused)).toBe(true);
  expect(submissions.restore(refused)).toBe(false);
  const other = queue({ sendMessage: () => new Promise(() => {}) });
  other.submit({
    content: 'In flight',
    context: undefined,
    attachments: [],
    conversationId: 'c',
    editorKey: 'panel:c',
    create: {},
  });
  expect(other.restore(refused)).toBe(false);
  expect(other.snapshot()).toHaveLength(1);
});

it('sends a restored message again with its agent once it is put back', async () => {
  const sendMessage = vi.fn(async () => ({
    message: {
      id: 'm',
      role: 'user',
      parts: [],
      metadata: { conversationId: 'c' },
    },
    conversation: { id: 'c' } as ConversationDetail,
  }));
  const submissions = queue({ sendMessage } as never);
  submissions.restore(refused);
  const {
    agentId,
    runnerId,
    content,
    context,
    attachments,
    conversationId,
    editorKey,
  } = submissions.editRejected('kept-1')!;
  expect(
    submissions.submit({
      agentId,
      runnerId,
      content,
      context,
      attachments,
      conversationId,
      editorKey,
      create: {},
    }),
  ).toBe(true);
  await vi.waitFor(() =>
    expect(submissions.snapshot().at(-1)?.status).toBe('confirmed'),
  );
  expect(sendMessage).toHaveBeenCalledWith(
    'c',
    expect.objectContaining({
      agentId: 'other-agent',
      runnerId: 'chosen-runtime',
      content: 'Hello',
      attachmentIds: ['f1'],
    }),
  );
});

it('captures the pending runtime with the submission and sends it unchanged', async () => {
  const sendMessage = vi.fn(() => new Promise<never>(() => {}));
  const submissions = queue({ sendMessage });
  submissions.submit({
    content: 'Next turn',
    context: undefined,
    attachments: [],
    conversationId: 'c',
    editorKey: 'panel:c',
    create: {},
    runnerId: 'target',
  });
  await vi.waitFor(() =>
    expect(sendMessage).toHaveBeenCalledWith(
      'c',
      expect.objectContaining({ runnerId: 'target', content: 'Next turn' }),
    ),
  );
  expect(submissions.snapshot()[0].runnerId).toBe('target');
});

describe('a refused message across a reload of the tab', () => {
  const fixtures: ReturnType<typeof sdkController>[] = [];
  /** `window.sessionStorage` of one tab. */
  function tab(): Map<string, string> {
    const values = new Map<string, string>();
    vi.stubGlobal('window', {
      sessionStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => void values.set(key, value),
        removeItem: (key: string) => void values.delete(key),
      },
    });
    return values;
  }
  /** The page's controller, as loading it for `owner` makes it; the server answers a send with `answer`. */
  function load(owner = 'alice', answer: () => never = busy) {
    const f = sdkController();
    fixtures.push(f);
    f.setResponse(answer);
    const controller = new ChatController(
      f.api,
      undefined,
      unsentMessages('/', owner),
    );
    const pending = () =>
      controller.submissions.snapshot().map(({ content, status }) => ({
        content,
        status,
      }));
    return { ...f, controller, pending };
  }
  const refusal = (status: number, reason: string, metadata?: object) => () => {
    throw new ApiClientError(reason, {
      status,
      reason,
      domain: 'agents',
      method: 'POST',
      url: '/messages',
      payload: { error: { reason, metadata } },
    });
  };
  const busy = refusal(409, 'CONFLICT');
  const input = {
    content: 'Hello',
    context: undefined,
    attachments: refused.attachments,
    conversationId: 'c1' as string | null,
    editorKey: 'registry:panel:c1:0',
    create: { agentId: 'online' },
  };
  async function refusedIn(page: ReturnType<typeof load>, value = input) {
    page.controller.submissions.submit(value);
    await vi.waitFor(() =>
      expect(page.pending().at(-1)?.status).toBe('notSubmitted'),
    );
  }
  afterEach(() => {
    fixtures.splice(0).forEach((f) => f.controller.dispose());
    vi.unstubAllGlobals();
  });

  it('comes back with its files, is not sent by itself, and stays out of other tabs', async () => {
    const values = tab();
    await refusedIn(load());
    const reloaded = load();
    expect(reloaded.controller.submissions.snapshot()).toMatchObject([
      {
        content: 'Hello',
        status: 'notSubmitted',
        attachments: refused.attachments,
      },
    ]);
    expect(reloaded.stream).not.toHaveBeenCalled();
    tab();
    expect(load().pending()).toEqual([]);
    expect(values.size).toBe(1);
  });

  it('is forgotten once discarded, sent again or signed out', async () => {
    const values = tab();
    const page = load();
    await refusedIn(page);
    const discarded = page.controller.submissions.snapshot()[0].clientId;
    page.controller.dispatch('c1', { type: 'discard', clientId: discarded });
    expect(values.size).toBe(0);

    await refusedIn(page);
    expect(values.size).toBe(1);
    const [record] = page.controller.submissions
      .snapshot()
      .filter((item) => item.status === 'notSubmitted');
    page.controller.submissions.editRejected(record.clientId);
    page.controller.submissions.submit(input);
    expect(values.size).toBe(0);

    await refusedIn(load());
    clearUnsentMessages('/');
    expect(load().pending()).toEqual([]);
  });

  it('is never shown to another person, whose page forgets it', async () => {
    const values = tab();
    await refusedIn(load('alice'));
    expect(load('bob').pending()).toEqual([]);
    expect(values.size).toBe(0);
  });

  it('keeps nothing whose fate is unknown or that never reached a conversation', async () => {
    const values = tab();
    const page = load('alice', () => {
      throw new TypeError('Network connection lost');
    });
    page.controller.submissions.submit(input);
    await vi.waitFor(() =>
      expect(page.pending().at(-1)?.status).toBe('unknown'),
    );
    expect(values.size).toBe(0);

    const first = load();
    first.request.mockImplementation(refusal(403, 'FORBIDDEN'));
    await refusedIn(first, { ...input, conversationId: null });
    expect(values.size).toBe(0);
  });

  it('stays refused when sent again while this tab still receives a reply', async () => {
    tab();
    await refusedIn(load());
    const page = load();
    const output = page.output();
    page.controller.receive('c1');
    await vi.waitFor(() => expect(output.attached).toBe(true));
    await vi.waitFor(() =>
      expect(page.controller.chat('c1').status).not.toBe('ready'),
    );
    const [kept] = page.controller.submissions.snapshot();
    page.controller.submissions.editRejected(kept.clientId);
    await refusedIn(page);
    expect(load().pending()).toEqual([
      { content: 'Hello', status: 'notSubmitted' },
    ]);
  });

  it('still says its files are gone', async () => {
    tab();
    await refusedIn(
      load(
        'alice',
        refusal(400, 'INVALID_REQUEST', {
          field: 'attachmentIds',
          fileId: 'f1',
        }),
      ),
    );
    const [kept] = load().controller.submissions.snapshot();
    expect(attachmentsGone(kept.error)).toBe(true);
    expect(attachmentsGone(refused.error)).toBe(false);
  });
});
