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
export function knowledgeGetDocIndexRoute(
  { knowledge, viewer }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);

  return routes.get(
    '/knowledge/docs/:docId/index',
    authenticate,
    describeRoute({
      tags,
      summary: 'Get a document’s sections and their index state',
      operationId: 'knowledgeGetDocIndex',
      description:
        'Its sections at the current version: headings, lines and length, and with semantic search on where each stands in the index (`pending`, `done`, or `failed` with why).',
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
        command: 'kb doc index',
        flags: { docId: { name: 'doc' } },
      }),
    }),
    apiValidator('param', DocParams),
    async (c) =>
      c.json({
        meta: { notifications: knowledge.indexing.notifications() },
        data: await knowledge.indexing.doc(
          viewer(c),
          c.req.valid('param').docId,
        ),
      }),
  );
}

const knowledgeGetDocIndex: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'read',
    );
    return knowledgeGetDocIndexRoute(context, authenticate);
  });

export default knowledgeGetDocIndex;
