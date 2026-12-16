import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  AUTHORIZATION_API_TAGS as tags,
  PermissionSetParams,
  PermissionSetSchema,
  authorizationToken,
  requireRoleAuthorization,
  roleGuard,
  settingsRouteError,
  notFound,
  summarize,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const authorizationGetPermissionSet: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const host = container.resolve(authorizationToken);
    const api = host.permissionSets;

    return new Hono().onError(settingsRouteError()).get(
      '/authorization/permissionSets/:key',
      requireRoleAuthorization(container),

      roleGuard('view'),
      describeRoute({
        tags,
        summary: 'Get a Permission Set',
        operationId: 'authorizationGetPermissionSet',
        description:
          'Requires `resource:authorization.roles` `view` and a signed-in session; API keys are refused.',
        responses: {
          200: dataResponse(PermissionSetSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(
            404,
            'The Permission Set does not exist (`PERMISSION_SET_NOT_FOUND`).',
          ),
        },
      }),
      apiValidator('param', PermissionSetParams),
      async (context) => {
        const { key } = context.req.valid('param');
        const permissionSet = await api.get(key);
        if (!permissionSet) throw notFound(key);
        return context.json({ data: summarize(api, permissionSet) });
      },
    );
  });

export default authorizationGetPermissionSet;
