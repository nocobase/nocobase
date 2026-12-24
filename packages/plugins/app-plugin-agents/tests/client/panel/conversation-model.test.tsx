import { appResources } from './fixtures/i18n.js';
import {
  agentsQueryClient,
  ChatProvider,
  chatKeys,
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
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLayoutEffect } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ConversationView } from '../../../client/panel/conversation-view.js';
import enUS from '../../../client/locales/en-US.js';
import { unsentMessages } from '../../../client/chat/unsent-messages.js';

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
const second = { modelService: 'local', model: 'second' };
let config: OnlineChatConfigSnapshot;
let detail: ConversationDetail;
let patch: (body: {
  selectedModel: typeof first;
}) => Promise<OnlineChatConfigSnapshot>;
function Open() {
  const { openChat } = useChatPanel();
  useLayoutEffect(() => openChat({ conversationId: 'c' }), [openChat]);
  return null;
}
function scene(person?: string) {
  return (
    <TestI18nProvider runtime={runtime}>
      <MemoryRouter>
        <ChatProvider memoryScope={person}>
          <Open />
          <ConversationView conversationId='c' />
        </ChatProvider>
      </MemoryRouter>
    </TestI18nProvider>
  );
}
function mount(person?: string) {
  return render(scene(person));
}
beforeEach(() => {
  agentsQueryClient().clear();
  host.request.mockReset();
  host.resendPending = false;
  host.stream.mockReset();
  config = {
    selectedModel: first,
    scope: ['business'],
    model: ['local/first', 'local/second'],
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
    (config = { ...config, selectedModel: body.selectedModel });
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
              { value: 'second', label: 'Second model', kind: 'chat' },
              { value: 'forbidden', label: 'Outside scope', kind: 'chat' },
            ],
          },
        ],
      };
    if (path === 'agents/chatAgents') return { data: [] };
    throw new Error('Unexpected request: ' + method + ' ' + path);
  });
});
afterEach(() => agentsQueryClient().clear());
async function ready() {
  const picker = await screen.findByTestId('chat-model-picker');
  await waitFor(() => expect(picker).toBeEnabled());
  expect(picker).toHaveTextContent('First model');
  return picker;
}
it('persists the search toggle through the shared config patch and disables it for unsupported models', async () => {
  mount();
  await ready();
  const button = screen.getByTestId('chat-web-search-toggle');
  expect(button).toHaveAttribute('aria-pressed', 'false');
  expect(button).toBeEnabled();
  patch = async () => (config = { ...config, webSearch: true });
  fireEvent.click(button);
  await waitFor(() => expect(button).toHaveAttribute('aria-pressed', 'true'));
  expect(host.request).toHaveBeenCalledWith(
    expect.objectContaining({
      path: 'agents/conversations/c/config',
      method: 'PATCH',
      json: { config: { webSearch: true } },
    }),
  );
  expect(config.scope).toEqual(['business']);
  config = { ...config, selectedModel: second, webSearch: false };
  await act(async () => {
    await agentsQueryClient().invalidateQueries({
      queryKey: chatKeys.configuration('c'),
      exact: true,
    });
  });
  await waitFor(() => expect(button).toBeDisabled());
  expect(button).toHaveAttribute('aria-pressed', 'false');
});
it('shows only allowed models in an existing native conversation and saves the choice without creating a conversation', async () => {
  mount();
  const picker = await ready();
  const user = userEvent.setup();
  await user.click(screen.getByText('First model'));
  const menu = await screen.findByRole('menu');
  // The same plain list as a new conversation's: no search, no service headings.
  expect(within(menu).queryByRole('searchbox')).toBeNull();
  expect(menu.querySelector('[data-slot="dropdown-menu-label"]')).toBeNull();
  expect(screen.queryByText('Outside scope')).toBeNull();
  expect(screen.queryByRole('menuitem', { name: /Agent/ })).toBeNull();
  await user.click(
    screen.getByRole('menuitem', { name: 'Second model Local' }),
  );
  await waitFor(() => expect(picker).toHaveTextContent('Second model'));
  expect(host.request).toHaveBeenCalledWith(
    expect.objectContaining({
      path: 'agents/conversations/c/config',
      method: 'PATCH',
      json: { config: {}, selectedModel: second },
    }),
  );
  expect(
    host.request.mock.calls.some(([input]) => input.method === 'POST'),
  ).toBe(false);
  expect(screen.queryByTestId('chat-agent-picker')).toBeNull();
});
it.each(['absent', 'empty'] as const)(
  'offers all chat models when the saved restriction is %s',
  async (restriction) => {
    if (restriction === 'absent') {
      const { model: _model, ...unrestricted } = config;
      config = unrestricted;
    } else config = { ...config, model: [] };
    mount();
    const picker = await ready();
    const user = userEvent.setup();
    await user.click(screen.getByText('First model'));
    await screen.findByRole('menu');
    expect(
      screen.getByRole('menuitem', { name: 'Second model Local' }),
    ).toBeVisible();
    await user.click(
      screen.getByRole('menuitem', { name: 'Outside scope Local' }),
    );
    await waitFor(() => expect(picker).toHaveTextContent('Outside scope'));
    expect(config.selectedModel).toEqual({
      modelService: 'local',
      model: 'forbidden',
    });
    if (restriction === 'absent') expect(config).not.toHaveProperty('model');
    else expect(config.model).toEqual([]);
  },
);
it('retains the old model and draft and blocks sending while the model update is pending', async () => {
  let finish!: () => void;
  patch = (body) =>
    new Promise((resolve) => {
      finish = () =>
        resolve((config = { ...config, selectedModel: body.selectedModel }));
    });
  mount();
  const picker = await ready();
  fireEvent.change(screen.getByLabelText('Message to the agent'), {
    target: { value: 'Keep this draft' },
  });
  const user = userEvent.setup();
  await user.click(screen.getByText('First model'));
  await screen.findByRole('menu');
  await user.click(
    screen.getByRole('menuitem', { name: 'Second model Local' }),
  );
  await waitFor(() => expect(picker).toBeDisabled());
  expect(picker).toHaveTextContent('First model');
  expect(
    screen.getByRole('button', { name: 'Send', exact: true }),
  ).toBeDisabled();
  fireEvent.keyDown(screen.getByLabelText('Message to the agent'), {
    key: 'Enter',
  });
  expect(host.stream).not.toHaveBeenCalled();
  await act(async () => finish());
  await waitFor(() => expect(picker).toBeEnabled());
  expect(picker).toHaveTextContent('Second model');
  expect(screen.getByLabelText('Message to the agent')).toHaveValue(
    'Keep this draft',
  );
  expect(
    screen.getByRole('button', { name: 'Send', exact: true }),
  ).toBeEnabled();
});
it('keeps the model picker visible but disabled during execution and approval', async () => {
  detail = {
    ...detail,
    execution: { status: 'running', waitingApproval: true },
  };
  mount();
  const picker = await screen.findByTestId('chat-model-picker');
  await waitFor(() => expect(picker).toHaveTextContent('First model'));
  expect(picker).toBeDisabled();
});
it('does not show or load native model configuration for Runner conversations', async () => {
  detail = {
    ...detail,
    mode: 'runner',
    agent: { ...detail.agent, id: 'runner' },
  };
  mount();
  await screen.findByLabelText('Message to the agent');
  expect(screen.queryByTestId('chat-model-picker')).toBeNull();
  expect(
    host.request.mock.calls.some(([input]) => input.path.endsWith('/config')),
  ).toBe(false);
});
it('reconciles a lost update response without retrying the write and lets the user explicitly re-read before sending', async () => {
  patch = async (body) => {
    config = { ...config, selectedModel: body.selectedModel };
    throw new Error('Response lost');
  };
  mount();
  const picker = await ready();
  const user = userEvent.setup();
  await user.click(screen.getByText('First model'));
  await screen.findByRole('menu');
  await user.click(
    screen.getByRole('menuitem', { name: 'Second model Local' }),
  );
  await waitFor(() => expect(picker).toHaveTextContent('Second model'));
  expect(screen.getByText(enUS.chat.errors.requestFailed)).toBeVisible();
  expect(
    host.request.mock.calls.filter(([input]) => input.method === 'PATCH'),
  ).toHaveLength(1);
  await user.click(screen.getByRole('button', { name: 'Retry', exact: true }));
  await waitFor(() => expect(picker).toBeEnabled());
  expect(agentsQueryClient().getQueryData(chatKeys.configuration('c'))).toEqual(
    config,
  );
});

it('preserves the old model after a rejected update and recovers by reading, not resending', async () => {
  patch = async () => {
    throw new Error('Model unavailable');
  };
  mount();
  const picker = await ready();
  const user = userEvent.setup();
  await user.click(screen.getByText('First model'));
  await screen.findByRole('menu');
  await user.click(
    screen.getByRole('menuitem', { name: 'Second model Local' }),
  );
  await screen.findByText(enUS.chat.errors.requestFailed);
  expect(picker).toHaveTextContent('First model');
  expect(
    host.request.mock.calls.filter(([input]) => input.method === 'PATCH'),
  ).toHaveLength(1);
  await user.click(screen.getByRole('button', { name: 'Retry', exact: true }));
  await waitFor(() => expect(picker).toBeEnabled());
  expect(picker).toHaveTextContent('First model');
});

it('offers recovery after configuration loading fails without showing a false default model', async () => {
  const original = host.request.getMockImplementation()!;
  host.request.mockImplementation(async (input) => {
    if (input.path.endsWith('/config'))
      throw new Error('Configuration unavailable');
    return original(input);
  });
  mount();
  const picker = await screen.findByTestId('chat-model-picker');
  await screen.findByText(enUS.chat.errors.requestFailed);
  expect(picker).toBeDisabled();
  expect(picker).not.toHaveTextContent('Default model');
  host.request.mockImplementation(original);
  await userEvent.click(
    screen.getByRole('button', { name: 'Retry', exact: true }),
  );
  await waitFor(() => expect(picker).toBeEnabled());
  expect(picker).toHaveTextContent('First model');
});

it('blocks model and search configuration while resend admission is pending', async () => {
  const view = mount();
  const picker = await ready();
  const search = screen.getByTestId('chat-web-search-toggle');
  expect(search).toBeEnabled();
  host.resendPending = true;
  view.rerender(scene());
  expect(picker).toBeDisabled();
  expect(search).toBeDisabled();
  host.resendPending = false;
  view.rerender(scene());
  expect(picker).toBeEnabled();
  expect(search).toBeEnabled();
});
it('saves an existing chat’s thinking level from the composer through the config patch', async () => {
  config = { ...config, thinking: 'low' };
  patch = async (body) => (config = { ...config, ...body.config });
  mount();
  await ready();
  const menu = screen.getByTestId('chat-effort-menu');
  await waitFor(() => expect(menu).toBeEnabled());
  expect(menu).toHaveTextContent('Low');
  const user = userEvent.setup();
  await user.click(menu);
  await user.click(await screen.findByRole('menuitemradio', { name: 'High' }));
  await waitFor(() => expect(menu).toHaveTextContent('High'));
  expect(host.request).toHaveBeenCalledWith(
    expect.objectContaining({
      path: 'agents/conversations/c/config',
      method: 'PATCH',
      json: { config: { thinking: 'high' } },
    }),
  );
});
it('switches a Runner conversation’s runtime with its next message only after confirming, and sends its effort', async () => {
  detail = {
    ...detail,
    mode: 'runner',
    agent: { ...detail.agent, id: 'coder', name: 'Coder' },
    effort: 'high',
    runner: { id: 'r1', name: 'mac-mini-01', status: 'online' },
  };
  const base = host.request.getMockImplementation()!;
  host.request.mockImplementation(async (input) => {
    if (input.path === 'agents/conversations/c/runners')
      return {
        data: [
          {
            id: 'r1',
            name: 'mac-mini-01',
            status: 'online',
            trust: 'personal',
          },
          { id: 'r2', name: 'linux-dev-02', status: 'online', trust: 'team' },
        ],
      };
    if (input.path === 'agents/chatAgents')
      return {
        data: [
          {
            id: 'coder',
            name: 'Coder',
            description: null,
            nameText: null,
            descriptionText: null,
            avatar: null,
            mode: 'runner',
            efforts: ['low', 'medium', 'high', 'xhigh'],
            effort: 'medium',
            isSystemDefault: false,
            isMyDefault: false,
            availability: { online: true, reason: null, onlineRunners: 2 },
            runnerNames: ['mac-mini-01', 'linux-dev-02'],
            personalOnly: false,
          },
        ],
        meta: { chatAgentsAvailable: false },
      };
    return base(input);
  });
  host.stream.mockImplementation(() => new Promise(() => {}));
  mount();
  const user = userEvent.setup();
  const effort = await screen.findByTestId('chat-effort-menu');
  expect(effort).toHaveTextContent('High');
  await user.click(effort);
  await user.click(
    await screen.findByRole('menuitemradio', { name: 'Extra high' }),
  );
  const runner = screen.getByTestId('chat-runner-menu');
  await waitFor(() => expect(runner).toBeEnabled());
  await user.click(runner);
  await user.click(
    await screen.findByRole('menuitemradio', { name: /linux-dev-02/ }),
  );
  const dialog = await screen.findByTestId('chat-runner-switch');
  expect(dialog).toHaveTextContent('Switch the runtime to linux-dev-02?');
  await user.click(within(dialog).getByRole('button', { name: 'Switch' }));
  expect(await screen.findByTestId('chat-pending-runner')).toHaveTextContent(
    'linux-dev-02',
  );
  expect(runner).toHaveAttribute('data-pending');
  await user.click(screen.getByTestId('chat-pending-runner-undo'));
  expect(screen.queryByTestId('chat-pending-runner')).toBeNull();
  await user.click(runner);
  await user.click(
    await screen.findByRole('menuitemradio', { name: /linux-dev-02/ }),
  );
  await user.click(
    within(await screen.findByTestId('chat-runner-switch')).getByRole(
      'button',
      { name: 'Switch' },
    ),
  );
  expect(host.stream).not.toHaveBeenCalled();
  await user.type(screen.getByRole('textbox'), 'Continue there{Enter}');
  await waitFor(() =>
    expect(host.stream).toHaveBeenCalledWith(
      expect.objectContaining({
        json: expect.objectContaining({ runnerId: 'r2', effort: 'xhigh' }),
      }),
    ),
  );
  await waitFor(() =>
    expect(screen.queryByTestId('chat-pending-runner')).toBeNull(),
  );
});

/** A Runner conversation on `r1` whose runtimes and Coding Agent catalog answer as given. */
function runnerScene({
  runners = [
    { id: 'r1', name: 'mac-mini-01', status: 'online', trust: 'personal' },
    { id: 'r2', name: 'linux-dev-02', status: 'online', trust: 'team' },
  ],
  catalog = true,
}: {
  readonly runners?: readonly object[];
  readonly catalog?: boolean;
} = {}) {
  detail = {
    ...detail,
    mode: 'runner',
    agent: { ...detail.agent, id: 'coder', name: 'Coder' },
    effort: 'high',
    runner: { id: 'r1', name: 'mac-mini-01', status: 'online' },
  };
  const base = host.request.getMockImplementation()!;
  host.request.mockImplementation(async (input) => {
    if (input.path === 'agents/conversations/c/runners')
      return { data: runners };
    if (input.path === 'agents/chatAgents')
      return catalog
        ? {
            data: [
              {
                id: 'coder',
                name: 'Coder',
                description: null,
                nameText: null,
                descriptionText: null,
                avatar: null,
                mode: 'runner',
                efforts: ['low', 'medium', 'high', 'xhigh'],
                effort: 'medium',
                isSystemDefault: false,
                isMyDefault: false,
                availability: { online: true, reason: null, onlineRunners: 2 },
                runnerNames: ['mac-mini-01', 'linux-dev-02'],
                personalOnly: false,
              },
            ],
            meta: { chatAgentsAvailable: false },
          }
        : new Promise(() => {});
    return base(input);
  });
}
const runnerCalls = () =>
  host.request.mock.calls.filter(
    ([input]) => input.path === 'agents/conversations/c/runners',
  ).length;

it('keeps a runtime switch the server refused, so sending again still switches', async () => {
  runnerScene();
  host.stream.mockRejectedValueOnce(
    Object.assign(new Error('refused'), {
      domain: 'agents',
      reason: 'INVALID_REQUEST',
      status: 400,
    }),
  );
  host.stream.mockImplementation(() => new Promise(() => {}));
  mount();
  const user = userEvent.setup();
  const runner = await screen.findByTestId('chat-runner-menu');
  await waitFor(() => expect(runner).toBeEnabled());
  await user.click(runner);
  await user.click(
    await screen.findByRole('menuitemradio', { name: /linux-dev-02/ }),
  );
  await user.click(
    within(await screen.findByTestId('chat-runner-switch')).getByRole(
      'button',
      { name: 'Switch' },
    ),
  );
  await user.type(screen.getByRole('textbox'), 'Continue there{Enter}');
  await user.click(await screen.findByRole('button', { name: 'Send again' }));
  await waitFor(() => expect(host.stream).toHaveBeenCalledTimes(2));
  for (const [input] of host.stream.mock.calls)
    expect(input.json).toMatchObject({ runnerId: 'r2', effort: 'high' });
});

it('lets the person undo or rechoose a refused switch before sending again, never on a runtime gone meanwhile', async () => {
  runnerScene();
  host.stream.mockRejectedValueOnce(
    Object.assign(new Error('refused'), {
      domain: 'agents',
      reason: 'INVALID_REQUEST',
      status: 400,
    }),
  );
  host.stream.mockImplementation(() => new Promise(() => {}));
  mount();
  const user = userEvent.setup();
  const runner = await screen.findByTestId('chat-runner-menu');
  await waitFor(() => expect(runner).toBeEnabled());
  await user.click(runner);
  await user.click(
    await screen.findByRole('menuitemradio', { name: /linux-dev-02/ }),
  );
  await user.click(
    within(await screen.findByTestId('chat-runner-switch')).getByRole(
      'button',
      { name: 'Switch' },
    ),
  );
  await user.type(screen.getByRole('textbox'), 'Continue there{Enter}');
  const again = await screen.findByRole('button', { name: 'Send again' });
  // Refused, the switch still waits and the choices stay open.
  expect(screen.getByTestId('chat-pending-runner')).toHaveTextContent(
    'linux-dev-02',
  );
  expect(runner).toBeEnabled();
  expect(screen.getByTestId('chat-effort-menu')).toBeEnabled();
  // linux-dev-02 goes offline meanwhile: sending again waits for another choice.
  runnerScene({
    runners: [
      { id: 'r1', name: 'mac-mini-01', status: 'online', trust: 'personal' },
    ],
  });
  await act(() =>
    agentsQueryClient().invalidateQueries({ queryKey: chatKeys.runners('c') }),
  );
  await waitFor(() =>
    expect(screen.getByTestId('chat-pending-runner')).toHaveAttribute(
      'data-unavailable',
    ),
  );
  await user.click(again);
  expect(host.stream).toHaveBeenCalledTimes(1);
  await user.click(screen.getByTestId('chat-pending-runner-undo'));
  expect(screen.queryByTestId('chat-pending-runner')).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Send again' }));
  await waitFor(() => expect(host.stream).toHaveBeenCalledTimes(2));
  expect(host.stream.mock.calls[1]![0].json).not.toHaveProperty('runnerId');
});

it('shows a message kept across a reload, says when its files are gone, and deletes them on discard', async () => {
  const file = {
    id: 'f1',
    filename: 'plan.txt',
    ext: 'txt',
    mimeType: 'text/plain',
    size: 4,
    contentUrl: '/f1',
    downloadUrl: '/f1?download=true',
    previewable: false,
  };
  unsentMessages('/', 'alice').write([
    {
      clientId: 'kept-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      content: 'Read my plan',
      context: undefined,
      attachments: [file],
      conversationId: 'c',
      editorKey: 'registry:panel:c:0',
      create: {},
      operation: 0,
      status: 'notSubmitted',
    },
  ]);
  const user = userEvent.setup();
  const first = mount('alice');
  expect(await screen.findByText('Read my plan')).toBeVisible();
  expect(screen.getByText('Not sent')).toBeVisible();
  expect(screen.queryByRole('alert')).toBeNull();
  expect(host.stream).not.toHaveBeenCalled();

  host.stream.mockRejectedValueOnce(
    Object.assign(new Error('refused'), {
      domain: 'agents',
      reason: 'INVALID_REQUEST',
      status: 400,
      payload: {
        error: { metadata: { field: 'attachmentIds', fileId: 'f1' } },
      },
    }),
  );
  await user.click(screen.getByRole('button', { name: 'Send again' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Some files are no longer available',
  );
  first.unmount();
  mount('alice');
  expect(await screen.findByRole('alert')).toBeVisible();
  // Sending it again did not delete the files it carries.
  const deletes = () =>
    host.request.mock.calls.filter(([input]) => input.method === 'DELETE');
  expect(deletes()).toEqual([]);
  await user.click(screen.getByRole('button', { name: 'Discard' }));
  expect(screen.queryByText('Read my plan')).toBeNull();
  expect(deletes()).toMatchObject([[{ path: expect.stringContaining('f1') }]]);
  expect(unsentMessages('/', 'alice').read()).toEqual([]);
});

it('keeps no refused message when the application names no person', async () => {
  window.sessionStorage.clear();
  host.stream.mockRejectedValueOnce(
    Object.assign(new Error('busy'), { domain: 'agents', reason: 'CONFLICT' }),
  );
  mount();
  await ready();
  const user = userEvent.setup();
  await user.type(screen.getByRole('textbox'), 'Hello{Enter}');
  expect(await screen.findByText('Not sent')).toBeVisible();
  expect(JSON.stringify({ ...window.sessionStorage })).not.toContain('Hello');
});

it('sends a Runner conversation’s saved effort while the agent catalog is still loading', async () => {
  runnerScene({ catalog: false });
  host.stream.mockImplementation(() => new Promise(() => {}));
  mount();
  const user = userEvent.setup();
  await screen.findByTestId('chat-composer');
  await user.type(screen.getByRole('textbox'), 'Keep going{Enter}');
  await waitFor(() =>
    expect(host.stream).toHaveBeenCalledWith(
      expect.objectContaining({
        json: expect.objectContaining({ effort: 'high' }),
      }),
    ),
  );
  // The composer still names the conversation's agent, fixed.
  expect(
    within(screen.getByTestId('chat-composer')).getByTestId('chat-agent'),
  ).toHaveTextContent('Coder');
});

it('offers an unbound Runner conversation its runtimes, reading them again on opening, without asking to switch', async () => {
  runnerScene();
  detail = { ...detail, runner: null };
  host.stream.mockImplementation(() => new Promise(() => {}));
  mount();
  const user = userEvent.setup();
  const runner = await screen.findByTestId('chat-runner-menu');
  await waitFor(() => expect(runner).toBeEnabled());
  expect(runner).toHaveTextContent('Choose a runtime');
  const before = runnerCalls();
  await user.click(runner);
  await waitFor(() => expect(runnerCalls()).toBeGreaterThan(before));
  await user.click(
    await screen.findByRole('menuitemradio', { name: /linux-dev-02/ }),
  );
  expect(screen.queryByTestId('chat-runner-switch')).toBeNull();
  expect(await screen.findByTestId('chat-pending-runner')).toHaveTextContent(
    'linux-dev-02',
  );
});

it('holds the message when the pending runtime is no longer offered', async () => {
  runnerScene();
  host.stream.mockImplementation(() => new Promise(() => {}));
  mount();
  const user = userEvent.setup();
  const runner = await screen.findByTestId('chat-runner-menu');
  await waitFor(() => expect(runner).toBeEnabled());
  await user.click(runner);
  await user.click(
    await screen.findByRole('menuitemradio', { name: /linux-dev-02/ }),
  );
  await user.click(
    within(await screen.findByTestId('chat-runner-switch')).getByRole(
      'button',
      { name: 'Switch' },
    ),
  );
  // linux-dev-02 goes offline: the runtimes are read again.
  runnerScene({
    runners: [
      { id: 'r1', name: 'mac-mini-01', status: 'online', trust: 'personal' },
    ],
  });
  await act(() =>
    agentsQueryClient().invalidateQueries({ queryKey: chatKeys.runners('c') }),
  );
  const notice = await screen.findByTestId('chat-pending-runner');
  await waitFor(() => expect(notice).toHaveAttribute('data-unavailable'));
  expect(notice).toHaveTextContent('linux-dev-02 is no longer available');
  await user.type(screen.getByRole('textbox'), 'Go{Enter}');
  expect(host.stream).not.toHaveBeenCalled();
  await user.click(screen.getByTestId('chat-pending-runner-undo'));
  await user.type(screen.getByRole('textbox'), '{Enter}');
  await waitFor(() => expect(host.stream).toHaveBeenCalledTimes(1));
  expect(host.stream.mock.calls[0]![0].json).not.toHaveProperty('runnerId');
});
