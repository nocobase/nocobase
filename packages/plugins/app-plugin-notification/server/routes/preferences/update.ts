import type { NotificationProviderApplicationConfig } from '@nocobase/app-plugin-notification/server';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import {
  apiErrorResponse,
  apiValidator,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono, type Context } from 'hono';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  notificationApiError,
  notificationErrorHandler,
  NotificationPreferenceError,
  notificationRuntimeToken,
  preferencesSchema,
  tags,
  description,
  errorResponses,
  preferencesInput,
  noStore,
  notificationRateLimit,
  rateLimitedResponse,
} from '@nocobase/app-plugin-notification/server/route-kit/preferences';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `PUT /api/notifications/preferences`. */
const route: AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
> = defineApiRoutes<
  AppPluginApplication<NotificationProviderApplicationConfig>
>(({ container, config }) => {
  const router = new Hono<AuthEnv>();

  const runtime = () => container.resolve(notificationRuntimeToken);
  router.onError(notificationErrorHandler).put(
    '/notifications/preferences',
    container.resolve(authenticationToken).required(),
    noStore,
    notificationRateLimit('preferencesUpdate', config),
    describeRoute({
      tags,
      summary: 'Update my notification preferences',
      operationId: 'notificationsUpdatePreferences',
      description: `Turns channel types on or off for kinds, and answers the preferences as \`GET\` does. Only an adjustable channel type can be changed; a required one answers 400 \`NOTIFICATION_PREFERENCE_REQUIRED\` and nothing is saved. ${description}`,
      responses: {
        200: dataResponse(preferencesSchema),
        400: apiErrorResponse(
          400,
          'An item names a sender-managed kind or an unknown kind or channel type (`NOTIFICATION_PREFERENCE_UNKNOWN`), or one that is always sent (`NOTIFICATION_PREFERENCE_REQUIRED`).',
        ),
        429: rateLimitedResponse,
        ...errorResponses,
      },
    }),
    apiValidator('json', preferencesInput),
    async (context) => {
      try {
        return context.json({
          data: {
            ...(await runtime().savePreferences(
              context.get('auth')!.user.id,
              context.req.valid('json').items,
            )),
            email: context.get('auth')!.user.email,
          },
        });
      } catch (error) {
        if (!(error instanceof NotificationPreferenceError)) throw error;
        throw notificationApiError(context as Context, {
          status: 'INVALID_ARGUMENT',
          reason: error.code,
          key:
            error.code === 'NOTIFICATION_PREFERENCE_REQUIRED'
              ? 'errors.preferenceRequired'
              : 'errors.preferenceUnknown',
          fieldViolations: [
            { field: `items.${error.index}`, description: error.message },
          ],
          cause: error,
        });
      }
    },
  );
  return new Hono().route('/', router);
});
export default route;
