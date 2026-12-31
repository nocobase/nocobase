import {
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
  KnowledgeIndexingMetaSchema,
  KnowledgeUnindexedDocSchema,
  SpaceOnlyQuery,
  spaceNotFound,
  unknownSpace,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeListUnindexedDocsRoute(
  { knowledge, viewer, spaceOf }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);

  return routes.get(
    '/knowledge/indexing',
    authenticate,
    describeRoute({
      tags,
      summary: 'List the documents of a space not yet semantically indexed',
      operationId: 'knowledgeListUnindexedDocs',
      description:
        'The documents of the space the caller reads with sections still waiting for or failing their embedding, failed first, at most 50. Empty, with `meta.enabled` false, while semantic search is off.',
      responses: {
        200: listResponse(
          KnowledgeUnindexedDocSchema,
          KnowledgeIndexingMetaSchema,
        ),
        ...apiErrorResponses,
        400: unknownSpace,
        404: spaceNotFound,
      },
      // The space home's list; `kb doc index` reads one document.
      ...cliRoute(false),
    }),
    apiValidator('query', SpaceOnlyQuery),
    async (c) => {
      const found = await knowledge.indexing.unfinished(
        viewer(c),
        spaceOf(c.req.valid('query')),
      );
      return c.json({
        data: found ?? [],
        meta: {
          enabled: found !== null,
          notifications: knowledge.indexing.notifications(),
        },
      });
    },
  );
}

const knowledgeListUnindexedDocs: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'read',
    );
    return knowledgeListUnindexedDocsRoute(context, authenticate);
  });

export default knowledgeListUnindexedDocs;
