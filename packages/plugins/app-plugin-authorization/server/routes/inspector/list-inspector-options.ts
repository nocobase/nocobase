import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  apiErrorResponses,
  dataResponse,
  describeRoute,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import {
  AUTHORIZATION_API_TAGS as tags,
  AuthorizationOptionsSchema,
  authorizationOptions,
  authorizationToken,
  requireAuthorization,
  inspectorGuard,
  settingsRouteError,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import { Hono } from 'hono';

const authorizationListInspectorOptions: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const host = container.resolve(authorizationToken);

    return new Hono().onError(settingsRouteError()).get(
      '/authorization/inspector/options',
      requireAuthorization(container),

      inspectorGuard,
      describeRoute({
        tags,
        summary: 'List what the permission inspector can check',
        operationId: 'authorizationListInspectorOptions',
        description:
          'The workspace catalogue the inspector picks resources and actions from. Requires an unrestricted role.',
        responses: {
          200: dataResponse(AuthorizationOptionsSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) =>
        context.json({ data: await authorizationOptions(host) }),
    );
  });

export default authorizationListInspectorOptions;
