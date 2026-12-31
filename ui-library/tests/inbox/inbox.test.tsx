import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useTranslation } from '@nocobase/i18n/client';
import { FlaskConicalIcon } from 'lucide-react';
import { useMemo, type ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { DecisionActionsBar } from '../../registry/inbox/inbox/decision-actions-bar';
import { InboxDetail } from '../../registry/inbox/inbox/inbox-detail';
import {
  InboxList,
  type InboxListProps,
} from '../../registry/inbox/inbox/inbox-list';
import {
  entriesOf,
  freshIds,
  groupEntries,
  inboxFilterParams,
  isSettled,
  kindsOf,
  mergeWaiting,
  readInboxFilter,
  shownEntries,
  stepSelection,
  unreadByCategory,
  waitingByCategory,
  type InboxCategory,
  type InboxCollectionCategory,
  type InboxEntry,
} from '../../registry/inbox/inbox/model';
import {
  defaultInboxCategories,
  defineInboxRenderer,
  type InboxRegistry,
} from '../../registry/inbox/inbox/registry';
import { InboxRail } from '../../registry/inbox/inbox/inbox-rail';
import { InboxRegistryProvider } from '../../registry/inbox/inbox/registry-scope';
import { item, notice } from './fixtures';
import { Frame } from './frame';

// The category labels come from the notification plugin's kinds; these parts run without a server.
vi.mock('@nocobase/app-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@nocobase/app-client')>()),
  useApiClient: () => ({
    request: () => Promise.resolve({ data: { channelTypes: [], kinds: [] } }),
  }),
}));
vi.mock(
  '@nocobase/app-plugin-notification-in-app/client/inbox',
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import('@nocobase/app-plugin-notification-in-app/client/inbox')
    >()),
    useInboxReadiness: () => true,
    useInboxUnreadByCategory: () => ({ data: [] }),
  }),
);

/** A collection of records kept in another API, listed after the decisions. */
const records: InboxCollectionCategory = {
  type: 'collection',
  id: 'records',
  label: () => 'Records',
  param: 'record',
  params: ['status'],
  after: 'decision',

  useCollection: () => ({ count: 0, loaded: true, group: null, list: null }),
  Detail: () => null,
};
const withRecords: readonly InboxCategory[] = [
  ...defaultInboxCategories,
  records,
];

describe('the inbox model', () => {
  it('lists waiting decisions first, settled ones after, and everything else as notifications', () => {
    const entries = entriesOf(
      [
        item('a'),
        item('b'),
        item('c'),
        item('d', { readAt: '2026-10-01T09:00:00.000Z' }),
      ],
      [
        notice('a', {
          resolvedAt: '2026-10-01T09:00:00.000Z',
          outcome: 'approved',
        }),
        notice('b'),
        notice('d', { kind: 'info' }),
      ],
    );
    const groups = groupEntries(entries, defaultInboxCategories);
    expect(groups.decision?.map((entry) => entry.item.id)).toEqual(['b', 'a']);
    // An item the source knows nothing about is information.
    expect(groups.info?.map((entry) => entry.item.id)).toEqual(['c', 'd']);
    // Older items are Earlier; nothing here arrived today.
    expect(unreadByCategory(groups)).toEqual({
      decision: 2,
      today: 0,
      info: 1,
    });
    expect(isSettled(entries[0]!)).toBe(true);
  });

  it('counts what waits from the source, else from the items not yet settled', () => {
    const groups = groupEntries(
      entriesOf(
        [item('a'), item('b')],
        [notice('a'), notice('b', { resolvedAt: '2026-10-01T09:00:00.000Z' })],
      ),
      defaultInboxCategories,
    );
    expect(
      waitingByCategory(groups, defaultInboxCategories, undefined),
    ).toEqual({ decision: 1 });
    expect(
      waitingByCategory(groups, defaultInboxCategories, { decision: 7 }),
    ).toEqual({ decision: 7 });
  });

  it('reads the view and the kind from the URL, offering in To do only what waits', () => {
    const read = (search: string) =>
      readInboxFilter(new URLSearchParams(search), withRecords);
    expect(read('')).toEqual({ view: 'all', kind: 'all', category: null });
    expect(read('view=todo&kind=records')).toEqual({
      view: 'todo',
      kind: 'records',
      category: null,
    });
    expect(read('kind=info')).toEqual({
      view: 'all',
      kind: 'info',
      category: null,
    });
    expect(read('view=todo&kind=info')).toEqual({
      view: 'todo',
      kind: 'all',
      category: null,
    });
    expect(read('view=bogus&kind=bogus')).toEqual({
      view: 'all',
      kind: 'all',
      category: null,
    });
    expect(read('view=unread&category=projects')).toEqual({
      view: 'unread',
      kind: 'all',
      category: 'projects',
    });
    expect(kindsOf('todo', withRecords)).toEqual([
      'all',
      'decision',
      'records',
    ]);
    expect(kindsOf('all', withRecords)).toEqual([
      'all',
      'decision',
      'today',
      'info',
      'records',
    ]);
  });

  it("writes a filter over the URL, dropping the collections' parameters and selection", () => {
    const params = new URLSearchParams(
      'kind=records&status=closed&record=r1&item=i1',
    );
    expect(
      inboxFilterParams(
        params,
        { view: 'todo', kind: 'decision' },
        withRecords,
      ).toString(),
    ).toBe('kind=decision&item=i1&view=todo');
    expect(
      inboxFilterParams(
        params,
        { view: 'all', kind: 'all' },
        withRecords,
      ).toString(),
    ).toBe('item=i1');
  });

  it('shows what still waits in To do, and everything in All', () => {
    const groups = groupEntries(
      entriesOf(
        [item('a'), item('b'), item('c')],
        [
          notice('a', { resolvedAt: '2026-10-01T09:00:00.000Z' }),
          notice('b'),
          notice('c', { kind: 'info' }),
        ],
      ),
      withRecords,
    );
    const ids = (view: 'all' | 'todo', kind: string) =>
      shownEntries({ view, kind }, groups, withRecords).map(
        (entry) => entry.item.id,
      );
    expect(ids('all', 'all')).toEqual(['b', 'a', 'c']);
    expect(ids('all', 'decision')).toEqual(['b', 'a']);
    expect(ids('all', 'info')).toEqual(['c']);
    expect(ids('todo', 'all')).toEqual(['b']);
    expect(ids('all', 'records')).toEqual([]);
  });

  it('lists what waits in full before the pages, each once', () => {
    const waiting = entriesOf([item('w')], [notice('w')]);
    const paged = entriesOf([item('a'), item('w')], [notice('w')]);
    expect(mergeWaiting(waiting, paged).map((entry) => entry.item.id)).toEqual([
      'w',
      'a',
    ]);
  });

  it('steps the selection, and marks as fresh only what arrived later', () => {
    expect(stepSelection(['a', 'b', 'c'], 'b', 1)).toBe('c');
    expect(stepSelection(['a', 'b', 'c'], 'c', 1)).toBe('c');
    expect(stepSelection(['a', 'b'], null, -1)).toBe('a');
    expect(stepSelection([], null, 1)).toBeNull();
    const entries = entriesOf([item('a'), item('b')], []);
    expect(freshIds(entries, null).size).toBe(0);
    expect([...freshIds(entries, new Set(['a']))]).toEqual(['b']);
  });
});

const query = {
  isError: false,
  error: null,
  hasNextPage: false,
  isFetchingNextPage: false,
  refetch: vi.fn(),
  fetchNextPage: vi.fn(),
};

function renderList(
  entries: readonly InboxEntry[],
  props: Partial<InboxListProps> = {},
  registry?: InboxRegistry,
): void {
  const categories = registry?.categories ?? defaultInboxCategories;
  const list = (
    <InboxList
      filter={{ view: 'all', kind: 'all', category: null }}
      groups={groupEntries(entries, categories)}
      loaded
      query={query}
      selectedId={null}
      busy={false}
      onFilter={vi.fn()}
      onSelect={vi.fn()}
      onOpen={vi.fn()}
      onAction={vi.fn()}
      {...props}
    />
  );
  render(
    <Frame>
      {registry ? (
        <InboxRegistryProvider registry={registry}>
          {list}
        </InboxRegistryProvider>
      ) : (
        list
      )}
    </Frame>,
  );
}

describe('the inbox list', () => {
  const entries = entriesOf(
    [item('a'), item('b')],
    [notice('a'), notice('b', { kind: 'info' })],
  );

  it('shows decisions, then notifications, with what waits beside the Pending heading', () => {
    renderList(entries, { waiting: { decision: 4 } });
    const [decisions, notices] = screen.getAllByRole('list');
    expect(within(decisions!).getByText('Title a')).toBeInTheDocument();
    expect(within(notices!).getByText('Title b')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Pending/u })).toHaveTextContent(
      '4',
    );
  });

  it('loads the next page near the end until everything is loaded, past pages the filter shows nothing of', () => {
    // jsdom lays nothing out: the end of the list is always in view, as in a list its first page does not fill.
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        public constructor(
          private readonly report: (
            records: readonly { readonly isIntersecting: boolean }[],
          ) => void,
        ) {}
        public observe(): void {
          this.report([{ isIntersecting: true }]);
        }
        public disconnect(): void {}
      },
    );
    const fetchNextPage = vi.fn();
    const list = (
      ids: readonly string[],
      state: Partial<InboxListProps['query']> = {},
    ): ReactElement => (
      <Frame>
        <InboxList
          filter={{ view: 'all', kind: 'info', category: null }}
          groups={groupEntries(
            entriesOf(
              ids.map((id) => item(id)),
              [],
            ),
            defaultInboxCategories,
          )}
          loaded
          query={{ ...query, hasNextPage: true, fetchNextPage, ...state }}
          selectedId={null}
          busy={false}
          onFilter={vi.fn()}
          onSelect={vi.fn()}
          onOpen={vi.fn()}
          onAction={vi.fn()}
        />
      </Frame>
    );
    try {
      // The first page holds nothing of this type: no empty state while more may come.
      const { rerender } = render(
        list([], { nextPageToken: 'p2', isFetching: true }),
      );
      expect(fetchNextPage).not.toHaveBeenCalled();
      expect(screen.queryByText('No notifications')).toBeNull();
      rerender(list([], { nextPageToken: 'p2' }));
      expect(fetchNextPage).toHaveBeenCalledTimes(1);
      // Nor does the second, and the third lists one.
      rerender(list([], { nextPageToken: 'p2', isFetchingNextPage: true }));
      rerender(list([], { nextPageToken: 'p3' }));
      expect(fetchNextPage).toHaveBeenCalledTimes(2);
      rerender(list(['a'], { nextPageToken: 'p4' }));
      expect(fetchNextPage).toHaveBeenCalledTimes(3);
      // The fourth fails: the button is what is left, and loading goes on after it.
      rerender(list(['a'], { nextPageToken: 'p4', isFetchingNextPage: true }));
      rerender(list(['a'], { nextPageToken: 'p4' }));
      expect(fetchNextPage).toHaveBeenCalledTimes(3);
      fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
      expect(fetchNextPage).toHaveBeenCalledTimes(4);
      rerender(list(['a'], { nextPageToken: 'p5' }));
      expect(fetchNextPage).toHaveBeenCalledTimes(5);
      rerender(list([], { hasNextPage: false }));
      expect(screen.getByText('No notifications')).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('leaves the type filter out while it would offer every type alone', () => {
    // Pending offers only the categories that wait, and the notification categories are left out there.
    renderList(
      entries,
      {
        filter: { view: 'todo', kind: 'all' },
        notificationCategories: [
          { key: 'projects', label: 'Projects', unread: 1 },
        ],
      },
      {
        renderers: [],
        feeds: [],
        categories: [defaultInboxCategories.at(-1)!],
      },
    );
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Pending/u })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('switches views by its tabs and filters by type or notification category in one dropdown', async () => {
    const onFilter = vi.fn();
    renderList(entries, {
      unread: 2,
      pending: 4,
      notificationCategories: [
        { key: 'projects', label: 'Projects', unread: 1 },
      ],
      onFilter,
    });
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Pending4',
      'Unread2',
      'All',
    ]);
    expect(screen.getByRole('tab', { name: /All/u })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByLabelText('4 waiting')).toHaveTextContent('4');
    expect(screen.getByLabelText('2 unread')).toHaveTextContent('2');
    fireEvent.click(screen.getByRole('tab', { name: /Unread/u }));
    expect(onFilter).toHaveBeenLastCalledWith({
      view: 'unread',
      kind: 'all',
      category: null,
    });
    fireEvent.click(screen.getByRole('tab', { name: /Pending/u }));
    expect(onFilter).toHaveBeenLastCalledWith({
      view: 'todo',
      kind: 'all',
      category: null,
    });
    // Only one dropdown: the types, then the notification categories.
    expect(screen.getAllByRole('combobox')).toHaveLength(1);
    const user = userEvent.setup();
    await user.click(screen.getByRole('combobox', { name: 'Type' }));
    expect(
      (await screen.findAllByRole('option')).map(
        (option) => option.textContent,
      ),
    ).toEqual(['All types', 'Decisions', 'Today', 'Earlier', 'Projects1']);
    await user.click(screen.getByRole('option', { name: 'Decisions' }));
    expect(onFilter).toHaveBeenLastCalledWith({
      view: 'all',
      kind: 'decision',
      category: null,
    });
    await user.click(screen.getByRole('combobox', { name: 'Type' }));
    await user.click(await screen.findByRole('option', { name: /Projects/u }));
    expect(onFilter).toHaveBeenLastCalledWith({
      view: 'all',
      kind: 'all',
      category: 'projects',
    });
  });

  it('keeps a category the address selects listed after it leaves the directory', async () => {
    // An old link to a category whose last unread message was read since: the directory no longer lists it.
    renderList(entries, {
      filter: { view: 'unread', kind: 'all', category: 'reports' },
      notificationCategories: [
        { key: 'projects', label: 'Projects', unread: 1 },
      ],
    });
    const type = screen.getByRole('combobox', { name: 'Type' });
    expect(type).toHaveTextContent('reports');
    expect(type).not.toHaveTextContent('category:');
    await userEvent.setup().click(type);
    expect(
      (await screen.findAllByRole('option')).map(
        (option) => option.textContent,
      ),
    ).toEqual([
      'All types',
      'Decisions',
      'Today',
      'Earlier',
      'Projects1',
      'reports',
    ]);
  });

  it('filters by view and by category from the rail, with the counts beside them', () => {
    const onFilter = vi.fn();
    render(
      <Frame>
        <InboxRail
          filter={{ view: 'all', kind: 'all', category: null }}
          unread={2}
          pending={4}
          categories={[{ key: 'projects', label: 'Projects', unread: 1 }]}
          onFilter={onFilter}
        />
      </Frame>,
    );
    expect(screen.getByRole('button', { name: /All/u })).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(screen.getByLabelText('4 waiting')).toHaveTextContent('4');
    expect(screen.getByLabelText('2 unread')).toHaveTextContent('2');
    fireEvent.click(screen.getByRole('button', { name: /Unread/u }));
    expect(onFilter).toHaveBeenLastCalledWith({
      view: 'unread',
      kind: 'all',
      category: null,
    });
    fireEvent.click(screen.getByRole('button', { name: /Projects/u }));
    expect(onFilter).toHaveBeenLastCalledWith({
      view: 'all',
      kind: 'all',
      category: 'projects',
    });
  });

  it("places a collection's group after the category it follows, and its list in place of the items", () => {
    const registry: InboxRegistry = {
      renderers: [],
      feeds: [],
      categories: withRecords,
    };
    const settled = entriesOf(
      [item('a'), item('s'), item('b')],
      [
        notice('a'),
        notice('s', { resolvedAt: '2026-10-01T09:00:00.000Z' }),
        notice('b', { kind: 'info' }),
      ],
    );
    renderList(
      settled,
      {
        filter: { view: 'todo', kind: 'all' },
        collections: { records: { group: <p>open records</p>, count: 1 } },
      },
      registry,
    );
    expect(screen.getByText('Title a')).toBeInTheDocument();
    expect(screen.queryByText('Title s')).not.toBeInTheDocument();
    expect(screen.queryByText('Title b')).not.toBeInTheDocument();
    expect(
      screen
        .getByText('Title a')
        .compareDocumentPosition(screen.getByText('open records')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('shows a collection selected by the kind filter instead of the items', () => {
    renderList(
      entries,
      {
        filter: { view: 'all', kind: 'records' },
        collections: { records: { list: <p>records list</p> } },
      },
      { renderers: [], feeds: [], categories: withRecords },
    );
    expect(screen.getByText('records list')).toBeInTheDocument();
    expect(screen.queryByText('Title a')).toBeNull();
    expect(screen.getByRole('combobox', { name: 'Type' })).toHaveTextContent(
      'Records',
    );
  });

  it('says nothing waits, or that no item of the kind matches with a way to clear it', () => {
    const onFilter = vi.fn();
    const { unmount } = render(
      <Frame>
        <InboxList
          filter={{ view: 'todo', kind: 'all' }}
          unread={0}
          pending={0}
          groups={{ decision: [], info: [] }}
          loaded
          query={query}
          selectedId={null}
          busy={false}
          onFilter={onFilter}
          onSelect={vi.fn()}
          onOpen={vi.fn()}
          onAction={vi.fn()}
        />
      </Frame>,
    );
    expect(screen.getByText('Nothing waiting for you')).toBeInTheDocument();
    expect(screen.queryByText('Clear filter')).toBeNull();
    unmount();
    renderList([], { filter: { view: 'all', kind: 'info' }, onFilter });
    expect(screen.getByText('No notifications')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filter' }));
    expect(onFilter).toHaveBeenCalledWith({
      view: 'all',
      kind: 'all',
      category: null,
    });
  });

  it('selects an item when its card is clicked', () => {
    const onSelect = vi.fn();
    renderList(entries, { onSelect });
    fireEvent.click(screen.getByText('Title a'));
    expect((onSelect.mock.calls[0]![0] as InboxEntry).item.id).toBe('a');
  });
});

const signOff = vi.fn();

/** A contributor's renderer, in a namespace of its own: QA sign-offs worded from their data, with one action. */
const qaRenderer = defineInboxRenderer<{ readonly build: string }>({
  source: 'qa',
  namespace: '@acme/qa',
  resources: {
    'en-US': { label: 'QA sign-off', detail: 'QA sign-off waiting' },
  },
  icon: () => FlaskConicalIcon,
  useWording() {
    const { t } = useTranslation();
    return {
      label: (_entry, where) => (where === 'detail' ? t('detail') : t('label')),
      text: (entry, model) => ({
        title: `Sign off ${String(entry.notice?.data?.build)}`,
        sentence: model ? `Loaded ${model.build}` : null,
      }),
      outcome: (outcome) => `QA ${outcome}`,
    };
  },
  useModel(entry) {
    const build = String(entry.notice?.data?.build);
    return useMemo(() => ({ build }), [build]);
  },

  useCanAct: (entry) =>
    entry.notice?.resolvedAt ? { state: 'none' } : { state: 'yes' },
  Actions: ({ entry, onDecided }) => (
    <button
      type='button'
      onClick={() => {
        signOff(entry.notice?.decisionKey);
        onDecided();
      }}
    >
      Sign off
    </button>
  ),
  Body: ({ model }) => <p>{`Build ${model.build} passed every check`}</p>,
});

function renderDetail(
  entry: InboxEntry,
  toolbar?: (input: { readonly title: string }) => ReactElement,
  onOpen = vi.fn(),
): ReturnType<typeof vi.fn> {
  const onAction = vi.fn();
  render(
    <Frame>
      <InboxRegistryProvider registry={{ renderers: [qaRenderer], feeds: [] }}>
        <InboxDetail
          entry={entry}
          busy={false}
          onBack={vi.fn()}
          onAction={onAction}
          onOpen={onOpen}
          toolbar={toolbar}
        />
      </InboxRegistryProvider>
    </Frame>,
  );
  return onAction;
}

describe('the inbox detail', () => {
  it('shows an item nobody renders as sent, with only read and delete, and its title opening it', () => {
    const [entry] = entriesOf(
      [item('a', { body: 'Something needs you' })],
      [notice('a', { data: { nested: { deep: [1, { x: null }] } } })],
    );
    const onOpen = vi.fn();
    renderDetail(entry!, undefined, onOpen);
    const title = screen.getByRole('heading', { name: 'Title a' });
    expect(screen.getByText('Something needs you')).toBeInTheDocument();
    // Without a renderer it reads as a notification of its category, or a plain one.
    expect(screen.getByText('Notification')).toBeInTheDocument();
    expect(
      screen
        .getAllByRole('button')
        .map((button) => button.ariaLabel ?? button.textContent),
    ).toEqual(['Back to the list', 'Mark as read', 'Delete']);
    // The title is the way to what the item is about.
    const link = within(title).getByRole('link', { name: 'Title a' });
    expect(link).toHaveAttribute('href', '/things/a');
    fireEvent.click(link);
    expect(onOpen).toHaveBeenCalledWith(entry);
  });

  it('keeps one header for every kind: the kind line, the title linking out, and the decision right under it', () => {
    const [entry] = entriesOf(
      [item('a')],
      [notice('a', { source: 'qa', data: { build: '#88' } })],
    );
    renderDetail(entry!);
    const header = screen
      .getByTestId('nocobase-inbox-detail')
      .querySelector('header')!;
    expect(within(header).getByText('QA sign-off waiting')).toBeInTheDocument();
    expect(
      within(
        within(header).getByRole('heading', { name: 'Sign off #88' }),
      ).getByRole('link'),
    ).toHaveAttribute('href', '/things/a');
    expect(
      within(header).getByRole('button', { name: 'Sign off' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Open' })).toBeNull();
  });

  it('links the record a renderer names, under a plain title, and shows it on the card without a sentence', () => {
    const [entry] = entriesOf([item('a')], []);
    const registry = (sentence: string | null): InboxRegistry => ({
      renderers: [
        {
          ...qaRenderer,
          source: undefined,
          kinds: ['task.due'],
          useModel: undefined,
          Body: undefined,
          useWording: () => ({
            label: () => 'Task',
            text: () => ({
              title: 'A task is due soon',
              subject: 'Call Acme',
              sentence,
            }),
          }),
        },
      ],
      feeds: [],
    });
    const due = { ...entry!, item: { ...entry!.item, kind: 'task.due' } };
    const onOpen = vi.fn();
    render(
      <Frame>
        <InboxRegistryProvider registry={registry('It ends at noon.')}>
          <InboxDetail
            entry={due}
            busy={false}
            onBack={vi.fn()}
            onAction={vi.fn()}
            onOpen={onOpen}
          />
        </InboxRegistryProvider>
      </Frame>,
    );
    expect(
      within(
        screen.getByRole('heading', { name: 'A task is due soon' }),
      ).queryByRole('link'),
    ).toBeNull();
    expect(screen.getByText('It ends at noon.')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Call Acme' });
    expect(link).toHaveAttribute('href', '/things/a');
    fireEvent.click(link);
    expect(onOpen).toHaveBeenCalledWith(due);

    renderList([due], {}, registry(null));
    expect(
      screen.getByRole('button', { name: /A task is due soon.*Call Acme/u }),
    ).toBeInTheDocument();
  });

  it('shows a plain title for an item with nowhere to go', () => {
    const [entry] = entriesOf(
      [item('a', { target: null })],
      [notice('a', { kind: 'info' })],
    );
    renderDetail(entry!);
    expect(
      screen.getByRole('heading', { name: 'Title a' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it("words, renders and decides a contributor's item in its namespace, with the toolbar slot", () => {
    const [entry] = entriesOf(
      [item('a')],
      [notice('a', { source: 'qa', data: { build: '#88' } })],
    );
    const onAction = renderDetail(entry!, ({ title }) => (
      <span>{`Ask about ${title}`}</span>
    ));
    expect(screen.getByText('QA sign-off waiting')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Sign off #88' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Loaded #88')).toBeInTheDocument();
    expect(
      screen.getByText('Build #88 passed every check'),
    ).toBeInTheDocument();
    expect(screen.getByText('Ask about Sign off #88')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sign off' }));
    expect(signOff).toHaveBeenCalledWith('k-a');
    // Deciding marks the item read.
    expect(onAction).toHaveBeenCalledWith(entry, 'read');
  });

  it('says how a settled decision ended, in its own words', () => {
    const [entry] = entriesOf(
      [item('a', { readAt: '2026-10-01T09:00:00.000Z' })],
      [
        notice('a', {
          source: 'qa',
          data: { build: '#88' },
          resolvedAt: '2026-10-01T09:00:00.000Z',
          outcome: 'passed',
        }),
      ],
    );
    renderDetail(entry!);
    expect(screen.getByText(/Handled/u)).toHaveTextContent('QA passed');
    expect(screen.queryByRole('button', { name: 'Sign off' })).toBeNull();
  });

  it('says what to do while nothing is selected', () => {
    render(
      <Frame>
        <InboxDetail
          entry={null}
          busy={false}
          onBack={vi.fn()}
          onAction={vi.fn()}
          onOpen={vi.fn()}
        />
      </Frame>,
    );
    expect(screen.getByText('Select an item to view it')).toBeInTheDocument();
  });
});

describe('the decision bar', () => {
  it('approves at once, and rejects only with a reason sent by Enter', () => {
    const onRun = vi.fn();
    render(
      <Frame>
        <DecisionActionsBar
          itemTitle='PM-1'
          pending={null}
          disabled={false}
          onRun={onRun}
        />
      </Frame>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    expect(onRun).toHaveBeenLastCalledWith('approve', '');
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    expect(screen.getByRole('button', { name: 'Reject' })).toBeDisabled();
    const box = screen.getByRole('textbox', { name: 'Reject: PM-1' });
    fireEvent.change(box, { target: { value: ' Not yet ' } });
    fireEvent.keyDown(box, { key: 'Enter', shiftKey: true });
    expect(onRun).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(onRun).toHaveBeenLastCalledWith('reject', 'Not yet');
  });
});
