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
  channelParams,
  updateChannelInput,
  updateNotificationChannel,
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

/** `PATCH /api/notifications/channels/:name`. */
const route: AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
> = defineApiRoutes<
  AppPluginApplication<NotificationProviderApplicationConfig>
>(({ container, config }) => {
  const router = new Hono<SettingsEnv>();
  const runtime = () => container.resolve(notificationRuntimeToken);
  router.onError(notificationSettingsErrorHandler(config)).patch(
    '/notifications/channels/:name',
    container.resolve(authenticationToken).required({ scopedKeys: true }),
    container.resolve(authorizationToken).middleware(),
    access('configure'),
    describeRoute({
      tags,
      summary: 'Change a notification channel',
      operationId: 'notificationsUpdateChannel',
      description: `Changes the given fields of a channel and leaves the others as they are: \`null\` removes a saved value, returning to the one config.yml gives if there is one, and a secret left out or empty is kept. Changes to a channel from config.yml are saved over it without editing the file. \`takesEffect\` tells when the change is in use; with \`shadowed\`, the environment variables listed there still win. A mailer config.yml or the environment defines that no channel uses can be changed under its own name: the save adds its email channel. \`restore\`, given alone, removes what was saved here over config.yml for the channel and its mailer. ${configureAccess}`,
      responses: {
        200: dataResponse(settingsChangeSchema),
        400: apiErrorResponse(
          400,
          'A field is not valid (`NOTIFICATION_SETTING_INVALID`, `CONFIG_INVALID`), the deployment locks it (`CONFIG_PATH_NOT_WRITABLE`), the application has no configuration store (`CONFIG_STORE_DISABLED`, `NOTIFICATION_SETTINGS_READ_ONLY`) or cannot save secrets (`CONFIG_SECRET_REQUIRES_SEALED_STORE`).',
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
    apiValidator('json', updateChannelInput),
    async (context) => {
      const change = await updateNotificationChannel(
        context as Context,
        config,
        runtime().channelTypes?.() ?? [],
        context.req.valid('param').name,
        context.req.valid('json'),
        context.get('auth')!.user.id,
      );
      return context.json({ data: change });
    },
  );
  return new Hono().route('/', router);
});
export default route;
