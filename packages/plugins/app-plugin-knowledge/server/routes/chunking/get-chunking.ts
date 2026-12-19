import {
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  knowledgeErrorHandler,
  tags,
  KnowledgeChunkingConfigSchema,
  SpaceOnlyQuery,
  OWNER_FLAG,
  spaceNotFound,
  semanticSearchUnavailable,
  requireSemanticSearch,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeGetChunkingRoute(
  { knowledge, viewer, spaceOf }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);

  return routes.get(
    '/knowledge/chunking',
    authenticate,
    describeRoute({
      tags,
      summary: 'Get how a space is cut into sections',
      operationId: 'knowledgeGetChunking',
      description:
        'Requires a registered knowledge indexer. For someone who reads the space: the application’s default chunking, the space’s own override and the one in effect, and whether its documents are being cut again.',
      responses: {
        200: dataResponse(KnowledgeChunkingConfigSchema),
        ...apiErrorResponses,
        400: semanticSearchUnavailable,
        404: spaceNotFound,
      },
      ...cliRoute({
        command: 'kb chunking get',
        flags: { scopeId: OWNER_FLAG },
      }),
    }),
    apiValidator('query', SpaceOnlyQuery),
    async (c) => {
      requireSemanticSearch(knowledge);
      return c.json({
        data: await knowledge.chunking.get(
          viewer(c),
          spaceOf(c.req.valid('query')),
        ),
      });
    },
  );
}

const knowledgeGetChunking: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'read',
    );
    return knowledgeGetChunkingRoute(context, authenticate);
  });

export default knowledgeGetChunking;
