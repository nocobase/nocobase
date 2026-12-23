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
  KnowledgePermissionsSchema,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeGetDocPermissionsRoute(
  { knowledge, viewer, readSecurity }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { permissions } = knowledge;
  return routes.get(
    '/knowledge/docs/:docId/permissions',
    authenticate,
    describeRoute({
      tags,
      summary: 'Get who may do what on a document',
      operationId: 'knowledgeGetDocPermissions',
      ...readSecurity,
      description:
        'Requires `manage`. The mode, the entries, what it inherits and the subject types.',
      responses: {
        200: dataResponse(KnowledgePermissionsSchema),
        ...apiErrorResponses,
        404: docNotFoundResponse,
      },
      ...cliRoute({
        identities: ['person'],
        command: 'kb doc permission get',
        flags: { docId: { name: 'doc' } },
      }),
    }),
    apiValidator('param', DocParams),
    async (c) =>
      c.json({
        data: await permissions.get(viewer(c), c.req.valid('param').docId),
      }),
  );
}

const knowledgeGetDocPermissions: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'manage',
    );
    return knowledgeGetDocPermissionsRoute(context, authenticate);
  });

export default knowledgeGetDocPermissions;
