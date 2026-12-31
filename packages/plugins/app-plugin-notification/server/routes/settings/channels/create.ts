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
  notificationRuntimeToken,
  createChannelInput,
  createNotificationChannel,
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

/** `POST /api/notifications/channels`. */
const route: AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
> = defineApiRoutes<
  AppPluginApplication<NotificationProviderApplicationConfig>
>(({ container, config }) => {
  const router = new Hono<SettingsEnv>();
  const runtime = () => container.resolve(notificationRuntimeToken);
  router.onError(notificationSettingsErrorHandler(config)).post(
    '/notifications/channels',
    container.resolve(authenticationToken).required({ scopedKeys: true }),
    container.resolve(authorizationToken).middleware(),
    access('configure'),
    describeRoute({
      tags,
      summary: 'Add a notification channel',
      operationId: 'notificationsCreateChannel',
      description: `Saves a channel under \`notification.channels.<name>\` in the configuration store, with the fields its type declares in \`meta.channelTypes\` of \`GET /notifications/channels\`. The channel starts with its next delivery, so \`takesEffect\` is \`now\` unless the deployment still sets it. ${configureAccess}`,
      responses: {
        201: dataResponse(settingsChangeSchema),
        400: apiErrorResponse(
          400,
          'A field is not valid or missing (`NOTIFICATION_SETTING_INVALID`, `NOTIFICATION_SETTING_REQUIRED`, `CONFIG_INVALID`), the type cannot be added here, the deployment locks channels (`CONFIG_PATH_NOT_WRITABLE`), the application has no configuration store (`CONFIG_STORE_DISABLED`, `NOTIFICATION_SETTINGS_READ_ONLY`) or cannot save secrets (`CONFIG_SECRET_REQUIRES_SEALED_STORE`).',
        ),
        409: apiErrorResponse(
          409,
          'The name is taken by a channel (`NOTIFICATION_CHANNEL_NAME_TAKEN`) or by the sender a channel of the type saves its settings in, such as a mailer (`NOTIFICATION_CHANNEL_ENTRY_TAKEN`), or someone else changed the configuration first (`CONFIG_REVISION_CONFLICT`).',
        ),
        ...apiErrorResponses,
      },
    }),
    // The configuration records the change itself, without values.
    describeAudit(false),
    apiValidator('json', createChannelInput),
    async (context) => {
      const change = await createNotificationChannel(
        context as Context,
        config,
        runtime().channelTypes?.() ?? [],
        context.req.valid('json'),
        context.get('auth')!.user.id,
      );
      return context.json({ data: change }, 201);
    },
  );
  return new Hono().route('/', router);
});
export default route;
