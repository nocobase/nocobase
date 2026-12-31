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
  DocParams,
  KnowledgeDocSchema,
  ReparseBody,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeReparseDocRoute(
  { knowledge, viewer, readSecurity }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { files } = knowledge;
  return routes.post(
    '/knowledge/docs/:docId/reparse',
    authenticate,
    describeRoute({
      tags,
      summary: 'Extract the text of a file again',
      operationId: 'knowledgeReparseDoc',
      ...readSecurity,
      description:
        'Requires `edit`. For a version whose extraction failed: the current one unless `version` names another. The extraction runs in the background.',
      responses: {
        200: dataResponse(KnowledgeDocSchema),
        ...apiErrorResponses,
        404: apiErrorResponse(
          404,
          'The document does not exist or the caller may not read it (`DOC_NOT_FOUND`), or the version holds no file (`FILE_NOT_FOUND`).',
        ),
        409: apiErrorResponse(
          409,
          'The extraction has not failed (`KNOWLEDGE_NOT_FAILED`).',
        ),
      },
      ...cliRoute({
        identities: ['person'],
        command: 'kb doc reparse',
        flags: { docId: { name: 'doc' } },
      }),
    }),
    apiValidator('param', DocParams),
    apiValidator('json', ReparseBody),
    async (c) =>
      c.json({
        data: await files.reparse(
          viewer(c),
          c.req.valid('param').docId,
          c.req.valid('json'),
        ),
      }),
  );
}

const knowledgeReparseDoc: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'edit',
    );
    return knowledgeReparseDocRoute(context, authenticate);
  });

export default knowledgeReparseDoc;
