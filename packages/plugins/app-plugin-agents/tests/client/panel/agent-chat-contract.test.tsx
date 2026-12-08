import { appResources } from './fixtures/i18n.js';
import {
  ChatExtensionsContext,
  ChatProvider,
  useChatPanel,
  appUIMessageText,
  chatMessageSegments,
  type AppUIMessage,
} from '../../../client/chat.js';
import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useLayoutEffect } from 'react';
import { MemoryRouter } from 'react-router';
import { expect, it, vi } from 'vitest';
import { MessageItem } from '../../../client/panel/message-item.js';
import { Composer } from '../../../client/panel/composer.js';
import enUS from '../../../client/locales/en-US.js';

it('shows writing only for the active response, even when saved partial parts retain SDK streaming state', () => {
  const partial: AppUIMessage = {
    id: 'partial',
    role: 'assistant',
    metadata,
    parts: [{ type: 'text', text: 'Saved partial reply', state: 'streaming' }],
  };
  const tree = render(
    <ol>
      <MessageItem message={partial} agentName={() => 'Agent'} />
    </ol>,
    { wrapper },
  );
  expect(screen.queryByLabelText(enUS.chat.reply.writing)).toBeNull();
  tree.rerender(
    <ol>
      <MessageItem message={partial} agentName={() => 'Agent'} streaming />
    </ol>,
  );
  expect(screen.getByLabelText(enUS.chat.reply.writing)).toBeVisible();
  tree.rerender(
    <ol>
      <MessageItem
        message={partial}
        agentName={() => 'Agent'}
        streaming={false}
      />
    </ol>,
  );
  expect(screen.queryByLabelText(enUS.chat.reply.writing)).toBeNull();
  expect(partial.parts[0]).toEqual({
    type: 'text',
    text: 'Saved partial reply',
    state: 'streaming',
  });
});

const host = vi.hoisted(() => ({
  api: { request: vi.fn(), stream: vi.fn() },
  realtime: { watch: () => ({ close: () => {} }) },
}));
vi.mock('@nocobase/app-client', async (original) => ({
  ...(await original<typeof import('@nocobase/app-client')>()),
  useRealtimeReadiness: () => true,
  useApiClient: () => host.api,
  useService: () => host.realtime,
}));
const runtime = await createTestI18nRuntime({
  application: { namespace: '@nocobase/test-app', resources: appResources },
  namespaces: { '@nocobase/app-plugin-agents': enUS },
});
const metadata = {
  conversationId: 'c',
  createdAt: '2026-01-01T00:00:00Z',
  revision: 1,
  seq: 2,
  executionId: 'native',
};
const notice: AppUIMessage = {
  id: 'news',
  role: 'system',
  metadata,
  parts: [
    {
      type: 'data-notice',
      id: 'notice',
      data: {
        type: 'taskLinked',
        title: 'English fallback',
        params: { title: 'Task' },
      },
    },
  ],
};
function Open() {
  const { openChat } = useChatPanel();
  useLayoutEffect(() => openChat({ conversationId: 'c' }), [openChat]);
  return null;
}
function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <TestI18nProvider runtime={runtime}>
      <MemoryRouter>
        <ChatProvider>
          <Open />
          {children}
        </ChatProvider>
      </MemoryRouter>
    </TestI18nProvider>
  );
}
it('uses the formal public extension for notice cards, translated text, null fallback and ordered business parts', () => {
  const message: AppUIMessage = {
    ...notice,
    parts: [
      { type: 'text', text: 'Before' },
      ...notice.parts,
      {
        type: 'data-business',
        id: 'custom',
        data: { kind: 'task', id: 'task-1', payload: { title: 'Task' } },
      },
      { type: 'text', text: 'After' },
    ],
  };
  const extension = {
    renderNews: vi.fn(() => null),
    newsText: vi.fn(() => 'Translated notice'),
    renderDataPart: vi.fn((part: AppUIMessage['parts'][number]) =>
      part.type === 'data-business' ? <article>Task card</article> : null,
    ),
  };
  const tree = render(
    <ChatExtensionsContext.Provider value={extension}>
      <ol>
        <MessageItem message={message} agentName={() => 'Agent'} />
      </ol>
    </ChatExtensionsContext.Provider>,
    { wrapper },
  );
  expect(screen.getByText('Translated notice')).toBeVisible();
  expect(screen.getByText('Task card')).toBeVisible();
  expect(extension.renderNews).toHaveBeenCalledWith(
    (
      notice.parts[0] as Extract<
        AppUIMessage['parts'][number],
        { type: 'data-notice' }
      >
    ).data,
    message,
  );
  expect(appUIMessageText(message)).toBe('Before\nAfter'.replace('\\n', '\n'));
  tree.rerender(
    <ChatExtensionsContext.Provider
      value={{ renderNews: () => null, newsText: () => null }}
    >
      <ol>
        <MessageItem message={notice} agentName={() => 'Agent'} />
      </ol>
    </ChatExtensionsContext.Provider>,
  );
  expect(screen.getByText('English fallback')).toBeVisible();
});
it('binds approval actions to the persisted message and execution and renders denial and tool results', async () => {
  const approval = vi.fn().mockResolvedValue(undefined);
  const message: AppUIMessage = {
    id: 'answer',
    role: 'assistant',
    metadata,
    parts: [
      {
        type: 'tool-update',
        toolCallId: 'call',
        state: 'approval-requested',
        input: { title: 'Review' },
        approval: { id: 'approval' },
      },
    ],
  };
  const tree = render(
    <ol>
      <MessageItem
        message={message}
        agentName={() => 'Agent'}
        onApproval={approval}
      />
    </ol>,
    { wrapper },
  );
  fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
  await waitFor(() =>
    expect(approval).toHaveBeenCalledExactlyOnceWith({
      messageId: 'answer',
      executionId: 'native',
      approval: { id: 'approval', approved: true },
    }),
  );
  tree.rerender(
    <ol>
      <MessageItem
        message={{
          ...message,
          parts: [
            {
              type: 'tool-update',
              toolCallId: 'call',
              state: 'output-denied',
              input: { title: 'Review' },
              approval: {
                id: 'approval',
                approved: false,
                reason: 'Wait for the review',
              },
            },
          ],
        }}
        agentName={() => 'Agent'}
      />
    </ol>,
  );
  // A denial is one receipt line with its reason, not a card with buttons.
  const receipt = tree.container.querySelector(
    '[data-chat-part="approval-receipt"]',
  )!;
  expect(receipt).toHaveTextContent('You denied');
  expect(receipt).toHaveTextContent('Reason: Wait for the review');
  expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
});
it('preserves stable source segments and complete SDK objects without manufacturing logical messages', () => {
  const logical: AppUIMessage = {
    id: 'run',
    role: 'assistant',
    metadata: {
      ...metadata,
      sourceRecords: [
        {
          recordId: 'a',
          seq: 2,
          partId: 'text-a',
          partIndex: 0,
          createdAt: '2026-01-01T00:00:01Z',
        },
        {
          recordId: 'b',
          seq: 4,
          partId: 'text-b',
          partIndex: 1,
          createdAt: '2026-01-01T00:00:03Z',
        },
      ],
    },
    parts: [
      { type: 'text', text: 'First' },
      { type: 'text', text: 'Second' },
    ],
  };
  const notification = {
    ...notice,
    metadata: { ...metadata, seq: 3, createdAt: '2026-01-01T00:00:02Z' },
  };
  const segments = chatMessageSegments([logical, notification]);
  expect(segments.map((segment) => segment.seq)).toEqual([2, 3]);
  expect(segments[0].message).toBe(logical);
  expect(segments[0].partIndexes).toEqual([0, 1]);
  expect(segments[0].partIndexes.map((index) => logical.parts[index])).toEqual(
    logical.parts,
  );
  expect(segments[0]).toMatchObject({ first: true, last: true });
  expect(segments[1].message).toBe(notification);
  expect(segments.map((segment) => segment.key)).toEqual(
    chatMessageSegments([logical, notification]).map((segment) => segment.key),
  );
  expect(new Set(segments.map((segment) => segment.message.id)).size).toBe(2);
});
it('keeps Composer toolbar and notice injections through send and independent Stop', () => {
  const send = vi.fn(() => true),
    stop = vi.fn();
  const tree = render(
    <Composer
      running={false}
      onSend={send}
      onStop={stop}
      toolbar={<button>Application action</button>}
      notice={<p>Application notice</p>}
    />,
    { wrapper },
  );
  expect(screen.getByText('Application action')).toBeVisible();
  expect(screen.getByText('Application notice')).toBeVisible();
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Hello' } });
  fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
  expect(send).toHaveBeenCalledOnce();
  tree.rerender(
    <Composer
      running={true}
      stopping={false}
      onSend={send}
      onStop={stop}
      toolbar={<button>Application action</button>}
      notice={<p>Application notice</p>}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Stop', exact: true }));
  expect(stop).toHaveBeenCalledOnce();
  expect(screen.getByText('Application action')).toBeVisible();
});

it('updates a genuine consultation part in the same logical message without losing its expanded state', () => {
  const consultation = {
    code: 'consultation',
    callId: 'call',
    runId: null,
    agentId: 'reviewer',
    agentName: 'Reviewer',
    question: 'Is this ready?',
    state: 'running',
    answer: null,
    error: null,
    usage: null,
  };
  const message: AppUIMessage = {
    id: 'consultation-message',
    role: 'system',
    metadata,
    parts: [
      {
        type: 'data-business',
        id: 'consultation-part',
        data: { kind: 'consultation', id: 'call', payload: consultation },
      },
    ],
  };
  const view = render(
    <ol>
      <MessageItem message={message} agentName={() => 'Agent'} />
    </ol>,
    { wrapper },
  );
  expect(screen.getByTestId('chat-consultation')).toHaveAttribute(
    'data-state-consultation',
    'running',
  );
  fireEvent.click(screen.getByText('Consulted Reviewer'));
  expect(screen.getByText('Is this ready?')).toBeVisible();
  view.rerender(
    <ol>
      <MessageItem
        message={{
          ...message,
          metadata: { ...metadata, revision: 2 },
          parts: [
            {
              type: 'data-business',
              id: 'consultation-part',
              data: {
                kind: 'consultation',
                id: 'call',
                payload: {
                  ...consultation,
                  state: 'completed',
                  answer: 'Ready for review',
                },
              },
            },
          ],
        }}
        agentName={() => 'Agent'}
      />
    </ol>,
  );
  expect(screen.getAllByTestId('chat-consultation')).toHaveLength(1);
  expect(screen.getByTestId('chat-consultation')).toHaveAttribute(
    'data-state-consultation',
    'completed',
  );
  expect(screen.getByText('Ready for review')).toBeVisible();
});

it.each(
  (
    [
      [],
      [{ type: 'text', text: '', state: 'streaming' }],
      [{ type: 'text', text: ' \n\t' }],
      [{ type: 'step-start' }],
      [{ type: 'reasoning', text: '   ', state: 'streaming' }],
      [
        {
          type: 'data-notice',
          id: 'execution-status',
          data: { type: 'completed', title: 'Completed' },
        },
      ],
    ] satisfies AppUIMessage['parts'][]
  ).map((parts) => ({ parts })),
)(
  'does not render an empty assistant row or bubble for bookkeeping parts %j',
  ({ parts }) => {
    const message: AppUIMessage = {
      id: 'empty',
      role: 'assistant',
      metadata,
      parts,
    };
    const { container } = render(
      <ol>
        <MessageItem message={message} agentName={() => 'Agent'} streaming />
      </ol>,
      { wrapper },
    );
    expect(container.querySelector('[data-chat-message]')).toBeNull();
    expect(screen.queryByLabelText(enUS.chat.reply.writing)).toBeNull();
    expect(message.parts).toEqual(parts);
  },
);

it('hides only the framework success notice and preserves ordinary success text and application notices', () => {
  const message: AppUIMessage = {
    id: 'success',
    role: 'assistant',
    metadata,
    parts: [
      { type: 'text', text: 'Completed' },
      {
        type: 'data-notice',
        id: 'execution-status',
        data: { type: 'completed', title: 'Completed' },
      },
      {
        type: 'data-notice',
        id: 'application-success',
        data: { type: 'completed', title: 'Application task completed' },
      },
    ],
  };
  render(
    <ol>
      <MessageItem message={message} agentName={() => 'Agent'} />
    </ol>,
    { wrapper },
  );
  expect(screen.getAllByText('Completed', { exact: true })).toHaveLength(1);
  expect(screen.getByText('Application task completed')).toBeVisible();
  expect(message.parts).toHaveLength(3);
});

it('keeps application extras for an otherwise invisible message without an avatar or bubble', () => {
  const message: AppUIMessage = {
    id: 'extra-only',
    role: 'assistant',
    metadata,
    parts: [],
  };
  const { container } = render(
    <ol>
      <MessageItem
        message={message}
        agentName={() => 'Agent'}
        extra={<article>Application extra</article>}
      />
    </ol>,
    { wrapper },
  );
  expect(screen.getByText('Application extra')).toBeVisible();
  expect(
    container.querySelector('[data-chat-message="assistant"]'),
  ).toHaveAttribute('data-message-id', 'extra-only');
  expect(container.querySelector('.rounded-lg')).toBeNull();
});

it.each(['assistant', 'system'] as const)(
  'bounds wide application extras on a visible %s message',
  (role) => {
    const message: AppUIMessage = {
      id: 'wide-extra',
      role,
      metadata,
      parts: [{ type: 'text', text: 'Visible response' }],
    };
    render(
      <ol>
        <MessageItem
          message={message}
          agentName={() => 'Agent'}
          extra={
            <article style={{ minWidth: 1200 }}>Wide application extra</article>
          }
        />
      </ol>,
      { wrapper },
    );
    expect(
      screen.getByText('Wide application extra').parentElement,
    ).toHaveClass('min-w-0', 'max-w-full', 'overflow-x-auto', 'wrap-anywhere');
  },
);

it('bounds custom business cards without imposing layout requirements on their renderer', () => {
  const message: AppUIMessage = {
    id: 'wide-business',
    role: 'assistant',
    metadata,
    parts: [
      {
        type: 'data-business',
        data: { kind: 'business-card', id: 'wide', payload: {} },
      },
    ],
  };
  render(
    <ChatExtensionsContext.Provider
      value={{
        renderDataPart: () => (
          <article style={{ minWidth: 1200 }}>Wide business card</article>
        ),
      }}
    >
      <ol>
        <MessageItem message={message} agentName={() => 'Agent'} />
      </ol>
    </ChatExtensionsContext.Provider>,
    { wrapper },
  );
  expect(
    screen.getByText('Wide business card').closest('[data-chat-part]'),
  ).toHaveClass('min-w-0', 'max-w-full', 'overflow-x-auto');
});

it('folds reasoning on either side of a text into its own process group, open only while it is written', () => {
  const message: AppUIMessage = {
    id: 'reasoned',
    role: 'assistant',
    metadata,
    parts: [
      { type: 'reasoning', text: 'First thought', state: 'done' },
      { type: 'text', text: 'Between' },
      { type: 'reasoning', text: 'Second thought', state: 'streaming' },
    ],
  };
  const view = (value: AppUIMessage, streaming = true) => (
    <ol>
      <MessageItem
        message={value}
        agentName={() => 'Agent'}
        streaming={streaming}
      />
    </ol>
  );
  const tree = render(view(message), { wrapper });
  // The finished thought is folded; the one being written is open, whole.
  expect(screen.getByRole('button', { name: 'Thought' })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  expect(screen.getByRole('button', { name: 'Thinking…' })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  expect(screen.getByText('Second thought')).toBeVisible();
  const revised: AppUIMessage = {
    ...message,
    metadata: { ...metadata, revision: 2 },
    parts: [
      { type: 'reasoning', text: 'First thought delta', state: 'done' },
      { type: 'text', text: 'Between' },
      { type: 'reasoning', text: 'Second thought delta', state: 'done' },
    ],
  };
  tree.rerender(view(revised, false));
  const groups = screen.getAllByRole('button', { name: 'Thought' });
  expect(groups).toHaveLength(2);
  for (const group of groups)
    expect(group).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(groups[0]);
  // The person's choice survives a revision of the same message.
  tree.rerender(
    view({ ...revised, metadata: { ...metadata, revision: 3 } }, false),
  );
  expect(screen.getAllByRole('button', { name: 'Thought' })[0]).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  expect(screen.getByText('First thought delta')).toBeVisible();
  expect(appUIMessageText(revised)).toBe('Between');
  const row = tree.container.querySelector('[data-message-id="reasoned"]')!;
  expect(row.textContent!.indexOf('First thought delta')).toBeLessThan(
    row.textContent!.indexOf('Between'),
  );
  expect(row.querySelector('[data-process-live="true"]')).toBeNull();
});

it('keeps a block in one Markdown part across live updates and a history reload', async () => {
  const message: AppUIMessage = {
    id: 'runner:run',
    role: 'assistant',
    metadata: {
      ...metadata,
      sourceRecords: [
        {
          recordId: 'r1',
          seq: 2,
          partId: 'record:r1',
          partIndex: 0,
          output: { blockId: 'body', phase: 'delta' },
        },
      ],
    },
    parts: [{ type: 'text', text: '**Hello', state: 'streaming' }],
  };
  const view = render(
    <ol>
      <MessageItem message={message} agentName={() => 'Agent'} streaming />
    </ol>,
    { wrapper },
  );
  const completed: AppUIMessage = {
    ...message,
    metadata: {
      ...message.metadata!,
      revision: 6,
      sourceRecords: [
        {
          ...message.metadata!.sourceRecords![0],
          output: { blockId: 'body', phase: 'end' },
        },
      ],
    },
    parts: [
      {
        type: 'text',
        text: '**Hello** world\n\n```ts\nconst ready = true;\n```\n\n[Docs](https://example.test)',
        state: 'done',
      },
    ],
  };
  view.rerender(
    <ol>
      <MessageItem message={completed} agentName={() => 'Agent'} />
    </ol>,
  );
  await waitFor(() =>
    expect(screen.getByRole('link', { name: 'Docs' })).toBeVisible(),
  );
  expect(screen.getByText('Hello').tagName).toBe('STRONG');
  expect(view.container.querySelectorAll('code')).toHaveLength(1);
  const html = view.container.innerHTML;
  view.unmount();
  const reloaded = render(
    <ol>
      <MessageItem
        message={JSON.parse(JSON.stringify(completed))}
        agentName={() => 'Agent'}
      />
    </ol>,
    { wrapper },
  );
  await waitFor(() => expect(reloaded.container.innerHTML).toBe(html));
});

it('folds a person’s long message to a preview that opens and folds again, and never folds an agent’s answer', async () => {
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(600);
  const long = Array.from({ length: 40 }, (_, line) => `log line ${line}`).join(
    '\n',
  );
  const view = (role: 'user' | 'assistant') => (
    <ol>
      <MessageItem
        message={{
          id: role,
          role,
          metadata,
          parts: [{ type: 'text', text: long }],
        }}
        agentName={() => 'Agent'}
      />
    </ol>
  );
  const tree = render(view('user'), { wrapper });
  // The body is measured on the next frame.
  const more = await screen.findByRole('button', {
    name: enUS.chat.clamp.more,
  });
  expect(more).toHaveAttribute('aria-expanded', 'false');
  expect(tree.container.querySelector('[data-clamped]')).not.toBeNull();
  fireEvent.click(more);
  expect(
    screen.getByRole('button', { name: enUS.chat.clamp.less }),
  ).toHaveAttribute('aria-expanded', 'true');
  expect(tree.container.querySelector('[data-clamped]')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: enUS.chat.clamp.less }));
  expect(
    screen.getByRole('button', { name: enUS.chat.clamp.more }),
  ).toBeVisible();
  tree.rerender(view('assistant'));
  expect(
    screen.queryByRole('button', { name: enUS.chat.clamp.more }),
  ).toBeNull();
  expect(tree.container.querySelector('[data-slot="clamped"]')).toBeNull();
  vi.restoreAllMocks();
});

it('folds an earlier reply’s long answer, but never the latest one, nor one that becomes earlier while on screen', async () => {
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(900);
  const answer = (id: string): AppUIMessage => ({
    id,
    role: 'assistant',
    metadata,
    parts: [{ type: 'text', text: 'A long answer.' }],
  });
  const view = (history: boolean, id = 'earlier') => (
    <ol>
      <MessageItem
        message={answer(id)}
        agentName={() => 'Agent'}
        history={history}
      />
    </ol>
  );
  const tree = render(view(true), { wrapper });
  const more = await screen.findByRole('button', {
    name: enUS.chat.clamp.more,
  });
  fireEvent.click(more);
  expect(
    screen.getByRole('button', { name: enUS.chat.clamp.less }),
  ).toHaveAttribute('aria-expanded', 'true');
  tree.unmount();
  // The latest reply shows whole; once a newer one arrives it stays whole until it is shown again.
  const latest = render(view(false, 'latest'), { wrapper });
  latest.rerender(view(true, 'latest'));
  expect(latest.container.querySelector('[data-slot="clamped"]')).toBeNull();
  latest.unmount();
  render(view(true, 'latest'), { wrapper });
  expect(
    await screen.findByRole('button', { name: enUS.chat.clamp.more }),
  ).toBeVisible();
  vi.restoreAllMocks();
});

it.each([
  [
    'en-US',
    ['7:42 AM', 'Oct 30, 7:16 AM', 'Dec 2, 2025, 6:05 PM'],
    'Friday, October 30, 2026 at 7:16:42 AM',
  ],
  [
    'zh-CN',
    ['7:42', '10月30日 7:16', '2025年12月2日 18:05'],
    '2026年10月30日星期五 07:16:42',
  ],
] as const)(
  'shows when a message was sent as a moment in %s: today, earlier this year, an earlier year',
  async (locale, shown, full) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 4, 10, 0, 0));
    try {
      const localized = await createTestI18nRuntime({
        locale,
        application: {
          namespace: '@nocobase/test-app',
          resources: appResources,
        },
        namespaces: { '@nocobase/app-plugin-agents': enUS },
      });
      const sent = [
        new Date(2026, 11, 4, 7, 42, 0),
        new Date(2026, 9, 30, 7, 16, 42),
        new Date(2025, 11, 2, 18, 5, 0),
      ];
      const view = render(
        <TestI18nProvider runtime={localized}>
          <ol>
            {sent.map((at, index) => (
              <MessageItem
                key={at.toISOString()}
                message={{
                  id: `m${index}`,
                  role: 'user',
                  metadata: { ...metadata, createdAt: at.toISOString() },
                  parts: [{ type: 'text', text: `Message ${index}` }],
                }}
                agentName={() => 'Agent'}
              />
            ))}
          </ol>
        </TestI18nProvider>,
      );
      const times = [
        ...view.container.querySelectorAll('[data-chat-hover-row] time'),
      ];
      expect(times.map((time) => time.textContent)).toEqual(shown);
      expect(times[1].getAttribute('title')?.replace(/\s/gu, ' ')).toBe(full);
    } finally {
      vi.useRealTimers();
    }
  },
);
