import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  knowledgeErrorHandler,
  fileContentResponse,
  tags,
  DocParams,
  FileQuery,
  serve,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeGetDocFileRoute(
  { knowledge, viewer }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { files } = knowledge;
  return routes.get(
    '/knowledge/docs/:docId/file',
    authenticate,
    describeRoute({
      tags,
      summary: 'Download the file of a file entry',
      operationId: 'knowledgeGetDocFile',
      description:
        "The current version's file, or `version`'s. `download=true` serves it as an attachment.",
      responses: {
        200: fileContentResponse,
        ...apiErrorResponses,
        400: apiErrorResponse(
          400,
          'The application stores no files (`FILES_UNAVAILABLE`).',
        ),
        404: apiErrorResponse(
          404,
          'The document, the version or its file does not exist, or the caller may not read it (`DOC_NOT_FOUND`, `FILE_NOT_FOUND`).',
        ),
      },
      // The knowledge page's file view; `kb download` saves a file by slug or id.
      ...cliRoute(false),
    }),
    apiValidator('param', DocParams),
    apiValidator('query', FileQuery),
    async (c) => {
      const { version, download } = c.req.valid('query');
      return serve(
        await files.content(viewer(c), c.req.valid('param').docId, {
          ...(version === undefined ? {} : { version }),
        }),
        download === 'true',
      );
    },
  );
}

const knowledgeGetDocFile: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'read',
    );
    return knowledgeGetDocFileRoute(context, authenticate);
  });

export default knowledgeGetDocFile;
