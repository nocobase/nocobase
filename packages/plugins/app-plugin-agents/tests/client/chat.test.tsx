/**
 * The chat's headless parts against a fake API and realtime: the models of the timeline and the context, the
 * conversation hooks (fetching, sending, the actions), and the panel state `ChatProvider` keeps. The UI built on them is
 * the UI Library's agent-chat block, tested there.
 */
import type { ChatContextInput } from '../../client/chat/context-model.js';
import {
  appUIMessageText,
  type AppUIMessage,
} from '../../shared/ui-message.js';
import { sdkResponse } from './sdk-chat.js';
import type { RunEvent } from '@nocobase/agent-protocol';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  CONVERSATIONS_TOPIC,
  type ChatAgent,
  type ConversationDetail,
} from '../../shared/conversations.js';
import type { UsageReport, UsageRow } from '../../shared/reports.js';
import { runner } from './fixtures.js';
import {
  callsTo,
  clientMocks,
  realtime,
  resetApi,
  type Routes,
} from './fake-client.js';

vi.mock('@nocobase/app-client', () => clientMocks.appClient());
vi.mock('@nocobase/i18n/client', () => clientMocks.i18n());
vi.mock('@nocobase/app-plugin-authorization/client', () =>
  clientMocks.authorization(),
);
// Personal settings › Agent reads who is signed in; `pending` while the session loads.
const auth = vi.hoisted(() => ({
  userId: 'u1' as string | null,
  isPending: false,
}));
vi.mock('@nocobase/app-plugin-authentication/client', () => ({
  useAuthentication: () => ({
    isPending: auth.isPending,
    session: auth.userId ? { user: { id: auth.userId } } : null,
  }),
}));

const {
  CHAT_PANEL_ATTRIBUTE,
  ChatProvider,
  useChatContextSource,
  useChatPageTracking,
  useChatPanel,
  useChatSources,
  useChatUIContextSource,
} = await import('../../client/chat/provider.js');
const {
  CHAT_POLL_MS,
  useConversation,
  useConversationActions,
  useConversationMessages,
  useSendMessage,
} = await import('../../client/chat/use-chat.js');
const { agentsQueryClient } = await import('../../client/query.js');

/** The chat's hooks read this plugin's shared cache whatever is above them, so each test starts it empty. */
function chatClient(): QueryClient {
  const client = agentsQueryClient();
  client.clear();
  client.setDefaultOptions({ queries: { retry: false } });
  return client;
}
const {
  messagesReducer,
  EMPTY_MESSAGES,
  liveStepsView,
  timelineOrder,
  newConversationAgent,
} = await import('../../client/chat/message-model.js');
const { panelStateFromSearch, withoutPanelParams, isChatShortcut } =
  await import('../../client/chat/panel-state.js');
const { contextChips, buildPageContext, uiItemKey, withCarriedContext } =
  await import('../../client/chat/context-model.js');

const AT = '2026-10-01T08:00:00.000Z';
const C = 'conversations/c1';

function chatAgent(id: string, overrides: Partial<ChatAgent> = {}): ChatAgent {
  return {
    id,
    name: `Agent ${id}`,
    description: null,
    avatar: null,
    type: 'runner',
    models: [],
    personal: false,
    isSystemDefault: false,
    isMyDefault: false,
    availability: { online: true, reason: null, onlineRunners: 1 },
    fallbackAgentId: null,
    ...overrides,
  };
}

function detail(
  overrides: Partial<ConversationDetail> = {},
): ConversationDetail {
  return {
    id: 'c1',
    title: 'Plan the release',
    titleSource: 'auto',
    category: 'chat',
    showInChatList: true,
    source: 'panel',
    mode: 'runner',
    agent: { id: 'pm', name: 'Project manager', avatar: null, archived: false },
    fallbackFrom: null,
    model: null,
    read: true,
    lastMessageAt: AT,
    archivedAt: null,
    createdAt: AT,
    updatedAt: AT,
    run: null,
    availability: { online: true, reason: null, onlineRunners: 1 },
    models: [],
    canFallback: false,
    canRestore: false,
    ...overrides,
  };
}

function message(
  seq: number,
  role: AppUIMessage['role'],
  text: string,
  overrides: { metadata?: Partial<NonNullable<AppUIMessage['metadata']>> } = {},
): AppUIMessage {
  return {
    id: `m${seq}`,
    role,
    metadata: {
      conversationId: 'c1',
      seq,
      createdAt: AT,
      revision: 1,
      ...overrides.metadata,
    },
    parts: [{ type: 'text', text, state: 'done' }],
  };
}

function Where(): ReactElement {
  const location = useLocation();
  return <p data-testid='where'>{`${location.pathname}${location.search}`}</p>;
}

function renderChat(url = '/issues', children?: ReactNode): void {
  render(
    <QueryClientProvider client={chatClient()}>
      <MemoryRouter initialEntries={[url]}>
        <ChatProvider>
          {children}
          <Where />
        </ChatProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

let conversation: ConversationDetail;
let messages: AppUIMessage[];

function routes(extra: Routes = {}): Routes {
  return {
    'agents/chatAgents': () => [
      chatAgent('pm', { name: 'Project manager', isSystemDefault: true }),
      chatAgent('coder', { name: 'Coder' }),
    ],
    [`agents/${C}`]: () => conversation,
    [`agents/${C}/messages`]: (request) => {
      const ids = String(request.query.ids ?? '').split(',');
      if (request.query.ids)
        return {
          data: messages.filter((item) => ids.includes(item.id)),
          meta: { lastSeq: messages.at(-1)?.metadata?.seq ?? 0 },
        };
      const after = request.query.after;
      const items =
        after === undefined
          ? messages
          : messages.filter((item) => item.metadata!.seq! > Number(after));
      return {
        data: items,
        meta: { lastSeq: messages.at(-1)?.metadata?.seq ?? 0 },
      };
    },
    [`POST agents/${C}/markRead`]: () => ({ ...conversation, read: true }),
    ...extra,
  };
}

beforeEach(() => {
  window.sessionStorage.clear();
  conversation = detail();
  messages = [
    message(1, 'user', 'What is open?'),
    message(2, 'assistant', 'Two **issues**.', {
      metadata: { agentId: 'pm' },
    }),
  ];
  resetApi(routes());
});

describe('online models', () => {
  it('replaces an optimistic message with the server’s copy by clientId', () => {
    let state = messagesReducer(EMPTY_MESSAGES, {
      type: 'sending',
      message: {
        clientId: 'k1',
        content: 'Hello',
        context: undefined,
        createdAt: AT,
        status: 'sending',
      },
    });
    expect(state.pending).toHaveLength(1);
    // A page that does not carry it leaves it pending.
    state = messagesReducer(state, {
      type: 'page',
      page: {
        items: [message(1, 'assistant', 'Hi')],
        hasMore: false,
        nextCursor: null,
        lastSeq: 1,
      },
    });
    expect(state.pending).toHaveLength(1);
    state = messagesReducer(state, {
      type: 'page',
      page: {
        items: [message(2, 'user', 'Hello', { metadata: { clientId: 'k1' } })],
        hasMore: false,
        nextCursor: null,
        lastSeq: 2,
      },
    });
    expect(state.pending).toHaveLength(0);
    expect(state.items.map((item) => item.metadata!.seq!)).toEqual([1, 2]);
    expect(state.lastSeq).toBe(2);
  });

  it('marks a message that was not sent as failed', () => {
    const sending = messagesReducer(EMPTY_MESSAGES, {
      type: 'sending',
      message: {
        clientId: 'k1',
        content: 'Hello',
        context: undefined,
        createdAt: AT,
        status: 'sending',
      },
    });
    const failed = messagesReducer(sending, { type: 'failed', clientId: 'k1' });
    expect(failed.pending[0]?.status).toBe('failed');
  });

  it('sums up the run’s steps since its last text', () => {
    const events: RunEvent[] = [
      { seq: 1, at: AT, type: 'thinking', content: 'Hmm' },
      { seq: 2, at: AT, type: 'text', content: 'First answer' },
      { seq: 3, at: AT, type: 'thinking', content: 'Next' },
      {
        seq: 4,
        at: AT,
        type: 'toolUse',
        tool: 'Bash',
        input: { command: 'acme issue get PM-12' },
      },
    ];
    const view = liveStepsView(events);
    expect(view.steps.map((event) => event.seq)).toEqual([3, 4]);
    expect(view.line).toEqual({
      kind: 'reading',
      subject: 'acme issue get PM-12',
    });
    expect(liveStepsView(events.slice(0, 3)).line).toEqual({
      kind: 'thinking',
    });
    expect(
      liveStepsView([
        {
          seq: 1,
          at: AT,
          type: 'toolUse',
          tool: 'Bash',
          input: { command: 'pnpm test' },
        },
      ]).line,
    ).toEqual({ kind: 'working', subject: 'pnpm test' });
  });

  it('places other items after the messages created at or before them', () => {
    const order = timelineOrder([
      { key: 'm1', at: '2026-10-01T08:00:00Z', rank: 0 },
      { key: 'm2', at: '2026-10-01T08:02:00Z', rank: 0 },
      { key: 'plan', at: '2026-10-01T08:01:00Z', rank: 1 },
      { key: 'same', at: '2026-10-01T08:02:00Z', rank: 1 },
    ]);
    expect(order.map((entry) => entry.key)).toEqual([
      'm1',
      'plan',
      'm2',
      'same',
    ]);
  });

  it('picks the agent of a new conversation: picked, my default, the system default', () => {
    const agents = [
      chatAgent('a', { isSystemDefault: true }),
      chatAgent('b', { isMyDefault: true }),
      chatAgent('c'),
    ];
    expect(newConversationAgent(agents, 'c')?.id).toBe('c');
    expect(newConversationAgent(agents, null)?.id).toBe('b');
    expect(newConversationAgent([agents[0]!, agents[2]!], null)?.id).toBe('a');
    expect(newConversationAgent([agents[2]!], null)).toBeNull();
  });

  it('reads deep links and removes them once applied', () => {
    const current = {
      open: false,
      mode: 'docked' as const,
      view: 'chat' as const,
      conversationId: 'old',
      newAgentId: 'previous',
    };
    expect(
      panelStateFromSearch(new URLSearchParams('chat=c9'), current),
    ).toMatchObject({ open: true, view: 'chat', conversationId: 'c9' });
    expect(
      panelStateFromSearch(
        new URLSearchParams('chat=new&chatMode=expanded'),
        current,
      ),
    ).toMatchObject({
      open: true,
      mode: 'expanded',
      conversationId: null,
      newAgentId: null,
    });
    expect(
      panelStateFromSearch(new URLSearchParams('chat=history'), current),
    ).toMatchObject({ open: true, view: 'history', conversationId: 'old' });
    expect(
      panelStateFromSearch(new URLSearchParams('q=1'), current),
    ).toBeNull();
    expect(withoutPanelParams(new URLSearchParams('q=1&chat=new'))).toBe(
      '?q=1',
    );
  });

  it('knows ⌘J and Ctrl+J', () => {
    const key = (init: KeyboardEventInit) =>
      isChatShortcut(new KeyboardEvent('keydown', { key: 'j', ...init }));
    expect(key({ metaKey: true })).toBe(true);
    expect(key({ ctrlKey: true })).toBe(true);
    expect(key({})).toBe(false);
    expect(key({ metaKey: true, shiftKey: true })).toBe(false);
  });

  it('adds what the page shows to the context a handover brought along', () => {
    const none = {
      route: '/orders',
      pinned: [],
      sources: [],
      filter: null,
      selection: null,
      removed: new Set<string>(),
    };
    const item = (id: string) => ({ kind: 'order', id, label: id });
    const carried = {
      ...none,
      route: '/chat',
      pinned: [item('pinned')],
      sources: [item('source'), item('dropped')],
      selection: { text: 'Old words' },
      removed: new Set(['order:dropped']),
    };
    const chips = (current: Partial<ChatContextInput>): string[] =>
      contextChips(withCarriedContext(carried, { ...none, ...current })).map(
        (chip) => (chip.kind === 'selection' ? chip.selection.text : chip.key),
      );
    expect(chips({})).toEqual(['order:pinned', 'order:source', 'Old words']);
    // The page offers again what was removed, and what is carried already: neither shows twice.
    expect(
      chips({ sources: [item('dropped'), item('source'), item('new')] }),
    ).toEqual(['order:pinned', 'order:source', 'order:new', 'Old words']);
    // What the person chooses now wins over what was removed or carried.
    expect(
      chips({ pinned: [item('dropped')], selection: { text: 'New words' } }),
    ).toEqual(['order:pinned', 'order:dropped', 'order:source', 'New words']);
    expect(withCarriedContext(carried, none).route).toBe('/orders');
  });

  it('builds the page context from the chips, ids only and within the limits', () => {
    const items = Array.from({ length: 12 }, (_, index) => ({
      kind: 'issue',
      id: `i${index}`,
      label: `PM-${index}`,
    }));
    const input = {
      route: `/issues/${'x'.repeat(600)}`,
      pinned: [{ kind: 'project', id: 'p1', label: 'Acme' }],
      sources: items,
      filter: {
        page: 'issues',
        params: { status: 'open' },
        label: 'Open issues',
      },
      selection: { text: 'y'.repeat(3000) },
      removed: new Set(['issue:i0']),
    };
    const chips = contextChips(input);
    expect(chips.filter((chip) => chip.kind === 'item')).toHaveLength(10);
    expect(chips[0]).toMatchObject({ kind: 'item', pinned: true });
    const context = buildPageContext(input);
    expect(context?.route).toHaveLength(500);
    expect(context?.items[0]).toEqual({ kind: 'project', id: 'p1' });
    expect(context?.items.some((item) => item.id === 'i0')).toBe(false);
    expect(context?.items[1]).not.toHaveProperty('label');
    expect(context?.selection?.text).toHaveLength(2000);
    expect(context?.filter).toEqual({
      page: 'issues',
      params: { status: 'open' },
      label: 'Open issues',
    });
  });
});

/** A conversation's messages and its send, as a chat view wires them. */
function useChat(
  conversationId: string | null,
  onCreated: (detail: ConversationDetail) => void = () => undefined,
) {
  const messages = useConversationMessages(conversationId);
  const send = useSendMessage({
    conversationId,
    agentId: 'pm',
    source: 'panel',
    dispatch: messages.dispatch,
    onCreated,
  });
  return { messages, send };
}

const wrapper = ({ children }: { readonly children: ReactNode }) => (
  <QueryClientProvider client={chatClient()}>
    <MemoryRouter>
      <ChatProvider>{children}</ChatProvider>
    </MemoryRouter>
  </QueryClientProvider>
);

const CONTEXT = { route: '/issues', items: [] };

describe('conversation hooks', () => {
  it.each([
    { run: { id: 'r1', status: 'running', acceptsInput: true } },
    { execution: { status: 'running' } },
  ] satisfies Partial<ConversationDetail>[])(
    'pauses active detail polling in a hidden tab and resumes when visible (%o)',
    async (activity) => {
      conversation = detail(activity);
      const visibility = vi
        .spyOn(document, 'visibilityState', 'get')
        .mockReturnValue('visible');
      vi.useFakeTimers();
      const client = chatClient();
      const defaults = client.getDefaultOptions();
      // An application-wide background default must not enable this hook's interval.
      client.setDefaultOptions({
        queries: {
          ...defaults.queries,
          refetchOnWindowFocus: false,
          refetchIntervalInBackground: true,
        },
      });
      const view = renderHook(() => useConversation('c1'), {
        wrapper: ({ children }) => (
          <QueryClientProvider client={client}>
            <MemoryRouter>
              <ChatProvider>{children}</ChatProvider>
            </MemoryRouter>
          </QueryClientProvider>
        ),
      });
      const requests = () => callsTo('GET', `agents/${C}`).length;
      try {
        await act(() => vi.advanceTimersByTimeAsync(1));
        expect(requests()).toBe(1);
        await act(() => vi.advanceTimersByTimeAsync(CHAT_POLL_MS));
        expect(requests()).toBe(2);

        visibility.mockReturnValue('hidden');
        window.dispatchEvent(new Event('visibilitychange'));
        await act(() => vi.advanceTimersByTimeAsync(3 * CHAT_POLL_MS));
        expect(requests()).toBe(2);

        visibility.mockReturnValue('visible');
        window.dispatchEvent(new Event('visibilitychange'));
        await act(() => vi.advanceTimersByTimeAsync(CHAT_POLL_MS));
        expect(requests()).toBe(3);
      } finally {
        view.unmount();
        client.clear();
        client.setDefaultOptions(defaults);
        visibility.mockRestore();
        vi.useRealTimers();
      }
    },
  );

  it('fetches the messages after the last one when the topic announces more', async () => {
    const { result } = renderHook(() => useChat('c1'), { wrapper });
    await waitFor(() => expect(result.current.messages.items).toHaveLength(2));
    messages = [...messages, message(3, 'assistant', 'And one more.')];
    act(() =>
      realtime.publish(CONVERSATIONS_TOPIC, {
        kind: 'conversation.messages',
        conversationId: 'c1',
        lastSeq: 3,
      }),
    );
    await waitFor(() => expect(result.current.messages.items).toHaveLength(3));
    expect(
      callsTo('GET', `agents/${C}/messages`)
        .filter((call) => !call.query.ids)
        .map((call) => call.query.after),
    ).toEqual([undefined, 2]);
    // Another conversation's announcement, or one already loaded, fetches nothing.
    act(() => {
      realtime.publish(CONVERSATIONS_TOPIC, {
        kind: 'conversation.messages',
        conversationId: 'c2',
        lastSeq: 9,
      });
      realtime.publish(CONVERSATIONS_TOPIC, {
        kind: 'conversation.messages',
        conversationId: 'c1',
        lastSeq: 3,
      });
    });
    expect(
      callsTo('GET', `agents/${C}/messages`).filter((call) => !call.query.ids),
    ).toHaveLength(2);
  });

  it('replaces a reply still being written in place until it is final', async () => {
    messages = [
      ...messages,
      message(3, 'assistant', 'Two issues are', {
        metadata: { agentId: 'pm', revision: 1 },
      }),
    ];
    const { result } = renderHook(() => useChat('c1'), { wrapper });
    await waitFor(() => expect(result.current.messages.items).toHaveLength(3));
    messages = [
      ...messages.slice(0, 2),
      message(3, 'assistant', 'Two issues are open.', {
        metadata: { agentId: 'pm', revision: 2 },
      }),
    ];
    act(() =>
      realtime.publish(CONVERSATIONS_TOPIC, {
        kind: 'conversation.messageUpdated',
        conversationId: 'c1',
        messageId: 'm3',
        revision: 2,
      }),
    );
    await waitFor(() =>
      expect(appUIMessageText(result.current.messages.items.at(-1)!)).toBe(
        'Two issues are open.',
      ),
    );
    expect(result.current.messages.items).toHaveLength(3);
    expect(result.current.messages.items.at(-1)?.metadata?.revision).toBe(2);
    expect(callsTo('GET', `agents/${C}/messages`).at(-1)?.query.ids).toBe('m3');
  });

  it('shows a message at once and replaces it with the server’s copy', async () => {
    let release: (() => void) | undefined;
    resetApi(
      routes({
        [`POST agents/${C}/messages`]: async (request) => {
          await new Promise<void>((resolve) => {
            release = resolve;
          });
          const json = request.json as { message: AppUIMessage };
          const sent = message(3, 'user', appUIMessageText(json.message), {
            metadata: { clientId: json.message.id },
          });
          messages = [...messages, sent];
          return sdkResponse();
        },
      }),
    );
    const { result } = renderHook(() => useChat('c1'), { wrapper });
    await waitFor(() => expect(result.current.messages.items).toHaveLength(2));
    let sending: boolean | undefined;
    act(() => {
      sending = result.current.send({
        content: 'Also check PM-3',
        context: CONTEXT,
      });
    });
    expect(sending).toBe(true);
    act(() => {
      expect(
        result.current.send({ content: 'Local refusal', context: CONTEXT }),
      ).toBe(false);
    });
    expect(result.current.messages.pending).toMatchObject([
      { content: 'Also check PM-3', status: 'sending' },
    ]);
    await waitFor(() => expect(release).toBeDefined());
    await act(async () => {
      release?.();
      await sending;
    });
    await waitFor(() =>
      expect(result.current.messages.pending).toHaveLength(0),
    );
    expect(appUIMessageText(result.current.messages.items.at(-1)!)).toBe(
      'Also check PM-3',
    );
    const sent = callsTo('POST', `agents/${C}/messages`)[0]?.json as {
      message?: { id: string };
      context?: { route: string };
    };
    expect(sent.message?.id).toMatch(/^[0-9a-f-]{36}$/u);
    expect(sent.context?.route).toBe('/issues');
  });

  it('keeps an unknown result and refuses another send until it is reconciled', async () => {
    resetApi(
      routes({
        [`POST agents/${C}/messages`]: () => {
          throw new Error('offline');
        },
      }),
    );
    const { result } = renderHook(() => useChat('c1'), { wrapper });
    await waitFor(() => expect(result.current.messages.items).toHaveLength(2));
    await act(async () => {
      await result.current.send({ content: 'Hello?', context: CONTEXT });
    });
    await waitFor(() =>
      expect(result.current.messages.pending[0]?.status).toBe('unknown'),
    );
    const failed = result.current.messages.pending[0];
    expect(failed?.status).toBe('unknown');
    await act(async () => {
      await result.current.send({
        content: failed?.content ?? '',
        context: failed?.context,
        clientId: failed?.clientId ?? '',
      });
    });
    expect(callsTo('POST', `agents/${C}/messages`)).toHaveLength(1);
  });

  it('creates a new conversation with its agent on the first message', async () => {
    resetApi(
      routes({
        'POST agents/conversations': () => conversation,
        [`POST agents/${C}/messages`]: (request) => {
          const json = request.json as { message: AppUIMessage };
          const sent = message(3, 'user', appUIMessageText(json.message), {
            metadata: { clientId: json.message.id },
          });
          messages = [sent];
          return sdkResponse();
        },
      }),
    );
    const created = vi.fn();
    const { result } = renderHook(() => useChat(null, created), { wrapper });
    await act(async () => {
      await result.current.send({ content: 'Start here', context: CONTEXT });
    });
    expect(callsTo('POST', 'agents/conversations')[0]?.json).toEqual({
      agentId: 'pm',
      source: 'panel',
    });
    expect(created).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1' }));
    expect(callsTo('POST', `agents/${C}/messages`)).toHaveLength(1);
  });

  it('stops a run, switches to the system default and back, and renames', async () => {
    resetApi(
      routes({
        [`POST agents/${C}/stop`]: () => conversation,
        [`POST agents/${C}/fallback`]: () => conversation,
        [`POST agents/${C}/restore`]: () => conversation,
        [`PATCH agents/${C}`]: (request) => ({
          ...conversation,
          ...(request.json as object),
        }),
      }),
    );
    const { result } = renderHook(() => useConversationActions(), { wrapper });
    await act(async () => {
      await result.current.stop.mutateAsync('c1');
      await result.current.rename.mutateAsync({
        id: 'c1',
        title: 'Release plan',
      });
    });
    for (const route of ['stop'])
      expect(callsTo('POST', `agents/${C}/${route}`)).toHaveLength(1);
    expect(callsTo('PATCH', `agents/${C}`).map((call) => call.json)).toEqual([
      { title: 'Release plan' },
    ]);
  });
});

/** What the provider holds, as text a test reads. */
function Probe(): ReactElement {
  const panel = useChatPanel();
  const sources = useChatSources();
  return (
    <>
      <p data-testid='panel'>
        {`${panel.open ? 'open' : 'closed'} ${panel.view} ${panel.conversationId ?? 'new'}`}
      </p>
      <p data-testid='draft'>{panel.draft?.text ?? ''}</p>
      <p data-testid='intro'>{panel.emptyIntroHidden ? 'hidden' : 'shown'}</p>
      <p data-testid='sources'>
        {sources.items.map((item) => item.label).join(',')}
      </p>
      <button
        type='button'
        onClick={() => panel.openChat({ draft: 'Summarize this.' })}
      >
        ask
      </button>
      <button
        type='button'
        onClick={() =>
          panel.openChat({ conversationId: null, hideEmptyIntro: true })
        }
      >
        ask with context only
      </button>
      <button type='button' onClick={() => panel.selectConversation(null)}>
        new conversation
      </button>
      <div {...{ [CHAT_PANEL_ATTRIBUTE]: '' }}>
        <input aria-label='In the panel' />
      </div>
    </>
  );
}

describe('ChatProvider', () => {
  it('opens from a ?chat= link and removes the parameter', async () => {
    renderChat('/issues?chat=history&q=1', <Probe />);
    await waitFor(() =>
      expect(screen.getByTestId('panel')).toHaveTextContent('open history'),
    );
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe('/issues?q=1'),
    );
  });

  it('opens and closes with ⌘J', async () => {
    renderChat('/issues', <Probe />);
    expect(screen.getByTestId('panel')).toHaveTextContent('closed');
    fireEvent.keyDown(window, { key: 'j', metaKey: true });
    await waitFor(() =>
      expect(screen.getByTestId('panel')).toHaveTextContent('open'),
    );
    // From inside the panel, the shortcut closes it.
    screen.getByLabelText('In the panel').focus();
    fireEvent.keyDown(window, { key: 'j', metaKey: true });
    await waitFor(() =>
      expect(screen.getByTestId('panel')).toHaveTextContent('closed'),
    );
  });

  it('keeps the panel closed while a full-page conversation shows, where ⌘J goes to its message box', async () => {
    const focus = vi.fn();
    function ChatPage({ readOnly }: { readonly readOnly: boolean }): null {
      const tracking = useChatPageTracking();
      useEffect(() => tracking?.enter(), [tracking]);
      useEffect(() => {
        tracking?.composer({ focus, readOnly });
      }, [tracking, readOnly]);
      return null;
    }
    function Toggle(): ReactElement {
      const [page, setPage] = useState(false);
      const [readOnly, setReadOnly] = useState(false);
      return (
        <>
          {page ? <ChatPage readOnly={readOnly} /> : null}
          <button type='button' onClick={() => setPage(!page)}>
            toggle page
          </button>
          <button type='button' onClick={() => setReadOnly(!readOnly)}>
            toggle read-only
          </button>
        </>
      );
    }
    renderChat(
      '/issues',
      <>
        <Toggle />
        <Probe />
      </>,
    );
    fireEvent.click(screen.getByText('ask'));
    await waitFor(() =>
      expect(screen.getByTestId('panel')).toHaveTextContent('open chat'),
    );
    // Arriving on the page closes the panel: one conversation, one composer.
    fireEvent.click(screen.getByText('toggle page'));
    await waitFor(() =>
      expect(screen.getByTestId('panel')).toHaveTextContent('closed'),
    );
    fireEvent.keyDown(window, { key: 'j', metaKey: true });
    expect(focus).toHaveBeenCalledTimes(1);
    // A page without a message box, such as a shared snapshot: the shortcut does nothing, as the button is disabled.
    fireEvent.click(screen.getByText('toggle read-only'));
    fireEvent.keyDown(window, { key: 'j', metaKey: true });
    expect(focus).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('panel')).toHaveTextContent('closed');
    fireEvent.click(screen.getByText('toggle read-only'));
    // Opening it meanwhile, as "Open in side panel" does, shows it once the page has left.
    fireEvent.click(screen.getByText('ask'));
    expect(screen.getByTestId('panel')).toHaveTextContent('closed');
    fireEvent.click(screen.getByText('toggle page'));
    await waitFor(() =>
      expect(screen.getByTestId('panel')).toHaveTextContent('open chat'),
    );
  });

  describe('scoped conversations', () => {
    let created: string[];
    let sent: Record<string, AppUIMessage[]>;
    let createGate: { promise: Promise<void>; resolve: () => void } | null;
    let createFails: boolean;
    let sendGate: { promise: Promise<void>; resolve: () => void } | null;
    const gate = () => {
      let resolve!: () => void;
      const promise = new Promise<void>((done) => {
        resolve = done;
      });
      return { promise, resolve };
    };

    beforeEach(() => {
      created = [];
      sent = {};
      createGate = null;
      createFails = false;
      sendGate = null;
      const extra: Routes = {
        'POST agents/conversations': async () => {
          await createGate?.promise;
          if (createFails) throw new Error('offline');
          const id = `s${created.length + 1}`;
          created.push(id);
          sent[id] = [];
          return detail({ id, title: null, mode: 'online' });
        },
      };
      for (const id of ['s1', 's2', 's3', 's4']) {
        extra[`agents/conversations/${id}/messages`] = () => ({
          data: sent[id] ?? [],
          meta: { lastSeq: sent[id]?.length ?? 0 },
        });
        extra[`agents/conversations/${id}`] = () =>
          detail({ id, title: null, mode: 'online' });
        extra[`POST agents/conversations/${id}/messages`] = async (request) => {
          await sendGate?.promise;
          const json = request.json as { message: AppUIMessage };
          sent[id] = [
            ...(sent[id] ?? []),
            message((sent[id]?.length ?? 0) + 1, 'user', 'sent', {
              metadata: { clientId: json.message.id },
            }),
          ];
          return sdkResponse();
        };
      }
      resetApi(routes(extra));
    });

    /** The page: two approvals it can hand over, as a designer does. */
    function ApprovalPage(): null {
      for (const id of ['approval-a', 'approval-b'])
        // eslint-disable-next-line react-hooks/rules-of-hooks -- a fixed list
        useChatUIContextSource({
          kind: 'approvalFlows',
          id,
          label: id,
          getSnapshot: () => ({ kind: 'approvalFlows', id, form: id }),
        });
      return null;
    }

    /** Opens like a business entry, and sends what the composer would: its pinned items and selected UI sources. */
    function Entry(): ReactElement {
      const panel = useChatPanel();
      const sources = useChatSources();
      const messages = useConversationMessages(panel.conversationId);
      const send = useSendMessage({
        conversationId: panel.conversationId,
        agentId: 'online',
        source: 'panel',
        dispatch: messages.dispatch,
        onCreated: () => undefined,
      });
      const [error, setError] = useState('');
      const ask = (
        scope: string,
        subject: string | undefined,
        draft: string | undefined,
      ) => {
        panel
          .openScopedChat({
            scope,
            ...(subject
              ? { subject, uiSources: [{ kind: 'approvalFlows', id: subject }] }
              : {}),
            ...(subject
              ? { pin: { kind: 'approvalPin', id: subject, label: subject } }
              : {}),
            ...(draft !== undefined ? { draft } : {}),
          })
          .catch((reason: Error) => setError(reason.message));
      };
      return (
        <>
          <p data-testid='scoped'>
            {`${panel.conversationId ?? 'new'} ${panel.scoped?.scope ?? '-'} ${panel.scoped?.subject ?? '-'}`}
          </p>
          <p data-testid='scoped-draft'>{panel.draft?.text ?? ''}</p>
          <p data-testid='scoped-error'>{error}</p>
          <button
            type='button'
            onClick={() => ask('approvals', 'approval-a', 'About A')}
          >
            approval A
          </button>
          <button
            type='button'
            onClick={() => ask('approvals', 'approval-b', 'About B')}
          >
            approval B
          </button>
          <button
            type='button'
            onClick={() => ask('approvals', undefined, undefined)}
          >
            new approval
          </button>
          <button
            type='button'
            onClick={() => ask('orders', undefined, 'About orders')}
          >
            orders
          </button>
          <button
            type='button'
            onClick={() => {
              const input = {
                route: '/approvals',
                pinned: panel.pinned,
                sources: sources.items,
                uiSources: sources.uiSources.filter((source) =>
                  sources.selectedUIKeys.has(uiItemKey(source)),
                ),
                filter: sources.filter,
                selection: sources.selection,
                removed: sources.removed,
              };
              void sources.snapshotUI().then((ui) =>
                send({
                  content: panel.draft?.text ?? '',
                  context: buildPageContext(ui ? { ...input, ui } : input),
                }),
              );
            }}
          >
            send
          </button>
          <button type='button' onClick={() => panel.selectConversation(null)}>
            leave
          </button>
        </>
      );
    }

    const scoped = () => screen.getByTestId('scoped');
    const click = (name: string) => fireEvent.click(screen.getByText(name));
    const sentBodies = (id: string) =>
      callsTo('POST', `agents/conversations/${id}/messages`).map((call) =>
        JSON.stringify(call.json),
      );

    function renderEntry(): void {
      renderChat(
        '/approvals',
        <>
          <ApprovalPage />
          <Entry />
        </>,
      );
    }

    it('creates one conversation for quick clicks, and the last open’s draft wins', async () => {
      createGate = gate();
      renderEntry();
      click('approval A');
      click('approval B');
      await waitFor(() =>
        expect(callsTo('POST', 'agents/conversations')).toHaveLength(1),
      );
      createGate.resolve();
      await waitFor(() =>
        expect(scoped()).toHaveTextContent('s1 approvals approval-b'),
      );
      expect(screen.getByTestId('scoped-draft')).toHaveTextContent('About B');
      expect(created).toEqual(['s1']);
      expect(callsTo('POST', 'agents/conversations')[0]?.json).toEqual({
        agentId: 'online',
        config: { scope: ['approvals'] },
      });
    });

    it('sends only the last open’s context, and an entry without a subject clears the earlier one', async () => {
      renderEntry();
      click('approval A');
      await waitFor(() =>
        expect(scoped()).toHaveTextContent('s1 approvals approval-a'),
      );
      click('approval B');
      await waitFor(() =>
        expect(scoped()).toHaveTextContent('s1 approvals approval-b'),
      );
      click('new approval');
      await waitFor(() => expect(scoped()).toHaveTextContent('s1 approvals -'));
      expect(screen.getByTestId('scoped-draft')).toHaveTextContent('');
      click('approval B');
      await waitFor(() =>
        expect(scoped()).toHaveTextContent('s1 approvals approval-b'),
      );
      click('send');
      await waitFor(() => expect(sentBodies('s1')).toHaveLength(1));
      const body = sentBodies('s1')[0]!;
      expect(body).toContain('approval-b');
      expect(body).not.toContain('approval-a');
      expect(created).toEqual(['s1']);

      // With a message, the same approval keeps it; another approval and another scope start their own.
      click('approval B');
      await waitFor(() =>
        expect(screen.getByTestId('scoped-draft')).toHaveTextContent('About B'),
      );
      expect(scoped()).toHaveTextContent('s1 approvals approval-b');
      click('approval A');
      await waitFor(() =>
        expect(scoped()).toHaveTextContent('s2 approvals approval-a'),
      );
      click('orders');
      await waitFor(() => expect(scoped()).toHaveTextContent('s3 orders -'));
      click('leave');
      await waitFor(() => expect(scoped()).toHaveTextContent('new orders'));
      click('orders');
      await waitFor(() => expect(scoped()).toHaveTextContent('s4 orders -'));
    });

    it('does not hand a conversation whose first message is still being sent to another approval', async () => {
      sendGate = gate();
      renderEntry();
      click('approval A');
      await waitFor(() =>
        expect(scoped()).toHaveTextContent('s1 approvals approval-a'),
      );
      click('send');
      await waitFor(() => expect(sentBodies('s1')).toHaveLength(1));
      click('approval B');
      await waitFor(() =>
        expect(scoped()).toHaveTextContent('s2 approvals approval-b'),
      );
      sendGate.resolve();
    });

    it('leaves the panel as it was and rejects when creating fails', async () => {
      renderEntry();
      click('approval A');
      await waitFor(() =>
        expect(scoped()).toHaveTextContent('s1 approvals approval-a'),
      );
      click('send');
      await waitFor(() => expect(sent.s1).toHaveLength(1));
      createFails = true;
      click('orders');
      await waitFor(() =>
        expect(screen.getByTestId('scoped-error')).toHaveTextContent('offline'),
      );
      expect(scoped()).toHaveTextContent('s1 approvals approval-a');
      expect(screen.getByTestId('scoped-draft')).toHaveTextContent('About A');
    });
  });

  it('keeps a draft for the composer and what the page shows', async () => {
    function Page(): null {
      useChatContextSource({ kind: 'issue', id: 'i1', label: 'PM-1 Fix' });
      return null;
    }
    renderChat(
      '/issues/PM-1',
      <>
        <Page />
        <Probe />
      </>,
    );
    await waitFor(() =>
      expect(screen.getByTestId('sources')).toHaveTextContent('PM-1 Fix'),
    );
    fireEvent.click(screen.getByText('ask'));
    await waitFor(() =>
      expect(screen.getByTestId('draft')).toHaveTextContent('Summarize this.'),
    );
    expect(screen.getByTestId('panel')).toHaveTextContent('open chat');
  });

  it('hides the introduction of the conversation a page opens with only its context, until the next new conversation', async () => {
    renderChat('/issues', <Probe />);
    expect(screen.getByTestId('intro')).toHaveTextContent('shown');
    fireEvent.click(screen.getByText('ask with context only'));
    await waitFor(() =>
      expect(screen.getByTestId('intro')).toHaveTextContent('hidden'),
    );
    expect(screen.getByTestId('panel')).toHaveTextContent('open chat new');
    fireEvent.click(screen.getByText('new conversation'));
    await waitFor(() =>
      expect(screen.getByTestId('intro')).toHaveTextContent('shown'),
    );
  });
});

describe('profile and presets', () => {
  it('saves the default chat agent', async () => {
    let preferences = { defaultAgentId: null as string | null };
    resetApi(
      routes({
        'agents/chatPreferences': () => preferences,
        'PATCH agents/chatPreferences': (request) => {
          preferences = { ...preferences, ...(request.json as object) };
          return preferences;
        },
      }),
    );
    const { DefaultAgentPreference } =
      await import('../../client/profile/default-agent.js');
    renderChat('/profile', <DefaultAgentPreference />);
    expect(await screen.findByTestId('profile-agent')).toBeInTheDocument();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    // The chat's agent picker: no default of one's own reads as the system default.
    const picker = await screen.findByTestId('profile-default-agent');
    expect(picker).toHaveTextContent('chatProfile.systemDefaultNamed');
    expect(picker).toHaveAttribute('id', 'ag-profile-default-agent');
    // A form field: like a select, no type badge on the trigger.
    expect(picker).toHaveAttribute('data-appearance', 'field');
    expect(picker).not.toHaveTextContent('chat.agents.online');
    expect(picker).not.toHaveTextContent('chat.agents.runner');
    await userEvent.click(picker);
    await userEvent.click(
      await screen.findByRole('menuitem', { name: /^Coder/ }),
    );
    await waitFor(() => expect(preferences.defaultAgentId).toBe('coder'));
    // Back to the system default: the first choice of the menu.
    await userEvent.click(picker);
    const [system] = await screen.findAllByRole('menuitem');
    expect(system).toHaveTextContent('chatProfile.systemDefaultNamed');
    await userEvent.click(system!);
    await waitFor(() => expect(preferences.defaultAgentId).toBeNull());
  });

  it('shows a default saved as `online` as the Chat Agent it reads as, among the real agents only', async () => {
    let preferences = { defaultAgentId: 'online' as string | null };
    resetApi(
      routes({
        // The server marks the first Chat Agent as the default saved as `online`, and as the team default.
        'agents/chatAgents': () => [
          chatAgent('coder', { name: 'Coder', mode: 'runner' }),
          chatAgent('chat-fast', {
            name: 'Acme · Fast',
            mode: 'online',
            chatModel: { modelService: 'acme', model: 'fast' },
            isSystemDefault: true,
            isMyDefault: true,
          }),
        ],
        'agents/chatPreferences': () => preferences,
        'PATCH agents/chatPreferences': (request) => {
          preferences = { ...preferences, ...(request.json as object) };
          return preferences;
        },
      }),
    );
    const { DefaultAgentPreference } =
      await import('../../client/profile/default-agent.js');
    renderChat('/profile', <DefaultAgentPreference />);
    const picker = await screen.findByTestId('profile-default-agent');
    await waitFor(() => expect(picker).toHaveTextContent('Acme · Fast'));
    expect(picker).not.toHaveTextContent('chatProfile.systemDefaultNamed');
    await userEvent.click(picker);
    const items = await screen.findAllByRole('menuitem');
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringContaining('chatProfile.systemDefaultNamed'),
      expect.stringContaining('Coder'),
      expect.stringContaining('Acme · Fast'),
    ]);
    await userEvent.click(
      await screen.findByRole('menuitem', { name: /^Acme · Fast/ }),
    );
    await waitFor(() => expect(preferences.defaultAgentId).toBe('chat-fast'));
  });

  it('saves the person’s own reasoning effort and shows it again after a reload', async () => {
    let preferences = {
      defaultAgentId: null as string | null,
      runnerPreference: 'auto',
      effort: null as string | null,
    };
    resetApi(
      routes({
        'agents/chatPreferences': () => preferences,
        'PATCH agents/chatPreferences': (request) => {
          preferences = { ...preferences, ...(request.json as object) };
          return preferences;
        },
      }),
    );
    const { EffortPreference } =
      await import('../../client/profile/effort-preference.js');
    renderChat('/profile', <EffortPreference />);
    const select = await screen.findByTestId('profile-effort-select');
    expect(select).toHaveTextContent('me.effort.default');
    await userEvent.click(select);
    await userEvent.click(
      await screen.findByRole('option', { name: 'agents.effort.high' }),
    );
    await waitFor(() => expect(preferences.effort).toBe('high'));
    // A new page with a fresh cache, as after a reload.
    cleanup();
    renderChat('/profile', <EffortPreference />);
    expect(
      await screen.findByTestId('profile-effort-select'),
    ).toHaveTextContent('agents.effort.high');
  });

  it('saves which runtimes the person’s runs go to first', async () => {
    let preferences = {
      defaultAgentId: null as string | null,
      runnerPreference: 'auto',
      effort: null as string | null,
    };
    resetApi(
      routes({
        'agents/chatPreferences': () => preferences,
        'PATCH agents/chatPreferences': (request) => {
          preferences = { ...preferences, ...(request.json as object) };
          return preferences;
        },
      }),
    );
    const { RunnerPreference } =
      await import('../../client/profile/runner-preference.js');
    renderChat('/profile', <RunnerPreference />);
    const select = await screen.findByTestId('profile-runner-select');
    expect(select).toHaveTextContent('me.runner.auto');
    await userEvent.click(select);
    await userEvent.click(
      await screen.findByRole('option', { name: 'me.runner.personal' }),
    );
    await waitFor(() => expect(preferences.runnerPreference).toBe('personal'));
    expect(callsTo('PATCH', 'agents/chatPreferences').at(-1)?.json).toEqual({
      runnerPreference: 'personal',
    });
  });

  it('explains that no agent is available instead of offering the system default', async () => {
    resetApi(
      routes({
        'agents/chatAgents': () => [],
        'agents/chatPreferences': () => ({
          defaultAgentId: null,
          runnerPreference: 'auto',
          effort: null,
        }),
      }),
    );
    const { DefaultAgentPreference } =
      await import('../../client/profile/default-agent.js');
    renderChat('/profile', <DefaultAgentPreference />);
    expect(await screen.findByTestId('profile-agent-empty')).toHaveTextContent(
      'me.defaultAgent.none',
    );
    expect(
      screen.queryByTestId('profile-default-agent'),
    ).not.toBeInTheDocument();
  });
});

describe('Personal settings › Agent', () => {
  function usageRow(key: string, extra: Partial<UsageRow> = {}): UsageRow {
    return {
      key,
      name: key,
      runs: 2,
      durationMs: 1000,
      inputTokens: 500,
      outputTokens: 100,
      cacheReadTokens: 300,
      cacheWriteTokens: 50,
      reasoningTokens: 0,
      cost: { USD: 1 },
      pricedRuns: 2,
      ...extra,
    };
  }

  function usage(totals: UsageRow, rows: UsageRow[]): UsageReport {
    return {
      from: '2026-09-02',
      to: '2026-10-01',
      groupBy: 'agent',
      rows,
      totals,
      daily: [],
      unpricedModels: [],
    };
  }

  const preferences = () => ({
    defaultAgentId: null,
    runnerPreference: 'auto',
    effort: null,
  });

  beforeEach(() => {
    auth.userId = 'u1';
    auth.isPending = false;
  });

  it('places the registered sections by order among its own, and lists the person’s runtimes and usage', async () => {
    resetApi(
      routes({
        'agents/chatPreferences': preferences,
        'me/agents/runners': () => [
          runner('mine', { name: 'Laptop', activeRuns: 1, slots: 1 }),
          runner('shared', { name: 'Build box', trust: 'team' }),
          runner('theirs', { name: 'Not mine', ownerUserId: 'u2' }),
        ],
        // The totals count cache reads and writes too: 500 + 100 + 300 + 50.
        'me/agents/usage': () =>
          usage(usageRow('total', { runs: 3, pricedRuns: 2 }), [
            usageRow('Coder', { runs: 3, pricedRuns: 2 }),
          ]),
      }),
      ['agents.runners/read'],
    );
    const { agentsUi } = await import('../../client/ui-registry.js');
    const { AgentPreferenceSections } =
      await import('../../client/pages/me/sections.js');
    const removals = [
      agentsUi.preferenceSections.add({
        key: 'last',
        component: () => <p data-testid='last' />,
      }),
      agentsUi.preferenceSections.add({
        key: 'between',
        order: 100,
        component: () => <p data-testid='between' />,
      }),
      agentsUi.preferenceSections.add({
        key: 'after-runtimes',
        order: 200,
        component: () => <p data-testid='after-runtimes' />,
      }),
    ];
    try {
      const { container } = render(
        <QueryClientProvider client={chatClient()}>
          <MemoryRouter>
            <AgentPreferenceSections />
          </MemoryRouter>
        </QueryClientProvider>,
      );
      await screen.findAllByTestId('me-runtime');
      expect(
        [...container.firstElementChild!.children].map((section) =>
          section.getAttribute('data-testid'),
        ),
      ).toEqual([
        'me-preferences',
        'between',
        'me-runtimes',
        'after-runtimes',
        'me-usage-section',
        'last',
      ]);
      // The ones the person added, shared with the team or not, by what each is doing.
      const runtimes = screen.getAllByTestId('me-runtime');
      expect(runtimes.map((row) => row.textContent)).toEqual([
        expect.stringContaining('Laptop'),
        expect.stringContaining('Build box'),
      ]);
      expect(runtimes[0]).toHaveTextContent('me.runtimes.status.busy');
      expect(runtimes[1]).toHaveTextContent('me.runtimes.shared');
      expect(screen.getByTestId('me-runtimes-add')).toBeEnabled();
      expect(screen.getByTestId('me-runtimes')).not.toHaveTextContent(
        'me.runtimes.askAdmin',
      );
      expect(await screen.findByTestId('me-usage')).toHaveTextContent('950');
      expect(screen.getByTestId('me-usage-agent')).toHaveTextContent('Coder');
      expect(screen.getByTestId('me-usage-unpriced')).toBeInTheDocument();
    } finally {
      for (const remove of removals) remove();
    }
  });

  it('keeps its place while the session loads, keeps what loaded when a refresh fails, and allows personal setup without settings permissions', async () => {
    let runnersFail = false;
    resetApi(
      routes({
        'agents/chatPreferences': preferences,
        'me/agents/runners': () => {
          if (runnersFail) throw new Error('offline');
          return [runner('mine', { name: 'Laptop' })];
        },
        'me/agents/usage': () => usage(usageRow('total', { runs: 0 }), []),
      }),
    );
    auth.userId = null;
    auth.isPending = true;
    const client = chatClient();
    const { AgentPreferenceSections } =
      await import('../../client/pages/me/sections.js');
    // A new element each time, as a page re-renders when the session arrives.
    const page = (): ReactElement => (
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <AgentPreferenceSections />
        </MemoryRouter>
      </QueryClientProvider>
    );
    const { rerender } = render(page());
    expect(
      within(screen.getByTestId('me-runtimes')).getByRole('status'),
    ).toHaveAttribute('aria-busy', 'true');
    auth.userId = 'u1';
    auth.isPending = false;
    rerender(page());
    expect(await screen.findByTestId('me-runtime')).toHaveTextContent('Laptop');
    expect(screen.getByTestId('me-runtimes-add')).toBeEnabled();
    expect(screen.getByTestId('me-runtimes')).not.toHaveTextContent(
      'me.runtimes.askAdmin',
    );
    expect(await screen.findByText('me.usage.none')).toBeInTheDocument();
    runnersFail = true;
    await act(() =>
      client.refetchQueries({ queryKey: ['agents', 'runners', 'personal'] }),
    );
    expect(await screen.findByTestId('refresh-failed')).toBeInTheDocument();
    expect(screen.getByTestId('me-runtime')).toHaveTextContent('Laptop');
  });

  it('asks before closing personal runtime setup discards a changed concurrency', async () => {
    resetApi(
      routes({
        'agents/chatPreferences': preferences,
        'me/agents/runners': () => [runner('mine', { name: 'Laptop' })],
        'me/agents/usage': () => usage(usageRow('total', { runs: 0 }), []),
      }),
    );
    const { AgentPreferenceSections } =
      await import('../../client/pages/me/sections.js');
    render(
      <QueryClientProvider client={chatClient()}>
        <MemoryRouter>
          <AgentPreferenceSections />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    await screen.findByTestId('me-runtime');
    fireEvent.click(screen.getByTestId('me-runtimes-add'));
    const dialog = await screen.findByRole('dialog');
    const slots = within(dialog).getByLabelText('connect.slots');
    fireEvent.change(slots, { target: { value: '7' } });
    const answer = async (name: string) => {
      fireEvent.click(
        within(dialog).getByRole('button', { name: 'actions.cancel' }),
      );
      fireEvent.click(
        within(await screen.findByRole('alertdialog')).getByRole('button', {
          name,
        }),
      );
    };
    await answer('unsavedChanges.keepEditing');
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    );
    expect(slots).toHaveValue('7');
    await answer('unsavedChanges.discard');
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  });

  it('tells that the runtimes could not be read from having none, and offers Add only once they are known', async () => {
    let fail = true;
    resetApi(
      routes({
        'agents/chatPreferences': preferences,
        'me/agents/runners': () => {
          if (fail) throw new Error('offline');
          return [];
        },
        'me/agents/usage': () => usage(usageRow('total', { runs: 0 }), []),
      }),
    );
    const { AgentPreferenceSections } =
      await import('../../client/pages/me/sections.js');
    render(
      <QueryClientProvider client={chatClient()}>
        <MemoryRouter>
          <AgentPreferenceSections />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    const card = await screen.findByTestId('me-runtimes');
    expect(await within(card).findByRole('alert')).toHaveTextContent(
      'me.runtimes.loadFailed',
    );
    expect(within(card).queryByText('me.runtimes.none')).toBeNull();
    expect(within(card).queryByTestId('me-runtimes-add')).toBeNull();
    fail = false;
    fireEvent.click(within(card).getByRole('button', { name: 'list.retry' }));
    expect(await within(card).findByText('me.runtimes.none')).toBeVisible();
    expect(within(card).getByTestId('me-runtimes-add')).toBeEnabled();
  });
});
