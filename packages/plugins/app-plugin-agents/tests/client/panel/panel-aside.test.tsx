import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ApiClient } from '@nocobase/app-client';
import type { ComponentType, PropsWithChildren, ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import enUS from '../../../client/locales/en-US.js';
import type { ChatPanelComponent } from '../../../client/shell/panel-preload.js';
import { api, clientMocks, resetApi } from '../fake-client.js';

vi.mock('@nocobase/app-client', async () => {
  const actual = await vi.importActual<typeof import('@nocobase/app-client')>(
    '@nocobase/app-client',
  );
  return {
    ...(await clientMocks.appClient()),
    ClientApplicationContext: actual.ClientApplicationContext,
  };
});

// Who is signed in; a test switches it.
const session = { userId: 'alice', isPending: false, signedIn: true };
vi.mock('@nocobase/app-plugin-authentication/client', () => ({
  useAuthentication: () => ({
    isPending: session.isPending,
    session: session.signedIn ? { user: { id: session.userId } } : null,
  }),
  useSessionIdentity: () =>
    session.signedIn ? `${session.userId}:session` : null,
}));

// The panel's code arrives when a test says so.
let arrive: (component: ChatPanelComponent) => void = () => {};
vi.mock('../../../client/shell/panel-preload.js', async (original) => ({
  ...(await original<
    typeof import('../../../client/shell/panel-preload.js')
  >()),
  loadedChatPanel: () => undefined,
  loadChatPanel: () =>
    new Promise<ChatPanelComponent>((resolve) => {
      arrive = resolve;
    }),
}));

const { CHAT_PANEL_ATTRIBUTE, CHAT_PANEL_ID, ChatProvider } =
  await import('../../../client/chat/provider.js');
const { CHAT_PANEL_STORAGE_KEY } =
  await import('../../../client/chat/panel-state.js');
const { AgentHeaderButton } =
  await import('../../../client/launchers/index.js');
const { agentsQueryClient } = await import('../../../client/query.js');
const { agentsLayoutExtension } =
  await import('../../../client/shell/layout.js');
const { resolveAgentsOptions } =
  await import('../../../client/shell/options.js');
const {
  ChatPanelPreloadContext,
  chatPanelPreloader,
  prefetchChatPanelData,
  useChatPanelPreload,
} = await import('../../../client/shell/panel-preload.js');
const { chatKeys } = await import('../../../client/chat/keys.js');
const { UNSENT_MESSAGES_STORAGE_KEY, unsentMessages } =
  await import('../../../client/chat/unsent-messages.js');

const { default: agents } = await import('../../../client/plugin.js');

const runtime = await createTestI18nRuntime({
  namespaces: { '@nocobase/app-plugin-agents': enUS },
});

const Aside = agentsLayoutExtension({
  chatPath: '/chat',
  panel: { width: 380, defaultOpen: false },
} as Parameters<typeof agentsLayoutExtension>[0]).aside as ComponentType;

/** The header button and the aside under the real panel state, as the layout renders them. */
function renderShell(preload = vi.fn()): ReturnType<typeof render> {
  return render(
    <TestI18nProvider runtime={runtime}>
      <MemoryRouter initialEntries={['/home']}>
        <ChatProvider>
          <ChatPanelPreloadContext.Provider value={preload}>
            <AgentHeaderButton />
            <Aside />
          </ChatPanelPreloadContext.Provider>
        </ChatProvider>
      </MemoryRouter>
    </TestI18nProvider>,
  );
}

function phone(matches: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({
        matches,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  );
}

function shortcut(): void {
  fireEvent.keyDown(document.activeElement ?? document.body, {
    key: 'j',
    code: 'KeyJ',
    ctrlKey: true,
  });
}

function RealPanel({ width }: { readonly width?: number }): ReactElement {
  return <aside data-testid='chat-panel'>{width}</aside>;
}

beforeEach(() => {
  window.sessionStorage.clear();
  resetApi({
    'agents/chatAgents': () => [],
    'agents/models': () => [],
    'agents/conversations': () => ({ data: [], meta: {} }),
  });
  phone(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the panel aside', () => {
  it('shows a placeholder of the panel’s size at once, then the panel when its code arrives', async () => {
    const preload = vi.fn();
    renderShell(preload);
    expect(screen.queryByTestId('chat-panel-placeholder')).toBeNull();
    expect(preload).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Open chat' }));
    const placeholder = screen.getByTestId('chat-panel-placeholder');
    expect(placeholder).toHaveAttribute('aria-busy', 'true');
    expect(placeholder).toHaveStyle({ width: '380px' });
    expect(screen.getByRole('complementary', { name: 'Agent chat' })).toBe(
      placeholder,
    );
    // Opening starts the data together with the code.
    expect(preload).toHaveBeenCalled();

    await act(async () => arrive(RealPanel));
    expect(screen.getByTestId('chat-panel')).toHaveTextContent('380');
    expect(screen.queryByTestId('chat-panel-placeholder')).toBeNull();
  });

  it('is the panel for the keyboard: ⌘J / Ctrl+J and Escape close it and give the focus back', () => {
    renderShell();
    const button = screen.getByRole('button', { name: 'Open chat' });
    button.focus();
    shortcut();
    const placeholder = screen.getByTestId('chat-panel-placeholder');
    expect(placeholder).toHaveAttribute('id', CHAT_PANEL_ID);
    expect(placeholder).toHaveAttribute(CHAT_PANEL_ATTRIBUTE);
    expect(button).toHaveAttribute('aria-controls', CHAT_PANEL_ID);
    expect(placeholder).toHaveFocus();

    // Pressed again while the code still downloads, the shortcut closes it.
    shortcut();
    expect(screen.queryByTestId('chat-panel-placeholder')).toBeNull();
    expect(button).toHaveFocus();

    shortcut();
    fireEvent.keyDown(screen.getByTestId('chat-panel-placeholder'), {
      key: 'Escape',
    });
    expect(screen.queryByTestId('chat-panel-placeholder')).toBeNull();
    expect(button).toHaveFocus();
  });

  it('covers the screen on a phone and keeps Tab inside', () => {
    phone(true);
    renderShell();
    fireEvent.click(screen.getByRole('button', { name: 'Open chat' }));
    const placeholder = screen.getByRole('dialog', { name: 'Agent chat' });
    expect(placeholder).toHaveAttribute('aria-modal', 'true');
    expect(placeholder).toHaveClass('fixed', 'inset-0');
    expect(placeholder.style.width).toBe('');
    expect(placeholder).toHaveFocus();
    // `false`: the Tab was prevented, so the focus stays on the placeholder.
    expect(fireEvent.keyDown(placeholder, { key: 'Tab' })).toBe(false);
  });
});

describe('prefetching the panel’s first screen', () => {
  it('reads the agents, the models and the conversation list once, and nothing still fresh again', async () => {
    agentsQueryClient().clear();
    api.calls = [];
    api.routes = {
      'agents/chatAgents': () => [],
      'agents/models': () => [],
      'agents/conversations': () => ({ data: [], meta: {} }),
    };
    const client = api as unknown as ApiClient;
    prefetchChatPanelData(client, { conversations: false });
    await vi.waitFor(() => expect(api.calls).toHaveLength(2));
    // The list waits for the realtime subscription; then only it is fetched.
    prefetchChatPanelData(client, { conversations: true });
    await vi.waitFor(() => expect(api.calls).toHaveLength(3));
    prefetchChatPanelData(client, { conversations: true });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(api.calls.map((call) => call.path).sort()).toEqual([
      'agents/chatAgents',
      'agents/conversations',
      'agents/models',
    ]);
    agentsQueryClient().clear();
  });

  it('prefetches once per sign-in, however often the button is hovered or the panel opened', async () => {
    agentsQueryClient().clear();
    api.calls = [];
    api.routes = {
      'agents/chatAgents': () => [],
      'agents/models': () => [],
      'agents/conversations': () => ({ data: [], meta: {} }),
    };
    const preload = chatPanelPreloader(api as unknown as ApiClient);
    preload(false);
    preload(false);
    await vi.waitFor(() => expect(api.calls).toHaveLength(2));
    preload(true);
    preload(true);
    await vi.waitFor(() => expect(api.calls).toHaveLength(3));
    // Stale data is the panel's own queries' to refresh, not a hover's.
    agentsQueryClient().clear();
    preload(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(api.calls).toHaveLength(3);
  });
});

describe('prefetching across a change of person', () => {
  it('reopens the panel where the same person left it after a reload, and never for another person', async () => {
    const Provider = agentsLayoutExtension(
      resolveAgentsOptions({
        chatPath: '/chat',
        panel: { width: 380, defaultOpen: false },
      }),
    ).provider as ComponentType<{
      readonly children?: ReactElement;
    }>;
    function Shell(): ReactElement {
      return (
        <TestI18nProvider runtime={runtime}>
          <MemoryRouter initialEntries={['/home']}>
            <Provider>
              <ChatPanelPreloadContext.Provider value={() => {}}>
                <AgentHeaderButton />
              </ChatPanelPreloadContext.Provider>
            </Provider>
          </MemoryRouter>
        </TestI18nProvider>
      );
    }
    const first = render(<Shell />);
    fireEvent.click(await screen.findByRole('button', { name: 'Open chat' }));
    expect(screen.getByRole('button', { name: 'Close chat' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    // A reload runs no cleanup: the tab keeps what the page last stored.
    const stored = window.sessionStorage.getItem(CHAT_PANEL_STORAGE_KEY);
    first.unmount();
    // Unmounting is a sign-out, which forgets it.
    expect(window.sessionStorage.getItem(CHAT_PANEL_STORAGE_KEY)).toBeNull();
    window.sessionStorage.setItem(CHAT_PANEL_STORAGE_KEY, stored!);

    const reloaded = render(<Shell />);
    expect(
      await screen.findByRole('button', { name: 'Close chat' }),
    ).toHaveAttribute('aria-expanded', 'true');

    // Another person signs in on the same tab.
    session.userId = 'bob';
    reloaded.rerender(<Shell />);
    expect(
      await screen.findByRole('button', { name: 'Open chat' }),
    ).toHaveAttribute('aria-expanded', 'false');
    reloaded.unmount();

    // Alice's state left in the tab is not Bob's either.
    window.sessionStorage.setItem(CHAT_PANEL_STORAGE_KEY, stored!);
    render(<Shell />);
    expect(
      await screen.findByRole('button', { name: 'Open chat' }),
    ).toHaveAttribute('aria-expanded', 'false');
    session.userId = 'alice';
  });

  it('keeps a request made for the previous person out of the next person’s cache', async () => {
    agentsQueryClient().clear();
    const answers: Record<string, (value: unknown) => void> = {};
    api.routes = {
      'agents/chatAgents': () => [],
      'agents/models': () => [],
      // Each person's list answers when the test says so.
      'agents/conversations': () =>
        new Promise((resolve) => {
          answers[session.userId] = resolve;
        }),
    };
    const extension = agentsLayoutExtension({
      chatPath: '/chat',
      panel: { width: 380, defaultOpen: false },
    } as Parameters<typeof agentsLayoutExtension>[0]);
    const Provider = extension.provider as ComponentType<{
      readonly children?: ReactElement;
    }>;
    function Preload(): ReactElement {
      const preload = useChatPanelPreload();
      return (
        <button type='button' onClick={preload}>
          preload
        </button>
      );
    }
    function Shell(): ReactElement {
      return (
        <TestI18nProvider runtime={runtime}>
          <MemoryRouter initialEntries={['/home']}>
            <Provider>
              <Preload />
            </Provider>
          </MemoryRouter>
        </TestI18nProvider>
      );
    }
    const view = render(<Shell />);
    fireEvent.click(await screen.findByRole('button', { name: 'preload' }));
    await vi.waitFor(() => expect(answers.alice).toBeDefined());

    session.userId = 'bob';
    view.rerender(<Shell />);
    fireEvent.click(await screen.findByRole('button', { name: 'preload' }));
    await vi.waitFor(() => expect(answers.bob).toBeDefined());

    const page = (owner: string) => ({
      data: [{ id: `${owner}-conversation` }],
      meta: {},
    });
    // Bob's list arrives, then the one asked for Alice before she signed out.
    await act(async () => answers.bob?.(page('bob')));
    await act(async () => answers.alice?.(page('alice')));
    const list = agentsQueryClient().getQueryData<{
      pages: { items: { id: string }[] }[];
    }>(chatKeys.list({ archived: false }));
    expect(
      list?.pages.flatMap((one) => one.items.map((item) => item.id)),
    ).toEqual(['bob-conversation']);
    session.userId = 'alice';
    agentsQueryClient().clear();
  });
});

describe('messages kept as not sent', () => {
  const Cleanup = agents({ panel: false }).reactProviders[0]!
    .component as ComponentType<PropsWithChildren>;
  const Layout = agentsLayoutExtension(
    resolveAgentsOptions({ chatPath: '/chat', panel: false }),
  ).provider as ComponentType<PropsWithChildren>;
  const kept = (): number => unsentMessages('/', 'alice').read().length;
  const keep = (): void =>
    unsentMessages('/', 'alice').write([
      {
        clientId: 'kept-1',
        createdAt: '2026-01-01T00:00:00.000Z',
        content: 'Hello',
        context: undefined,
        attachments: [],
        conversationId: 'c',
        editorKey: 'registry:panel:c:0',
        create: {},
        operation: 0,
        status: 'notSubmitted',
      },
    ]);

  /** The application's providers around its page; authorization's provider mounts them again for each session. */
  function app(page: ReactElement): ReactElement {
    return (
      <TestI18nProvider runtime={runtime}>
        <MemoryRouter>
          <Cleanup key={session.signedIn ? session.userId : 'nobody'}>
            {page}
          </Cleanup>
        </MemoryRouter>
      </TestI18nProvider>
    );
  }
  const layout = (): ReactElement => (
    <Layout>
      <p>{session.userId}</p>
    </Layout>
  );
  const ownChat = (): ReactElement =>
    session.signedIn ? (
      <ChatProvider key={session.userId} memoryScope={session.userId}>
        <p>{session.userId}</p>
      </ChatProvider>
    ) : (
      <p>signed out</p>
    );

  afterEach(() => {
    Object.assign(session, {
      userId: 'alice',
      isPending: false,
      signedIn: true,
    });
  });

  it.each([
    ['the plugin’s layout', layout],
    ['a ChatProvider the application mounts', ownChat],
  ])('are forgotten on sign-out under %s', async (_name, page) => {
    keep();
    const view = render(app(page()));
    await screen.findByText('alice');
    expect(kept()).toBe(1);

    session.signedIn = false;
    view.rerender(app(page()));
    expect(
      window.sessionStorage.getItem(`${UNSENT_MESSAGES_STORAGE_KEY}:/`),
    ).toBeNull();

    // The same person signs in again.
    session.signedIn = true;
    view.rerender(app(page()));
    await screen.findByText('alice');
    expect(kept()).toBe(0);
  });

  it('stay while the person is signed in, and are never another person’s', async () => {
    keep();
    const view = render(app(layout()));
    await screen.findByText('alice');
    // The session is read again.
    session.isPending = true;
    view.rerender(app(layout()));
    session.isPending = false;
    view.rerender(app(layout()));
    await screen.findByText('alice');
    expect(kept()).toBe(1);

    // A page outside the signed-in layout, and back.
    view.rerender(app(<p>elsewhere</p>));
    expect(kept()).toBe(1);
    view.rerender(app(layout()));
    await screen.findByText('alice');
    expect(kept()).toBe(1);

    session.userId = 'bob';
    view.rerender(app(layout()));
    await screen.findByText('bob');
    expect(kept()).toBe(0);
  });

  it('stay when a reload cannot read the session at first', async () => {
    // A reload loads the module again, so nobody has been seen signed in.
    vi.resetModules();
    const { UnsentMessagesCleanup } =
      await import('../../../client/shell/unsent-cleanup.js');
    keep();
    session.signedIn = false;
    render(
      <MemoryRouter>
        <UnsentMessagesCleanup />
      </MemoryRouter>,
    );
    expect(kept()).toBe(1);
  });
});
