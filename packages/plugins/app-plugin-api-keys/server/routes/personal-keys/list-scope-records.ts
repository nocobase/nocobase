import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  scopedApiKeysToken,
  KeyScopeObjectSchema,
  ScopeRecordsMeta,
  ScopeRecordsQuery,
  handleApiKeysRouteError,
  personalKeyGuards,
  identity,
  tags,
  keyManagementSecurity,
  personalKeyAccess,
} from '@nocobase/app-plugin-api-keys/server/route-kit';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import {
  apiErrorResponses,
  apiValidator,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const apiKeysListScopeRecords: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const router = new Hono();
    if (!container.has(authenticationToken)) return router;
    const keys = container.resolve(scopedApiKeysToken);
    return router.onError(handleApiKeysRouteError).get(
      '/apiKeys/scopeRecords',
      personalKeyGuards(container),
      describeRoute({
        security: keyManagementSecurity,
        tags,
        summary: 'List the records a key’s data scope may be limited to',
        operationId: 'apiKeysListScopeRecords',
        ...cliRoute({ identities: ['person'], hidden: true }),
        description: `${personalKeyAccess} The records the caller can see through a composite action's data scope, which a key's permissions may limit that scope to (\`{ type: 'records', ids }\`); filtered by \`q\` (in the id or title) or repeated \`id\` and paged (\`page\`, 50 a page; \`meta.hasMore\`) by the database.`,
        responses: {
          200: listResponse(KeyScopeObjectSchema, ScopeRecordsMeta),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', ScopeRecordsQuery),
      async (context) => {
        const { resource, action, scope, q, id, page } =
          context.req.valid('query');
        const { records, hasMore } = await keys.scopeRecords(
          await identity(context, keys),
          {
            resource,
            action,
            scope,
            ...(id ? { ids: id } : {}),
            ...(q ? { search: q } : {}),
            ...(page ? { page } : {}),
          },
        );
        return context.json({
          data: records,
          meta: { total: records.length, hasMore },
        });
      },
    );
  });

export default apiKeysListScopeRecords;
