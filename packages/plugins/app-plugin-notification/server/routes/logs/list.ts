import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import type { NotificationProviderApplicationConfig } from '@nocobase/app-plugin-notification/server';
import {
  notificationErrorHandler,
  NotificationLogDetailsSchema,
  NotificationLogListQuery,
  logsAccess,
  tags,
  encodePageToken,
  parsePageToken,
  notificationRuntimeToken,
  requireLogAccess,
  type NotificationLogsEnv,
  type NotificationRouterOptions,
} from '@nocobase/app-plugin-notification/server/route-kit/logs';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';

/** Build the endpoint for the plugin and its standalone router. */
export function notificationsListLogsRoute(
  path: string,
  logs: NotificationRouterOptions['logs'],
  authenticate: MiddlewareHandler<AuthEnv>,
  authorize: MiddlewareHandler<AuthorizationEnv>,
  access: MiddlewareHandler<NotificationLogsEnv>,
): Hono<NotificationLogsEnv> {
  return new Hono<NotificationLogsEnv>().onError(notificationErrorHandler).get(
    path,
    authenticate,
    authorize,
    access,
    describeRoute({
      tags,
      summary: 'List notification logs',
      operationId: 'notificationsListLogs',
      description: `Every notification the application sent, newest first, with its deliveries and attempts. Message content and recipients are never included. Pages by \`pageToken\`: pass \`meta.nextPageToken\` back unchanged; it is absent on the last page, and a token this list did not issue answers 400 \`INVALID_PAGE_TOKEN\`. ${logsAccess}`,
      responses: {
        200: listResponse(NotificationLogDetailsSchema),
        ...apiErrorResponses,
        400: apiErrorResponse(
          400,
          'The `pageToken` was not issued by this list (`INVALID_PAGE_TOKEN`).',
        ),
      },
    }),
    apiValidator('query', NotificationLogListQuery),
    async (context) => {
      const { pageSize, pageToken } = context.req.valid('query');
      const before =
        pageToken === undefined ? undefined : parsePageToken(pageToken);
      const rows = await logs.listDetails(pageSize + 1, before);
      const data = rows.slice(0, pageSize);
      const last = data.at(-1);
      return context.json({
        data,
        meta:
          rows.length > pageSize && last
            ? { nextPageToken: encodePageToken(last.log) }
            : {},
      });
    },
  );
}

const route: AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
> = defineApiRoutes(({ container }) =>
  new Hono().route(
    '/',
    notificationsListLogsRoute(
      '/notifications/logs',
      container.resolve(notificationRuntimeToken).logs,
      container.resolve(authenticationToken).required({ scopedKeys: true }),
      container.resolve(authorizationToken).middleware(),
      requireLogAccess,
    ),
  ),
);
export default route;
