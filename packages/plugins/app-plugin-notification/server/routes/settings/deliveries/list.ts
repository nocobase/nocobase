import type { NotificationProviderApplicationConfig } from '@nocobase/app-plugin-notification/server';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  notificationErrorHandler,
  notificationRuntimeToken,
  type NotificationDeliveryStatus,
  encodePageToken,
  parsePageToken,
  DELIVERY_OUTCOMES,
  OUTCOME_STATUSES,
  deliveryListMeta,
  deliveryLogEntrySchema,
  type NotificationDeliveryOutcome,
  type SettingsEnv,
  tags,
  readAccess,
  deliveryListQuery,
  access,
  withRecipientNames,
} from '@nocobase/app-plugin-notification/server/route-kit/settings';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `GET /api/notifications/deliveries`. */
const route: AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
> = defineApiRoutes<
  AppPluginApplication<NotificationProviderApplicationConfig>
>(({ container }) => {
  const router = new Hono<SettingsEnv>();

  const runtime = () => container.resolve(notificationRuntimeToken);
  router.onError(notificationErrorHandler).get(
    '/notifications/deliveries',
    container.resolve(authenticationToken).required(),
    container.resolve(authorizationToken).middleware(),
    access('read'),
    describeRoute({
      tags,
      summary: 'List notification deliveries',
      operationId: 'notificationsListDeliveries',
      description: `The delivery log: one row per channel delivery, newest first, filtered by outcome, channel, kind, recipient or source, and creation time. \`meta.statusCounts\` counts the deliveries matching every filter but \`status\`. \`meta.total\` counts the deliveries matching every filter. Pages by number with \`page\`, or by \`pageToken\`: pass \`meta.nextPageToken\` back with the same filters; it is absent on the last page. A delivery to an application user, such as an in-app message, carries the user's name as \`recipientName\`. Message content and recipient snapshots are never included. ${readAccess}`,
      responses: {
        200: listResponse(deliveryLogEntrySchema, deliveryListMeta),
        400: apiErrorResponse(
          400,
          'The `pageToken` was not issued by this list (`INVALID_PAGE_TOKEN`).',
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', deliveryListQuery),
    async (context) => {
      const { status, channel, kind, q, from, to, pageSize, page, pageToken } =
        context.req.valid('query');
      const before =
        page !== undefined || pageToken === undefined
          ? undefined
          : parsePageToken(pageToken);
      const filter = {
        ...(status
          ? {
              statuses: OUTCOME_STATUSES[
                status
              ] as readonly NotificationDeliveryStatus[],
            }
          : {}),
        ...(channel ? { channelName: channel } : {}),
        ...(kind ? { kind } : {}),
        ...(q ? { search: q } : {}),
        ...(from ? { from: new Date(from).toISOString() } : {}),
        ...(to ? { to: new Date(to).toISOString() } : {}),
      };
      const logs = runtime().logs;
      const [rows, counts] = await Promise.all([
        logs.listDeliveryLog(
          filter,
          pageSize + 1,
          before,
          page === undefined ? undefined : (page - 1) * pageSize,
        ),
        logs.countDeliveryStatuses(filter),
      ]);
      const data = await withRecipientNames(
        container,
        rows.slice(0, pageSize),
      );
      const last = data.at(-1);
      const statusCounts = Object.fromEntries(
        DELIVERY_OUTCOMES.map((outcome: NotificationDeliveryOutcome) => [
          outcome,
          OUTCOME_STATUSES[outcome].reduce(
            (total, item) =>
              total + (counts[item as NotificationDeliveryStatus] ?? 0),
            0,
          ),
        ]),
      );
      const total = status
        ? (statusCounts[status] ?? 0)
        : Object.values(counts).reduce((sum, count) => sum + (count ?? 0), 0);
      return context.json({
        data,
        meta: {
          statusCounts,
          total,
          ...(page === undefined ? {} : { page }),
          pageSize,
          ...(rows.length > pageSize && last
            ? { nextPageToken: encodePageToken(last.delivery) }
            : {}),
        },
      });
    },
  );
  return new Hono().route('/', router);
});
export default route;
