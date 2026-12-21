import { appResources } from './fixtures/i18n.js';
import { ChatProvider, useChatPanel } from '../../../client/chat.js';
import {
  TestI18nProvider,
  createTestI18nRuntime,
} from '@nocobase/i18n/testing';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { useEffect, type ReactElement, type ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ChatWorkspace } from '../../../client/panel/workspace.js';
import { PanelWorkspace } from '../../../client/panel/linked-chat-panel.js';
import {
  workspaceLayout,
  useChatWorkspace,
} from '../../../client/panel/workspace-layout.js';
import enUS from '../../../client/locales/en-US.js';
import { patchConversation, resetChatDemo } from './fixtures/chat-client.js';

vi.mock('../../../client/chat.js', () => import('./fixtures/chat-client.js'));
vi.mock('@nocobase/app-client', async (original) => ({
  ...(await original<typeof import('@nocobase/app-client')>()),
  resolveAppUrl: (x: string) => x,
  useApiClient: (await import('./fixtures/app-client.js')).useApiClient,
}));
vi.mock('../../../client/panel/use-conversation-usage.js', () => ({
  useConversationUsage: () => ({ data: undefined }),
}));

const runtime = await createTestI18nRuntime({
  application: { namespace: '@nocobase/test-app', resources: appResources },
  namespaces: { '@nocobase/app-plugin-agents': enUS },
});

/** jsdom lays nothing out: the workspace's own width is what these tests say it is. */
let width = 1200;
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    () =>
      ({
        width,
        height: 800,
        x: 0,
        y: 0,
        top: 0,
        left: 0,
        right: width,
        bottom: 800,
        toJSON: () => ({}),
      }) as DOMRect,
  );
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    },
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  resetChatDemo();
});

function Shell({ children }: { readonly children: ReactNode }): ReactElement {
  return (
    <TestI18nProvider runtime={runtime}>
      <MemoryRouter>
        <ChatProvider>{children}</ChatProvider>
      </MemoryRouter>
    </TestI18nProvider>
  );
}

function Page({
  view = 'conversation',
}: {
  readonly view?: 'list' | 'conversation';
}): ReactElement {
  return (
    <ChatWorkspace
      conversationId='welcome-tour'
      view={view}
      onOpen={() => undefined}
      onNew={() => undefined}
      onBack={() => undefined}
    />
  );
}

function OpenInPanel(): null {
  const { openChat } = useChatPanel();
  useEffect(() => openChat({ conversationId: 'welcome-tour' }), [openChat]);
  return null;
}

const headerButtons = (scope: HTMLElement): (string | null)[] =>
  within(within(scope).getByTestId('conversation-header'))
    .getAllByRole('button')
    .map((button) => button.getAttribute('aria-label'))
    .filter(Boolean);

describe('chat workspace layout by its own width', () => {
  it('names the layout for a width', () => {
    expect(workspaceLayout(390)).toBe('narrow');
    expect(workspaceLayout(639)).toBe('narrow');
    expect(workspaceLayout(640)).toBe('medium');
    expect(workspaceLayout(999)).toBe('medium');
    expect(workspaceLayout(1000)).toBe('wide');
  });

  it('shows the list or the conversation, never both, when narrow', async () => {
    width = 390;
    const view = render(
      <Shell>
        <Page view='list' />
      </Shell>,
    );
    const root = await screen.findByTestId('chat-workspace');
    expect(root).toHaveAttribute('data-layout', 'narrow');
    expect(screen.getByTestId('session-list')).toBeVisible();
    expect(screen.queryByTestId('session-conversation')).toBeNull();
    view.rerender(
      <Shell>
        <Page view='conversation' />
      </Shell>,
    );
    expect(await screen.findByTestId('session-conversation')).toBeVisible();
    expect(screen.getByTestId('session-list')).not.toBeVisible();
    // A page has no Close or Expand; "← list" only because it is narrow.
    expect(headerButtons(root)[0]).toBe('Back to list');
    expect(headerButtons(root)).not.toContain('Close');
  });

  it('puts the list beside the conversation with the details as a sheet when medium', async () => {
    width = 800;
    render(
      <Shell>
        <Page />
      </Shell>,
    );
    const root = await screen.findByTestId('chat-workspace');
    expect(root).toHaveAttribute('data-layout', 'medium');
    expect(screen.getByTestId('session-list')).toBeVisible();
    expect(await screen.findByTestId('session-conversation')).toBeVisible();
    expect(headerButtons(root)).not.toContain('Back to list');
    expect(screen.queryByTestId('chat-conversation-details')).toBeNull();
    fireEvent.click(within(root).getByRole('button', { name: 'Show details' }));
    expect(
      await screen.findByTestId('chat-conversation-details'),
    ).toHaveAttribute('data-placement', 'pane');
    // The list folds to a rail and back.
    fireEvent.click(screen.getByTestId('session-list-fold'));
    expect(screen.queryByTestId('session-list')).toBeNull();
    fireEvent.click(screen.getByTestId('session-list-unfold'));
    expect(screen.getByTestId('session-list')).toBeVisible();
  });

  it('shows the details beside the conversation when wide, once asked for', async () => {
    width = 1300;
    render(
      <Shell>
        <Page />
      </Shell>,
    );
    const root = await screen.findByTestId('chat-workspace');
    expect(root).toHaveAttribute('data-layout', 'wide');
    // Closed by default, so the conversation keeps the width; the choice is the person's.
    const toggle = await screen.findByRole('button', { name: 'Show details' });
    expect(screen.queryByTestId('chat-conversation-details')).toBeNull();
    fireEvent.click(toggle);
    expect(
      await screen.findByTestId('chat-conversation-details'),
    ).toHaveAttribute('data-placement', 'beside');
    // Beside, the summary row would repeat the details; it is hidden.
    expect(screen.queryByTestId('conversation-association-summary')).toBeNull();
  });

  it('is the same workspace in the panel, which adds only expand and close', async () => {
    width = 390;
    const page = render(
      <Shell>
        <Page />
      </Shell>,
    );
    const pageButtons = headerButtons(
      await screen.findByTestId('chat-workspace'),
    );
    page.unmount();
    render(
      <Shell>
        <OpenInPanel />
        <PanelWorkspace />
      </Shell>,
    );
    const panelRoot = await screen.findByTestId('chat-workspace');
    await within(panelRoot).findByTestId('session-conversation');
    expect(panelRoot).toHaveAttribute('data-layout', 'narrow');
    const panelButtons = headerButtons(panelRoot);
    expect(
      panelButtons.filter(
        (label) => label !== 'Full width' && label !== 'Close',
      ),
    ).toEqual(pageButtons);
    expect(panelButtons.slice(-1)).toEqual(['Close']);
  });

  it('marks an unread reply with one dot after the title, keeping every title aligned', async () => {
    width = 1300;
    // The agent's finished turn waits for the owner as a new reply; another conversation's run failed.
    patchConversation('flaky-test', (item) => ({
      ...item,
      needsYou: { reason: 'reply', seq: 1 },
    }));
    patchConversation('release-plan', (item) => ({
      ...item,
      needsYou: { reason: 'failed', seq: 1 },
    }));
    render(
      <Shell>
        <ChatWorkspace
          conversationId='release-plan'
          view='conversation'
          onOpen={() => undefined}
          onNew={() => undefined}
          onBack={() => undefined}
        />
      </Shell>,
    );
    const list = await screen.findByTestId('session-list');
    const unread = await vi.waitFor(() => {
      const row = list.querySelector<HTMLElement>(
        '[data-conversation="flaky-test"]',
      );
      expect(row).not.toBeNull();
      return row!;
    });
    const dot = within(unread).getByTestId('session-unread');
    // The title comes first, the dot after it, never before.
    expect(dot.previousElementSibling).toHaveTextContent(
      'Fix the flaky sign-in test',
    );
    expect(list).not.toHaveTextContent('New reply');
    // The row's status still says the agent is at work.
    expect(unread).toHaveTextContent('In progress');
    // What else waits for the owner keeps its warning status.
    const failed = list.querySelector<HTMLElement>(
      '[data-conversation="release-plan"]',
    )!;
    expect(
      within(failed).getByTestId('session-status-warning'),
    ).toHaveTextContent('Failed');
  });

  it('counts what needs the viewer and what is in progress on its tabs, without a zero', async () => {
    width = 1300;
    render(
      <Shell>
        <Page />
      </Shell>,
    );
    const list = await screen.findByTestId('session-list');
    await within(list).findAllByTestId('session-row');
    const tab = (name: RegExp): HTMLElement =>
      within(list).getByRole('button', { name });
    expect(tab(/^All$/u)).toHaveAttribute('aria-pressed', 'true');
    expect(tab(/^Needs me/u)).toHaveTextContent(/^Needs me[1-9]\d*$/u);
    fireEvent.click(tab(/^Needs me/u));
    expect(tab(/^Needs me/u)).toHaveAttribute('aria-pressed', 'true');
    const waiting = Number(/\d+/u.exec(tab(/^Needs me/u).textContent)?.[0]);
    expect(within(list).getAllByTestId('session-row')).toHaveLength(waiting);
  });

  it('searches on the server, switches to archived and back from its foot, and leaves a conversation deleted from its row', async () => {
    width = 1300;
    const onDeleted = vi.fn();
    render(
      <Shell>
        <ChatWorkspace
          conversationId='naming'
          view='conversation'
          onOpen={() => undefined}
          onNew={() => undefined}
          onBack={() => undefined}
          onDeleted={onDeleted}
        />
      </Shell>,
    );
    const list = await screen.findByTestId('session-list');
    // An icon until it is opened over the title's row; left empty, it closes again.
    expect(within(list).queryByTestId('session-list-search')).toBeNull();
    fireEvent.click(within(list).getByTestId('session-list-search-open'));
    fireEvent.blur(within(list).getByTestId('session-list-search'));
    expect(within(list).queryByTestId('session-list-search')).toBeNull();
    fireEvent.click(within(list).getByTestId('session-list-search-open'));
    // Messages match too: the search goes to the server once typing pauses.
    vi.useFakeTimers({ shouldAdvanceTime: true });
    fireEvent.change(within(list).getByTestId('session-list-search'), {
      target: { value: 'onboarding' },
    });
    await vi.advanceTimersByTimeAsync(400);
    vi.useRealTimers();
    await vi.waitFor(() =>
      expect(
        within(list)
          .getAllByTestId('session-row')
          .map((row) => row.textContent),
      ).toEqual(['Plan the onboarding release']),
    );
    expect(within(list).getAllByTestId('session-agent')[0]).toHaveTextContent(
      /\S/u,
    );
    fireEvent.change(within(list).getByTestId('session-list-search'), {
      target: { value: '' },
    });
    const archivedRow = (): HTMLElement | null =>
      list.querySelector<HTMLElement>('[data-conversation="naming"]');
    fireEvent.click(within(list).getByTestId('session-list-archived'));
    await vi.waitFor(() => expect(archivedRow()).not.toBeNull());
    expect(list).toHaveAttribute('data-archived');
    // The foot switches back as well.
    fireEvent.click(within(list).getByTestId('session-list-archived'));
    await vi.waitFor(() => expect(archivedRow()).toBeNull());
    expect(list).not.toHaveAttribute('data-archived');
    fireEvent.click(within(list).getByTestId('session-list-archived'));
    await vi.waitFor(() => expect(archivedRow()).not.toBeNull());
    const row = archivedRow();
    fireEvent.click(within(row!).getByTestId('session-actions'));
    fireEvent.click(await screen.findByTestId('session-delete'));
    const dialog = await screen.findByRole('alertdialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
    await vi.waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
  });
});

function StartFromNotice(): ReactElement {
  const workspace = useChatWorkspace();
  return (
    <button onClick={() => workspace?.newConversation?.()}>
      Start fresh from notice
    </button>
  );
}
it('lets a composer slot use its page or panel New action', async () => {
  const onNew = vi.fn();
  render(
    <Shell>
      <ChatWorkspace
        conversationId='welcome-tour'
        view='conversation'
        onOpen={() => undefined}
        onNew={onNew}
        onBack={() => undefined}
        renderBody={() => <StartFromNotice />}
      />
    </Shell>,
  );
  fireEvent.click(
    await screen.findByRole('button', { name: 'Start fresh from notice' }),
  );
  expect(onNew).toHaveBeenCalledOnce();
});
