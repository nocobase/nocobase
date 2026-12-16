import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  AuthorizationOptionsSchema,
  AUTHORIZATION_API_TAGS as tags,
  authorizationOptions,
  grantableAuthorizationOptions,
  authorizationToken,
  requireAuthorization,
  settingsRouteError,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import {
  apiErrorResponses,
  dataResponse,
  describeRoute,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const authorizationListGrantableOptions: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const host = container.resolve(authorizationToken);

    return new Hono().onError(settingsRouteError()).get(
      '/authorization/permissionSets/grantableOptions',
      requireAuthorization(container),

      describeRoute({
        tags,
        summary: 'List what I may give a credential',
        operationId: 'authorizationListGrantableOptions',
        description:
          'The workspace catalogue limited to what the caller holds today: only resources with an action the caller holds, with only those actions and the collections they read, and no subject types. An editor of what the caller’s API key may do builds its tables from it. Any signed-in person may read it.',
        responses: {
          200: dataResponse(AuthorizationOptionsSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const [options, snapshot] = await Promise.all([
          authorizationOptions(host),
          context.var.authz.snapshot(),
        ]);
        return context.json({
          data: grantableAuthorizationOptions(options, snapshot),
        });
      },
    );
  });

export default authorizationListGrantableOptions;
