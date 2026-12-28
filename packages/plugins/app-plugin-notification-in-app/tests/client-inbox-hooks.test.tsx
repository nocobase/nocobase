import type {
  ApiClient,
  RealtimeClient,
  RealtimeWatchOptions,
} from '@nocobase/app-client';
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren, ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { InboxItem } from '../client/api.js';
import { IN_APP_NOTIFICATION_REALTIME_TOPIC } from '../shared/realtime.js';

const mocks = vi.hoisted(() => ({
  appClient: {
    request: vi.fn(),
    stream: vi.fn(),
    repository: vi.fn(),
  } satisfies ApiClient,
  realtime: {
    connected: true,
    subscribe: vi.fn(),
    watch: vi.fn(),
    onOpen: vi.fn(),
    onError: vi.fn(),
    reconnect: vi.fn(),
    close: vi.fn(),
  } satisfies RealtimeClient,
  fetchInbox: vi.fn(),
  fetchUnreadCount: vi.fn(),
  fetchUnreadByCategory: vi.fn(),
  mutateInboxItem: vi.fn(),
  markInboxRead: vi.fn(),
  subscribe: vi.fn(),
}));

vi.mock('@nocobase/app-client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@nocobase/app-client')>();
  return {
    ...actual,
    useRealtimeReadiness: () => true,
    useApiClient: () => mocks.appClient,
    useService: (token: unknown) =>
      token === actual.realtimeClientToken ? mocks.realtime : mocks.appClient,
  };
});

vi.mock('../client/unread-count.js', () => ({
  fetchUnreadCount: mocks.fetchUnreadCount,
}));

vi.mock('../client/api.js', () => ({
  fetchInbox: mocks.fetchInbox,
  fetchUnreadByCategory: mocks.fetchUnreadByCategory,
  mutateInboxItem: mocks.mutateInboxItem,
  markInboxRead: mocks.markInboxRead,
}));

vi.mock('../client/subscription.js', () => ({
  subscribeToInboxInvalidations: mocks.subscribe,
}));

import {
  useInboxActions,
  useInboxItems,
  useInboxRefresh,
  useInboxUnreadByCategory,
  useInboxUnreadCount,
  inboxKeys,
} from '../client/inbox/index.js';

function item(id: string, readAt?: string): InboxItem {
  return {
    id,
    deliveryId: `d-${id}`,
    notificationId: `n-${id}`,
    title: `Title ${id}`,
    body: '',
    createdAt: '2026-10-01T00:00:00.000Z',
    ...(readAt ? { readAt } : {}),
  };
}

function setup(): {
  queryClient: QueryClient;
  wrapper: (props: PropsWithChildren) => ReactElement;
} {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  return {
    queryClient,
    wrapper: ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  };
}

function useInbox() {
  return {
    items: useInboxItems(2),
    unread: useInboxUnreadCount(),
    actions: useInboxActions(),
  };
}

function ids(result: ReturnType<typeof useInbox>): string[] {
  return (
    result.items.data?.pages.flatMap((page) =>
      page.data.map((entry) => `${entry.id}:${entry.readAt ? 'read' : 'new'}`),
    ) ?? []
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
});

/** Runs the refresh scheduler's coalescing delay and whatever it reads, without waiting in real time. */
async function settle(): Promise<void> {
  await act(() => vi.advanceTimersByTimeAsync(200));
}

describe('in-app notification inbox hooks', () => {
  it('pages the list by nextPageToken', async () => {
    mocks.fetchInbox.mockImplementation(
      (_client: unknown, filters: { pageToken?: string }) =>
        Promise.resolve(
          filters.pageToken === 'p2'
            ? { data: [item('3')] }
            : { data: [item('1'), item('2')], nextPageToken: 'p2' },
        ),
    );
    mocks.fetchUnreadCount.mockResolvedValue(3);
    const { wrapper } = setup();
    const { result } = renderHook(useInbox, { wrapper });

    await waitFor(() => expect(result.current.unread.data).toBe(3));
    await waitFor(() => expect(ids(result.current)).toHaveLength(2));
    expect(result.current.items.hasNextPage).toBe(true);
    await act(() => result.current.items.fetchNextPage());

    await waitFor(() =>
      expect(ids(result.current)).toEqual(['1:new', '2:new', '3:new']),
    );
    expect(mocks.fetchInbox).toHaveBeenLastCalledWith(
      mocks.appClient,
      { pageSize: 2, pageToken: 'p2' },
      expect.anything(),
    );
    expect(result.current.items.hasNextPage).toBe(false);
  });

  it('marks optimistically and refetches once settled', async () => {
    mocks.fetchInbox.mockResolvedValue({ data: [item('1'), item('2')] });
    mocks.fetchUnreadCount.mockResolvedValue(2);
    let finish: (value: InboxItem) => void = () => undefined;
    mocks.mutateInboxItem.mockReturnValue(
      new Promise<InboxItem>((resolve) => {
        finish = resolve;
      }),
    );
    const { wrapper } = setup();
    const { result } = renderHook(useInbox, { wrapper });
    await waitFor(() => expect(ids(result.current)).toHaveLength(2));
    await waitFor(() => expect(result.current.unread.data).toBe(2));

    let done: Promise<unknown> = Promise.resolve();
    act(() => {
      done = result.current.actions.mark('1', 'read');
    });
    await waitFor(() =>
      expect(ids(result.current)).toEqual(['1:read', '2:new']),
    );
    expect(result.current.unread.data).toBe(1);
    expect(mocks.mutateInboxItem).toHaveBeenCalledWith(
      mocks.appClient,
      '1',
      'read',
    );

    const fetches = mocks.fetchInbox.mock.calls.length;
    await act(async () => {
      finish(item('1', '2026-10-02T00:00:00.000Z'));
      await done;
    });
    await waitFor(() =>
      expect(mocks.fetchInbox.mock.calls.length).toBeGreaterThan(fetches),
    );
  });

  it('removes a deleted message and restores the cache when the server refuses', async () => {
    mocks.fetchInbox.mockResolvedValue({ data: [item('1'), item('2')] });
    mocks.fetchUnreadCount.mockResolvedValue(2);
    let fail: (error: Error) => void = () => undefined;
    mocks.mutateInboxItem.mockReturnValue(
      new Promise((_resolve, reject) => {
        fail = reject;
      }),
    );
    const { wrapper } = setup();
    const { result } = renderHook(useInbox, { wrapper });
    await waitFor(() => expect(ids(result.current)).toHaveLength(2));
    await waitFor(() => expect(result.current.unread.data).toBe(2));

    let done: Promise<unknown> = Promise.resolve();
    act(() => {
      done = result.current.actions.mark('1', 'delete');
    });
    await waitFor(() => expect(ids(result.current)).toEqual(['2:new']));
    expect(result.current.unread.data).toBe(1);

    await act(async () => {
      fail(new Error('refused'));
      await expect(done).rejects.toThrow('refused');
    });
    await waitFor(() =>
      expect(ids(result.current)).toEqual(['1:new', '2:new']),
    );
    expect(result.current.unread.data).toBe(2);
  });

  it('reads all at once', async () => {
    mocks.fetchInbox.mockResolvedValue({
      data: [item('1'), item('2', '2026-10-01T01:00:00.000Z')],
    });
    mocks.fetchUnreadCount.mockResolvedValue(1);
    mocks.markInboxRead.mockReturnValue(new Promise(() => undefined));
    const { wrapper } = setup();
    const { result } = renderHook(useInbox, { wrapper });
    await waitFor(() => expect(ids(result.current)).toHaveLength(2));
    await waitFor(() => expect(result.current.unread.data).toBe(1));

    act(() => {
      void result.current.actions.readAll();
    });

    await waitFor(() =>
      expect(ids(result.current)).toEqual(['1:read', '2:read']),
    );
    expect(result.current.unread.data).toBe(0);
    expect(result.current.actions.pending).toBe(true);
  });

  it('shares inbox refresh ownership and recovers only after both topics acknowledge', async () => {
    const callbacks = new Map<string, RealtimeWatchOptions<unknown>>();
    const close = vi.fn();
    mocks.realtime.watch.mockImplementation((topic, options) => {
      callbacks.set(topic, options!);
      return { state: 'subscribed', error: undefined, retry: vi.fn(), close };
    });
    mocks.fetchUnreadCount.mockResolvedValue(1);
    const { queryClient, wrapper } = setup();
    const view = renderHook(
      () => {
        useInboxRefresh(['app:inbox']);
        useInboxRefresh(['app:inbox']);
        return useInboxUnreadCount();
      },
      { wrapper },
    );
    await waitFor(() => expect(view.result.current.data).toBe(1));
    act(() => callbacks.forEach((callback) => callback.onReady?.()));
    expect(mocks.fetchUnreadCount).toHaveBeenCalledOnce();
    mocks.fetchUnreadCount.mockResolvedValue(2);
    act(() => {
      callbacks.forEach((callback) => callback.onStateChange?.('pending'));
      callbacks.forEach((callback) => callback.onReady?.());
    });
    await waitFor(() => expect(view.result.current.data).toBe(2));
    mocks.fetchUnreadCount.mockResolvedValue(3);
    act(() =>
      callbacks.get('app:inbox')!.onEvent?.({
        type: 'event',
        topic: 'app:inbox',
        payload: {},
        publishedAt: new Date().toISOString(),
      }),
    );
    await waitFor(() => expect(view.result.current.data).toBe(3));
    expect(mocks.realtime.watch).toHaveBeenCalledTimes(2);
    view.unmount();
    expect(close).toHaveBeenCalledTimes(2);
    queryClient.clear();
  });

  function watchTopics(): Map<string, RealtimeWatchOptions<unknown>> {
    const callbacks = new Map<string, RealtimeWatchOptions<unknown>>();
    mocks.realtime.watch.mockImplementation((topic, options) => {
      callbacks.set(topic, options!);
      return {
        state: 'subscribed',
        error: undefined,
        retry: vi.fn(),
        close: vi.fn(),
      };
    });
    return callbacks;
  }

  function inboxEvent(payload: unknown) {
    return {
      type: 'event' as const,
      topic: IN_APP_NOTIFICATION_REALTIME_TOPIC,
      payload,
      publishedAt: new Date().toISOString(),
    };
  }

  function showPage(): void {
    window.dispatchEvent(new Event('blur'));
    window.dispatchEvent(new Event('focus'));
    document.dispatchEvent(new Event('visibilitychange'));
  }

  it('reads nothing on focus or visibility while connected, and sets a pushed unread count without reading', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const callbacks = watchTopics();
    mocks.fetchUnreadCount.mockResolvedValue(1);
    const { queryClient, wrapper } = setup();
    // Let focus and visibility refetch what is stale, so only the inbox refresh can prevent a read.
    queryClient.setDefaultOptions({ queries: { retry: false, staleTime: 0 } });
    const view = renderHook(
      () => {
        useInboxRefresh();
        return useInboxUnreadCount();
      },
      { wrapper },
    );
    await waitFor(() => expect(view.result.current.data).toBe(1));
    act(() => callbacks.forEach((callback) => callback.onReady?.()));
    queryClient.setQueryData(inboxKeys.unread, 1, {
      updatedAt: Date.now() - 60_000,
    });

    for (let index = 0; index < 10; index++) act(showPage);
    await settle();
    expect(mocks.fetchUnreadCount).toHaveBeenCalledOnce();

    act(() =>
      callbacks.get(IN_APP_NOTIFICATION_REALTIME_TOPIC)!.onEvent?.(
        inboxEvent({
          kind: 'inbox.changed',
          change: 'created',
          unreadCount: 2,
        }),
      ),
    );
    await waitFor(() => expect(view.result.current.data).toBe(2));
    await settle();
    expect(mocks.fetchUnreadCount).toHaveBeenCalledOnce();
    expect(mocks.fetchInbox).not.toHaveBeenCalled();

    mocks.fetchUnreadCount.mockResolvedValue(5);
    act(() =>
      callbacks
        .get(IN_APP_NOTIFICATION_REALTIME_TOPIC)!
        .onEvent?.(inboxEvent({ kind: 'inbox.changed', change: 'created' })),
    );
    await waitFor(() => expect(view.result.current.data).toBe(5));
    expect(mocks.fetchUnreadCount).toHaveBeenCalledTimes(2);
    view.unmount();
    queryClient.clear();
  });

  it('refreshes an open list but not the count when an event carries it', async () => {
    const callbacks = watchTopics();
    mocks.fetchUnreadCount.mockResolvedValue(1);
    mocks.fetchInbox.mockResolvedValue({ data: [item('1')] });
    const { queryClient, wrapper } = setup();
    const view = renderHook(
      () => {
        useInboxRefresh();
        return useInbox();
      },
      { wrapper },
    );
    await waitFor(() => expect(ids(view.result.current)).toEqual(['1:new']));
    act(() => callbacks.forEach((callback) => callback.onReady?.()));
    mocks.fetchInbox.mockResolvedValue({ data: [item('2'), item('1')] });

    act(() =>
      callbacks.get(IN_APP_NOTIFICATION_REALTIME_TOPIC)!.onEvent?.(
        inboxEvent({
          kind: 'inbox.changed',
          change: 'created',
          unreadCount: 2,
        }),
      ),
    );

    await waitFor(() =>
      expect(ids(view.result.current)).toEqual(['2:new', '1:new']),
    );
    expect(view.result.current.unread.data).toBe(2);
    expect(mocks.fetchUnreadCount).toHaveBeenCalledOnce();
    view.unmount();
    queryClient.clear();
  });

  it('reads stale queries again on becoming visible while realtime is unavailable', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const callbacks = watchTopics();
    mocks.fetchUnreadCount.mockResolvedValue(1);
    const { queryClient, wrapper } = setup();
    const view = renderHook(
      () => {
        useInboxRefresh();
        return useInboxUnreadCount();
      },
      { wrapper },
    );
    await waitFor(() => expect(view.result.current.data).toBe(1));
    act(() =>
      callbacks.forEach((callback) =>
        callback.onError?.({ type: 'error', code: 'forbidden', message: '' }),
      ),
    );
    act(showPage);
    await settle();
    expect(mocks.fetchUnreadCount).toHaveBeenCalledOnce();

    mocks.fetchUnreadCount.mockResolvedValue(4);
    queryClient.setQueryData(inboxKeys.unread, 1, {
      updatedAt: Date.now() - 60_000,
    });
    act(showPage);
    await waitFor(() => expect(view.result.current.data).toBe(4));
    expect(mocks.fetchUnreadCount).toHaveBeenCalledTimes(2);
    view.unmount();
    queryClient.clear();
  });

  it('keeps a pushed unread count when an older read answers after it', async () => {
    const callbacks = watchTopics();
    let answer: (count: number) => void = () => undefined;
    mocks.fetchUnreadCount.mockReturnValue(
      new Promise<number>((resolve) => {
        answer = resolve;
      }),
    );
    const { queryClient, wrapper } = setup();
    const view = renderHook(
      () => {
        useInboxRefresh();
        return useInboxUnreadCount();
      },
      { wrapper },
    );
    await waitFor(() => expect(mocks.fetchUnreadCount).toHaveBeenCalledOnce());
    act(() => callbacks.forEach((callback) => callback.onReady?.()));

    act(() =>
      callbacks.get(IN_APP_NOTIFICATION_REALTIME_TOPIC)!.onEvent?.(
        inboxEvent({
          kind: 'inbox.changed',
          change: 'created',
          unreadCount: 2,
        }),
      ),
    );
    await waitFor(() => expect(view.result.current.data).toBe(2));
    await act(async () => {
      answer(1);
      await Promise.resolve();
    });

    await waitFor(() =>
      expect(queryClient.getQueryState(inboxKeys.unread)?.fetchStatus).toBe(
        'idle',
      ),
    );
    expect(view.result.current.data).toBe(2);
    expect(mocks.fetchUnreadCount).toHaveBeenCalledOnce();
    view.unmount();
    queryClient.clear();
  });

  it('reads each open query once when the browser comes back online, and once per batch of pushed counts', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const callbacks = watchTopics();
    mocks.fetchInbox.mockResolvedValue({ data: [item('1')] });
    mocks.fetchUnreadCount.mockResolvedValue(1);
    mocks.fetchUnreadByCategory.mockResolvedValue({ categories: [] });
    const { queryClient, wrapper } = setup();
    // Stale queries, so React Query's own reconnect refetch would read them a second time.
    queryClient.setDefaultOptions({ queries: { retry: false, staleTime: 0 } });
    const view = renderHook(
      () => {
        useInboxRefresh();
        return { ...useInbox(), categories: useInboxUnreadByCategory() };
      },
      { wrapper },
    );
    await waitFor(() => expect(ids(view.result.current)).toEqual(['1:new']));
    await waitFor(() =>
      expect(view.result.current.categories.data).toEqual([]),
    );
    act(() => callbacks.forEach((callback) => callback.onReady?.()));
    await settle();
    vi.clearAllMocks();

    act(() => {
      window.dispatchEvent(new Event('offline'));
      window.dispatchEvent(new Event('online'));
    });
    await settle();
    expect(mocks.fetchInbox).toHaveBeenCalledOnce();
    expect(mocks.fetchUnreadCount).toHaveBeenCalledOnce();
    expect(mocks.fetchUnreadByCategory).toHaveBeenCalledOnce();

    vi.clearAllMocks();
    act(() => {
      for (const unreadCount of [2, 3, 4])
        callbacks.get(IN_APP_NOTIFICATION_REALTIME_TOPIC)!.onEvent?.(
          inboxEvent({
            kind: 'inbox.changed',
            change: 'created',
            unreadCount,
          }),
        );
    });
    await settle();
    expect(view.result.current.unread.data).toBe(4);
    expect(mocks.fetchInbox).toHaveBeenCalledOnce();
    expect(mocks.fetchUnreadByCategory).toHaveBeenCalledOnce();
    expect(mocks.fetchUnreadCount).not.toHaveBeenCalled();
    view.unmount();
    queryClient.clear();
  });

  it('leaves other inbox queries alone when an event carries the unread count', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const callbacks = watchTopics();
    const pending = vi.fn().mockResolvedValue(0);
    mocks.fetchUnreadCount.mockResolvedValue(1);
    const { queryClient, wrapper } = setup();
    const view = renderHook(
      () => {
        useInboxRefresh(['app:inbox']);
        useQuery({
          queryKey: [...inboxKeys.all, 'source', 'tasks', 'pending'],
          queryFn: pending,
        });
        return useInboxUnreadCount();
      },
      { wrapper },
    );
    await waitFor(() => expect(view.result.current.data).toBe(1));
    act(() => callbacks.forEach((callback) => callback.onReady?.()));
    await settle();
    pending.mockClear();

    act(() =>
      callbacks.get(IN_APP_NOTIFICATION_REALTIME_TOPIC)!.onEvent?.(
        inboxEvent({
          kind: 'inbox.changed',
          change: 'created',
          unreadCount: 2,
        }),
      ),
    );
    await settle();
    expect(pending).not.toHaveBeenCalled();

    act(() =>
      callbacks.get('app:inbox')!.onEvent?.({
        type: 'event',
        topic: 'app:inbox',
        payload: {},
        publishedAt: new Date().toISOString(),
      }),
    );
    await settle();
    expect(pending).toHaveBeenCalledOnce();
    view.unmount();
    queryClient.clear();
  });
});
