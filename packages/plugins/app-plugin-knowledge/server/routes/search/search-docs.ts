import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  listResponse,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  knowledgeErrorHandler,
  tags,
  KnowledgeEmptyMetaSchema,
  KnowledgeHitSchema,
  SearchQuery,
  OWNER_FLAG,
  spaceNotFound,
  requireSemanticSearch,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeSearchDocsRoute(
  { knowledge, viewer, spaceOf, readSecurity }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { docs } = knowledge;
  return routes.get(
    '/knowledge/search',
    authenticate,
    describeRoute({
      tags,
      summary: 'Search readable knowledge sections',
      ...readSecurity,
      operationId: 'knowledgeSearchDocs',
      description:
        'Search over the space and the spaces it inherits, in what the caller may read: every search provider’s ranking (keywords, and meaning where the application adds it) fused, cut at the application’s minimum relevance and reranked when it sets a rerank model; the best `pageSize` sections, each with an excerpt. `explain=true` requires a registered knowledge indexer and adds how each was ranked for someone who manages the space or the search settings. A ranking has no next page, so `meta` is empty.',
      responses: {
        200: listResponse(KnowledgeHitSchema, KnowledgeEmptyMetaSchema),
        ...apiErrorResponses,
        400: apiErrorResponse(
          400,
          'The application has no such space (`INVALID_SCOPE`), or no knowledge indexer is registered for search diagnostics (`SEMANTIC_SEARCH_UNAVAILABLE`).',
        ),
        404: spaceNotFound,
      },
      ...cliRoute({
        command: 'kb search',
        identities: ['person'],
        flags: { scopeId: OWNER_FLAG, pageSize: { name: 'limit' } },
        columns: ['docId', 'title', 'excerpt'],
      }),
    }),
    apiValidator('query', SearchQuery),
    async (c) => {
      const query = c.req.valid('query');
      if (query.explain === 'true') requireSemanticSearch(knowledge);
      // The best `pageSize` hits by rank; a ranking has no next page.
      return c.json({
        data: await (query.scope === undefined
          ? docs.searchAll(viewer(c), query.q, {
              limit: query.pageSize,
              explain: query.explain === 'true',
            })
          : docs.search(
              viewer(c),
              spaceOf({ scope: query.scope, scopeId: query.scopeId }),
              query.q,
              {
                limit: query.pageSize,
                explain: query.explain === 'true',
              },
            )),
        meta: {},
      });
    },
  );
}

const knowledgeSearchDocs: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'read',
    );
    return knowledgeSearchDocsRoute(context, authenticate);
  });

export default knowledgeSearchDocs;
