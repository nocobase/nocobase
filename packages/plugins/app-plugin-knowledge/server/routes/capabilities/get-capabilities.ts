import {
  apiErrorResponse,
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
  KnowledgeCapabilitiesSchema,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeGetCapabilitiesRoute(
  { knowledge }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);

  return routes.get(
    '/knowledge/capabilities',
    authenticate,
    describeRoute({
      tags,
      summary: 'Get the knowledge base capabilities',
      operationId: 'knowledgeGetCapabilities',
      description:
        'For signed-in callers. Availability reflects proposal configuration and whether the application registered a knowledge indexer.',
      responses: {
        200: dataResponse(KnowledgeCapabilitiesSchema),
        401: apiErrorResponse(401),
        500: apiErrorResponse(500),
      },
      ...cliRoute(false),
    }),
    (c) =>
      c.json({
        data: {
          semanticSearch: knowledge.indexing.enabled(),
          proposals: knowledge.proposals.enabled(),
        },
      }),
  );
}

const knowledgeGetCapabilities: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'read',
    );
    return knowledgeGetCapabilitiesRoute(context, authenticate);
  });

export default knowledgeGetCapabilities;
