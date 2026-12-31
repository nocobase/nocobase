import type { InboxItem } from '@nocobase/app-plugin-notification-in-app/client/inbox';
import { QueryClient } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StampIcon } from 'lucide-react';
import type { ReactElement } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The real combination of several sources, which the block takes from the plugin.
import { combineInboxSources } from '../../../packages/plugins/app-plugin-notification-in-app/client/inbox-page/extensions';
import { InboxLayout, InboxPage } from '../../registry/inbox/inbox/inbox-page';
import {
  defineInboxRenderer,
  type InboxEntryRenderer,
} from '../../registry/inbox/inbox/registry';
import type { InboxSource } from '../../registry/inbox/inbox/source';
import { item, notice } from './fixtures';
import { Frame } from './frame';

const plugin = vi.hoisted(() => ({
  items: [] as InboxItem[],
  hasNextPage: false,
  filters: [] as unknown[],
  renderers: [] as unknown[],
  source: { id: 'notifications' } as unknown,
  mark: vi.fn(),
  readAll: vi.fn(),
  refresh: vi.fn(),
  toast: vi.fn(),
}));

// The plugin's hooks, answering from memory: what the page does with them is under test, not the plugin.
vi.mock('@nocobase/app-plugin-notification-in-app/client/inbox', () => ({
  inboxKeys: {
    all: ['notificationInApp', 'inbox'],
    mark: ['notificationInApp', 'inbox', 'mark'],
  },
  useInboxItems: (_pageSize: number, filters: unknown) => {
    plugin.filters.push(filters);
    return {
      data: { pages: [{ data: plugin.items }], pageParams: [undefined] },
      isFetching: false,
      isError: false,
      error: null,
      isFetchingNextPage: false,
      hasNextPage: plugin.hasNextPage,
      refetch: vi.fn(),
      fetchNextPage: vi.fn(),
    };
  },
  useInboxUnreadCount: () => ({
    data: plugin.items.filter((entry) => !entry.readAt).length,
  }),
  useInboxUnreadByCategory: () => ({
    data: [{ category: 'projects', count: 1 }],
  }),
  useInboxReadiness: () => true,
  useInboxActions: () => ({
    mark: plugin.mark,
    readAll: plugin.readAll,
    pending: false,
  }),
  useInboxRefresh: plugin.refresh,
}));

// The plugin's client entry: its namespace, and what others registered into its two extension lists.
vi.mock('@nocobase/app-plugin-notification-in-app/client', () => ({
  IN_APP_NOTIFICATION_CLIENT_NAMESPACE:
    '@nocobase/app-plugin-notification-in-app',
  useInboxRenderers: () => plugin.renderers,
  useInboxSource: () => plugin.source,
}));

vi.mock('@nocobase/app-client', () => ({
  ApiClientError: class extends Error {},
  // The categories come from the notification plugin's kinds.
  useApiClient: () => ({
    request: () =>
      Promise.resolve({
        data: {
          channelTypes: ['in-app'],
          kinds: [{ category: 'Projects', categoryKey: 'projects' }],
        },
      }),
  }),
  useToaster: () => ({ show: plugin.toast, close: vi.fn() }),
}));

beforeEach(() => {
  plugin.mark.mockReset().mockResolvedValue(undefined);
  plugin.readAll.mockReset().mockResolvedValue(0);
  plugin.refresh.mockReset();
  plugin.toast.mockReset();
  plugin.hasNextPage = false;
  plugin.filters = [];
  plugin.renderers = [];
  plugin.source = { id: 'notifications' };
  plugin.items = [
    item('a', { category: 'projects' }),
    item('b', { readAt: '2026-10-01T09:00:00.000Z' }),
  ];
});

describe('the inbox page', () => {
  it("lists the plugin's messages without a source, and marks one read when selected", async () => {
    render(
      <Frame>
        <InboxPage />
      </Frame>,
    );
    expect(
      await screen.findByRole('heading', { name: /Earlier/u }),
    ).toBeInTheDocument();
    // The first item is shown in the detail pane.
    expect(
      screen.getByRole('heading', { name: 'Title a' }),
    ).toBeInTheDocument();
    expect(plugin.refresh).toHaveBeenCalledWith(undefined);
    fireEvent.click(screen.getByText('Title b'));
    expect(
      await screen.findByRole('heading', { name: 'Title b', level: 2 }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getAllByText('Title a')[0]!);
    await waitFor(() => expect(plugin.mark).toHaveBeenCalledWith('a', 'read'));
  });

  it('marks the unread item its address names once, and never the one selected by default', async () => {
    const { rerender } = render(
      <Frame>
        <InboxPage />
      </Frame>,
    );
    await screen.findByRole('heading', { name: 'Title a', level: 2 });
    expect(plugin.mark).not.toHaveBeenCalled();

    const linked = (
      <Frame key='linked' path='/inbox?item=a'>
        <InboxPage />
      </Frame>
    );
    rerender(linked);
    await waitFor(() => expect(plugin.mark).toHaveBeenCalledWith('a', 'read'));
    // Read, then marked unread by the viewer while it is still shown.
    plugin.items = [
      item('a', { readAt: '2026-10-01T09:00:00.000Z' }),
      item('b'),
    ];
    rerender(linked);
    plugin.items = [item('a'), item('b')];
    fireEvent.click(screen.getByRole('tab', { name: /Unread/u }));
    fireEvent.click(screen.getByRole('tab', { name: /^All/u }));
    expect(plugin.mark).toHaveBeenCalledTimes(1);
  });

  it("marks an item the popover's own mark showed as read and then undid, and says when that fails too", async () => {
    plugin.mark.mockRejectedValue(new Error('Unavailable'));
    // The popover's mark shows the item read before the server answers.
    plugin.items = [item('a', { readAt: '2026-10-01T09:00:00.000Z' })];
    const client = new QueryClient();
    let refuse: () => void = () => undefined;
    const popover = client
      .getMutationCache()
      .build(client, {
        mutationKey: ['notificationInApp', 'inbox', 'mark'],
        mutationFn: () =>
          new Promise((_resolve, reject) => {
            refuse = () => reject(new Error('Unavailable'));
          }),
      })
      .execute({ id: 'a', action: 'read' })
      .catch(() => undefined);
    render(
      <Frame path='/inbox?item=a' client={client}>
        <InboxPage />
      </Frame>,
    );
    await screen.findByRole('heading', { name: 'Title a', level: 2 });
    expect(plugin.mark).not.toHaveBeenCalled();
    await act(async () => {
      plugin.items = [item('a')];
      refuse();
      await popover;
    });
    await waitFor(() =>
      expect(plugin.toast).toHaveBeenCalledWith({
        type: 'error',
        title: 'The request failed. Try again.',
      }),
    );
    expect(plugin.mark).toHaveBeenCalledExactlyOnceWith('a', 'read');
  });

  it('reads no further pages for Pending once it lists what the source counts', async () => {
    plugin.hasNextPage = true;
    const page = (count: number): ReactElement => (
      <Frame key={count} path='/inbox?view=todo'>
        <InboxPage
          source={{
            id: `counts-${count}`,
            notices: () => Promise.resolve([]),
            pending: () => Promise.resolve({ decision: count }),
          }}
        />
      </Frame>
    );
    const { rerender } = render(page(0));
    expect(
      await screen.findByText('Nothing waiting for you'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
    rerender(page(1));
    expect(
      await screen.findByRole('button', { name: 'Load more' }),
    ).toBeInTheDocument();
  });

  it.each<[string, Partial<InboxSource>, boolean]>([
    ['counts nothing itself', {}, true],
    [
      'counts another category only',
      { pending: () => Promise.resolve({ other: 0 }) },
      true,
    ],
    [
      'fails to count',
      { pending: () => Promise.reject(new Error('offline')) },
      true,
    ],
    ['counts none', { pending: () => Promise.resolve({ decision: 0 }) }, false],
    ['never gives decisions', { noticeKinds: ['info'] }, false],
  ])(
    'stops Pending at the count of one source only if the other is complete: it %s',
    async (_name, other, goesOn) => {
      const counted: InboxSource = {
        id: 'counted',
        notices: (ids) =>
          Promise.resolve(ids.includes('n-a') ? [notice('a')] : []),
        pending: () => Promise.resolve({ decision: 1 }),
      };
      const source = combineInboxSources([
        counted,
        {
          id: 'other',
          notices: (ids) =>
            Promise.resolve(
              goesOn && ids.includes('n-later') ? [notice('later')] : [],
            ),
          ...other,
        },
      ]);
      const client = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      });
      const page = (): ReactElement => (
        <Frame path='/inbox?view=todo' client={client}>
          <InboxPage source={source} />
        </Frame>
      );
      plugin.items = [item('a')];
      plugin.hasNextPage = true;
      const { rerender } = render(page());
      expect((await screen.findAllByText('Title a')).length).toBeGreaterThan(0);
      await waitFor(() => expect(client.isFetching()).toBe(0));
      const more = screen.queryByRole('button', { name: 'Load more' });
      if (!goesOn) {
        expect(more).toBeNull();
        return;
      }
      expect(more).toBeInTheDocument();
      // The next page holds what the other source waits for.
      plugin.items = [...plugin.items, item('later')];
      plugin.hasNextPage = false;
      rerender(page());
      expect(await screen.findByText('Title later')).toBeInTheDocument();
    },
  );

  it('offers decisions in the type filter only while a source may give them', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <Frame>
        <InboxPage />
      </Frame>,
    );
    await user.click(await screen.findByRole('combobox', { name: 'Type' }));
    expect(await screen.findByRole('option', { name: 'Today' })).toBeVisible();
    expect(screen.queryByRole('option', { name: 'Decisions' })).toBeNull();

    rerender(
      <Frame key='source'>
        <InboxPage
          source={{ id: 'test', notices: () => Promise.resolve([]) }}
        />
      </Frame>,
    );
    await user.click(await screen.findByRole('combobox', { name: 'Type' }));
    expect(
      await screen.findByRole('option', { name: 'Decisions' }),
    ).toBeVisible();
  });

  it('keeps native items visible and retries a failed source query independently', async () => {
    const waiting = vi
      .fn()
      .mockRejectedValueOnce(new Error('Unavailable'))
      .mockResolvedValue([]);
    const notices = vi.fn().mockResolvedValue([]);
    render(
      <Frame>
        <InboxPage source={{ id: 'test', waiting, notices }} />
      </Frame>,
    );
    const status = await screen.findByRole('button', { name: 'Retry' });
    expect(screen.getAllByText('Title a').length).toBeGreaterThan(1);
    fireEvent.click(status);
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Retry' }),
      ).not.toBeInTheDocument(),
    );
    expect(waiting).toHaveBeenCalledTimes(2);
    expect(notices).toHaveBeenCalledTimes(1);
  });

  it('asks the server for one notification category, then its unread items, from the list', async () => {
    render(
      <Frame>
        <InboxPage />
      </Frame>,
    );
    const user = userEvent.setup();
    await user.click(await screen.findByRole('combobox', { name: 'Type' }));
    await user.click(await screen.findByRole('option', { name: /Projects/u }));
    await waitFor(() =>
      expect(plugin.filters.at(-1)).toMatchObject({ category: 'projects' }),
    );
    await user.click(screen.getByRole('tab', { name: /Unread/u }));
    await waitFor(() =>
      expect(plugin.filters.at(-1)).toEqual({
        category: 'projects',
        unreadOnly: true,
      }),
    );
  });

  it('no longer renders a rail passed to the layout', () => {
    render(
      <InboxLayout
        showsDetail
        header={<h1>Inbox</h1>}
        rail={<nav>rail</nav>}
        list={<p>list</p>}
        detail={<p>detail</p>}
      />,
    );
    expect(screen.queryByText('rail')).toBeNull();
    expect(screen.getByText('list')).toBeInTheDocument();
    expect(screen.getByText('detail')).toBeInTheDocument();
  });

  it('adds what a source knows: decisions first, counted on Pending, refreshed by its topics', async () => {
    const source: InboxSource = {
      id: 'test',
      notices: (ids) =>
        Promise.resolve(
          ids.includes('n-b') ? [notice('b', { subject: null })] : [],
        ),
      waiting: () => Promise.resolve([]),
      pending: () => Promise.resolve({ decision: 3 }),
      refreshTopics: ['test:inbox'],
    };
    const onPendingChange = vi.fn();
    render(
      <Frame>
        <InboxPage source={source} onPendingChange={onPendingChange} />
      </Frame>,
    );
    expect(
      await screen.findByRole('heading', { name: /Pending/u }),
    ).toHaveTextContent('3');
    expect(screen.getByLabelText('3 waiting')).toBeInTheDocument();
    expect(plugin.refresh).toHaveBeenCalledWith(['test:inbox']);
    await waitFor(() => expect(onPendingChange).toHaveBeenLastCalledWith(3));
  });

  it('uses the sources and renderers registered with the plugin when none is passed', async () => {
    plugin.source = {
      id: 'registered',
      pending: () => Promise.resolve({ decision: 2 }),
    } satisfies InboxSource;
    plugin.renderers = [
      defineInboxRenderer<null>({
        kinds: ['approval.requested'],
        icon: () => StampIcon,

        useWording: () => ({
          label: () => 'Approval',
          text: () => ({ title: 'Approve the budget', sentence: '' }),
        }),
      }) as InboxEntryRenderer<never>,
    ];
    plugin.items = [item('a', { kind: 'approval.requested' })];
    render(
      <Frame>
        <InboxPage />
      </Frame>,
    );
    expect(await screen.findByLabelText('2 waiting')).toBeInTheDocument();
    expect(
      (await screen.findAllByText('Approve the budget')).length,
    ).toBeGreaterThan(0);
  });

  it('deletes an item through the plugin and says so', async () => {
    render(
      <Frame>
        <InboxPage />
      </Frame>,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    await waitFor(() =>
      expect(plugin.mark).toHaveBeenCalledWith('a', 'delete'),
    );
    await waitFor(() =>
      expect(plugin.toast).toHaveBeenCalledWith({
        type: 'success',
        title: 'Deleted.',
      }),
    );
  });

  describe('on a phone', () => {
    /** Steps through the history the page leaves, below which lies the page it was opened from. */
    function History(): ReactElement {
      const navigate = useNavigate();
      const { pathname, search } = useLocation();
      return (
        <>
          <output>{pathname + search}</output>
          <button onClick={() => void navigate('/inbox?unread=1')}>open</button>
          <button onClick={() => void navigate(-1)}>back</button>
          <button onClick={() => void navigate(1)}>forward</button>
        </>
      );
    }
    const at = (address: string): Promise<void> =>
      waitFor(() =>
        expect(
          screen.getByText(address, { selector: 'output' }),
        ).toBeInTheDocument(),
      );
    const press = (name: string): void => {
      fireEvent.click(screen.getByRole('button', { name }));
    };
    async function openInbox(): Promise<void> {
      vi.stubGlobal('matchMedia', () => ({
        matches: false,
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
      plugin.items = [item('a'), item('b')];
      render(
        <Frame path='/elsewhere'>
          <History />
          <InboxPage />
        </Frame>,
      );
      press('open');
      await at('/inbox?unread=1');
      await screen.findByRole('heading', { name: /Earlier/u });
    }
    /** The row of an item in the list, which stays rendered under the detail. */
    const choose = (id: string): void => {
      const row = document.querySelector(`[data-inbox-item="${id}"]`);
      fireEvent.click(row!.querySelector('button')!);
    };
    afterEach(() => vi.unstubAllGlobals());

    it('returns from a detail to the filtered list, then to the page before', async () => {
      await openInbox();
      choose('a');
      await at('/inbox?unread=1&item=a');
      // Another message chosen over the open one takes its place.
      choose('b');
      await at('/inbox?unread=1&item=b');
      press('back');
      await at('/inbox?unread=1');
      press('back');
      await at('/elsewhere');
    });

    it('goes back with its own arrow without leaving a second list behind', async () => {
      await openInbox();
      choose('a');
      await at('/inbox?unread=1&item=a');
      press('Back to the list');
      await at('/inbox?unread=1');
      press('back');
      await at('/elsewhere');
    });
  });

  it('marks everything read at once in All', async () => {
    render(
      <Frame>
        <InboxPage />
      </Frame>,
    );
    fireEvent.click(
      await screen.findByRole('button', { name: 'Mark all as read' }),
    );
    await waitFor(() => expect(plugin.readAll).toHaveBeenCalled());
  });
});
