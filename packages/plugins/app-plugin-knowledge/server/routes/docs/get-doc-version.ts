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
  KnowledgeVersionSchema,
  VersionParams,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeGetDocVersionRoute(
  { knowledge, viewer }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { docs } = knowledge;
  return routes.get(
    '/knowledge/docs/:docId/versions/:version',
    authenticate,
    describeRoute({
      tags,
      summary: 'Get one version of a document',
      operationId: 'knowledgeGetDocVersion',
      description: 'With its content.',
      responses: {
        200: dataResponse(KnowledgeVersionSchema),
        ...apiErrorResponses,
        404: apiErrorResponse(
          404,
          'The document or the version does not exist, or the caller may not read it (`DOC_NOT_FOUND`, `VERSION_NOT_FOUND`).',
        ),
      },
      ...cliRoute({
        command: 'kb doc version get',
        flags: { docId: { name: 'doc' } },
      }),
    }),
    apiValidator('param', VersionParams),
    async (c) => {
      const { docId, version } = c.req.valid('param');
      return c.json({ data: await docs.version(viewer(c), docId, version) });
    },
  );
}

const knowledgeGetDocVersion: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'read',
    );
    return knowledgeGetDocVersionRoute(context, authenticate);
  });

export default knowledgeGetDocVersion;
