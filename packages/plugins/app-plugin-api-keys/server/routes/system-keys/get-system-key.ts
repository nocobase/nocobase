import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  type ApiKeysConfig,
  systemApiKeysToken,
  access,
  handleApiKeysRouteError,
  keyAdministrationGuards,
  keyManagementSecurity,
  SystemKeyViewSchema,
  systemKeyNotFound,
  tags,
  readAccess,
  IdentityParams,
} from '@nocobase/app-plugin-api-keys/server/route-kit';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  apiErrorResponses,
  apiValidator,
  dataResponse,
  cliRoute,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const apiKeysGetSystemKey: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const router = new Hono();
    if (
      !container.has(authenticationToken) ||
      !container.has(authorizationToken) ||
      !container.has(systemApiKeysToken) ||
      config.get<ApiKeysConfig>('apiKeys')?.systemApiKeyRoutes === false
    )
      return router;
    const systemKeys = container.resolve(systemApiKeysToken);
    return router.onError(handleApiKeysRouteError).get(
      '/systemApiKeys/:identityId',
      keyAdministrationGuards(container),
      access('read'),
      describeRoute({
        security: keyManagementSecurity,
        ...cliRoute({
          command: 'api-key system get',
          action: 'apiKeys/read',
          args: ['identityId'],
        }),
        tags,
        summary: 'Get a system key',
        operationId: 'apiKeysGetSystemKey',
        description: readAccess,
        responses: {
          200: dataResponse(SystemKeyViewSchema),
          ...apiErrorResponses,
          404: systemKeyNotFound,
        },
      }),
      apiValidator('param', IdentityParams),
      async (context) =>
        context.json({
          data: await systemKeys.get(context.req.valid('param').identityId),
        }),
    );
  });

export default apiKeysGetSystemKey;
