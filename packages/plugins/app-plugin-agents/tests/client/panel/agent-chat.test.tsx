import { appResources } from './fixtures/i18n.js';
import { ConsultationCard } from '../../../client/panel/consultation-card.js';
import {
  ChatProvider,
  useChatContextSource,
  useChatPanel,
} from '../../../client/chat.js';
import {
  TestI18nProvider,
  createTestI18nRuntime,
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
import { useEffect, type ReactElement, type ReactNode } from 'react';
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LinkedChatPanel } from '../../../client/panel/linked-chat-panel.js';
import { ChatPanel } from '../../../client/panel/chat-panel.js';
import { ChatConversationPage } from '../../../client/panel/conversation-page.js';
import { MyConversations } from '../../../client/pages/chat/sessions.js';
import { ChatHistoryDialog } from '../../../client/panel/history-list.js';
import { measureFloatingClearance } from '../../../client/panel/floating-clearance.js';
import {
  AskAgentButton,
  ChatFloatingButton,
  ChatHeaderButton,
} from '../../../client/panel/launchers.js';
import enUS from '../../../client/locales/en-US.js';
import zhCN from '../../../client/locales/zh-CN.js';
import chatEnUS from '../../../client/locales/chat.en-US.js';
import chatZhCN from '../../../client/locales/chat.zh-CN.js';
import panelEnUS from '../../../client/locales/panel.en-US.js';
import panelZhCN from '../../../client/locales/panel.zh-CN.js';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import {
  pageComposer,
  patchConversation,
  resetChatDemo,
} from './fixtures/chat-client.js';

// The plugin's chat hooks need a server; the preview's in-memory stand-in answers in their place.
vi.mock('../../../client/chat.js', () => import('./fixtures/chat-client.js'));

vi.mock('@nocobase/app-client', async (original) => ({
  ...(await original<typeof import('@nocobase/app-client')>()),
  resolveAppUrl: (x: string) => x,
  // Unlinking is the only request the linked details make; the demo's stand-in answers it in memory.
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
afterEach(() => resetChatDemo());

const runtime = await createTestI18nRuntime({
  application: { namespace: '@nocobase/test-app', resources: appResources },
  namespaces: { '@nocobase/app-plugin-agents': enUS },
});

function Open({
  conversationId,
  hideEmptyIntro,
}: {
  readonly conversationId: string | null;
  readonly hideEmptyIntro?: boolean;
}): null {
  const { openChat } = useChatPanel();
  useEffect(
    () => openChat({ conversationId, hideEmptyIntro }),
    [openChat, conversationId, hideEmptyIntro],
  );
  return null;
}

function OpenHistoryButton(): ReactElement {
  const panel = useChatPanel();
  return (
    <ChatHeaderButton onOpen={() => panel.openChat({ view: 'history' })} />
  );
}

function Shell({
  children,
  path = '/',
}: {
  readonly children?: ReactNode;
  readonly path?: string;
}): ReactElement {
  return (
    <TestI18nProvider runtime={runtime}>
      <MemoryRouter initialEntries={[path]}>
        <ChatProvider conversationPath={(id) => `/chat/${id}`}>
          {children}
        </ChatProvider>
      </MemoryRouter>
    </TestI18nProvider>
  );
}

function renderPanel(
  conversationId: string | null,
  extra?: ReactNode,
): ReturnType<typeof render> {
  return render(
    <Shell>
      <Open conversationId={conversationId} />
      {extra}
      <div className='relative flex'>
        <main />
        <ChatPanel />
      </div>
    </Shell>,
  );
}

/**
 * jsdom has no layout: nothing lies under a point unless a test says so (`underPoint`), and nothing resizes. The
 * floating button measures both.
 */
let underPoint: () => Element[] = () => [];
Object.defineProperty(document, 'elementsFromPoint', {
  configurable: true,
  value: () => underPoint(),
});
if (!('ResizeObserver' in globalThis))
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    },
  );

/** jsdom lays nothing out: every element, the workspace included, is as wide as a test says until mocks are restored. */
function layOut(width: number): void {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    width,
    height: 800,
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: width,
    bottom: 800,
    toJSON: () => ({}),
  } as DOMRect);
}

describe('agent-chat locales', () => {
  const entries = (value: object, prefix = ''): [string, string][] =>
    Object.entries(value).flatMap(([key, child]): [string, string][] =>
      typeof child === 'string'
        ? [[`${prefix}${key}`, child]]
        : entries(child as object, `${prefix}${key}.`),
    );
  const keys = (value: object): string[] => entries(value).map(([key]) => key);

  it('lists the same keys in every language', () => {
    expect(keys(panelZhCN)).toEqual(keys(panelEnUS));
    expect(keys(chatZhCN).sort()).toEqual(keys(chatEnUS).sort());
  });

  it('gives a key the panel shares with the chat hooks one wording, and merges both into the plugin resources', () => {
    for (const [chat, panel, merged] of [
      [chatEnUS, panelEnUS, enUS],
      [chatZhCN, panelZhCN, zhCN],
    ] as const) {
      const shared = new Map(entries(chat));
      for (const [key, value] of entries(panel))
        if (shared.has(key))
          expect([key, value]).toEqual([key, shared.get(key)]);
      const all = new Map(entries(merged));
      for (const [key, value] of [...entries(chat), ...entries(panel)])
        expect([key, all.get(key)]).toEqual([key, value]);
    }
  });
});

describe('ChatPanel', () => {
  it.each([true, false])(
    'offers the empty-state settings link when access is %s',
    async (canRead) => {
      const previousUrl = window.location.href;
      window.history.replaceState(null, '', '?agents=none');
      vi.mocked(useCan).mockReturnValue({
        can: canRead,
        isPending: false,
        error: undefined,
        retry: vi.fn(),
      });
      try {
        renderPanel(null);
        const notice = await screen.findByTestId('chat-no-agent');
        expect(useCan).toHaveBeenCalledWith({
          resource: { type: 'page', id: 'settings.agents' },
          action: 'access',
        });
        const link = within(notice).queryByRole('link', {
          name: enUS.openAgentSettings,
        });
        if (canRead) expect(link).toHaveAttribute('href', '/settings/agents');
        else expect(link).not.toBeInTheDocument();
      } finally {
        window.history.replaceState(null, '', previousUrl);
        vi.mocked(useCan).mockReset();
      }
    },
  );

  it('shows a conversation: replies as Markdown, the context a message carried and a consultation', async () => {
    renderPanel('release-plan');
    const panel = await screen.findByTestId('chat-panel');
    expect(panel).toHaveAttribute('data-mode', 'docked');
    expect(
      within(panel).getByRole('heading', {
        name: 'Plan the onboarding release',
      }),
    ).toBeVisible();
    const log = within(panel).getByRole('log', { name: 'Messages' });
    expect(within(log).getByRole('table')).toBeVisible();
    expect(within(log).getByText('Onboarding')).toBeVisible();
    fireEvent.click(within(log).getByText('Consulted Coding agent'));
    expect(
      await within(log).findByText(
        'About an hour: the templates are done, the tests remain.',
      ),
    ).toBeVisible();
  });

  it('keeps the message list positioned, so absolutely placed content stays inside it', async () => {
    renderPanel('release-plan');
    const log = await screen.findByRole('log', { name: 'Messages' });
    const scroller = log.closest('.overflow-y-auto');
    expect(scroller).toHaveClass('relative');
  });

  it('sends a message and shows the agent at work', async () => {
    renderPanel('release-plan');
    const box = await screen.findByLabelText('Message to the agent');
    vi.useFakeTimers();
    try {
      await act(async () => {
        fireEvent.change(box, { target: { value: 'And the docs?' } });
        fireEvent.keyDown(box, { key: 'Enter' });
      });
      expect(screen.getByText('And the docs?')).toBeVisible();
      expect(
        screen.getByRole('button', { name: 'Stop', exact: true }),
      ).toBeVisible();
      expect(screen.queryByTestId('chat-live-steps')).toBeNull();
      const thinking = screen.getByText('Thinking…');
      const log = screen.getByRole('log', { name: 'Messages' });
      expect(log).toContainElement(thinking);
      const row = thinking.closest('li');
      expect(row?.parentElement?.lastElementChild).toBe(row);
      expect(row?.previousElementSibling).toHaveTextContent('And the docs?');
      expect(
        thinking
          .closest('[data-chat-feedback]')
          ?.querySelector('[data-slot="spinner"]'),
      ).toBeVisible();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1100);
      });
      expect(screen.getByText(/Here is what I would do/u)).toBeVisible();
      expect(screen.queryByText('Thinking…')).not.toBeInTheDocument();
      expect(box).toHaveValue('');
    } finally {
      vi.useRealTimers();
    }
  });

  it('drops a reply still on its way when the demo is reset', async () => {
    renderPanel('release-plan');
    const box = await screen.findByLabelText('Message to the agent');
    vi.useFakeTimers();
    try {
      fireEvent.change(box, { target: { value: 'And the docs?' } });
      fireEvent.keyDown(box, { key: 'Enter' });
      expect(screen.getByText('And the docs?')).toBeVisible();
      // As between two tests: the reply would start in the next test's conversations, and stream over the message
      // that next takes its sequence number.
      act(() => resetChatDemo());
      act(() => vi.advanceTimersByTime(1000));
      act(() => resetChatDemo());
      fireEvent.change(box, { target: { value: 'Again' } });
      fireEvent.keyDown(box, { key: 'Enter' });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(5000);
      });
      expect(screen.getByText('Again')).toBeVisible();
      expect(screen.getAllByText(/Here is what I would do/u)).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('uses shared Stop controls for managed Runner execution without a legacy steps panel', async () => {
    renderPanel('flaky-test');
    const stop = await screen.findByRole('button', {
      name: 'Stop',
      exact: true,
    });
    expect(screen.queryByTestId('chat-step-line')).toBeNull();
    expect(screen.queryByRole('list', { name: 'Steps' })).toBeNull();
    expect(
      screen.getByText(
        'The sign-in test fails about once in ten runs. Can you find out why?',
      ),
    ).toBeVisible();
    fireEvent.click(stop);
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Stop', exact: true }),
      ).toBeNull(),
    );
    expect(screen.getByLabelText('Message to the agent')).toBeEnabled();
    // The cancelled turn is said once, by a card in the log where its reply would be; nothing repeats it below.
    const log = screen.getByRole('log', { name: 'Messages' });
    const cards = document.querySelectorAll('[data-chat-part="reply-status"]');
    expect(cards).toHaveLength(1);
    const card = cards[0]!;
    expect(log).toContainElement(card as HTMLElement);
    expect(card).toHaveAttribute('data-status', 'cancelled');
    expect(card).toHaveTextContent(
      'CancelledSome actions may have completed. Check them before sending again.',
    );
    expect(document.querySelector('[data-chat-feedback]')).toBeNull();
  });

  it('includes explicitly requested page context as removable chips after New', async () => {
    function Page(): ReactElement {
      const item = { kind: 'issue', id: 'pm-12', label: 'PM-12 Tour' };
      useChatContextSource(item);
      return <AskAgentButton item={item} />;
    }
    renderPanel(null, <Page />);
    expect(screen.queryByTestId('chat-context-chips')).toBeNull();
    fireEvent.click(
      screen.getByRole('button', { name: 'Ask Agent', exact: true }),
    );
    const chips = await screen.findByTestId('chat-context-chips');
    expect(within(chips).getByText('PM-12 Tour')).toBeVisible();
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove context: PM-12 Tour' }),
    );
    await waitFor(() =>
      expect(screen.queryByTestId('chat-context-chips')).toBeNull(),
    );
  });

  it('shows the files a message was sent with: images open larger, other files download', async () => {
    renderPanel('flaky-test');
    const sent = await screen.findByTestId('chat-message-files');
    const link = within(sent).getByRole('link', { name: 'sign-in.log' });
    expect(link).toHaveAttribute('download', 'sign-in.log');
    fireEvent.click(
      within(sent).getByRole('button', { name: 'Preview test-report.png' }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByRole('img', { name: 'test-report.png' }),
    ).toBeVisible();
  });

  it('sends files dropped on the conversation with the next message', async () => {
    renderPanel('release-plan');
    const conversation = await screen.findByTestId('chat-conversation');
    const dataTransfer = {
      files: [new File(['log'], 'deploy.log', { type: 'text/plain' })],
      types: ['Files'],
    };
    fireEvent.dragEnter(conversation, { dataTransfer });
    expect(screen.getByTestId('chat-drop-zone')).toHaveTextContent(
      'Drop files to attach them',
    );
    fireEvent.drop(conversation, { dataTransfer });
    expect(screen.queryByTestId('chat-drop-zone')).toBeNull();
    const files = screen.getByTestId('chat-composer-files');
    expect(within(files).getByText('deploy.log')).toBeVisible();
    fireEvent.click(screen.getByTestId('chat-send'));
    const log = screen.getByRole('log', { name: 'Messages' });
    // The sent message may render again as the reply arrives, so wait on the link as it is, not one found earlier.
    await waitFor(() =>
      expect(
        within(log).getByRole('link', { name: 'deploy.log' }),
      ).toBeVisible(),
    );
  });

  it('opens the history, filters archived conversations, and opens one', async () => {
    renderPanel('welcome-tour');
    fireEvent.click(await screen.findByTestId('chat-history-button'));
    const history = await screen.findByTestId('chat-history');
    expect(
      within(history).getByText('Fix the flaky sign-in test'),
    ).toBeVisible();
    expect(within(history).queryByText('Release notes draft')).toBeNull();
    // Rows carry no label of where the conversation was started; the source stays a filter only.
    const asked = within(history)
      .getByText('Summarize PM-12 Welcome tour')
      .closest('li')!;
    expect(within(asked).queryByText('Ask Agent')).toBeNull();
    // Archived is a toggle at the bottom of the list, not a tab.
    const archived = within(history).getByTestId('chat-history-archived');
    expect(archived).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(archived);
    expect(archived).toHaveAttribute('aria-pressed', 'true');
    expect(
      await within(history).findByText('Release notes draft'),
    ).toBeVisible();
    fireEvent.click(within(history).getByText('Release notes draft'));
    expect(
      await screen.findByRole('heading', { name: 'Release notes draft' }),
    ).toBeVisible();
    // The run failed before replying: a card in place of a reply, and the agent cannot answer now.
    const failure = screen
      .getByText('Reply failed')
      .closest<HTMLElement>('[data-chat-part="run-failure"]')!;
    expect(failure).toHaveTextContent('Reply failed');
    expect(
      within(failure).getByRole('button', { name: 'View run log' }),
    ).toBeVisible();
    expect(screen.getByTestId('chat-offline')).toHaveTextContent(
      'Release manager has no runtime online right now',
    );
  });

  it('chooses the agent of a new conversation in the composer, then shows it read-only', async () => {
    renderPanel(null);
    // The composer's toolbar holds the choice, as on the full page; the panel's header stays one row without it.
    const picker = await within(
      await screen.findByTestId('chat-composer'),
    ).findByTestId('chat-agent-picker');
    expect(
      within(screen.getByTestId('conversation-header')).queryByTestId(
        'chat-agent-picker',
      ),
    ).toBeNull();
    expect(picker).toHaveTextContent('Assistant');
    // Compact: the availability is in its name.
    expect(picker).toHaveAccessibleName(
      'Agent: Assistant, Online; choose another',
    );
    // Before the first message the header names no agent: the picker chooses it.
    expect(screen.queryByTestId('chat-agent')).toBeNull();
    await userEvent.click(picker);
    // A flat list of names with no headings; one that cannot answer now stays listed, disabled, saying why.
    const coding = await screen.findByRole('menuitem', {
      name: /Coding agent/u,
    });
    const menu = screen.getByRole('menu');
    expect(within(menu).queryByRole('searchbox')).toBeNull();
    expect(menu.querySelector('[data-slot="dropdown-menu-label"]')).toBeNull();
    const offline = within(menu).getByRole('menuitem', {
      name: /Release manager/u,
    });
    expect(offline).toHaveAttribute('aria-disabled', 'true');
    expect(offline).toHaveTextContent('No runtime online, cannot be chosen');
    fireEvent.click(coding);
    await waitFor(() =>
      expect(screen.getByTestId('chat-agent-picker')).toHaveTextContent(
        'Coding agent',
      ),
    );
    const box = screen.getByLabelText('Message to the agent');
    fireEvent.change(box, { target: { value: 'Fix the build' } });
    fireEvent.click(screen.getByTestId('chat-send'));
    expect(
      await screen.findByRole('heading', { name: 'Fix the build' }),
    ).toBeVisible();
    // The conversation's agent is its identity: read-only in the composer's toolbar, with no picker left.
    const named = await screen.findByTestId('chat-agent');
    expect(named).toHaveTextContent('Coding agent');
    expect(named.closest('[data-testid="chat-composer"]')).not.toBeNull();
    expect(
      within(screen.getByTestId('conversation-header')).queryByTestId(
        'chat-agent',
      ),
    ).toBeNull();
    expect(screen.queryByTestId('chat-agent-picker')).toBeNull();
  });

  it('starts a new conversation with the default agent', async () => {
    renderPanel(null);
    expect(
      await screen.findByText('What can Assistant do for you?'),
    ).toBeVisible();
    const box = screen.getByLabelText('Message to the agent');
    fireEvent.change(box, { target: { value: 'Hello there' } });
    fireEvent.click(screen.getByTestId('chat-send'));
    expect(
      await screen.findByRole('heading', { name: 'Hello there' }),
    ).toBeVisible();
  });

  it('leaves out the introduction of a new conversation when the page asks it to', async () => {
    const panel = (hideEmptyIntro: boolean) => (
      <Shell>
        <Open conversationId={null} hideEmptyIntro={hideEmptyIntro} />
        <ChatPanel />
      </Shell>
    );
    const { rerender } = render(panel(true));
    const box = await screen.findByLabelText('Message to the agent');
    expect(box).toHaveValue('');
    expect(screen.queryByText('What can Assistant do for you?')).toBeNull();
    expect(screen.queryByText(/goes along as context/u)).toBeNull();
    // Opening a new conversation without the option brings the introduction back.
    rerender(panel(false));
    expect(
      await screen.findByText('What can Assistant do for you?'),
    ).toBeVisible();
  });
});

describe('ChatPanel modes and layout', () => {
  afterEach(() => window.history.replaceState(null, '', '/'));

  it('lists online and runner conversations together and allows choosing a runner for a draft', async () => {
    renderPanel(null);
    const panel = await screen.findByTestId('chat-panel');
    fireEvent.click(within(panel).getByTestId('chat-history-button'));
    const history = await within(panel).findByTestId('chat-history');
    expect(
      await within(history).findByText('Fix the flaky sign-in test'),
    ).toBeVisible();
    expect(
      within(history).getByText('Plan the onboarding release'),
    ).toBeVisible();
    // A Chat Agent finds its own conversations, kept by their model rather than an agent id.
    await userEvent.click(within(history).getByTestId('conversation-filters'));
    await userEvent.click(
      await screen.findByTestId('conversation-filter-agent'),
    );
    await userEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Fast model' }),
    );
    // The choice closes the menu, and the button says one filter is set.
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    expect(
      within(history).getByTestId('conversation-filters'),
    ).toHaveTextContent('1');
    await waitFor(() =>
      expect(
        within(history).queryByText('Fix the flaky sign-in test'),
      ).toBeNull(),
    );
    expect(
      within(history).getByText('Plan the onboarding release'),
    ).toBeVisible();
    fireEvent.click(
      within(panel).getByRole('button', { name: 'New conversation' }),
    );
    const box = within(panel).getByLabelText('Message to the agent');
    fireEvent.change(box, { target: { value: 'Review this change' } });
    await userEvent.click(within(panel).getByTestId('chat-agent-picker'));
    fireEvent.click(
      await screen.findByRole('menuitem', { name: /Coding agent/u }),
    );
    await waitFor(() =>
      expect(within(panel).getByTestId('chat-agent-picker')).toHaveTextContent(
        'Coding agent',
      ),
    );
    expect(box).toHaveValue('Review this change');
  });

  it('starts a new conversation with the default agent and offers every agent, with no switch between kinds', async () => {
    renderPanel(null);
    const panel = await screen.findByTestId('chat-panel');
    const picker = await within(panel).findByTestId('chat-agent-picker');
    // The person's default is a Coding Agent; a Chat Agent is one pick away in the same list.
    await waitFor(() => expect(picker).toHaveTextContent('Assistant'));
    expect(within(panel).queryByTestId('chat-mode-switch')).toBeNull();
    expect(
      within(panel).getByTestId('conversation-header').childElementCount,
    ).toBe(1);
    expect(within(panel).queryByTestId('chat-web-search-toggle')).toBeNull();
    await userEvent.click(picker);
    fireEvent.click(
      await screen.findByRole('menuitem', { name: /Fast model/u }),
    );
    await waitFor(() => expect(picker).toHaveTextContent('Fast model'));
    // What the conversation can do follows the agent chosen.
    expect(
      within(panel).getByTestId('chat-web-search-toggle'),
    ).toBeInTheDocument();
    fireEvent.click(within(panel).getByTestId('chat-history-button'));
    const history = await within(panel).findByTestId('chat-history-header');
    expect(within(history).queryByTestId('chat-mode-switch')).toBeNull();
    const listNew = within(history).getByTestId('chat-new-conversation');
    expect(listNew).toHaveAttribute('title', 'New conversation');
    expect(listNew.querySelector('svg')).toHaveClass('lucide-plus');
  });

  it('starts the history with its search and filters, ends it with the archived toggle, and says so in one line when empty', async () => {
    renderPanel('release-plan');
    fireEvent.click(await screen.findByTestId('chat-history-button'));
    const history = await screen.findByTestId('chat-history');
    const archived = within(history).getByTestId('chat-history-archived');
    expect(history.lastElementChild).toContainElement(archived);
    expect(within(history).queryByRole('tab')).toBeNull();
    fireEvent.change(within(history).getByLabelText('Search conversations'), {
      target: { value: 'nothing like this' },
    });
    const empty = await within(history).findByTestId('chat-history-empty');
    expect(empty.tagName).toBe('P');
    expect(empty).toHaveTextContent('No conversation matches');
  });

  it('puts the conversation list on the left while covering the content, and docks again on another page', async () => {
    function Elsewhere(): ReactElement {
      const navigate = useNavigate();
      return (
        <button type='button' onClick={() => void navigate('/other')}>
          Go elsewhere
        </button>
      );
    }
    renderPanel('welcome-tour', <Elsewhere />);
    const panel = await screen.findByTestId('chat-panel');
    const newButton = await within(panel).findByTestId('chat-new-conversation');
    const header = newButton.closest('header')!;
    // Every New conversation button shows a plus and names itself on hover.
    expect(newButton).toHaveAttribute('title', 'New conversation');
    expect(newButton.querySelector('svg')).toHaveClass('lucide-plus');
    // One row and nothing under it: the agent and its runner are named in the composer, the runner as its menu.
    expect(header.childElementCount).toBe(1);
    expect(within(header).queryByTestId('chat-agent')).toBeNull();
    expect(within(header).queryByTestId('conversation-runner')).toBeNull();
    expect(
      within(within(panel).getByTestId('chat-composer')).getByTestId(
        'chat-runner-menu',
      ),
    ).toHaveTextContent('Dev machine');
    const headerButtons = within(header).getAllByRole('button');
    expect(
      headerButtons.map((button) => button.getAttribute('aria-label')),
    ).toEqual([
      // One row: the title (rename) first, then the controls; the conversation's choices are in the composer.
      null,
      'New conversation',
      'Conversations',
      'Open full screen',
      'Full width',
      'More',
      'Close',
    ]);
    fireEvent.click(within(panel).getByTestId('chat-expand'));
    await waitFor(() => expect(panel).toHaveAttribute('data-mode', 'expanded'));
    expect(within(panel).getByTestId('chat-history-header')).toHaveTextContent(
      'Conversations',
    );
    expect(within(panel).getByText('Fix the flaky sign-in test')).toBeVisible();
    expect(
      within(panel).getByRole('heading', {
        name: 'Summarize PM-12 Welcome tour',
      }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Go elsewhere' }));
    await waitFor(() => expect(panel).toHaveAttribute('data-mode', 'docked'));
  });

  it('shows what a chip carries, in the composer and under a sent message', async () => {
    function Page(): ReactElement {
      const item = { kind: 'issue', id: 'pm-12', label: 'PM-12 Tour' };
      useChatContextSource(item);
      return <AskAgentButton item={item} />;
    }
    renderPanel('release-plan', <Page />);
    fireEvent.click(
      await screen.findByRole('button', { name: 'Ask Agent', exact: true }),
    );
    const chip = await screen.findByRole('button', {
      name: 'Show context: PM-12 Tour',
    });
    fireEvent.click(chip);
    const preview = await screen.findByTestId('chat-context-preview');
    expect(
      within(preview).getByRole('heading', { name: 'Context: PM-12 Tour' }),
    ).toBeVisible();
    expect(preview).toHaveTextContent('"id": "pm-12"');
    fireEvent.keyDown(preview, { key: 'Escape' });
    await waitFor(() =>
      expect(screen.queryByTestId('chat-context-preview')).toBeNull(),
    );
    // Ask agent started a new conversation; the sent message's context is in the one before it.
    fireEvent.click(screen.getByTestId('chat-history-button'));
    fireEvent.click(
      await within(screen.getByTestId('chat-history')).findByText(
        'Plan the onboarding release',
      ),
    );
    fireEvent.click(
      await screen.findByRole('button', { name: 'Show context: Onboarding' }),
    );
    const sent = await screen.findByTestId('chat-context-preview');
    expect(sent).toHaveTextContent('"title": "Onboarding"');
  });

  it('starts the next new conversation with the agent last used, also after a reload', async () => {
    const first = renderPanel(null);
    await userEvent.click(await screen.findByTestId('chat-agent-picker'));
    fireEvent.click(
      await screen.findByRole('menuitem', { name: /Coding agent/u }),
    );
    const box = screen.getByLabelText('Message to the agent');
    fireEvent.change(box, { target: { value: 'Fix the build' } });
    fireEvent.click(screen.getByTestId('chat-send'));
    expect(
      await screen.findByRole('heading', { name: 'Fix the build' }),
    ).toBeVisible();
    fireEvent.click(screen.getByTestId('chat-new-conversation'));
    await waitFor(() =>
      expect(screen.getByTestId('chat-agent-picker')).toHaveTextContent(
        'Coding agent',
      ),
    );
    first.unmount();
    renderPanel(null);
    expect(await screen.findByTestId('chat-agent-picker')).toHaveTextContent(
      'Coding agent',
    );
  });

  it('takes the focus as it opens, so Escape closes it', async () => {
    renderPanel(null);
    const panel = await screen.findByTestId('chat-panel');
    await waitFor(() =>
      expect(panel).toContainElement(document.activeElement as HTMLElement),
    );
    fireEvent.keyDown(document.activeElement ?? panel, { key: 'Escape' });
    await waitFor(() => expect(panel).not.toBeVisible());
  });
});

describe('launchers', () => {
  it('opens and closes the panel from the header button', async () => {
    render(
      <Shell>
        <ChatHeaderButton />
        <ChatPanel />
      </Shell>,
    );
    const button = screen.getByTestId('chat-header-button');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(button);
    expect(await screen.findByTestId('chat-panel')).toBeVisible();
    expect(button).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(button);
    await waitFor(() =>
      expect(screen.getByTestId('chat-panel')).not.toBeVisible(),
    );
  });

  it('hides the floating button while the panel is open', async () => {
    render(
      <Shell>
        <ChatFloatingButton />
        <ChatPanel />
      </Shell>,
    );
    fireEvent.click(screen.getByTestId('chat-floating-button'));
    expect(await screen.findByTestId('chat-panel')).toBeVisible();
    expect(screen.queryByTestId('chat-floating-button')).toBeNull();
  });

  it('keeps the floating button off a composer: above it, or hidden when it cannot clear it', () => {
    const composer = document.createElement('div');
    composer.setAttribute('data-floating-avoid', '');
    const field = document.createElement('textarea');
    composer.append(field);
    document.body.append(composer);
    underPoint = () => [field, composer];
    const height = window.innerHeight;
    const place = (top: number, size: number): void => {
      composer.getBoundingClientRect = () =>
        ({ top, height: size, bottom: top + size }) as DOMRect;
    };
    try {
      // Under the button's resting place, though not pinned: the button rises above its top edge.
      place(height - 150, 150);
      expect(measureFloatingClearance(null)).toBe(150);
      // Taller than half the screen: no place above it, so the button hides.
      place(height - 500, 500);
      expect(measureFloatingClearance(null)).toBeNull();
    } finally {
      underPoint = () => [];
      composer.remove();
    }
  });

  it('pins the page’s object and puts a draft into the composer', async () => {
    render(
      <Shell>
        <AskAgentButton
          item={{ kind: 'issue', id: 'pm-12', label: 'PM-12 Tour' }}
          draft='Summarize this issue.'
          newConversation
        />
        <ChatPanel />
      </Shell>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Ask Agent' }));
    expect(await screen.findByLabelText('Message to the agent')).toHaveValue(
      'Summarize this issue.',
    );
    expect(screen.getByTestId('chat-context-chips')).toHaveTextContent(
      'PM-12 Tour',
    );
  });
});

describe('My conversations after a page opened the panel with only its context', () => {
  it('shows the introduction when starting a new conversation there', async () => {
    render(
      <Shell path='/chat?draft=1'>
        <Open conversationId={null} hideEmptyIntro />
        <Routes>
          <Route path='/chat' element={<MyConversations />} />
        </Routes>
      </Shell>,
    );
    expect(
      await screen.findByText('What can Assistant do for you?'),
    ).toBeVisible();
    expect(screen.getByLabelText('Message to the agent')).toHaveValue('');
  });
});

describe('the Agent button on My conversations', () => {
  it('opens a new conversation and focuses its message box when only the list shows', async () => {
    function Where(): ReactElement {
      return <p data-testid='where'>{useLocation().search}</p>;
    }
    render(
      <Shell path='/chat'>
        <Routes>
          <Route path='/chat' element={<MyConversations />} />
        </Routes>
        <Where />
      </Shell>,
    );
    await screen.findByTestId('session-list');
    expect(screen.queryByLabelText('Message to the agent')).toBeNull();
    await waitFor(() => expect(pageComposer.current?.readOnly).toBe(false));
    act(() => pageComposer.current?.focus());
    await waitFor(() =>
      expect(screen.getByLabelText('Message to the agent')).toHaveFocus(),
    );
    expect(screen.getByTestId('where')).toHaveTextContent('?draft=1');
  });

  it('only focuses the message box where it already shows beside the list, keeping the address and history', async () => {
    layOut(1300);
    const entries: string[] = [];
    function Where(): ReactElement {
      const location = useLocation();
      useEffect(() => {
        entries.push(location.key);
      }, [location.key]);
      return <p data-testid='where'>{location.search}</p>;
    }
    render(
      <Shell path='/chat?draft=1'>
        <Routes>
          <Route path='/chat' element={<MyConversations />} />
        </Routes>
        <Where />
      </Shell>,
    );
    const box = await screen.findByLabelText('Message to the agent');
    await waitFor(() => expect(pageComposer.current?.readOnly).toBe(false));
    act(() => pageComposer.current?.focus());
    await waitFor(() => expect(box).toHaveFocus());
    expect(screen.getByTestId('where')).toHaveTextContent('?draft=1');
    expect(entries).toHaveLength(1);
    vi.restoreAllMocks();
  });
});

describe('My conversations at an address naming no conversation', () => {
  afterEach(() => vi.restoreAllMocks());

  /** Home, then the page, as the navigation opens it. */
  function enter(address: string): void {
    function Bar(): ReactElement {
      const location = useLocation();
      const navigate = useNavigate();
      return (
        <>
          <p data-testid='where'>{location.pathname + location.search}</p>
          <button onClick={() => void navigate(address)}>Enter</button>
          <button onClick={() => void navigate(-1)}>Back</button>
        </>
      );
    }
    render(
      <Shell path='/orders'>
        <Bar />
        <Routes>
          <Route path='/orders' element={null} />
          <Route path='/chat' element={<MyConversations />} />
        </Routes>
      </Shell>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Enter' }));
  }
  const where = (): HTMLElement => screen.getByTestId('where');
  const each = (patch: Parameters<typeof patchConversation>[1]): void => {
    for (const id of [
      'flaky-test',
      'release-follow-up',
      'release-plan',
      'welcome-tour',
    ])
      patchConversation(id, patch);
  };

  it('opens the latest conversation in place of the address, so Back leaves the page', async () => {
    layOut(1300);
    enter('/chat');
    await waitFor(() =>
      expect(where()).toHaveTextContent('/chat?conversation=flaky-test'),
    );
    expect(
      within(await screen.findByTestId('conversation-header')).getByText(
        'Fix the flaky sign-in test',
      ),
    ).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(where()).toHaveTextContent(/^\/orders$/u);
  });

  it('prefers the latest conversation that needs the viewer', async () => {
    layOut(800);
    for (const id of ['welcome-tour', 'release-plan'])
      patchConversation(id, (item) => ({
        ...item,
        needsYou: { reason: 'reply', seq: 1 },
      }));
    enter('/chat');
    await waitFor(() =>
      expect(where()).toHaveTextContent('/chat?conversation=release-plan'),
    );
  });

  it('opens a new conversation when there is none', async () => {
    layOut(1300);
    each((item) => ({ ...item, archivedAt: item.lastMessageAt }));
    enter('/chat');
    await waitFor(() => expect(where()).toHaveTextContent('/chat?draft=1'));
    expect(await screen.findByLabelText('Message to the agent')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(where()).toHaveTextContent(/^\/orders$/u);
  });

  it.each([
    ['the list on a phone', 390, '/chat'],
    ['a named conversation', 1300, '/chat?conversation=welcome-tour'],
    ['a new conversation', 1300, '/chat?draft=1'],
  ])('keeps %s', async (_name, width, address) => {
    layOut(width);
    enter(address);
    await screen.findAllByTestId('session-row');
    await act(async () => {});
    expect(where().textContent).toBe(address);
  });
});

describe('ChatConversationPage', () => {
  it('shows one conversation with its title and agent', async () => {
    render(
      <Shell path='/chat/flaky-test'>
        <Routes>
          <Route
            path='/chat/:conversationId'
            element={
              <ChatConversationPage
                conversationId='flaky-test'
                newConversationPath='/'
              />
            }
          />
        </Routes>
      </Shell>,
    );
    const page = await screen.findByTestId('chat-page');
    expect(
      within(page).getByRole('heading', {
        level: 1,
        name: 'Fix the flaky sign-in test',
      }),
    ).toBeVisible();
    expect(within(page).getByTestId('chat-page-agent')).toHaveTextContent(
      'Coding agent',
    );
    expect(within(page).queryByTestId('chat-mode')).toBeNull();
  });

  it('lists the conversations in a dialog for a page', async () => {
    const onOpen = vi.fn();
    render(
      <Shell>
        <ChatHistoryDialog open onOpenChange={() => {}} onOpen={onOpen} />
      </Shell>,
    );
    const dialog = await screen.findByTestId('chat-history-dialog');
    await act(async () => {
      fireEvent.click(within(dialog).getByText('Plan the onboarding release'));
    });
    expect(onOpen).toHaveBeenCalledWith('release-plan');
  });
});

it.each(['en-US', 'zh-CN'])(
  'renders a historical consultation with plans in %s without a quantity prompt',
  async (locale) => {
    const cardRuntime = await createTestI18nRuntime({
      application: { namespace: '@nocobase/test-app', resources: appResources },
      namespaces: {
        '@nocobase/app-plugin-agents': {
          'en-US': () => Promise.resolve({ default: enUS }),
          'zh-CN': () => Promise.resolve({ default: zhCN }),
        },
      },
    });
    await cardRuntime.changeLanguage(locale);
    render(
      <TestI18nProvider runtime={cardRuntime}>
        <ConsultationCard
          notice={{
            code: 'consultation',
            callId: 'historic',
            agentId: 'agent',
            agentName: 'Review agent',
            runId: null,
            question: 'Review this change',
            answer: 'The change is ready.',
            state: 'completed',
            error: null,
            usage: { inputTokens: 1840, outputTokens: 212 },
          }}
        />
      </TestI18nProvider>,
    );
    fireEvent.click(
      screen.getByTestId('chat-consultation').querySelector('button')!,
    );
    expect(await screen.findByText('The change is ready.')).toBeVisible();
    expect(screen.getByText(/1,840/)).toBeVisible();
    expect(
      screen.queryByText(/Proposed .*plans|提出了.*计划/u),
    ).not.toBeInTheDocument();
  },
);

it('uses the linked panel independently with default generic details and a return to its list', async () => {
  render(
    <Shell>
      <Open conversationId='welcome-tour' />
      <LinkedChatPanel />
    </Shell>,
  );
  const panel = await screen.findByTestId('chat-panel');
  fireEvent.click(
    await within(panel).findByRole('button', { name: 'Show details' }),
  );
  const details = await screen.findByTestId('chat-conversation-details');
  expect(details).toBeVisible();
  // Off a phone the details cover only the conversation pane: rendered inside the panel, not portaled over the page.
  expect(details).toHaveAttribute('data-placement', 'pane');
  expect(panel.contains(details)).toBe(true);
  // Its overlay covers only the pane and a press on it closes the details.
  const overlay = panel.querySelector('[data-slot="sheet-overlay"]');
  expect(overlay).not.toBeNull();
  await userEvent.click(overlay!);
  await waitFor(() =>
    expect(screen.queryByTestId('chat-conversation-details')).toBeNull(),
  );
  fireEvent.click(
    await within(panel).findByRole('button', { name: 'Show details' }),
  );
  await screen.findByTestId('chat-conversation-details');
  fireEvent.click(
    within(screen.getByTestId('chat-conversation-details')).getByRole(
      'button',
      { name: 'Close' },
    ),
  );
  fireEvent.click(within(panel).getByRole('button', { name: 'Back to list' }));
  const list = await within(panel).findByTestId('session-list');
  expect(list).toBeVisible();
  fireEvent.click(
    within(list).getByRole('button', { name: 'New conversation' }),
  );
  const header = await within(panel).findByTestId('conversation-header');
  expect(
    within(header).queryByRole('button', { name: 'New conversation' }),
  ).toBeNull();
  expect(within(header).getByRole('button', { name: 'Close' })).toBeVisible();
});

it('creates an empty conversation in an independent linked panel and deletes an existing one once', async () => {
  render(
    <Shell>
      <OpenHistoryButton />
      <LinkedChatPanel />
    </Shell>,
  );

  fireEvent.click(screen.getByTestId('chat-header-button'));
  const panel = await screen.findByTestId('chat-panel');
  const list = await within(panel).findByTestId('session-list');
  expect(list).toBeVisible();
  fireEvent.click(
    within(list).getByRole('button', { name: 'New conversation' }),
  );

  expect(
    await within(panel).findByRole('heading', { name: 'New conversation' }),
  ).toBeVisible();
  const header = within(panel).getByTestId('conversation-header');
  // A new conversation's header in the panel: ← list · New conversation · expand · ×.
  expect(
    within(header)
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label'))
      .filter(Boolean),
  ).toEqual(['Back to list', 'Full width', 'Close']);

  fireEvent.click(within(header).getByRole('button', { name: 'Back to list' }));
  const existingConversation = panel.querySelector<HTMLElement>(
    '[data-conversation="welcome-tour"]',
  );
  expect(existingConversation).not.toBeNull();
  // The row's open button covers it; its actions sit beside the button.
  fireEvent.click(within(existingConversation!).getByTestId('session-row'));
  fireEvent.click(within(panel).getByRole('button', { name: 'More' }));
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }));

  const dialogs = await screen.findAllByRole('alertdialog');
  expect(dialogs).toHaveLength(1);
  expect(
    within(dialogs[0]!).getByRole('button', { name: 'Cancel' }),
  ).toBeVisible();
  expect(
    within(dialogs[0]!).getByRole('button', { name: 'Delete' }),
  ).toBeVisible();
});

it.each([
  ['a Runner conversation', 'welcome-tour', true],
  ['an online agent conversation', 'release-plan', false],
] as const)(
  'shows the runner only for %s, and never an unbound placeholder',
  async (_label, conversationId, runner) => {
    render(
      <Shell>
        <Open conversationId={conversationId} />
        <LinkedChatPanel />
      </Shell>,
    );
    const panel = await screen.findByTestId('chat-panel');
    const header = await within(panel).findByTestId('conversation-header');
    // Only a Runner conversation names its agent under the title; the composer names an online one's.
    if (runner) await within(header).findByTestId('chat-agent');
    else {
      await within(header).findByText('Plan the onboarding release');
      expect(within(header).queryByTestId('chat-agent')).toBeNull();
    }
    if (runner) {
      const chip = within(header).getByTestId('conversation-runner');
      expect(chip).toHaveTextContent('Dev machine');
      expect(chip).toHaveAttribute('data-status', 'online');
    } else
      expect(within(header).queryByTestId('conversation-runner')).toBeNull();
    // A Runner conversation's composer names its agent too, fixed; the runtime has its own control there.
    const composer = within(panel).getByTestId('chat-composer');
    if (runner)
      expect(within(composer).getByTestId('chat-agent')).toBeVisible();
    expect(within(composer).queryByTestId('conversation-runner')).toBeNull();
    fireEvent.click(
      within(panel).getByRole('button', { name: 'Show details' }),
    );
    const details = await screen.findByTestId('chat-conversation-details');
    if (runner) {
      expect(details).toHaveTextContent('Dev machine');
      // Every Runner conversation of the demo drives linked tasks.
      expect(
        details.querySelector('[data-association-kind="issue"]'),
      ).not.toBeNull();
    } else {
      expect(within(details).queryByText('Runtime')).toBeNull();
      expect(details.querySelector('[data-association-kind]')).toBeNull();
    }
    expect(document.body).not.toHaveTextContent(/Unbound|尚未绑定/u);
  },
);
