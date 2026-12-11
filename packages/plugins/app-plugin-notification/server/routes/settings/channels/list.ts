import type { NotificationProviderApplicationConfig } from '@nocobase/app-plugin-notification/server';
import {
  apiErrorResponses,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono, type Context } from 'hono';
import { z } from 'zod';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  notificationErrorHandler,
  notificationRuntimeToken,
  channelSchema,
  deliverySettingsSchema,
  type SettingsEnv,
  tags,
  readAccess,
  access,
  resolveRequestText,
} from '@nocobase/app-plugin-notification/server/route-kit/settings';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `GET /api/notifications/channels`. */
const route: AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
> = defineApiRoutes<
  AppPluginApplication<NotificationProviderApplicationConfig>
>(({ container }) => {
  const router = new Hono<SettingsEnv>();

  const runtime = () => container.resolve(notificationRuntimeToken);
  router.onError(notificationErrorHandler).get(
    '/notifications/channels',
    container.resolve(authenticationToken).required(),
    container.resolve(authorizationToken).middleware(),
    access('read'),
    describeRoute({
      tags,
      summary: 'List notification channels',
      operationId: 'notificationsListChannels',
      description: `Every channel in \`notification.channels\` with its type, a summary of its configuration that tells only whether each secret is set, the problems found in its configuration, and its deliveries in the last 24 hours. Type names, summary labels and problems are in the request's language. \`meta\` carries the retry and jobs settings deliveries use. A bounded configuration list, not paginated. ${readAccess}`,
      responses: {
        200: listResponse(
          channelSchema,
          z.object({
            total: z.number().int().min(0),
            delivery: deliverySettingsSchema,
          }),
        ),
        ...apiErrorResponses,
      },
    }),
    async (context) => {
      const text = (value: Parameters<typeof resolveRequestText>[1]) =>
        resolveRequestText(context as Context, value);
      const data = (await runtime().channels()).map((channel) => ({
        ...channel,
        ...(channel.typeLabel === undefined
          ? {}
          : { typeLabel: text(channel.typeLabel) }),
        summary: channel.summary.map((item) => ({
          ...item,
          label: text(item.label),
        })),
        issues: channel.issues.map((issue) => ({
          ...issue,
          message: text(issue.message),
        })),
      }));
      return context.json({
        data,
        meta: { total: data.length, delivery: runtime().deliverySettings() },
      });
    },
  );
  return new Hono().route('/', router);
});
export default route;
