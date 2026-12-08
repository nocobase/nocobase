import type { NotificationProviderApplicationConfig } from '@nocobase/app-plugin-notification/server';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  notificationApiError,
  notificationErrorHandler,
  NotificationLogDetailsSchema,
  NotificationLogParams,
  notificationRuntimeToken,
  tags,
  logsAccess,
  requireLogAccess,
  type NotificationLogsEnv,
  passThrough,
} from '@nocobase/app-plugin-notification/server/route-kit/logs';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import type { MiddlewareHandler } from 'hono';
import type { NotificationRouterOptions } from '@nocobase/app-plugin-notification/server/route-kit/logs';

/** Build the log endpoint for the plugin or its standalone log router. */
export function notificationsGetLogRoute(
  path: string,
  logs: NotificationRouterOptions['logs'],
  authenticate: MiddlewareHandler<AuthEnv> = async (_context, next) => {
    await next();
  },
  authorize: MiddlewareHandler<AuthorizationEnv> = async (_context, next) => {
    await next();
  },
  access: MiddlewareHandler<NotificationLogsEnv> = passThrough,
): Hono<NotificationLogsEnv> {
  return new Hono<NotificationLogsEnv>().onError(notificationErrorHandler).get(
    path,
    authenticate,
    authorize,
    access,
    describeRoute({
      tags,
      summary: 'Get a notification log',
      operationId: 'notificationsGetLog',
      description: `One notification with its deliveries, attempts and retry audits. ${logsAccess}`,
      responses: {
        200: dataResponse(NotificationLogDetailsSchema),
        ...apiErrorResponses,
        404: apiErrorResponse(
          404,
          'No notification log has this id (`NOTIFICATION_LOG_NOT_FOUND`).',
        ),
      },
    }),
    apiValidator('param', NotificationLogParams),
    async (context) => {
      const { logId } = context.req.valid('param');
      const details = await logs.get(logId);
      if (!details)
        throw notificationApiError(context, {
          status: 'NOT_FOUND',
          reason: 'NOTIFICATION_LOG_NOT_FOUND',
          key: 'errors.logNotFound',
        });
      return context.json({ data: details });
    },
  );
}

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
