import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';

import notificationInAppListMessages from './messages/list.js';
import notificationInAppCountUnreadMessages from './messages/count-unread.js';
import notificationInAppMarkAllMessagesRead from './messages/mark-all-read.js';
import notificationInAppMarkMessageRead from './messages/mark-read.js';
import notificationInAppMarkMessageUnread from './messages/mark-unread.js';
import notificationInAppDeleteMessage from './messages/delete.js';

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  notificationInAppListMessages,
  notificationInAppCountUnreadMessages,
  notificationInAppMarkAllMessagesRead,
  notificationInAppMarkMessageRead,
  notificationInAppMarkMessageUnread,
  notificationInAppDeleteMessage,
];
export default routes;
