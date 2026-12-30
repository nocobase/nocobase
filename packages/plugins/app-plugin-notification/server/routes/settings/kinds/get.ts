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
  notificationTemplateRegistryToken,
  templateSchema,
  type SettingsEnv,
  tags,
  readAccess,
  kindParams,
  kindChannelQuery,
  access,
} from '@nocobase/app-plugin-notification/server/route-kit/settings';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `GET /api/notifications/kinds/:kindId`. */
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
  router.onError(notificationErrorHandler).get(
    '/notifications/kinds/:kindId',
    container.resolve(authenticationToken).required({ scopedKeys: true }),
    container.resolve(authorizationToken).middleware(),
    access('read'),
    describeRoute({
      tags,
      summary: 'Get a notification kind',
      operationId: 'notificationsGetKind',
      description:
        'Optionally restricts policies and configured channels to a declared channel type. ' +
        readAccess,
      responses: {
        200: dataResponse(templateSchema),
        404: apiErrorResponse(
          404,
          'No kind has this id (`NOTIFICATION_KIND_NOT_FOUND`).',
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', kindParams),
    apiValidator('query', kindChannelQuery),
    async (context) => {
      const id = context.req.valid('param').kindId;
      const view = kinds().get(id, context.req.valid('query').channelType);
      if (!view) return kindNotFound(context as Context);
      const templateSummary = await kinds().templateSummary(id);
      return context.json({
        data: {
          ...view,
          ...(templateSummary !== undefined && { templateSummary }),
        },
      });
    },
  );
  return new Hono().route('/', router);
});
export default route;
