import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import type { AuthorizationEnv } from '@nocobase/authorization/core';
import {
  AuthorizationOptionsSchema,
  AUTHORIZATION_API_TAGS as tags,
  authorizationOptions,
  grantableAuthorizationOptions,
  authorizationToken,
  requireRoleAuthorization,
  settingsRouteError,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import {
  ApiError,
  apiErrorResponses,
  dataResponse,
  describeRoute,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';

/** Refuses the keys authentication lets through: a person's own that acts as them in full. */
const refuseApiKey: MiddlewareHandler<AuthorizationEnv> = async (
  context,
  next,
) => {
  if (context.var.authz.identity.keyScope)
    throw new ApiError({
      status: 'PERMISSION_DENIED',
      reason: 'API_KEY_SESSION_FORBIDDEN',
      domain: 'authorization',
      message: 'This operation requires a signed-in session.',
    });
  await next();
};

const authorizationListGrantableOptions: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const host = container.resolve(authorizationToken);

    return new Hono().onError(settingsRouteError()).get(
      '/authorization/permissionSets/grantableOptions',
      requireRoleAuthorization(container),
      refuseApiKey,
      describeRoute({
        tags,
        summary: 'List what I may give a credential',
        operationId: 'authorizationListGrantableOptions',
        description:
          'The workspace catalogue limited to what the caller holds today: only resources with an action the caller holds, with only those actions and the collections they read, and no subject types. An editor of what the caller’s API key may do builds its tables from it. Any signed-in person may read it; API keys are refused.',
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
