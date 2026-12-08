import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import { Hono, type MiddlewareHandler } from 'hono';
import type { InAppRouterEnv } from './route-kit/messages.js';
import type { InAppStore } from './store.js';
import { notificationInAppListMessagesRoute } from './routes/messages/list.js';
import { notificationInAppCountUnreadMessagesRoute } from './routes/messages/count-unread.js';
import { notificationInAppMarkAllMessagesReadRoute } from './routes/messages/mark-all-read.js';
import { notificationInAppMarkMessageReadRoute } from './routes/messages/mark-read.js';
import { notificationInAppMarkMessageUnreadRoute } from './routes/messages/mark-unread.js';
import { notificationInAppDeleteMessageRoute } from './routes/messages/delete.js';
export interface CreateInAppRouterOptions {
  /**
   * Authenticates every inbox request and sets `auth` on the context, answering 401 itself when nobody is signed in.
   * The plugin passes the authentication plugin's `auth.required()`, which also rejects a cookie-authenticated write from an
   * untrusted origin (`INVALID_CSRF_ORIGIN`); the inbox has no CSRF mechanism of its own.
   */
  readonly authenticate: MiddlewareHandler<AuthEnv>;
}

/** Build the inbox router with caller-supplied authentication. */
export function createInAppRouter(
  store: InAppStore,
  options: CreateInAppRouterOptions,
): Hono<InAppRouterEnv> {
  const { authenticate } = options;
  return new Hono<InAppRouterEnv>()
    .route(
      '/',
      notificationInAppListMessagesRoute(store, authenticate, '/messages'),
    )
    .route(
      '/',
      notificationInAppCountUnreadMessagesRoute(
        store,
        authenticate,
        '/messages/unreadCount',
      ),
    )
    .route(
      '/',
      notificationInAppMarkAllMessagesReadRoute(
        store,
        authenticate,
        '/messages/markAllRead',
      ),
    )
    .route(
      '/',
      notificationInAppMarkMessageReadRoute(
        store,
        authenticate,
        '/messages/:messageId/markRead',
      ),
    )
    .route(
      '/',
      notificationInAppMarkMessageUnreadRoute(
        store,
        authenticate,
        '/messages/:messageId/markUnread',
      ),
    )
    .route(
      '/',
      notificationInAppDeleteMessageRoute(
        store,
        authenticate,
        '/messages/:messageId',
      ),
    );
}
