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

const apiKeysDisableSystemKey: AppApiRouteContribution<AppPluginApplication> =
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
      '/systemApiKeys/:identityId/disable',
      keyAdministrationGuards(container),
      access('manage'),
      systemKeyAudit('disableSystemKey'),
      describeRoute({
        security: keyManagementSecurity,
        ...cliRoute({
          command: 'api-key system disable',
          action: 'apiKeys/manage',
          args: ['identityId'],
        }),
        tags,
        summary: `Disable a system key`,
        operationId: 'apiKeysDisableSystemKey',
        description: `${manageAccess} The key stops at once; a managed key's manager is told, and told again later if that fails.`,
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
          data: await systemKeys.disable(identityId, userId(context)),
        });
      },
    );
  });

export default apiKeysDisableSystemKey;
