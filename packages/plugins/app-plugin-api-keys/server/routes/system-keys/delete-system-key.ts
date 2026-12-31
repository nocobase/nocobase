import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  type ApiKeysConfig,
  systemApiKeysToken,
  access,
  handleApiKeysRouteError,
  keyAdministrationGuards,
  keyManagementSecurity,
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
  cliRoute,
  defineApiRoutes,
  describeRoute,
  emptyResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const apiKeysDeleteSystemKey: AppApiRouteContribution<AppPluginApplication> =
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
    return router.onError(handleApiKeysRouteError).delete(
      '/systemApiKeys/:identityId',
      keyAdministrationGuards(container),
      access('manage'),
      systemKeyAudit('deleteSystemKey'),
      describeRoute({
        security: keyManagementSecurity,
        ...cliRoute({
          command: 'api-key system delete',
          action: 'apiKeys/manage',
          args: ['identityId'],
          confirm: 'Delete this system key? Whatever uses it stops working.',
        }),
        tags,
        summary: 'Delete a system key',
        operationId: 'apiKeysDeleteSystemKey',
        description: `${manageAccess} Deletes the key, its service account and its permissions; its activity stays. A managed key's manager is told.`,
        responses: {
          204: emptyResponse('The key was deleted.'),
          ...apiErrorResponses,
          404: systemKeyNotFound,
        },
      }),
      apiValidator('param', IdentityParams),
      async (context) => {
        await systemKeys.remove(
          context.req.valid('param').identityId,
          userId(context),
        );
        return context.body(null, 204);
      },
    );
  });

export default apiKeysDeleteSystemKey;
