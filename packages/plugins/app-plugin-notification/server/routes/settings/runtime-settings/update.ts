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
  NOTIFICATION_RUNTIME_SETTINGS,
  notificationSettingsErrorHandler,
  settingsChangeSchema,
  updateRuntimeSettings,
  updateRuntimeSettingsInput,
  type SettingsEnv,
  tags,
  configureAccess,
  access,
} from '@nocobase/app-plugin-notification/server/route-kit/settings';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';

/** `PATCH /api/notifications/runtimeSettings`. */
const route: AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
> = defineApiRoutes<
  AppPluginApplication<NotificationProviderApplicationConfig>
>(({ container, config }) => {
  const router = new Hono<SettingsEnv>();
  const runtime = () => container.resolve(notificationRuntimeToken);
  router.onError(notificationSettingsErrorHandler(config)).patch(
    '/notifications/runtimeSettings',
    container.resolve(authenticationToken).required({ scopedKeys: true }),
    container.resolve(authorizationToken).middleware(),
    access('configure'),
    describeRoute({
      tags,
      summary: 'Change the notification runtime settings',
      operationId: 'notificationsUpdateRuntimeSettings',
      description: `Saves the settings that changed, by the keys \`GET /notifications/runtimeSettings\` lists, in the configuration store. \`null\` removes a saved value, returning to the one the deployment or the defaults give; a secret left empty is kept. \`takesEffect\` tells when they are in use: \`now\` for the settings notifications read on use, such as retries, rate limits and the browser push key; with \`shadowed\`, the environment variables listed there still win. ${configureAccess}`,
      responses: {
        200: dataResponse(settingsChangeSchema),
        400: apiErrorResponse(
          400,
          'A value is not valid (`NOTIFICATION_SETTING_INVALID`, `CONFIG_INVALID`), the deployment locks a setting (`CONFIG_PATH_NOT_WRITABLE`), the application has no configuration store (`CONFIG_STORE_DISABLED`, `NOTIFICATION_SETTINGS_READ_ONLY`) or cannot save secrets (`CONFIG_SECRET_REQUIRES_SEALED_STORE`).',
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
    apiValidator('json', updateRuntimeSettingsInput),
    async (context) =>
      context.json({
        data: await updateRuntimeSettings(
          context as Context,
          config,
          [
            ...NOTIFICATION_RUNTIME_SETTINGS,
            ...(runtime().settingsGroups?.() ?? []),
          ],
          context.req.valid('json'),
          context.get('auth')!.user.id,
        ),
      }),
  );
  return new Hono().route('/', router);
});
export default route;
