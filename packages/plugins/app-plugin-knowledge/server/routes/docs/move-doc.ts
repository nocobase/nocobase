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
  docNotFoundResponse,
  tags,
  DocParams,
  KnowledgeDocSchema,
  MoveDocBody,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeMoveDocRoute(
  { knowledge, viewer, readSecurity }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { docs } = knowledge;
  return routes.post(
    '/knowledge/docs/:docId/move',
    authenticate,
    describeRoute({
      tags,
      summary: 'Move a document',
      operationId: 'knowledgeMoveDoc',
      ...readSecurity,
      description:
        'Requires `edit` on the document and on where it goes. `parentId: null` moves it to the top of its space. No new version.',
      responses: {
        200: dataResponse(KnowledgeDocSchema),
        ...apiErrorResponses,
        400: apiErrorResponse(
          400,
          'The parent is not a document of the same space, or is a file (`INVALID_PARENT`).',
        ),
        404: docNotFoundResponse,
        409: apiErrorResponse(
          409,
          `It would move under itself (\`KNOWLEDGE_INVALID_MOVE\`) or nest too deep (\`KNOWLEDGE_DEPTH_EXCEEDED\`), or the document or the parent is archived (\`KNOWLEDGE_ARCHIVED\`).`,
        ),
      },
      ...cliRoute({
        identities: ['person'],
        command: 'kb doc move',
        flags: { docId: { name: 'doc' }, parentId: { name: 'parent' } },
      }),
    }),
    apiValidator('param', DocParams),
    apiValidator('json', MoveDocBody),
    async (c) =>
      c.json({
        data: await docs.move(
          viewer(c),
          c.req.valid('param').docId,
          c.req.valid('json'),
        ),
      }),
  );
}

const knowledgeMoveDoc: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'edit',
    );
    return knowledgeMoveDocRoute(context, authenticate);
  });

export default knowledgeMoveDoc;
