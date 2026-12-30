import {
  NavigationGuardProvider,
  overlayEntryDepth,
} from '@nocobase/app-client';
import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { StrictMode, useState, type ReactElement } from 'react';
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
import { ConversationWorkspace } from '../../../client/pages/chat/conversation-workspace.js';
import { ChatPanel } from '../../../client/panel/chat-panel.js';
import { ConversationPanelFrame } from '../../../client/panel/panel-frame.js';
import { attachmentCalls, resetChatDemo } from './fixtures/chat-client.js';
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

function stubViewport(phone: boolean): void {
  const width = phone ? 390 : 1440;
  vi.stubGlobal('innerWidth', width);
  vi.stubGlobal('navigator', { userActivation: { isActive: true } });
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query === (phone ? '(max-width: 767px)' : '(min-width: 1280px)'),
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

function stubPhoneViewport(): void {
  stubViewport(true);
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
  vi.restoreAllMocks();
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

describe('an unsent message', () => {
  const OTHER = 'Fix the flaky sign-in test';
  const TEXT = 'Please check the delivery plan';
  const FILE = 'delivery-plan.txt';

  function DraftShell(): ReactElement {
    const { openChat } = useChatPanel();
    const navigate = useNavigate();
    return (
      <>
        <button
          type='button'
          onClick={() => openChat({ conversationId: 'welcome-tour' })}
        >
          Open chat
        </button>
        <button
          type='button'
          onClick={() =>
            openChat({ pin: { kind: 'order', id: '7', label: 'Order 7' } })
          }
        >
          Ask about order
        </button>
        <button type='button' onClick={() => openChat()}>
          Reopen chat
        </button>
        <button
          type='button'
          onClick={() =>
            openChat({ conversationId: 'welcome-tour', draft: 'Suggested' })
          }
        >
          Open with suggestion
        </button>
        <button type='button' onClick={() => void navigate(-1)}>
          Back
        </button>
        <Routes>
          <Route path='/chat' element={<ConversationWorkspace heading='' />} />
          <Route path='*' element={<div>Other page</div>} />
        </Routes>
        <ChatPanel />
      </>
    );
  }

  function renderDraftShell(phone: boolean): void {
    stubViewport(phone);
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(): void {}
        unobserve(): void {}
        disconnect(): void {}
      },
    );
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, phone ? 390 : 1440, 800),
    );
    const store = new PageDraftStore();
    render(
      <StrictMode>
        <TestI18nProvider runtime={runtime}>
          <MemoryRouter initialEntries={['/list', '/detail']}>
            <NavigationGuardProvider>
              <PageDraftStoreContext.Provider value={store}>
                <ChatProvider>
                  <DraftShell />
                </ChatProvider>
              </PageDraftStoreContext.Provider>
            </NavigationGuardProvider>
          </MemoryRouter>
        </TestI18nProvider>
      </StrictMode>,
    );
  }

  /** The one message box on screen; a closed panel keeps its own, hidden. */
  const box = (): HTMLElement =>
    screen.getByRole('textbox', { name: 'Message to the agent' });
  const composer = (): HTMLElement =>
    box().closest<HTMLElement>('[data-testid="chat-composer"]')!;
  const files = (): string[] =>
    [...composer().querySelectorAll('[data-file-status]')].map(
      (item) =>
        `${item.getAttribute('title')?.split(' · ')[0]}:${item.getAttribute('data-file-status')}`,
    );
  const settle = (): Promise<void> =>
    act(() => new Promise((resolve) => setTimeout(resolve, 30)));

  async function write({ text = TEXT, file = FILE } = {}): Promise<void> {
    await screen.findByRole('textbox', { name: 'Message to the agent' });
    if (text) fireEvent.change(box(), { target: { value: text } });
    if (!file) return;
    fireEvent.change(within(composer()).getByTestId('chat-attach-input'), {
      target: { files: [new File(['plan'], file, { type: 'text/plain' })] },
    });
    await waitFor(() => expect(files()).toEqual([`${file}:done`]));
  }

  async function expectDraft(text = TEXT, names = [FILE]): Promise<void> {
    await waitFor(() => {
      expect(box()).toHaveValue(text);
      expect(files()).toEqual(names.map((name) => `${name}:done`));
    });
    // Kept, not uploaded again, and never deleted from the server.
    expect(attachmentCalls.uploaded).toEqual(names);
    expect(attachmentCalls.discarded).toEqual([]);
  }

  async function closed(): Promise<void> {
    await waitFor(() => expect(screen.queryByTestId('chat-panel')).toBeNull());
  }

  async function chooseFromList(title: string): Promise<void> {
    fireEvent.click((await screen.findAllByText(title)).at(0)!);
    await settle();
  }

  const conversationTitle = (): string =>
    screen.getByTestId('conversation-header').textContent?.trim() ?? '';

  it.each(['the close button', 'Back'])(
    'stays when a phone closes the panel with %s and opens it again',
    async (way) => {
      renderDraftShell(true);
      fireEvent.click(screen.getByText('Open chat'));
      await write();
      await settle();
      if (way === 'Back') fireEvent.click(screen.getByText('Back'));
      else
        fireEvent.click(
          within(screen.getByTestId('chat-panel')).getByLabelText('Close'),
        );
      await closed();
      fireEvent.click(screen.getByText('Reopen chat'));
      await expectDraft();
    },
  );

  it('stays when a phone goes back to the list and opens the same conversation, but not another', async () => {
    renderDraftShell(true);
    fireEvent.click(screen.getByText('Open chat'));
    await screen.findByTestId('chat-panel');
    const title = conversationTitle();
    await write();
    // From the conversation itself, then from the one opened over the list.
    for (let round = 0; round < 2; round += 1) {
      fireEvent.click(screen.getByTestId('chat-history-button'));
      await settle();
      await chooseFromList(title);
      await expectDraft();
    }

    fireEvent.click(screen.getByTestId('chat-history-button'));
    await settle();
    await chooseFromList(OTHER);
    expect(box()).toHaveValue('');
    expect(files()).toEqual([]);
    await waitFor(() => expect(attachmentCalls.discarded).toHaveLength(1));
    fireEvent.click(screen.getByTestId('chat-history-button'));
    await settle();
    await chooseFromList(title);
    expect(box()).toHaveValue('');
  });

  it('stays when a phone moves it to the full page, goes to the list and opens the same conversation', async () => {
    renderDraftShell(true);
    fireEvent.click(screen.getByText('Open chat'));
    await screen.findByTestId('chat-panel');
    const title = conversationTitle();
    await write();
    fireEvent.click(screen.getByTestId('chat-open-page'));
    await closed();
    await expectDraft();
    fireEvent.click(screen.getByTestId('chat-history-button'));
    await settle();
    await chooseFromList(title);
    await expectDraft();

    fireEvent.click(screen.getByTestId('chat-history-button'));
    await settle();
    await chooseFromList(OTHER);
    expect(box()).toHaveValue('');
    expect(files()).toEqual([]);
  });

  it('uploads a file again, once, when the phone panel closed before it was uploaded', async () => {
    renderDraftShell(true);
    fireEvent.click(screen.getByText('Open chat'));
    await write({ file: '' });
    fireEvent.change(within(composer()).getByTestId('chat-attach-input'), {
      target: { files: [new File(['plan'], FILE, { type: 'text/plain' })] },
    });
    expect(files()).toEqual([`${FILE}:uploading`]);
    // Sent while it uploads: closing the panel first keeps the message, unsent.
    fireEvent.keyDown(box(), { key: 'Enter' });
    fireEvent.click(
      within(screen.getByTestId('chat-panel')).getByLabelText('Close'),
    );
    await closed();
    fireEvent.click(screen.getByText('Reopen chat'));
    await waitFor(() => expect(files()).toEqual([`${FILE}:done`]));
    expect(box()).toHaveValue(TEXT);
    expect(attachmentCalls.uploaded).toEqual([FILE, FILE]);
  });

  it('does not come back once it was sent, nor does the suggestion it started from', async () => {
    renderDraftShell(true);
    fireEvent.click(screen.getByText('Open with suggestion'));
    await screen.findByTestId('chat-panel');
    await waitFor(() => expect(box()).toHaveValue('Suggested'));
    fireEvent.keyDown(box(), { key: 'Enter' });
    await waitFor(() => expect(box()).toHaveValue(''));
    fireEvent.click(
      within(screen.getByTestId('chat-panel')).getByLabelText('Close'),
    );
    await closed();
    fireEvent.click(screen.getByText('Reopen chat'));
    await screen.findByTestId('chat-panel');
    await settle();
    expect(box()).toHaveValue('');
  });

  it.each([
    { carries: 'text and a file', text: TEXT, file: FILE },
    { carries: 'text alone', text: TEXT, file: '' },
    { carries: 'a file alone', text: '', file: FILE },
  ])(
    'moves between the panel and the full page and back with $carries',
    async ({ text, file }) => {
      const names = file ? [file] : [];
      renderDraftShell(false);
      fireEvent.click(screen.getByText('Open chat'));
      await write({ text, file });
      fireEvent.click(screen.getByText('Ask about order'));
      const carried = (): string[] =>
        [...composer().querySelectorAll('[data-chip]')].map(
          (chip) => chip.textContent ?? '',
        );
      expect(carried()).toEqual(['Order 7']);
      for (let round = 0; round < 2; round += 1) {
        fireEvent.click(screen.getByTestId('chat-open-page'));
        await screen.findByTestId('chat-page-dock');
        await settle();
        await expectDraft(text, names);
        fireEvent.click(screen.getByTestId('chat-page-dock'));
        await screen.findByText('Other page');
        await settle();
        await expectDraft(text, names);
        expect(carried()).toEqual(['Order 7']);
      }
      fireEvent.click(
        within(composer()).getByLabelText(/Order 7$/u, {
          selector: 'button[aria-label^="Remove"]',
        }),
      );
      expect(carried()).toEqual([]);
    },
  );
});
