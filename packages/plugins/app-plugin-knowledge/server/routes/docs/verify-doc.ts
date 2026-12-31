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
  archived,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeVerifyDocRoute(
  { knowledge, viewer, readSecurity }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { docs } = knowledge;
  return routes.post(
    '/knowledge/docs/:docId/verify',
    authenticate,
    describeRoute({
      tags,
      summary: 'Mark a document verified',
      operationId: 'knowledgeVerifyDoc',
      ...readSecurity,
      description:
        'Requires `edit`. Records that the current version was checked, and by whom. No new version.',
      responses: {
        200: dataResponse(KnowledgeDocSchema),
        ...apiErrorResponses,
        404: docNotFoundResponse,
        400: apiErrorResponse(
          400,
          'A folder is not verified (`INVALID_KIND`).',
        ),
        409: apiErrorResponse(409, `${archived}.`),
      },
      ...cliRoute({
        identities: ['person'],
        command: 'kb doc verify',
        flags: { docId: { name: 'doc' } },
      }),
    }),
    apiValidator('param', DocParams),
    async (c) =>
      c.json({
        data: await docs.verify(viewer(c), c.req.valid('param').docId),
      }),
  );
}

const knowledgeVerifyDoc: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'edit',
    );
    return knowledgeVerifyDocRoute(context, authenticate);
  });

export default knowledgeVerifyDoc;
