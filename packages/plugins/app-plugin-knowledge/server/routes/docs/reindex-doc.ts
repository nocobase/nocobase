import {
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  resolver,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  knowledgeErrorHandler,
  docNotFoundResponse,
  tags,
  DocParams,
  KnowledgeDocIndexResponseSchema,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeReindexDocRoute(
  { knowledge, viewer, readSecurity }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);

  return routes.post(
    '/knowledge/docs/:docId/reindex',
    authenticate,
    describeRoute({
      tags,
      summary: 'Index a document’s sections again',
      operationId: 'knowledgeReindexDoc',
      ...readSecurity,
      description:
        'Requires `edit`. Queues its sections for embedding again, the failed ones included; nothing happens while semantic search is off. Answers where they stand.',
      responses: {
        200: {
          description: 'Index snapshot and notification coverage.',
          content: {
            'application/json': {
              schema: resolver(KnowledgeDocIndexResponseSchema),
            },
          },
        },
        ...apiErrorResponses,
        404: docNotFoundResponse,
      },
      ...cliRoute({
        identities: ['person'],
        command: 'kb doc reindex',
        flags: { docId: { name: 'doc' } },
      }),
    }),
    apiValidator('param', DocParams),
    async (c) =>
      c.json({
        meta: { notifications: knowledge.indexing.notifications() },
        data: await knowledge.indexing.reindex(
          viewer(c),
          c.req.valid('param').docId,
        ),
      }),
  );
}

const knowledgeReindexDoc: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'edit',
    );
    return knowledgeReindexDocRoute(context, authenticate);
  });

export default knowledgeReindexDoc;
