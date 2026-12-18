import type { NotificationProviderApplicationConfig } from '@nocobase/app-plugin-notification/server';
import {
  apiErrorResponses,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono, type Context } from 'hono';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  notificationErrorHandler,
  notificationRuntimeToken,
  canConfigure,
  NOTIFICATION_RUNTIME_SETTINGS,
  readRuntimeSettings,
  runtimeSettingsSchema,
  type SettingsEnv,
  tags,
  readAccess,
  access,
} from '@nocobase/app-plugin-notification/server/route-kit/settings';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';

/** `GET /api/notifications/runtimeSettings`. */
const route: AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
> = defineApiRoutes<
  AppPluginApplication<NotificationProviderApplicationConfig>
>(({ container, config }) => {
  const router = new Hono<SettingsEnv>();
  const runtime = () => container.resolve(notificationRuntimeToken);
  router.onError(notificationErrorHandler).get(
    '/notifications/runtimeSettings',
    container.resolve(authenticationToken).required({ scopedKeys: true }),
    container.resolve(authorizationToken).middleware(),
    access('read'),
    describeRoute({
      tags,
      summary: 'Get the notification runtime settings',
      operationId: 'notificationsGetRuntimeSettings',
      description: `The settings deliveries run with, by group: retries, the job queue, rate limits, and the application-wide settings installed channel types use, such as the browser push key and contact. Each tells its value, where it comes from and whether the caller can change it here; a secret only tells whether it is set. Labels are in the request's language. ${readAccess}`,
      responses: {
        200: dataResponse(runtimeSettingsSchema),
        ...apiErrorResponses,
      },
    }),
    async (context) =>
      context.json({
        data: readRuntimeSettings(
          context as Context,
          config,
          [
            ...NOTIFICATION_RUNTIME_SETTINGS,
            ...(runtime().settingsGroups?.() ?? []),
          ],
          await canConfigure(context),
        ),
      }),
  );
  return new Hono().route('/', router);
});
export default route;
