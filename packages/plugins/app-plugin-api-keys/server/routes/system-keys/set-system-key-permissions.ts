import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  type ApiKeysConfig,
  systemApiKeysToken,
  access,
  handleApiKeysRouteError,
  keyAdministrationGuards,
  identity,
  keyManagementSecurity,
  scopedApiKeysToken,
  SystemKeyViewSchema,
  systemKeyAudit,
  systemKeyNotFound,
  tags,
  manageAccess,
  IdentityParams,
  SetPermissionsBody,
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

const apiKeysSetSystemKeyPermissions: AppApiRouteContribution<AppPluginApplication> =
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
    const keys = container.resolve(scopedApiKeysToken);
    return router.onError(handleApiKeysRouteError).put(
      '/systemApiKeys/:identityId/permissions',
      keyAdministrationGuards(container),
      access('manage'),
      systemKeyAudit('replaceSystemKeyPermissions'),
      describeRoute({
        security: keyManagementSecurity,
        ...cliRoute({
          command: 'api-key system set-permissions',
          action: 'apiKeys/manage',
          args: ['identityId'],
          bodyFile: 'file',
        }),
        tags,
        summary: "Replace a system key's permissions",
        operationId: 'apiKeysSetSystemKeyPermissions',
        description: `${manageAccess} Takes effect at once and is recorded with the permissions before and after. A managed key's permissions change only where it is managed (\`SYSTEM_KEY_MANAGED\`).`,
        responses: {
          200: dataResponse(SystemKeyViewSchema),
          ...apiErrorResponses,
          404: systemKeyNotFound,
        },
      }),
      apiValidator('param', IdentityParams),
      apiValidator('json', SetPermissionsBody),
      async (context) =>
        context.json({
          data: await systemKeys.setPermissions(
            context.req.valid('param').identityId,
            userId(context),
            context.req.valid('json').permissions,
            { identity: await identity(context, keys) },
          ),
        }),
    );
  });

export default apiKeysSetSystemKeyPermissions;
