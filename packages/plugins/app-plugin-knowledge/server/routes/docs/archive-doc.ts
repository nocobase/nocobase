import type { MiddlewareHandler } from 'hono';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import {
  apiValidator,
  apiErrorResponse,
  apiErrorResponses,
  cliRoute,
  dataResponse,
  describeRoute,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  DocParams,
  knowledgeErrorHandler,
  docNotFoundResponse,
  tags,
  KnowledgeDocSchema,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeArchiveDocRoute(
  { knowledge, viewer, readSecurity }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { docs } = knowledge;
  return routes.post(
    '/knowledge/docs/:docId/archive',
    authenticate,
    describeRoute({
      tags,
      summary: 'Archive a document',
      operationId: 'knowledgeArchiveDoc',
      ...readSecurity,
      description:
        'Requires `edit`. Takes the entry out of the tree and search; one already archived stays as it is. No new version.',
      responses: {
        200: dataResponse(KnowledgeDocSchema),
        ...apiErrorResponses,
        404: docNotFoundResponse,
        409: apiErrorResponse(
          409,
          'It still has live sub-documents (`KNOWLEDGE_HAS_CHILDREN`).',
        ),
      },
      ...cliRoute({
        identities: ['person'],
        command: 'kb doc archive',
        flags: { docId: { name: 'doc' } },
        confirm:
          'Archive the document? It leaves the tree and search until restored.',
      }),
    }),
    apiValidator('param', DocParams),
    async (c) =>
      c.json({
        data: await docs.archive(viewer(c), c.req.valid('param').docId),
      }),
  );
}

const knowledgeArchiveDoc: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'edit',
    );
    return knowledgeArchiveDocRoute(context, authenticate);
  });

export default knowledgeArchiveDoc;
