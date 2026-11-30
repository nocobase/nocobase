import { appResources } from './fixtures/i18n.js';
import { ChatProvider } from '../../../client/chat.js';
import {
  TestI18nProvider,
  createTestI18nRuntime,
} from '@nocobase/i18n/testing';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ChatWorkspace } from '../../../client/panel/workspace.js';
import { ConversationList } from '../../../client/panel/conversation-list.js';
import enUS from '../../../client/locales/en-US.js';
import { resetChatDemo } from './fixtures/chat-client.js';

// The panel asks the authorization plugin who manages agents and model services; nobody here does.
vi.mock('@nocobase/app-plugin-authorization/client', () => ({
  useCan: () => ({
    can: false,
    isPending: false,
    error: undefined,
    retry: () => undefined,
  }),
}));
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

function List({
  onOpen = () => undefined,
}: {
  readonly onOpen?: (id: string) => void;
}): ReactElement {
  return (
    <Shell>
      <ConversationList
        activeId={null}
        onOpen={onOpen}
        onNew={() => undefined}
      />
    </Shell>
  );
}

describe('chat page list column', () => {
  it('shows each row with its agent and newest message, and the snapshots shared with the viewer', () => {
    const onOpen = vi.fn();
    render(<List onOpen={onOpen} />);
    const list = screen.getByTestId('session-list');
    const rows = list.querySelectorAll('[data-conversation]');
    expect(rows.length).toBeGreaterThan(0);
    // A row with messages reads "agent · newest message".
    expect([...rows].some((row) => / · \S/.test(row.textContent ?? ''))).toBe(
      true,
    );
    const shared = within(list).getByTestId('session-list-shared');
    expect(within(shared).getByText('Shared with me')).toBeTruthy();
    expect(within(shared).getByText('Shared by Sales lead')).toBeTruthy();
    fireEvent.click(within(shared).getByText('Weekly sales review'));
    expect(onOpen).toHaveBeenCalledWith('shared-weekly-review');
  });

  it('offers the segments and leaves the shared snapshots out of a narrower one', () => {
    render(<List />);
    const list = screen.getByTestId('session-list');
    for (const name of ['all', 'waiting', 'active'])
      expect(within(list).getByTestId(`session-filter-${name}`)).toBeTruthy();
    fireEvent.click(within(list).getByTestId('session-filter-active'));
    expect(within(list).queryByTestId('session-list-shared')).toBeNull();
  });

  it('opens the archived ones from the foot and goes back', () => {
    render(<List />);
    const list = screen.getByTestId('session-list');
    expect(within(list).queryByText(/Press E|E to archive/)).toBeNull();
    fireEvent.click(within(list).getByTestId('session-list-archived'));
    expect(
      within(list).getByRole('heading', { name: 'Archived' }),
    ).toBeTruthy();
    expect(within(list).queryByTestId('session-list-shared')).toBeNull();
    fireEvent.click(within(list).getByRole('button', { name: /back/i }));
    expect(within(list).getByTestId('session-list-archived')).toBeTruthy();
  });
});

describe('chat page workspace', () => {
  it('opens the newest conversation beside the list when none is asked for', async () => {
    const onOpenLatest = vi.fn();
    render(
      <Shell>
        <ChatWorkspace
          conversationId={null}
          view='list'
          onOpen={() => undefined}
          onNew={() => undefined}
          onBack={() => undefined}
          onOpenLatest={onOpenLatest}
        />
      </Shell>,
    );
    const first = screen
      .getByTestId('session-list')
      .querySelector('[data-conversation]');
    await waitFor(() =>
      expect(onOpenLatest).toHaveBeenCalledWith(
        first?.getAttribute('data-conversation'),
      ),
    );
  });

  it('keeps a draft and a narrow workspace as they are', () => {
    const onOpenLatest = vi.fn();
    const { unmount } = render(
      <Shell>
        <ChatWorkspace
          conversationId={null}
          view='conversation'
          onOpen={() => undefined}
          onNew={() => undefined}
          onBack={() => undefined}
          onOpenLatest={onOpenLatest}
        />
      </Shell>,
    );
    unmount();
    width = 390;
    render(
      <Shell>
        <ChatWorkspace
          conversationId={null}
          view='list'
          onOpen={() => undefined}
          onNew={() => undefined}
          onBack={() => undefined}
          onOpenLatest={onOpenLatest}
        />
      </Shell>,
    );
    width = 1200;
    expect(onOpenLatest).not.toHaveBeenCalled();
  });

  it('heads a conversation with its agent and when it started', () => {
    render(
      <Shell>
        <ChatWorkspace
          conversationId='welcome-tour'
          view='conversation'
          onOpen={() => undefined}
          onNew={() => undefined}
          onBack={() => undefined}
        />
      </Shell>,
    );
    const header = screen.getByTestId('conversation-header');
    expect(within(header).getByTestId('chat-agent').textContent).toBeTruthy();
    expect(within(header).getByText(/^Started /)).toBeTruthy();
  });
});
