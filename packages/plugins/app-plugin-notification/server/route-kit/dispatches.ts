import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import { type NotificationProviderApplicationConfig } from '@nocobase/app-plugin-notification/server';
import {
  NotificationLogDetailsSchema,
  NotificationLogListQuery,
  NotificationLogParams,
  encodePageToken,
  logsAccess,
  notificationApiError,
  notificationErrorHandler,
  notificationRuntimeToken,
  parsePageToken,
  requireLogAccess,
  tags,
  type NotificationLogsEnv,
  type NotificationRouterOptions,
} from '@nocobase/app-plugin-notification/server/route-kit/logs';
import { type AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';
import { z } from 'zod';
import { successor } from './successor.js';
import type { NotificationLogs } from '@nocobase/notification';
type Route = AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
>;
const dispatchSchema = z.intersection(
  NotificationLogDetailsSchema,
  z.object({
    skipped: z.array(
      z.object({
        userId: z.string(),
        channelType: z.string(),
        reason: z.string(),
      }),
    ),
    skippedSummary: z.record(z.string(), z.number()),
  }),
);
/** Build the endpoint for the plugin and its standalone router. */
export function notificationsGetLogRoute(
  path: string,
  logs: NotificationRouterOptions['logs'],
  authenticate: MiddlewareHandler<AuthEnv>,
  authorize: MiddlewareHandler<AuthorizationEnv>,
  access: MiddlewareHandler<NotificationLogsEnv>,
  legacy = true,
  publicBasePath = '',
): Hono<NotificationLogsEnv> {
  return new Hono<NotificationLogsEnv>().onError(notificationErrorHandler).get(
    path,
    successor(legacy, publicBasePath),
    authenticate,
    authorize,
    access,
    describeRoute({
      tags,
      summary: 'Get a notification log',
      ...(legacy && { deprecated: true }),
      operationId: legacy ? 'notificationsGetLog' : 'notificationsGetDispatch',
      description: `One notification with its deliveries, attempts and retry audits. ${logsAccess}`,
      responses: {
        200: dataResponse(
          legacy ? NotificationLogDetailsSchema : dispatchSchema,
        ),
        ...apiErrorResponses,
        404: apiErrorResponse(
          404,
          'No notification log has this id (`NOTIFICATION_LOG_NOT_FOUND`).',
        ),
      },
    }),
    apiValidator(
      'param',
      legacy
        ? NotificationLogParams
        : z.object({ dispatchId: z.string().min(1) }),
    ),
    async (context) => {
      const logId = context.req.param(legacy ? 'logId' : 'dispatchId')!;
      const details = legacy
        ? await logs.get(logId)
        : await (logs as NotificationLogs).getDispatch(logId);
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

export function createGetDispatchRoute(legacy = false): Route {
  return defineApiRoutes(({ container, publicBasePath }) =>
    new Hono().route(
      '/',
      notificationsGetLogRoute(
        legacy
          ? '/notifications/logs/:logId'
          : '/notifications/dispatches/:dispatchId',
        container.resolve(notificationRuntimeToken).logs,
        container.resolve(authenticationToken).required({ scopedKeys: true }),
        container.resolve(authorizationToken).middleware(),
        requireLogAccess,
        legacy,
        publicBasePath,
      ),
    ),
  );
}
/** Build the endpoint for the plugin and its standalone router. */
export function notificationsListLogsRoute(
  path: string,
  logs: NotificationRouterOptions['logs'],
  authenticate: MiddlewareHandler<AuthEnv>,
  authorize: MiddlewareHandler<AuthorizationEnv>,
  access: MiddlewareHandler<NotificationLogsEnv>,
  legacy = true,
  publicBasePath = '',
): Hono<NotificationLogsEnv> {
  return new Hono<NotificationLogsEnv>().onError(notificationErrorHandler).get(
    path,
    successor(legacy, publicBasePath),
    authenticate,
    authorize,
    access,
    describeRoute({
      tags,
      summary: 'List notification logs',
      ...(legacy && { deprecated: true }),
      operationId: legacy
        ? 'notificationsListLogs'
        : 'notificationsListDispatches',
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

export function createListDispatchesRoute(legacy = false): Route {
  return defineApiRoutes(({ container, publicBasePath }) =>
    new Hono().route(
      '/',
      notificationsListLogsRoute(
        legacy ? '/notifications/logs' : '/notifications/dispatches',
        container.resolve(notificationRuntimeToken).logs,
        container.resolve(authenticationToken).required({ scopedKeys: true }),
        container.resolve(authorizationToken).middleware(),
        requireLogAccess,
        legacy,
        publicBasePath,
      ),
    ),
  );
}
