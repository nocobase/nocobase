import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  scopedApiKeysToken,
  ApiKeysListMeta,
  KeyScopeObjectSchema,
  ScopeGroupParams,
  ScopeObjectsQuery,
  handleApiKeysRouteError,
  keyManagementSecurity,
  personalKeyGuards,
  identity,
  tags,
  personalKeyAccess,
} from '@nocobase/app-plugin-api-keys/server/route-kit';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const apiKeysListScopeObjects: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const router = new Hono();
    if (!container.has(authenticationToken)) return router;
    const keys = container.resolve(scopedApiKeysToken);
    return router.onError(handleApiKeysRouteError).get(
      '/apiKeys/scopeObjects/:group',
      personalKeyGuards(container),
      describeRoute({
        security: keyManagementSecurity,
        tags,
        summary: 'List the records a scope group may be limited to',
        operationId: 'apiKeysListScopeObjects',
        deprecated: true,
        ...cliRoute({
          identities: ['person'],
          command: 'api-key scope-objects',
          columns: ['id', 'title', 'description'],
          examples: ['api-key scope-objects pm.projects --q checkout'],
        }),
        description: `${personalKeyAccess} Bounded by what the caller can see and narrowed by \`q\` or repeated \`id\`; not paged.`,
        responses: {
          200: listResponse(KeyScopeObjectSchema, ApiKeysListMeta),
          ...apiErrorResponses,
          404: apiErrorResponse(
            404,
            'The scope group does not exist (`UNKNOWN_SCOPE_GROUP`).',
          ),
        },
      }),
      apiValidator('param', ScopeGroupParams),
      apiValidator('query', ScopeObjectsQuery),
      async (context) => {
        const { group } = context.req.valid('param');
        const { q, id } = context.req.valid('query');
        const data = await keys.scopeObjects(
          group,
          await identity(context, keys),
          {
            ...(q ? { search: q } : {}),
            ...(id ? { ids: id } : {}),
          },
        );
        return context.json({ data, meta: { total: data.length } });
      },
    );
  });

export default apiKeysListScopeObjects;
