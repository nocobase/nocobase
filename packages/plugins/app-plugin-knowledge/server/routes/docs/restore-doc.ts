import type { MiddlewareHandler } from 'hono';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import {
  apiValidator,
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
export function knowledgeRestoreDocRoute(
  { knowledge, viewer, readSecurity }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { docs } = knowledge;
  return routes.post(
    '/knowledge/docs/:docId/restore',
    authenticate,
    describeRoute({
      tags,
      summary: 'Restore an archived document',
      operationId: 'knowledgeRestoreDoc',
      ...readSecurity,
      description:
        'Requires `edit`. Under a parent still archived, or gone, it comes back at the top. No new version.',
      responses: {
        200: dataResponse(KnowledgeDocSchema),
        ...apiErrorResponses,
        404: docNotFoundResponse,
      },
      ...cliRoute({
        identities: ['person'],
        command: 'kb doc restore',
        flags: { docId: { name: 'doc' } },
      }),
    }),
    apiValidator('param', DocParams),
    async (c) =>
      c.json({
        data: await docs.restore(viewer(c), c.req.valid('param').docId),
      }),
  );
}

const knowledgeRestoreDoc: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'edit',
    );
    return knowledgeRestoreDocRoute(context, authenticate);
  });

export default knowledgeRestoreDoc;
