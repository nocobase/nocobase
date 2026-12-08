import type { NotificationProviderApplicationConfig } from '@nocobase/app-plugin-notification/server';
import { Hono } from 'hono';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  notificationRuntimeToken,
  requireLogAccess,
} from '@nocobase/app-plugin-notification/server/route-kit/logs';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { notificationsGetLogRoute } from '@nocobase/app-plugin-notification/server/route-kit/logs';

const route: AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
> = defineApiRoutes(({ container }) =>
  new Hono().route(
    '/',
    notificationsGetLogRoute(
      '/notifications/logs/:logId',
      container.resolve(notificationRuntimeToken).logs,
      container.resolve(authenticationToken).required(),
      container.resolve(authorizationToken).middleware(),
      requireLogAccess,
    ),
  ),
);
export default route;
