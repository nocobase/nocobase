import { inAppNotificationStoreToken } from '@nocobase/app-plugin-notification-in-app/server/route-kit/messages';
import { Hono } from 'hono';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { notificationInAppMarkMessageReadRoute } from '@nocobase/app-plugin-notification-in-app/server/route-kit/messages';

const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>(({ container }) =>
    new Hono().route(
      '/',
      notificationInAppMarkMessageReadRoute(
        container.resolve(inAppNotificationStoreToken),
        container.resolve(authenticationToken).required(),
        '/notificationInApp/messages/:messageId/markRead',
      ),
    ),
  );
export default route;
