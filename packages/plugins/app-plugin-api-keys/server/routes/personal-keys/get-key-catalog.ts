import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  ApiKeyRequestError,
  scopedApiKeysToken,
  ApiKeyParams,
  handleApiKeysRouteError,
  identity,
  personalKeyGuards,
  tags,
  keyManagementSecurity,
  personalKeyAccess,
  keyNotFound,
  userId,
} from '@nocobase/app-plugin-api-keys/server/route-kit';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import {
  authorizationOptions,
  AuthorizationOptionsSchema,
  authorizationToken,
  grantableAuthorizationOptions,
} from '@nocobase/app-plugin-authorization';
import {
  apiErrorResponses,
  apiValidator,
  dataResponse,
  cliRoute,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const apiKeysGetKeyCatalog: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const router = new Hono();
    if (!container.has(authenticationToken)) return router;
    const keys = container.resolve(scopedApiKeysToken);
    return router.onError(handleApiKeysRouteError).get(
      '/apiKeys/:keyId/catalog',
      personalKeyGuards(container),
      describeRoute({
        security: keyManagementSecurity,
        tags,
        summary: 'List the permission catalogue of my key',
        operationId: 'apiKeysGetKeyCatalog',
        ...cliRoute({ identities: ['person'], hidden: true }),
        description: `${personalKeyAccess} The authorization catalogue limited to what the caller holds today, plus the actions of this key the caller no longer holds, so its detail can show them as lapsed. Answers 404 without the authorization plugin.`,
        responses: {
          200: dataResponse(AuthorizationOptionsSchema),
          ...apiErrorResponses,
          404: keyNotFound,
        },
      }),
      apiValidator('param', ApiKeyParams),
      async (context) => {
        const detail = await keys.detail(
          userId(context),
          context.req.valid('param').keyId,
        );
        if (!container.has(authorizationToken))
          throw new ApiKeyRequestError(
            404,
            'KEY_NOT_FOUND',
            'Key permissions need the authorization plugin.',
          );
        const authz = container.resolve(authorizationToken);
        const [options, snapshot] = await Promise.all([
          authorizationOptions(authz),
          authz.for(await identity(context, keys)).snapshot(),
        ]);
        return context.json({
          data: grantableAuthorizationOptions(
            options,
            snapshot,
            detail.lapsed.map((grant) => ({
              resource: grant.resource,
              actions: grant.actions.map(({ action }) => action),
            })),
          ),
        });
      },
    );
  });

export default apiKeysGetKeyCatalog;
