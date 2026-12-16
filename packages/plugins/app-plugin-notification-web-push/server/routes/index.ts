import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';

import webPushReadPushKey from './subscriptions/read-key.js';
import webPushListPushSubscriptions from './subscriptions/list.js';
import webPushSavePushSubscription from './subscriptions/save.js';
import webPushUpdatePushSubscription from './subscriptions/update.js';
import webPushDeletePushSubscription from './subscriptions/delete.js';
import webPushTestPushSubscription from './subscriptions/test.js';

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  webPushReadPushKey,
  webPushListPushSubscriptions,
  webPushSavePushSubscription,
  webPushUpdatePushSubscription,
  webPushDeletePushSubscription,
  webPushTestPushSubscription,
];
export default routes;
