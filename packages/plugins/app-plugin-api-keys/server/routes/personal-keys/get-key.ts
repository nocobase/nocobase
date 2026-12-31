import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  scopedApiKeysToken,
  ApiKeyDetailSchema,
  ApiKeyParams,
  handleApiKeysRouteError,
  personalKeyGuards,
  tags,
  keyManagementSecurity,
  personalKeyAccess,
  keyNotFound,
  userId,
} from '@nocobase/app-plugin-api-keys/server/route-kit';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import {
  apiErrorResponses,
  apiValidator,
  dataResponse,
  cliRoute,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const apiKeysGetKey: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const router = new Hono();
    if (!container.has(authenticationToken)) return router;
    const keys = container.resolve(scopedApiKeysToken);
    return router.onError(handleApiKeysRouteError).get(
      '/apiKeys/:keyId',
      personalKeyGuards(container),
      describeRoute({
        security: keyManagementSecurity,
        tags,
        summary: 'Get an API key',
        operationId: 'apiKeysGetKey',
        ...cliRoute({ identities: ['person'], hidden: true }),
        description: `${personalKeyAccess} One of the caller's keys, never its secret, with the actions it lost because the caller no longer holds them (\`lapsed\`).`,
        responses: {
          200: dataResponse(ApiKeyDetailSchema),
          ...apiErrorResponses,
          404: keyNotFound,
        },
      }),
      apiValidator('param', ApiKeyParams),
      async (context) =>
        context.json({
          data: await keys.detail(
            userId(context),
            context.req.valid('param').keyId,
          ),
        }),
    );
  });

export default apiKeysGetKey;
