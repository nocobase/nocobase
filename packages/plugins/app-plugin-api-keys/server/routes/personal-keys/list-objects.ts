import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  scopedApiKeysToken,
  ApiKeysListMeta,
  KeyScopeObjectSchema,
  ObjectSourceParams,
  ScopeObjectsQuery,
  handleApiKeysRouteError,
  personalKeyGuards,
  identity,
  tags,
  keyManagementSecurity,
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

const apiKeysListObjects: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const router = new Hono();
    if (!container.has(authenticationToken)) return router;
    const keys = container.resolve(scopedApiKeysToken);
    return router.onError(handleApiKeysRouteError).get(
      '/apiKeys/objects/:business',
      personalKeyGuards(container),
      describeRoute({
        security: keyManagementSecurity,
        tags,
        summary: 'List the records a key may be limited to',
        operationId: 'apiKeysListObjects',
        ...cliRoute({ identities: ['person'], hidden: true }),
        description: `${personalKeyAccess} The records of a business a key's permissions may be limited to (\`permissions.objects\`), bounded by what the caller can see and narrowed by \`q\` or repeated \`id\`; not paged.`,
        responses: {
          200: listResponse(KeyScopeObjectSchema, ApiKeysListMeta),
          ...apiErrorResponses,
          404: apiErrorResponse(
            404,
            'No record source is registered for the business (`UNKNOWN_OBJECT_SOURCE`).',
          ),
        },
      }),
      apiValidator('param', ObjectSourceParams),
      apiValidator('query', ScopeObjectsQuery),
      async (context) => {
        const { business } = context.req.valid('param');
        const { q, id } = context.req.valid('query');
        const data = await keys.objects(
          business,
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

export default apiKeysListObjects;
