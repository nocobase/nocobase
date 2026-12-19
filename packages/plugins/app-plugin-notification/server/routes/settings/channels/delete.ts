import type { NotificationProviderApplicationConfig } from '@nocobase/app-plugin-notification/server';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { describeAudit } from '@nocobase/audit';
import { Hono, type Context } from 'hono';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  channelParams,
  deleteNotificationChannel,
  notificationRuntimeToken,
  notificationSettingsErrorHandler,
  settingsChangeSchema,
  type SettingsEnv,
  tags,
  configureAccess,
  access,
} from '@nocobase/app-plugin-notification/server/route-kit/settings';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';

/** `DELETE /api/notifications/channels/:name`. */
const route: AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
> = defineApiRoutes<
  AppPluginApplication<NotificationProviderApplicationConfig>
>(({ container, config }) => {
  const router = new Hono<SettingsEnv>();
  const runtime = () => container.resolve(notificationRuntimeToken);
  router.onError(notificationSettingsErrorHandler(config)).delete(
    '/notifications/channels/:name',
    container.resolve(authenticationToken).required({ scopedKeys: true }),
    container.resolve(authorizationToken).middleware(),
    access('configure'),
    describeRoute({
      tags,
      summary: 'Delete a notification channel',
      operationId: 'notificationsDeleteChannel',
      description: `Removes a channel added at runtime from the configuration store. One that config.yml or the application's code defines would come back, so it can only be disabled. The delivery log keeps its past deliveries. It stops taking deliveries at once: \`takesEffect\` is \`now\` unless the deployment still sets it. ${configureAccess}`,
      responses: {
        200: dataResponse(settingsChangeSchema),
        400: apiErrorResponse(
          400,
          'The channel comes from config.yml or the code (`NOTIFICATION_CHANNEL_NOT_DELETABLE`), something else still uses the sender it saves its settings in, such as password reset using its mailer (`NOTIFICATION_CHANNEL_ENTRY_IN_USE`, with `metadata.users` naming them), the deployment locks it (`CONFIG_PATH_NOT_WRITABLE`) or the application has no configuration store (`CONFIG_STORE_DISABLED`, `NOTIFICATION_SETTINGS_READ_ONLY`).',
        ),
        404: apiErrorResponse(
          404,
          'No channel has this name (`NOTIFICATION_CHANNEL_NOT_FOUND`).',
        ),
        409: apiErrorResponse(
          409,
          'Someone else changed the configuration first (`CONFIG_REVISION_CONFLICT`).',
        ),
        ...apiErrorResponses,
      },
    }),
    // The configuration records the change itself, without values.
    describeAudit(false),
    apiValidator('param', channelParams),
    async (context) => {
      const change = await deleteNotificationChannel(
        context as Context,
        config,
        context.req.valid('param').name,
        context.get('auth')!.user.id,
        runtime().channelTypes?.() ?? [],
      );
      return context.json({ data: change });
    },
  );
  return new Hono().route('/', router);
});
export default route;
