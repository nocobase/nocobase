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
  docNotFoundResponse,
  fileTooLargeResponse,
  multipartBody,
  notMultipartResponse,
  tags,
  DocParams,
  KnowledgeDocSchema,
  ReplaceFileFields,
  ReplaceFileForm,
  sizeLimit,
  formOf,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeReplaceDocFileRoute(
  { knowledge, viewer, readSecurity }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { files } = knowledge;
  return routes.post(
    '/knowledge/docs/:docId/replaceFile',
    authenticate,
    describeRoute({
      tags,
      summary: 'Replace the file of a file entry',
      operationId: 'knowledgeReplaceDocFile',
      ...readSecurity,
      description:
        "Requires `edit`. A multipart body of one `file`, `expectedVersion` (the current version when absent) and `note`. The new file becomes the entry's next version; its text is extracted in the background.",
      requestBody: multipartBody(ReplaceFileForm),
      responses: {
        200: dataResponse(KnowledgeDocSchema),
        ...apiErrorResponses,
        400: apiErrorResponse(
          400,
          'No `file` or invalid fields (`INVALID_FILE`, `INVALID_ARGUMENT`), the entry is not a file (`INVALID_KIND`), or the application stores no files (`FILES_UNAVAILABLE`).',
        ),
        404: docNotFoundResponse,
        409: apiErrorResponse(
          409,
          `The entry moved past \`expectedVersion\` (\`KNOWLEDGE_VERSION_CONFLICT\`), or it is archived (\`KNOWLEDGE_ARCHIVED\`).`,
        ),
        413: fileTooLargeResponse,
        415: notMultipartResponse,
      },
      ...cliRoute({
        identities: ['person'],
        command: 'kb doc replace-file',
        flags: { docId: { name: 'doc' } },
      }),
    }),
    sizeLimit(knowledge.files.maxBytes),
    apiValidator('param', DocParams),
    async (c) => {
      const { fields, file } = await formOf(c, ReplaceFileFields);
      return c.json({
        data: await files.replace(
          viewer(c),
          c.req.valid('param').docId,
          fields,
          file,
        ),
      });
    },
  );
}

const knowledgeReplaceDocFile: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'edit',
    );
    return knowledgeReplaceDocFileRoute(context, authenticate);
  });

export default knowledgeReplaceDocFile;
