import type { RealtimeUserTopic } from '@nocobase/app-server/realtime';

import {
  type InAppNotificationChange,
  type InAppNotificationRealtimeEvent,
} from '../shared/realtime.js';
import type { InAppStore } from './store.js';

export {
  IN_APP_NOTIFICATION_REALTIME_TOPIC,
  type InAppNotificationChange,
  type InAppNotificationRealtimeEvent,
} from '../shared/realtime.js';

export type InAppNotificationRealtimeTopic = Pick<
  RealtimeUserTopic<InAppNotificationRealtimeEvent>,
  'publishFor'
>;

export function createRealtimeInAppStore(
  store: InAppStore,
  topic: InAppNotificationRealtimeTopic,
): InAppStore {
  return {
    async deliver(input) {
      const item = await store.deliver(input);
      await publishChange(store, topic, input.userId, 'created');
      return item;
    },
    list(input) {
      return store.list(input);
    },
    countUnread(userId) {
      return store.countUnread(userId);
    },
    countUnreadByCategory(userId) {
      return store.countUnreadByCategory(userId);
    },
    async update(input) {
      const item = await store.update(input);
      if (item) {
        await publishChange(
          store,
          topic,
          input.userId,
          input.action === 'delete' ? 'deleted' : input.action,
        );
      }
      return item;
    },
    async markAllRead(userId) {
      const updated = await store.markAllRead(userId);
      if (updated > 0) {
        await publishChange(store, topic, userId, 'read-all', 0);
      }
      return updated;
    },
  };
}

/** Publishes a change with the recipient's unread count, so an open badge updates without reading it back. */
async function publishChange(
  store: InAppStore,
  topic: InAppNotificationRealtimeTopic,
  userId: string,
  change: InAppNotificationChange,
  knownUnreadCount?: number,
): Promise<void> {
  let unreadCount = knownUnreadCount;
  if (unreadCount === undefined) {
    try {
      unreadCount = await store.countUnread(userId);
    } catch (error) {
      // Without the count, clients read it back themselves.
      console.error(
        'Failed to count unread in-app notifications for a realtime event.',
        error,
      );
    }
  }
  try {
    await topic.publishFor(userId, {
      kind: 'inbox.changed',
      change,
      ...(unreadCount === undefined ? {} : { unreadCount }),
    });
  } catch (error) {
    console.error(
      'Failed to publish in-app notification realtime event.',
      error,
    );
  }
}
