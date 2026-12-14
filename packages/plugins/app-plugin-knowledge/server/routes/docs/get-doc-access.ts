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
  docNotFoundResponse,
  tags,
  DocParams,
  KnowledgeEffectiveAccessSchema,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeGetDocAccessRoute(
  { knowledge, viewer }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { permissions } = knowledge;
  return routes.get(
    '/knowledge/docs/:docId/access',
    authenticate,
    describeRoute({
      tags,
      summary: "Get the caller's access to a document",
      operationId: 'knowledgeGetDocAccess',
      description: 'With where that access comes from.',
      responses: {
        200: dataResponse(KnowledgeEffectiveAccessSchema),
        ...apiErrorResponses,
        404: docNotFoundResponse,
      },
      ...cliRoute({
        command: 'kb doc access get',
        flags: { docId: { name: 'doc' } },
      }),
    }),
    apiValidator('param', DocParams),
    async (c) =>
      c.json({
        data: await permissions.effective(
          viewer(c),
          c.req.valid('param').docId,
        ),
      }),
  );
}

const knowledgeGetDocAccess: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'read',
    );
    return knowledgeGetDocAccessRoute(context, authenticate);
  });

export default knowledgeGetDocAccess;
