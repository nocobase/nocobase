import {
  NavigationGuardProvider,
  overlayEntryDepth,
} from '@nocobase/app-client';
import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { useState, type ReactElement } from 'react';
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../client/chat.js', () => import('./fixtures/chat-client.js'));
vi.mock('@nocobase/app-client', async (original) => ({
  ...(await original<typeof import('@nocobase/app-client')>()),
  resolveAppUrl: (x: string) => x,
  useHasRoute: (path: string) => path === '/chat',
  useApiClient: (await import('./fixtures/app-client.js')).useApiClient,
}));
vi.mock('../../../client/panel/use-conversation-usage.js', () => ({
  useConversationUsage: () => ({ data: undefined }),
}));
vi.mock('@nocobase/app-plugin-authorization/client', () => ({
  useCan: vi.fn(() => ({
    can: false,
    isPending: false,
    error: undefined,
    retry: vi.fn(),
  })),
}));

import {
  ChatPanelScope,
  ChatProvider,
  PageDraftStoreContext,
  useChatPanel,
  type ChatPanelValue,
  type ChatPanelView,
} from '../../../client/chat.js';
import { PageDraftStore } from '../../../client/chat/page-draft.js';
import enUS from '../../../client/locales/en-US.js';
import { ChatPanel } from '../../../client/panel/chat-panel.js';
import { ConversationPanelFrame } from '../../../client/panel/panel-frame.js';
import { resetChatDemo } from './fixtures/chat-client.js';
import { appResources } from './fixtures/i18n.js';

const runtime = await createTestI18nRuntime({
  application: { namespace: '@nocobase/test-app', resources: appResources },
  namespaces: { '@nocobase/app-plugin-agents': enUS },
});

const rightToLeft = await createTestI18nRuntime({
  locale: 'fa-IR',
  application: { namespace: '@nocobase/test-app', resources: appResources },
  namespaces: { '@nocobase/app-plugin-agents': enUS },
});

function stubPhoneViewport(): void {
  vi.stubGlobal('innerWidth', 390);
  vi.stubGlobal('navigator', { userActivation: { isActive: true } });
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query === '(max-width: 767px)',
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
}

function makePanelValue(
  overrides: Pick<ChatPanelValue, 'open' | 'view' | 'closeChat' | 'setView'>,
): ChatPanelValue {
  const noop = (): void => {};
  return {
    open: overrides.open,
    mode: 'docked',
    view: overrides.view,
    conversationId: null,
    newAgentId: null,
    available: true,
    openChat: noop,
    openScopedChat: async () => undefined,
    closeChat: overrides.closeChat,
    toggleChat: noop,
    setMode: noop,
    setView: overrides.setView,
    selectConversation: noop,
    pinned: [],
    clearPinned: noop,
    draft: null,
    composerRevision: 0,
    source: 'panel',
    resetSource: noop,
    registerComposer: () => noop,
    focusComposer: noop,
    openPage: null,
    conversationPath: null,
  };
}

function Harness({
  initialOpen = false,
  initialView = 'chat',
}: {
  readonly initialOpen?: boolean;
  readonly initialView?: ChatPanelView;
}): ReactElement {
  const [open, setOpen] = useState(initialOpen);
  const [view, setView] = useState<ChatPanelView>(initialView);
  const navigate = useNavigate();
  const value = makePanelValue({
    open,
    view,
    closeChat: () => setOpen(false),
    setView,
  });
  return (
    <ChatPanelScope value={value}>
      <output data-testid='panel-state'>
        {open ? 'open' : 'closed'}:{view}
      </output>
      <button type='button' onClick={() => setOpen(true)}>
        Open panel
      </button>
      <button type='button' onClick={() => void navigate(-1)}>
        Back
      </button>
      <ConversationPanelFrame title='Agent chat'>
        <div>Conversation content</div>
      </ConversationPanelFrame>
    </ChatPanelScope>
  );
}

function MobileChatShell(): ReactElement {
  const panel = useChatPanel();
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output data-testid='route-state'>
        {location.pathname}
        {location.search}:{overlayEntryDepth(location.state)}:
        {panel.open ? 'open' : 'closed'}:{panel.view}
      </output>
      <button
        type='button'
        onClick={() => panel.openChat({ conversationId: 'welcome-tour' })}
      >
        Open chat
      </button>
      <button type='button' onClick={() => void navigate(-1)}>
        Back
      </button>
      <Routes>
        <Route path='/list' element={<div>List page</div>} />
        <Route path='/detail' element={<div>Detail page</div>} />
        <Route path='/chat' element={<div>Full chat page</div>} />
      </Routes>
      <ChatPanel />
    </>
  );
}

function renderMobileChatPanel(): void {
  stubPhoneViewport();
  const store = new PageDraftStore();
  render(
    <TestI18nProvider runtime={runtime}>
      <MemoryRouter initialEntries={['/list', '/detail']}>
        <NavigationGuardProvider>
          <PageDraftStoreContext.Provider value={store}>
            <ChatProvider>
              <MobileChatShell />
            </ChatProvider>
          </PageDraftStoreContext.Provider>
        </NavigationGuardProvider>
      </MemoryRouter>
    </TestI18nProvider>,
  );
}

afterEach(() => {
  cleanup();
  resetChatDemo();
  vi.unstubAllGlobals();
});

describe('ConversationPanelFrame on mobile', () => {
  it('renders as a full-screen right-side swipeable drawer on phones', async () => {
    stubPhoneViewport();
    render(
      <TestI18nProvider runtime={runtime}>
        <MemoryRouter initialEntries={['/']}>
          <NavigationGuardProvider>
            <Harness initialOpen />
          </NavigationGuardProvider>
        </MemoryRouter>
      </TestI18nProvider>,
    );

    const panel = await screen.findByTestId('chat-panel');
    expect(panel).toHaveAttribute('data-mode', 'mobile');
    expect(panel).toHaveAttribute('data-slot', 'drawer-content');
    expect(panel).toHaveAttribute('data-side', 'right');
    expect(panel).toHaveAttribute('data-swipe-direction', 'right');
  });

  it('closes with a swipe to the left in a right-to-left language', async () => {
    stubPhoneViewport();
    render(
      <TestI18nProvider runtime={rightToLeft}>
        <MemoryRouter initialEntries={['/']}>
          <NavigationGuardProvider>
            <Harness initialOpen />
          </NavigationGuardProvider>
        </MemoryRouter>
      </TestI18nProvider>,
    );

    expect(await screen.findByTestId('chat-panel')).toHaveAttribute(
      'data-swipe-direction',
      'left',
    );
  });

  it('keeps the two-layer Back gesture (conversation -> history -> closed) when no navigation context overrides it', async () => {
    stubPhoneViewport();
    render(
      <TestI18nProvider runtime={runtime}>
        <MemoryRouter initialEntries={['/list', '/detail']}>
          <NavigationGuardProvider>
            <Harness />
          </NavigationGuardProvider>
        </MemoryRouter>
      </TestI18nProvider>,
    );

    fireEvent.click(screen.getByText('Open panel'));
    await screen.findByTestId('chat-panel');
    expect(screen.getByTestId('panel-state')).toHaveTextContent('open:chat');

    // Wait a tick for both overlay back layers to push before traversing back.
    await new Promise((resolve) => setTimeout(resolve, 20));

    fireEvent.click(screen.getByText('Back'));
    await waitFor(() =>
      expect(screen.getByTestId('panel-state')).toHaveTextContent(
        'open:history',
      ),
    );

    fireEvent.click(screen.getByText('Back'));
    await waitFor(() =>
      expect(screen.getByTestId('panel-state')).toHaveTextContent(
        'closed:history',
      ),
    );
  });
});

describe('ConversationPanelFrame beside the content', () => {
  it.each([
    {
      direction: 'ltr',
      inwards: -1,
      wider: 'ArrowLeft',
      narrower: 'ArrowRight',
    },
    {
      direction: 'rtl',
      inwards: 1,
      wider: 'ArrowRight',
      narrower: 'ArrowLeft',
    },
  ])(
    'widens as its inner edge moves over the content ($direction)',
    async ({ direction, inwards, wider, narrower }) => {
      vi.stubGlobal('innerWidth', 1440);
      render(
        <TestI18nProvider runtime={runtime}>
          <MemoryRouter initialEntries={['/']}>
            <NavigationGuardProvider>
              <Harness initialOpen />
            </NavigationGuardProvider>
          </MemoryRouter>
        </TestI18nProvider>,
      );
      const handle = await screen.findByRole('separator');
      // jsdom does not derive `direction` from the document's `dir`.
      handle.style.direction = direction;
      handle.setPointerCapture = vi.fn();
      const width = (): number => Number(handle.getAttribute('aria-valuenow'));
      const initial = width();

      fireEvent.pointerDown(handle, { button: 0, clientX: 700 });
      fireEvent.pointerMove(handle, { clientX: 700 + 40 * inwards });
      expect(width()).toBe(initial + 40);
      fireEvent.pointerUp(handle, { clientX: 700 + 60 * inwards });
      expect(width()).toBe(initial + 60);

      fireEvent.keyDown(handle, { key: wider });
      expect(width()).toBe(initial + 76);
      fireEvent.keyDown(handle, { key: narrower });
      expect(width()).toBe(initial + 60);
      fireEvent.keyDown(handle, { key: 'Home' });
      expect(width()).toBe(initial);
    },
  );
});

describe('ChatPanel layered navigation on mobile', () => {
  it('closes in one Back press when opened directly, and steps back from history to the conversation first', async () => {
    renderMobileChatPanel();
    const routeState = async (expected: string): Promise<void> => {
      await waitFor(() =>
        expect(screen.getByTestId('route-state')).toHaveTextContent(expected),
      );
    };

    fireEvent.click(screen.getByText('Open chat'));
    const panel = await screen.findByTestId('chat-panel');
    await routeState('/detail:1:open:chat');
    expect(screen.queryByTestId('chat-panel-conversation-drawer')).toBeNull();

    // The history list is a layer of its own, which its back arrow takes away again.
    fireEvent.click(within(panel).getByTestId('chat-history-button'));
    const historyBack = await within(panel).findByTestId('chat-history-back');
    expect(historyBack).toHaveAttribute('aria-label', 'Back to conversation');
    await routeState('/detail:2:open:history');
    fireEvent.click(historyBack);
    await routeState('/detail:1:open:chat');

    // Back from the list does the same as the arrow, and only the next one closes the panel.
    fireEvent.click(within(panel).getByTestId('chat-history-button'));
    await routeState('/detail:2:open:history');
    fireEvent.click(screen.getByText('Back'));
    await routeState('/detail:1:open:chat');
    fireEvent.click(screen.getByText('Back'));
    await routeState('/detail:0:closed:chat');
  });

  it('opens a historical conversation in a nested right-side drawer so Back steps to history, to the conversation and out', async () => {
    renderMobileChatPanel();

    fireEvent.click(screen.getByText('Open chat'));
    const panel = await screen.findByTestId('chat-panel');
    await waitFor(() =>
      expect(screen.getByTestId('route-state')).toHaveTextContent(
        '/detail:1:open:chat',
      ),
    );

    fireEvent.click(within(panel).getByTestId('chat-history-button'));
    fireEvent.click(
      await within(panel).findByText('Fix the flaky sign-in test'),
    );

    const nested = await screen.findByTestId('chat-panel-conversation-drawer');
    expect(nested).toHaveAttribute('data-slot', 'drawer-content');
    expect(nested).toHaveAttribute('data-side', 'right');
    expect(nested).toHaveAttribute('data-swipe-direction', 'right');
    // The history list stays visible behind the nested drawer while dragging right, but stays inert to focus.
    const historyPane = panel.querySelector('[data-panel-history]');
    expect(historyPane).not.toHaveAttribute('hidden');
    expect(historyPane).toHaveAttribute('inert');
    expect(historyPane).toHaveAttribute('aria-hidden', 'true');
    expect(within(nested).getByTestId('chat-history-button')).toHaveAttribute(
      'aria-label',
      'Back to list',
    );
    await waitFor(() =>
      expect(screen.getByTestId('route-state')).toHaveTextContent(
        '/detail:3:open:chat',
      ),
    );

    // Back uncovers the history list, then the conversation, and then closes the panel.
    fireEvent.click(screen.getByText('Back'));
    await waitFor(() =>
      expect(screen.getByTestId('route-state')).toHaveTextContent(
        '/detail:2:open:history',
      ),
    );

    fireEvent.click(screen.getByText('Back'));
    await waitFor(() =>
      expect(screen.getByTestId('route-state')).toHaveTextContent(
        '/detail:1:open:chat',
      ),
    );

    fireEvent.click(screen.getByText('Back'));
    await waitFor(() =>
      expect(screen.getByTestId('route-state')).toHaveTextContent(
        '/detail:0:closed:chat',
      ),
    );
  });

  it('hands off a stacked conversation to full screen so Back steps conversation -> /chat list -> previous page', async () => {
    renderMobileChatPanel();

    fireEvent.click(screen.getByText('Open chat'));
    const panel = await screen.findByTestId('chat-panel');
    await waitFor(() =>
      expect(screen.getByTestId('route-state')).toHaveTextContent(
        '/detail:1:open:chat',
      ),
    );

    fireEvent.click(within(panel).getByTestId('chat-history-button'));
    fireEvent.click(
      await within(panel).findByText('Fix the flaky sign-in test'),
    );
    const nested = await screen.findByTestId('chat-panel-conversation-drawer');
    await waitFor(() =>
      expect(screen.getByTestId('route-state')).toHaveTextContent(
        '/detail:3:open:chat',
      ),
    );

    fireEvent.click(within(nested).getByTestId('chat-open-page'));
    await waitFor(() =>
      expect(screen.getByTestId('route-state')).toHaveTextContent(
        '/chat?conversation=flaky-test:0:closed:chat',
      ),
    );

    // 1st Back returns to /chat list; 2nd Back skips the orphaned overlay entry back to /detail at depth 0; 3rd leaves /detail.
    fireEvent.click(screen.getByText('Back'));
    await waitFor(() =>
      expect(screen.getByTestId('route-state')).toHaveTextContent(
        '/chat:0:closed:chat',
      ),
    );

    fireEvent.click(screen.getByText('Back'));
    await waitFor(() =>
      expect(screen.getByTestId('route-state')).toHaveTextContent(
        '/detail:0:closed:chat',
      ),
    );

    fireEvent.click(screen.getByText('Back'));
    await waitFor(() =>
      expect(screen.getByTestId('route-state')).toHaveTextContent(
        '/list:0:closed:chat',
      ),
    );
  });
});
