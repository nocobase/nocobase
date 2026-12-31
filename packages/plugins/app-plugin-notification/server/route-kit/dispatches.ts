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
import { userNames } from '../recipient-names.js';
import { successor } from './successor.js';
import type { NotificationLogs } from '@nocobase/notification';
type Route = AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
>;
const skippedSummarySchema = z
  .record(z.string(), z.number().int().min(0))
  .meta({
    description:
      'How many times the send left a recipient out, per reason: `preference`, `no_channel` or `no_recipient`.',
  });
/** `GET /notifications/dispatches`: the cursor-paged list, and filters that page by number. */
const dispatchListQuery = NotificationLogListQuery.extend({
  skipped: z.enum(['true']).optional().meta({
    description: 'Only the sends that left at least one recipient out.',
  }),
  kind: z.string().min(1).max(200).optional(),
  q: z.string().trim().min(1).max(200).optional().meta({
    description:
      'An exact notification id, source reference id, source label or idempotency key.',
  }),
  from: z.iso
    .datetime({ offset: true })
    .optional()
    .meta({ description: 'Sent at or after this instant.' }),
  to: z.iso
    .datetime({ offset: true })
    .optional()
    .meta({ description: 'Sent before this instant.' }),
  page: z.coerce.number().int().min(1).max(100_000).optional().meta({
    description:
      'A page number, counted from 1. Without it a filtered list starts at the first page.',
  }),
});
const dispatchListItemSchema = z.intersection(
  NotificationLogDetailsSchema,
  z.object({ skippedSummary: skippedSummarySchema.optional() }),
);
const dispatchListMeta = z.object({
  nextPageToken: z.string().optional(),
  total: z.number().int().min(0).optional().meta({
    description: 'Sends matching every filter; only when paged by number.',
  }),
  page: z.number().int().min(1).optional(),
  pageSize: z.number().int().min(1).optional(),
});
/** At most this many skipped recipients of one send are named, so a large send stays one bounded user lookup. */
const NAMED_SKIPPED_LIMIT = 100;
const dispatchSchema = z.intersection(
  NotificationLogDetailsSchema,
  z.object({
    skipped: z.array(
      z.object({
        userId: z.string(),
        userName: z
          .string()
          .optional()
          .meta({
            description: `The user's name, for the first ${NAMED_SKIPPED_LIMIT} entries.`,
          }),
        channelType: z.string(),
        reason: z.string(),
      }),
    ),
    skippedSummary: skippedSummarySchema,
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
  names?: (userIds: readonly string[]) => Promise<ReadonlyMap<string, string>>,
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
      const notFound = () =>
        notificationApiError(context, {
          status: 'NOT_FOUND',
          reason: 'NOTIFICATION_LOG_NOT_FOUND',
          key: 'errors.logNotFound',
        });
      if (legacy) {
        const details = await logs.get(logId);
        if (!details) throw notFound();
        return context.json({ data: details });
      }
      const dispatch = await (logs as NotificationLogs).getDispatch(logId);
      if (!dispatch) throw notFound();
      const named = await names?.([
        ...new Set(
          dispatch.skipped
            .slice(0, NAMED_SKIPPED_LIMIT)
            .map(({ userId }) => userId),
        ),
      ]);
      return context.json({
        data: {
          ...dispatch,
          skipped: dispatch.skipped.map((entry) => {
            const userName = named?.get(entry.userId);
            return userName ? { ...entry, userName } : entry;
          }),
        },
      });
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
        (userIds) => userNames(container, userIds),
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
      description: `Every notification the application sent, newest first, with its deliveries and attempts. Message content and recipients are never included. Pages by \`pageToken\`: pass \`meta.nextPageToken\` back unchanged; it is absent on the last page, and a token this list did not issue answers 400 \`INVALID_PAGE_TOKEN\`.${legacy ? '' : ' With `page` or a filter it pages by number instead, ignores `pageToken`, and each send carries `skippedSummary`.'} ${logsAccess}`,
      responses: {
        200: legacy
          ? listResponse(NotificationLogDetailsSchema)
          : listResponse(dispatchListItemSchema, dispatchListMeta),
        ...apiErrorResponses,
        400: apiErrorResponse(
          400,
          'The `pageToken` was not issued by this list (`INVALID_PAGE_TOKEN`).',
        ),
      },
    }),
    apiValidator(
      'query',
      legacy ? NotificationLogListQuery : dispatchListQuery,
    ),
    async (context) => {
      const query: z.infer<typeof dispatchListQuery> =
        context.req.valid('query');
      const { pageSize, pageToken, skipped, kind, q, from, to } = query;
      if (query.page || skipped || kind || q || from || to) {
        const page = query.page ?? 1;
        const { items, total } = await (
          logs as NotificationLogs
        ).listDispatchLog(
          {
            ...(skipped ? { skipped: true } : {}),
            ...(kind ? { kind } : {}),
            ...(q ? { search: q } : {}),
            ...(from ? { from: new Date(from).toISOString() } : {}),
            ...(to ? { to: new Date(to).toISOString() } : {}),
          },
          pageSize,
          (page - 1) * pageSize,
        );
        return context.json({ data: items, meta: { total, page, pageSize } });
      }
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
