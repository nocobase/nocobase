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
  UpdateSystemKeyBody,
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

const apiKeysUpdateSystemKey: AppApiRouteContribution<AppPluginApplication> =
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
    return router.onError(handleApiKeysRouteError).patch(
      '/systemApiKeys/:identityId',
      keyAdministrationGuards(container),
      access('manage'),
      systemKeyAudit('updateSystemKey'),
      describeRoute({
        security: keyManagementSecurity,
        ...cliRoute({
          command: 'api-key system update',
          action: 'apiKeys/manage',
          args: ['identityId'],
        }),
        tags,
        summary: 'Edit a system key',
        operationId: 'apiKeysUpdateSystemKey',
        description: `${manageAccess} Renames it or changes its description or owner, who must be an active member (\`INVALID_OWNER\`); recorded in its activity. A managed key is edited only where it is managed (\`SYSTEM_KEY_MANAGED\`).`,
        responses: {
          200: dataResponse(SystemKeyViewSchema),
          ...apiErrorResponses,
          404: systemKeyNotFound,
        },
      }),
      apiValidator('param', IdentityParams),
      apiValidator('json', UpdateSystemKeyBody),
      async (context) =>
        context.json({
          data: await systemKeys.update(
            context.req.valid('param').identityId,
            userId(context),
            context.req.valid('json'),
          ),
        }),
    );
  });

export default apiKeysUpdateSystemKey;
