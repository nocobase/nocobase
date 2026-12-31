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
  NotificationDeliveryRetryError,
  NotificationTransportUnavailableError,
  notificationRateLimit,
  rateLimitedResponse,
  notificationRuntimeToken,
  deliveryLogDetailsSchema,
  deliveryParams,
  type SettingsEnv,
  tags,
  manageAccess,
  retryInput,
  access,
  withErrorGuidance,
} from '@nocobase/app-plugin-notification/server/route-kit/settings';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `POST /api/notifications/deliveries/:deliveryId/retry`. */
const route: AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
> = defineApiRoutes<
  AppPluginApplication<NotificationProviderApplicationConfig>
>(({ container, config }) => {
  const router = new Hono<SettingsEnv>();

  const runtime = () => container.resolve(notificationRuntimeToken);
  const deliveryNotFound = (context: Context): never => {
    throw notificationApiError(context, {
      status: 'NOT_FOUND',
      reason: 'NOTIFICATION_DELIVERY_NOT_FOUND',
      key: 'errors.deliveryNotFound',
    });
  };
  router.onError(notificationErrorHandler).post(
    '/notifications/deliveries/:deliveryId/retry',
    container.resolve(authenticationToken).required({ scopedKeys: true }),
    container.resolve(authorizationToken).middleware(),
    access('manage'),
    notificationRateLimit('deliveryRetry', config),
    describeRoute({
      tags,
      summary: 'Retry a failed notification delivery',
      operationId: 'notificationsRetryDelivery',
      description: `Sends a failed delivery again as a new attempt and records \`reason\` in its retry audit. Only a failed delivery whose channel and provider are unchanged can be retried; a delivery whose outcome is unknown may already have arrived and is not retried here. ${manageAccess}`,
      responses: {
        200: dataResponse(deliveryLogDetailsSchema),
        404: apiErrorResponse(
          404,
          'No delivery has this id (`NOTIFICATION_DELIVERY_NOT_FOUND`).',
        ),
        409: apiErrorResponse(
          409,
          'The delivery cannot be retried now (`NOTIFICATION_DELIVERY_RETRY_NOT_ALLOWED`), or its channel is disabled or could not start (`NOTIFICATION_TRANSPORT_UNAVAILABLE`).',
        ),
        429: rateLimitedResponse,
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', deliveryParams),
    apiValidator('json', retryInput),
    async (context) => {
      const { deliveryId } = context.req.valid('param');
      const logs = runtime().logs;
      if (!(await logs.getDelivery(deliveryId)))
        deliveryNotFound(context as Context);
      try {
        await runtime().retryDelivery({
          deliveryId,
          reason: context.req.valid('json').reason,
          requestedBy: context.get('auth')!.user.id,
        });
      } catch (error) {
        if (error instanceof NotificationTransportUnavailableError)
          throw notificationApiError(context as Context, {
            status: 'ABORTED',
            reason: error.code,
            key: 'errors.deliveryChannelUnavailable',
            cause: error,
          });
        if (!(error instanceof NotificationDeliveryRetryError)) throw error;
        throw notificationApiError(context as Context, {
          status: 'ABORTED',
          reason: error.code,
          key: 'errors.deliveryNotRetryable',
          params: { detail: error.message },
          cause: error,
        });
      }
      const [data] = withErrorGuidance(context as Context, runtime(), [
        (await logs.getDelivery(deliveryId)) ??
          deliveryNotFound(context as Context),
      ]);
      return context.json({ data });
    },
  );
  return new Hono().route('/', router);
});
export default route;
