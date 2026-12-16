import type { NotificationProviderApplicationConfig } from '@nocobase/app-plugin-notification/server';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import { dataResponse, describeRoute } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  notificationErrorHandler,
  notificationRuntimeToken,
  preferencesSchema,
  tags,
  description,
  errorResponses,
  noStore,
} from '@nocobase/app-plugin-notification/server/route-kit/preferences';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `GET /api/notifications/preferences`. */
const route: AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
> = defineApiRoutes<
  AppPluginApplication<NotificationProviderApplicationConfig>
>(({ container }) => {
  const router = new Hono<AuthEnv>();

  const runtime = () => container.resolve(notificationRuntimeToken);
  router.onError(notificationErrorHandler).get(
    '/notifications/preferences',
    container.resolve(authenticationToken).required(),
    noStore,
    describeRoute({
      tags,
      summary: 'Get my notification preferences',
      operationId: 'notificationsGetPreferences',
      description: `Each notification kind with the channel types an enabled channel can reach the user on, the kind's policy and whether the user receives it there. A kind the user never changed follows its defaults. ${description}`,
      responses: { 200: dataResponse(preferencesSchema), ...errorResponses },
    }),
    async (context) =>
      context.json({
        data: {
          ...(await runtime().preferencesFor(context.get('auth')!.user.id)),
          email: context.get('auth')!.user.email,
        },
      }),
  );
  return new Hono().route('/', router);
});
export default route;
