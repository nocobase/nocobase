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
  previewInput,
  previewSchema,
  type SettingsEnv,
  tags,
  readAccess,
  kindParams,
  access,
  NotificationTemplateInvalidError,
  notificationRateLimit,
  rateLimitedResponse,
} from '@nocobase/app-plugin-notification/server/route-kit/settings';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `POST /api/notifications/kinds/:kindId/preview`. */
const route: AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
> = defineApiRoutes<
  AppPluginApplication<NotificationProviderApplicationConfig>
>(({ container, config }) => {
  const router = new Hono<SettingsEnv>();

  const kinds = () => container.resolve(notificationTemplateRegistryToken);
  const kindNotFound = (context: Context): never => {
    throw notificationApiError(context, {
      status: 'NOT_FOUND',
      reason: 'NOTIFICATION_KIND_NOT_FOUND',
      key: 'errors.kindNotFound',
    });
  };
  router.onError(notificationErrorHandler).post(
    '/notifications/kinds/:kindId/preview',
    container.resolve(authenticationToken).required({ scopedKeys: true }),
    container.resolve(authorizationToken).middleware(),
    access('read'),
    notificationRateLimit('kindPreview', config),
    describeRoute({
      tags,
      summary: 'Preview a notification kind',
      operationId: 'notificationsPreviewKind',
      description: `Renders the kind with its registered sample data only, never a business record. An unsupported locale uses the kind's first locale. \`draft\` renders unsaved application defaults instead of the saved ones. Never sends a message or changes anything. ${readAccess}`,
      responses: {
        200: dataResponse(previewSchema),
        400: apiErrorResponse(
          400,
          'The draft does not render, such as one naming an unknown variable (`INVALID_TEMPLATE`).',
        ),
        404: apiErrorResponse(
          404,
          'No kind has this id (`NOTIFICATION_KIND_NOT_FOUND`).',
        ),
        429: rateLimitedResponse,
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', kindParams),
    apiValidator('json', previewInput),
    async (context) => {
      const { locale, draft, channelType, previewChannelType } =
        context.req.valid('json');
      try {
        return context.json({
          data:
            (await kinds().preview(
              context.req.valid('param').kindId,
              locale,
              draft,
              channelType,
              previewChannelType,
            )) ?? kindNotFound(context as Context),
        });
      } catch (error) {
        if (!(error instanceof NotificationTemplateInvalidError)) throw error;
        throw notificationApiError(context as Context, {
          status: 'INVALID_ARGUMENT',
          reason: 'INVALID_TEMPLATE',
          key: 'errors.invalidTemplate',
          cause: error,
        });
      }
    },
  );
  return new Hono().route('/', router);
});
export default route;
