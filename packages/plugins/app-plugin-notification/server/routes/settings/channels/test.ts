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
  notificationText,
  NotificationChannelTestError,
  NotificationTransportUnavailableError,
  notificationRateLimit,
  rateLimitedResponse,
  notificationRuntimeToken,
  channelParams,
  testDelivery,
  testResultSchema,
  type SettingsEnv,
  tags,
  manageAccess,
  access,
} from '@nocobase/app-plugin-notification/server/route-kit/settings';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `POST /api/notifications/channels/:name/test`. */
const route: AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
> = defineApiRoutes<
  AppPluginApplication<NotificationProviderApplicationConfig>
>(({ container, config }) => {
  const router = new Hono<SettingsEnv>();

  const runtime = () => container.resolve(notificationRuntimeToken);
  router.onError(notificationErrorHandler).post(
    '/notifications/channels/:name/test',
    container.resolve(authenticationToken).required({ scopedKeys: true }),
    container.resolve(authorizationToken).middleware(),
    access('manage'),
    notificationRateLimit('channelTest', config),
    describeRoute({
      tags,
      summary: 'Send a test notification',
      operationId: 'notificationsTestChannel',
      description: `Sends a test message through the channel to the signed-in administrator alone: to their inbox, account address or enabled browser devices; a group channel posts a short text to its group. It waits a few seconds for the first attempt and answers with its delivery, whose failure carries the cause and how to fix it. The send appears in the delivery log with source \`notification.test\`. ${manageAccess}`,
      responses: {
        200: dataResponse(testResultSchema),
        400: apiErrorResponse(
          400,
          'The channel cannot send a test (`NOTIFICATION_CHANNEL_TEST_UNSUPPORTED`), has no address or device for the administrator (`NOTIFICATION_CHANNEL_NO_RECIPIENT`), or could not start (`NOTIFICATION_TRANSPORT_UNAVAILABLE`).',
        ),
        429: rateLimitedResponse,
        404: apiErrorResponse(
          404,
          'No enabled channel has this name (`NOTIFICATION_CHANNEL_NOT_FOUND`).',
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', channelParams),
    async (context) => {
      const { name } = context.req.valid('param');
      const userId = context.get('auth')!.user.id;
      try {
        const sent = await runtime().testChannel(name, {
          userId,
          title: notificationText(context as Context, 'test.title'),
          body: notificationText(context as Context, 'test.body', {
            channel: name,
          }),
        });
        const delivery = testDelivery(context as Context, runtime(), sent);
        return context.json({
          data: {
            notificationId: sent.notificationId,
            status: sent.status,
            ...(delivery ? { delivery } : {}),
          },
        });
      } catch (error) {
        if (error instanceof NotificationTransportUnavailableError)
          throw notificationApiError(context as Context, {
            status: 'FAILED_PRECONDITION',
            reason: error.code,
            key: 'errors.channelUnavailable',
            params: { name },
            cause: error,
          });
        if (!(error instanceof NotificationChannelTestError)) throw error;
        throw notificationApiError(context as Context, {
          status:
            error.code === 'NOTIFICATION_CHANNEL_NOT_FOUND'
              ? 'NOT_FOUND'
              : 'FAILED_PRECONDITION',
          reason: error.code,
          key: {
            NOTIFICATION_CHANNEL_NOT_FOUND: 'errors.channelNotFound',
            NOTIFICATION_CHANNEL_TEST_UNSUPPORTED:
              'errors.channelTestUnsupported',
            NOTIFICATION_CHANNEL_NO_RECIPIENT: 'errors.channelNoRecipient',
          }[error.code],
          params: { name },
          cause: error,
        });
      }
    },
  );
  return new Hono().route('/', router);
});
export default route;
