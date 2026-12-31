import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  type ApiKeysConfig,
  systemApiKeysToken,
  access,
  handleApiKeysRouteError,
  keyAdministrationGuards,
  keyManagementSecurity,
  systemKeyNotFound,
  tags,
  readAccess,
  SystemKeyEventSchema,
  IdentityParams,
  TotalMeta,
} from '@nocobase/app-plugin-api-keys/server/route-kit';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  apiErrorResponses,
  apiValidator,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const apiKeysListSystemKeyEvents: AppApiRouteContribution<AppPluginApplication> =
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
      '/systemApiKeys/:identityId/events',
      keyAdministrationGuards(container),
      access('read'),
      describeRoute({
        security: keyManagementSecurity,
        ...cliRoute({
          command: 'api-key system events',
          action: 'apiKeys/read',
          args: ['identityId'],
        }),
        tags,
        summary: "List a system key's activity",
        operationId: 'apiKeysListSystemKeyEvents',
        description: `${readAccess} Newest first: who did what and when, with what changed.`,
        responses: {
          200: listResponse(SystemKeyEventSchema, TotalMeta),
          ...apiErrorResponses,
          404: systemKeyNotFound,
        },
      }),
      apiValidator('param', IdentityParams),
      async (context) => {
        const data = await systemKeys.events(
          context.req.valid('param').identityId,
        );
        return context.json({ data, meta: { total: data.length } });
      },
    );
  });

export default apiKeysListSystemKeyEvents;
