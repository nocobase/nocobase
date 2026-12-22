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
  systemKeyAudit,
  systemKeyNotFound,
  tags,
  manageAccess,
  IdentityParams,
  userId,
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

const apiKeysEnableSystemKey: AppApiRouteContribution<AppPluginApplication> =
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
    return router.onError(handleApiKeysRouteError).post(
      '/systemApiKeys/:identityId/enable',
      keyAdministrationGuards(container),
      access('manage'),
      systemKeyAudit('enableSystemKey'),
      describeRoute({
        security: keyManagementSecurity,
        ...cliRoute({
          command: 'api-key system enable',
          action: 'apiKeys/manage',
          args: ['identityId'],
        }),
        tags,
        summary: `Enable a system key`,
        operationId: 'apiKeysEnableSystemKey',
        description: `${manageAccess} The key works again. A managed key is enabled only where it is managed (\`SYSTEM_KEY_MANAGED\`).`,
        responses: {
          200: dataResponse(SystemKeyViewSchema),
          ...apiErrorResponses,
          404: systemKeyNotFound,
        },
      }),
      apiValidator('param', IdentityParams),
      async (context) => {
        const { identityId } = context.req.valid('param');
        return context.json({
          data: await systemKeys.enable(identityId, userId(context)),
        });
      },
    );
  });

export default apiKeysEnableSystemKey;
