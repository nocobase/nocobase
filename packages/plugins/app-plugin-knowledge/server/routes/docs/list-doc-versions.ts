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
  docNotFoundResponse,
  tags,
  DocParams,
  KnowledgePageMetaSchema,
  KnowledgeVersionSchema,
  PageQuery,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeListDocVersionsRoute(
  { knowledge, viewer }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { docs } = knowledge;
  return routes.get(
    '/knowledge/docs/:docId/versions',
    authenticate,
    describeRoute({
      tags,
      summary: 'List the versions of a document',
      operationId: 'knowledgeListDocVersions',
      description: 'Newest first, without their content.',
      responses: {
        200: listResponse(KnowledgeVersionSchema, KnowledgePageMetaSchema),
        ...apiErrorResponses,
        404: docNotFoundResponse,
      },
      ...cliRoute({
        command: 'kb doc version list',
        flags: { docId: { name: 'doc' }, pageSize: { name: 'limit' } },
        columns: ['version', 'title', 'author.name', 'note', 'createdAt'],
      }),
    }),
    apiValidator('param', DocParams),
    apiValidator('query', PageQuery),
    async (c) => {
      const { page, pageSize } = c.req.valid('query');
      const { data, total } = await docs.versionPage(
        viewer(c),
        c.req.valid('param').docId,
        { page, pageSize },
      );
      return c.json({ data, meta: { page, pageSize, total } });
    },
  );
}

const knowledgeListDocVersions: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'read',
    );
    return knowledgeListDocVersionsRoute(context, authenticate);
  });

export default knowledgeListDocVersions;
