import {
  apiErrorResponse,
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
  ChunkingBody,
  KnowledgeChunkingConfigSchema,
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
export function knowledgeUpdateChunkingRoute(
  { knowledge, viewer, spaceOf, readSecurity }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);

  return routes.put(
    '/knowledge/chunking',
    authenticate,
    describeRoute({
      tags,
      summary: 'Set how a space is cut into sections',
      operationId: 'knowledgeUpdateChunking',
      ...readSecurity,
      description:
        'Requires a registered knowledge indexer and `manage` on the space. `override` replaces the application’s default for this space, or null follows it again. When the chunking in effect changes, every document of the space is cut again in the background, and re-indexed when semantic search is on.',
      responses: {
        200: dataResponse(KnowledgeChunkingConfigSchema),
        ...apiErrorResponses,
        400: apiErrorResponse(
          400,
          'The application has no such space (`INVALID_SCOPE`), the chunking is out of range (`INVALID_CHUNKING`), or no knowledge indexer is registered (`SEMANTIC_SEARCH_UNAVAILABLE`).',
        ),
        404: spaceNotFound,
      },
      ...cliRoute({
        identities: ['person'],
        command: 'kb chunking set',
        flags: { scopeId: OWNER_FLAG },
        bodyFile: 'file',
        examples: ['kb chunking set --file ./chunking.json'],
      }),
    }),
    apiValidator('json', ChunkingBody),
    async (c) => {
      const body = c.req.valid('json');
      requireSemanticSearch(knowledge);
      return c.json({
        data: await knowledge.chunking.set(
          viewer(c),
          spaceOf(body),
          body.override,
        ),
      });
    },
  );
}

const knowledgeUpdateChunking: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'manage',
    );
    return knowledgeUpdateChunkingRoute(context, authenticate);
  });

export default knowledgeUpdateChunking;
