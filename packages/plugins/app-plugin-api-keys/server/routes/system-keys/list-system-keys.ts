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
  tags,
  readAccess,
  ListSystemKeysQuery,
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

const apiKeysListSystemKeys: AppApiRouteContribution<AppPluginApplication> =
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
      '/systemApiKeys',
      keyAdministrationGuards(container),
      access('read'),
      describeRoute({
        security: keyManagementSecurity,
        ...cliRoute({
          command: 'api-key system list',
          action: 'apiKeys/read',
          columns: ['identityId', 'name', 'start', 'enabled', 'expiresAt'],
        }),
        tags,
        summary: 'List system keys',
        operationId: 'apiKeysListSystemKeys',
        description: `${readAccess} System keys newest first, paged; \`managed\` keeps the managed ones or the others, \`q\` matches the name.`,
        responses: {
          200: listResponse(SystemKeyViewSchema, TotalMeta),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', ListSystemKeysQuery),
      async (context) => {
        const { q, managed, keyId, page, pageSize } =
          context.req.valid('query');
        const { data, total } = await systemKeys.list({
          ...(q ? { search: q } : {}),
          ...(keyId ? { keyId } : {}),
          ...(managed ? { managed: managed === 'true' } : {}),
          ...(page ? { page } : {}),
          ...(pageSize ? { pageSize } : {}),
        });
        return context.json({ data, meta: { total } });
      },
    );
  });

export default apiKeysListSystemKeys;
