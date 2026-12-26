import type { NotificationProviderApplicationConfig } from '@nocobase/app-plugin-notification/server';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono, type Context } from 'hono';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  notificationApiError,
  notificationErrorHandler,
  notificationRuntimeToken,
  deliveryLogDetailsSchema,
  deliveryParams,
  type SettingsEnv,
  tags,
  readAccess,
  access,
  withErrorGuidance,
  withRecipientNames,
} from '@nocobase/app-plugin-notification/server/route-kit/settings';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `GET /api/notifications/deliveries/:deliveryId`. */
const route: AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
> = defineApiRoutes<
  AppPluginApplication<NotificationProviderApplicationConfig>
>(({ container }) => {
  const router = new Hono<SettingsEnv>();

  const runtime = () => container.resolve(notificationRuntimeToken);
  const deliveryNotFound = (context: Context): never => {
    throw notificationApiError(context, {
      status: 'NOT_FOUND',
      reason: 'NOTIFICATION_DELIVERY_NOT_FOUND',
      key: 'errors.deliveryNotFound',
    });
  };
  router.onError(notificationErrorHandler).get(
    '/notifications/deliveries/:deliveryId',
    container.resolve(authenticationToken).required({ scopedKeys: true }),
    container.resolve(authorizationToken).middleware(),
    access('read'),
    describeRoute({
      tags,
      summary: 'Get a notification delivery',
      operationId: 'notificationsGetDelivery',
      description: `One delivery with what its send was about, every attempt and every retry audit. A failure carries its cause and how to fix it in the request's language when the channel type describes it. ${readAccess}`,
      responses: {
        200: dataResponse(deliveryLogDetailsSchema),
        404: apiErrorResponse(
          404,
          'No delivery has this id (`NOTIFICATION_DELIVERY_NOT_FOUND`).',
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', deliveryParams),
    async (context) => {
      const found = await runtime().logs.getDelivery(
        context.req.valid('param').deliveryId,
      );
      if (!found) return deliveryNotFound(context as Context);
      const [data] = withErrorGuidance(
        context as Context,
        runtime(),
        await withRecipientNames(container, [found]),
      );
      return context.json({ data });
    },
  );
  return new Hono().route('/', router);
});
export default route;
