import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  AuthorizationOptionsSchema,
  AUTHORIZATION_API_TAGS as tags,
  authorizationOptions,
  authorizationToken,
  requireRoleAuthorization,
  roleGuard,
  settingsRouteError,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import {
  cliRoute,
  apiErrorResponses,
  dataResponse,
  describeRoute,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const authorizationListPermissionSetOptions: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const host = container.resolve(authorizationToken);

    return new Hono().onError(settingsRouteError()).get(
      '/authorization/permissionSets/options',
      requireRoleAuthorization(container),

      roleGuard('view'),
      describeRoute({
        security: credentialRouteSecurity,
        ...cliRoute({ action: 'authorization.roles/view' }),
        tags,
        summary: 'List what a Permission Set can grant',
        operationId: 'authorizationListPermissionSetOptions',
        description:
          'The workspace catalogue: sections, subsections and the grantable resources in each, with the subject types, record access definitions and collections the Permission Set settings page offers. Requires `resource:authorization.roles` `view`.',
        responses: {
          200: dataResponse(AuthorizationOptionsSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) =>
        context.json({
          data: await authorizationOptions(host, {
            roleEditor: !context.var.authz.identity?.keyScope,
          }),
        }),
    );
  });

export default authorizationListPermissionSetOptions;
