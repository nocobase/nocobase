import {
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  listResponse,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  knowledgeErrorHandler,
  tags,
  KnowledgeSpaceDocsSchema,
  KnowledgeTotalMetaSchema,
  SpacesQuery,
  spaceNotFound,
  unknownSpace,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeListSpacesRoute(
  { knowledge, viewer, spaceOf }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { docs } = knowledge;
  return routes.get(
    '/knowledge/spaces',
    authenticate,
    describeRoute({
      tags,
      summary: 'List a space and the spaces it inherits, with their documents',
      operationId: 'knowledgeListSpaces',
      description:
        'Each space comes with every document of it the caller may read. `archived=true` lists archived documents as well. A short list the application bounds, not paged.',
      responses: {
        200: listResponse(KnowledgeSpaceDocsSchema, KnowledgeTotalMetaSchema),
        ...apiErrorResponses,
        400: unknownSpace,
        404: spaceNotFound,
      },
      // The knowledge page's tree; `kb tree` and `kb list` read the caller's spaces.
      ...cliRoute(false),
    }),
    apiValidator('query', SpacesQuery),
    async (c) => {
      const query = c.req.valid('query');
      const tree = await docs.tree(viewer(c), spaceOf(query), {
        archived: query.archived === 'true',
      });
      // A space and the ones it inherits: a short list the application bounds, not paged.
      return c.json({
        data: tree.spaces,
        meta: { total: tree.spaces.length },
      });
    },
  );
}

const knowledgeListSpaces: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'read',
    );
    return knowledgeListSpacesRoute(context, authenticate);
  });

export default knowledgeListSpaces;
