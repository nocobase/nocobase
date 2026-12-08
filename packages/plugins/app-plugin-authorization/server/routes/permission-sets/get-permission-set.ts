import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  AUTHORIZATION_API_TAGS as tags,
  PermissionSetParams,
  PermissionSetSchema,
  authorizationToken,
  requireAuthorization,
  settingsGuard,
  settingsRouteError,
  notFound,
  summarize,
  PERMISSION_SETS_SETTINGS,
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
      requireAuthorization(container),

      settingsGuard(PERMISSION_SETS_SETTINGS, 'read'),
      describeRoute({
        tags,
        summary: 'Get a Permission Set',
        operationId: 'authorizationGetPermissionSet',
        description:
          'Requires `settings:authorization.permission-sets` `read`.',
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
