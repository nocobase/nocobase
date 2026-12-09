import type { NotificationProviderApplicationConfig } from '@nocobase/app-plugin-notification/server';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono, type Context } from 'hono';
import { z } from 'zod';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  notificationApiError,
  notificationErrorHandler,
  notificationTemplateRegistryToken,
  type SettingsEnv,
  tags,
  manageAccess,
  kindParams,
  access,
} from '@nocobase/app-plugin-notification/server/route-kit/settings';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `PUT /api/notifications/kinds/:kindId/template`. */
const route: AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
> = defineApiRoutes<
  AppPluginApplication<NotificationProviderApplicationConfig>
>(({ container }) => {
  const router = new Hono<SettingsEnv>();

  const kinds = () => container.resolve(notificationTemplateRegistryToken);
  const kindNotFound = (context: Context): never => {
    throw notificationApiError(context, {
      status: 'NOT_FOUND',
      reason: 'NOTIFICATION_KIND_NOT_FOUND',
      key: 'errors.kindNotFound',
    });
  };
  router.onError(notificationErrorHandler).put(
    '/notifications/kinds/:kindId/template',
    container.resolve(authenticationToken).required(),
    container.resolve(authorizationToken).middleware(),
    access('manage'),
    describeRoute({
      tags,
      summary:
        'Update application defaults for a notification kind and language',
      operationId: 'notificationsUpdateKindTemplate',
      description: manageAccess,
      responses: {
        200: dataResponse(z.literal(true)),
        409: apiErrorResponse(409, 'The default changed since it was read.'),
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', kindParams),
    apiValidator(
      'json',
      z.strictObject({
        locale: z.string().min(1).max(50),
        revision: z.number().int().nonnegative(),
        overrides: z.strictObject({
          title: z.string().min(1).max(2000).optional(),
          body: z.string().min(1).max(16000).optional(),
        }),
      }),
    ),
    async (context) => {
      const { locale, revision, overrides } = context.req.valid('json');
      const result = await kinds().saveTemplate(
        context.req.valid('param').kindId,
        locale,
        overrides,
        revision,
      );
      if (result === 'unavailable') return kindNotFound(context as Context);
      if (result !== 'saved')
        throw notificationApiError(
          context as Context,
          result === 'conflict'
            ? {
                status: 'ABORTED',
                reason: 'TEMPLATE_CHANGED',
                key: 'errors.templateChanged',
              }
            : {
                status: 'INVALID_ARGUMENT',
                reason: 'INVALID_TEMPLATE',
                key: 'errors.invalidTemplate',
              },
        );
      return context.json({ data: true });
    },
  );
  return new Hono().route('/', router);
});
export default route;
