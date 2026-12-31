import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  TotalMetaSchema,
  AUTHORIZATION_API_TAGS as tags,
  PermissionSetAssignmentSchema,
  PermissionSetParams,
  authorizationToken,
  requireRoleAuthorization,
  roleGuard,
  settingsRouteError,
  notFound,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import {
  cliRoute,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  describeRoute,
  listResponse,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const authorizationListPermissionSetAssignments: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const host = container.resolve(authorizationToken);
    const api = host.permissionSets;

    return new Hono().onError(settingsRouteError()).get(
      '/authorization/permissionSets/:key/assignments',
      requireRoleAuthorization(container),

      roleGuard('view'),
      describeRoute({
        security: credentialRouteSecurity,
        ...cliRoute({ action: 'authorization.roles/view' }),
        tags,
        summary: 'List the assignments of a Permission Set',
        operationId: 'authorizationListPermissionSetAssignments',
        description:
          'The subjects the set is assigned to. A bounded configuration list: it is not paged. Requires `resource:authorization.roles` `view`.',
        responses: {
          200: listResponse(PermissionSetAssignmentSchema, TotalMetaSchema),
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
        if (!(await api.get(key))) throw notFound(key);
        const assignments = await api.listAssignments(key);
        return context.json({
          data: assignments,
          meta: { total: assignments.length },
        });
      },
    );
  });

export default authorizationListPermissionSetAssignments;
