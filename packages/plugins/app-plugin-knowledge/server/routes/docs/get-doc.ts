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
  KnowledgeDocSchema,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeGetDocRoute(
  { knowledge, viewer, readSecurity }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { docs } = knowledge;
  return routes.get(
    '/knowledge/docs/:docId',
    authenticate,
    describeRoute({
      tags,
      summary: 'Get a document at its current version',
      operationId: 'knowledgeGetDoc',
      ...readSecurity,
      responses: {
        200: dataResponse(KnowledgeDocSchema),
        ...apiErrorResponses,
        404: docNotFoundResponse,
      },
      ...cliRoute({
        command: 'kb read',
        args: ['docId'],
        identities: ['person'],
      }),
    }),
    apiValidator('param', DocParams),
    async (c) =>
      c.json({ data: await docs.get(viewer(c), c.req.valid('param').docId) }),
  );
}

const knowledgeGetDoc: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'read',
    );
    return knowledgeGetDocRoute(context, authenticate);
  });

export default knowledgeGetDoc;
