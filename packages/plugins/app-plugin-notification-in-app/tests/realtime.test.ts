import { describe, expect, it, vi } from 'vitest';

import { createRealtimeInAppStore } from '../server/realtime.js';
import { MemoryInAppStore } from '../server/store.js';

describe('createRealtimeInAppStore', () => {
  it('publishes user-scoped changes with the unread count after durable mutations', async () => {
    const publishFor = vi.fn();
    const store = createRealtimeInAppStore(new MemoryInAppStore(), {
      publishFor,
    });
    const deliver = (id: string) =>
      store.deliver({
        deliveryId: `delivery-${id}`,
        notificationId: `notification-${id}`,
        userId: 'user-1',
        message: { body: 'Review the request.' },
        createdAt: '2026-08-26T00:00:00.000Z',
      });

    const first = await deliver('1');
    const second = await deliver('2');
    await store.update({ id: first.id, userId: 'user-1', action: 'read' });
    await store.update({ id: first.id, userId: 'user-1', action: 'unread' });
    await store.update({ id: second.id, userId: 'user-1', action: 'delete' });
    await store.markAllRead('user-1');
    await store.markAllRead('user-1');

    expect(publishFor.mock.calls).toEqual(
      (
        [
          ['created', 1],
          ['created', 2],
          ['read', 1],
          ['unread', 2],
          ['deleted', 1],
          ['read-all', 0],
        ] as const
      ).map(([change, unreadCount]) => [
        'user-1',
        { kind: 'inbox.changed', change, unreadCount },
      ]),
    );
  });

  it('publishes without the unread count when counting fails', async () => {
    const reportError = vi.fn();
    const publishFor = vi.fn();
    const memory = new MemoryInAppStore();
    vi.spyOn(memory, 'countUnread').mockRejectedValue(new Error('timeout'));
    const store = createRealtimeInAppStore(
      memory,
      { publishFor },
      { error: reportError },
    );

    await store.deliver({
      deliveryId: 'delivery-1',
      notificationId: 'notification-1',
      userId: 'user-1',
      message: { body: 'Still published.' },
      createdAt: '2026-08-26T00:00:00.000Z',
    });

    expect(publishFor).toHaveBeenCalledWith('user-1', {
      kind: 'inbox.changed',
      change: 'created',
    });
    expect(reportError).toHaveBeenCalledWith(
      { err: expect.any(Error) },
      expect.any(String),
    );
  });

  it('does not turn realtime publication failure into storage failure', async () => {
    const reportError = vi.fn();
    const store = createRealtimeInAppStore(
      new MemoryInAppStore(),
      {
        publishFor: vi.fn().mockRejectedValue(new Error('broker unavailable')),
      },
      { error: reportError },
    );

    await expect(
      store.deliver({
        deliveryId: 'delivery-1',
        notificationId: 'notification-1',
        userId: 'user-1',
        message: { body: 'Still stored.' },
        createdAt: '2026-08-26T00:00:00.000Z',
      }),
    ).resolves.toMatchObject({ body: 'Still stored.' });
    expect(reportError).toHaveBeenCalledWith(
      { err: expect.any(Error) },
      expect.any(String),
    );
  });
});
