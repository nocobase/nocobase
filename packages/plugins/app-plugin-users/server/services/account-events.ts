import type {
  UserAccountEvent,
  UserAccountEventListener,
  UserAccountEvents,
} from '../tokens.js';

export function createUserAccountEvents(
  onError: (error: unknown, event: UserAccountEvent) => void,
): UserAccountEvents & { publish(event: UserAccountEvent): void } {
  const subscriptions = new Set<{ listener: UserAccountEventListener }>();

  async function notify(
    listener: UserAccountEventListener,
    event: UserAccountEvent,
  ): Promise<void> {
    try {
      await listener(event);
    } catch (error) {
      onError(error, event);
    }
  }

  return {
    subscribe(listener) {
      const subscription = { listener };
      subscriptions.add(subscription);
      return () => {
        subscriptions.delete(subscription);
      };
    },
    publish(event) {
      if (subscriptions.size === 0) return;
      setImmediate(() => {
        for (const { listener } of [...subscriptions]) {
          void notify(listener, event);
        }
      });
    },
  };
}
