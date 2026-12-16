import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  AuthorizationSnapshotSchema,
  AUTHORIZATION_API_TAGS as tags,
  requireAuthorization,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import {
  apiErrorHandler,
  apiErrorResponse,
  dataResponse,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const authorizationGetPermissions: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().onError(apiErrorHandler).get(
      '/authorization/permissions',
      requireAuthorization(container),
      describeRoute({
        tags,
        summary: "Get the signed-in user's permissions",
        operationId: 'authorizationGetPermissions',
        description:
          'What the client may show the signed-in user: either unrestricted access, or each resource with the actions its grants permit outright. An action permitted only conditionally is not listed; the server still checks every request.',
        responses: {
          200: dataResponse(AuthorizationSnapshotSchema),
          401: apiErrorResponse(401),
          500: apiErrorResponse(500),
        },
      }),
      async (context) =>
        context.json({ data: await context.get('authz').snapshot() }),
    ),
  );

export default authorizationGetPermissions;
