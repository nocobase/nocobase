import { inAppNotificationStoreToken } from '@nocobase/app-plugin-notification-in-app/server/route-kit/messages';
import { Hono } from 'hono';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { notificationInAppMarkMessageUnreadRoute } from '@nocobase/app-plugin-notification-in-app/server/route-kit/messages';

const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>(({ container }) =>
    new Hono().route(
      '/',
      notificationInAppMarkMessageUnreadRoute(
        container.resolve(inAppNotificationStoreToken),
        container.resolve(authenticationToken).required(),
        '/notificationInApp/messages/:messageId/markUnread',
      ),
    ),
  );
export default route;
