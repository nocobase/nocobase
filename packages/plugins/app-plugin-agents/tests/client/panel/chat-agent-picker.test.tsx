import { appResources } from './fixtures/i18n.js';
import {
  agentsQueryClient,
  ChatProvider,
  useChatPanel,
} from '../../../client/chat.js';
import type {
  ConversationDetail,
  OnlineChatConfigSnapshot,
} from '../../../shared/conversations.js';
import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLayoutEffect } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ConversationView } from '../../../client/panel/conversation-view.js';
import { rememberThinking } from '../../../client/chat/thinking.js';
import enUS from '../../../client/locales/en-US.js';

const host = vi.hoisted(() => ({
  request: vi.fn(),
  resendPending: false,
  stream: vi.fn(),
  show: vi.fn(),
  realtime: { watch: () => ({ close: () => {} }) },
}));
vi.mock('@nocobase/app-client', async (original) => ({
  ...(await original<typeof import('@nocobase/app-client')>()),
  useRealtimeReadiness: () => true,
  useApiClient: () => host,
  useService: () => host.realtime,
  useToaster: () => ({ show: host.show }),
}));
vi.mock('../../../client/chat.js', async (original) => {
  const actual = await original<typeof import('../../../client/chat.js')>();
  return {
    ...actual,
    useResendMessage: (
      ...args: Parameters<typeof actual.useResendMessage>
    ) => ({
      ...actual.useResendMessage(...args),
      isPending: host.resendPending,
    }),
  };
});
const runtime = await createTestI18nRuntime({
  application: { namespace: '@nocobase/test-app', resources: appResources },
  namespaces: { '@nocobase/app-plugin-agents': enUS },
});
const first = { modelService: 'local', model: 'first' };
let config: OnlineChatConfigSnapshot;
let detail: ConversationDetail;
let patch: (body: {
  config: { thinking?: string };
  selectedModel?: typeof first;
}) => Promise<OnlineChatConfigSnapshot>;
function Open() {
  const { openChat } = useChatPanel();
  useLayoutEffect(() => openChat({ conversationId: 'c' }), [openChat]);
  return null;
}
function scene() {
  return (
    <TestI18nProvider runtime={runtime}>
      <MemoryRouter>
        <ChatProvider>
          <Open />
          <ConversationView conversationId='c' />
        </ChatProvider>
      </MemoryRouter>
    </TestI18nProvider>
  );
}
function mount() {
  return render(scene());
}
beforeEach(() => {
  agentsQueryClient().clear();
  window.localStorage.clear();
  host.request.mockReset();
  host.resendPending = false;
  host.stream.mockReset();
  config = {
    selectedModel: first,
    scope: ['business'],
    model: ['local/first', 'local/second', 'local/third', 'local/fourth'],
    tool: ['read'],
    toolVersions: { read: '1' },
    systemPrompt: 'Keep me',
  };
  detail = {
    id: 'c',
    title: 'Existing chat',
    titleSource: 'user',
    category: 'chat',
    showInChatList: true,
    source: 'panel',
    mode: 'online',
    agent: {
      id: 'chat-first',
      name: 'Local · first',
      nameText: null,
      avatar: null,
      archived: false,
    },
    fallbackFrom: null,
    read: true,
    lastMessageAt: '2026-01-01',
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
    archivedAt: null,
    run: null,
    execution: { status: 'idle' },
    availability: { online: true, reason: null, onlineRunners: 0 },
    canFallback: false,
    canRestore: false,
  };
  patch = async (body) =>
    (config = {
      ...config,
      ...(body.selectedModel ? { selectedModel: body.selectedModel } : {}),
      ...(body.config.thinking ? { thinking: body.config.thinking } : {}),
    });
  host.request.mockImplementation(async ({ path, method = 'GET', json }) => {
    if (path === 'agents/conversations/c/config')
      return { data: method === 'PATCH' ? await patch(json) : config };
    if (path === 'agents/conversations/c') return { data: detail };
    if (path === 'agents/conversations/c/messages')
      return { data: [], meta: { lastSeq: 0 } };
    if (path === 'agents/models')
      return {
        data: [
          {
            name: 'local',
            title: 'Local',
            models: [
              {
                value: 'first',
                label: 'First model',
                kind: 'chat',
                capabilities: { webSearch: true },
              },
              {
                value: 'second',
                label: 'Second model',
                kind: 'chat',
                capabilities: { webSearch: false },
              },
              {
                value: 'third',
                label: 'Third model',
                kind: 'chat',
                capabilities: { webSearch: false },
              },
              {
                value: 'fourth',
                label: 'Fourth model',
                kind: 'chat',
                capabilities: { webSearch: false },
              },
            ],
          },
        ],
      };
    if (path === 'agents/chatAgents') return { data: [] };
    throw new Error('Unexpected request: ' + method + ' ' + path);
  });
});
afterEach(() => agentsQueryClient().clear());
async function openPicker(user = userEvent.setup()) {
  const picker = await screen.findByTestId('chat-model-picker');
  await waitFor(() => expect(picker).toBeEnabled());
  await user.click(picker);
  await screen.findByRole('menu');
  return picker;
}
const configPatches = () =>
  host.request.mock.calls
    .map(([input]) => input)
    .filter(
      (input) =>
        input.path === 'agents/conversations/c/config' &&
        input.method === 'PATCH',
    )
    .map((input) => input.json);

it('lists the Chat Agents by name with no thinking level to choose: the agent sets it', async () => {
  mount();
  const user = userEvent.setup();
  await openPicker(user);
  expect(screen.queryByTestId('chat-thinking-control')).toBeNull();
  expect(screen.queryAllByRole('menuitemradio')).toEqual([]);
  expect(screen.getByRole('menu')).toHaveTextContent('First model');
  expect(screen.getByRole('menu')).toHaveTextContent('Second model');
  expect(
    host.request.mock.calls.some(
      ([input]) =>
        input.path === 'agents/models' && input.query?.chatAgents === 'true',
    ),
  ).toBe(true);
  await user.keyboard('{Escape}');
  expect(configPatches()).toEqual([]);
});

it('keeps a chat whose Chat Agent is gone readable, says so and takes no new message', async () => {
  // A chat-panel chat with no models of an application's scope: its Chat Agent decides whether it may continue.
  config = {
    ...config,
    model: [],
    selectedModel: { modelService: 'local', model: 'gone' },
  };
  mount();
  expect(await screen.findByTestId('chat-agent-gone')).toHaveTextContent(
    'This conversation’s agent is no longer available: you can read the conversation, but not continue it. Start a new one with another agent.',
  );
  await userEvent
    .setup()
    .type(await screen.findByRole('textbox'), 'Still there?');
  expect(screen.getByTestId('chat-send')).toBeDisabled();
  // Choosing another agent does not reopen it.
  expect(screen.getByTestId('chat-model-picker')).toBeDisabled();
});

it('switches to another Chat Agent without a remembered thinking level: the agent brings its own', async () => {
  const second = { modelService: 'local', model: 'second' };
  rememberThinking('/', second, 'high');
  config = { ...config, model: [] };
  mount();
  const user = userEvent.setup();
  await openPicker(user);
  await user.click(screen.getByRole('menuitem', { name: /Second model/ }));
  await waitFor(() =>
    expect(configPatches()).toEqual([{ config: {}, selectedModel: second }]),
  );
});

it('takes new messages while the chat’s Chat Agent can answer', async () => {
  config = { ...config, model: [] };
  mount();
  await userEvent
    .setup()
    .type(await screen.findByRole('textbox'), 'Still there?');
  await waitFor(() => expect(screen.getByTestId('chat-send')).toBeEnabled());
  expect(screen.queryByTestId('chat-agent-gone')).toBeNull();
});
