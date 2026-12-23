import {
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
  knowledgeErrorHandler,
  fileTooLargeResponse,
  multipartBody,
  notMultipartResponse,
  tags,
  KnowledgeDocSchema,
  UploadFields,
  UploadForm,
  OWNER_FLAG,
  sizeLimit,
  formOf,
  spaceNotFound,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeUploadDocRoute(
  { knowledge, viewer, readSecurity }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { files } = knowledge;
  return routes.post(
    '/knowledge/docs/upload',
    authenticate,
    describeRoute({
      tags,
      summary: 'Upload a file as a new document',
      operationId: 'knowledgeUploadDoc',
      ...readSecurity,
      description:
        "Requires `edit` on the parent, or on the space at the top. A multipart body of one `file` and the entry's fields. The title is the file's name unless given; the text of a parsed type is extracted in the background (`file.parseStatus`).",
      requestBody: multipartBody(UploadForm),
      responses: {
        200: dataResponse(KnowledgeDocSchema, 'The new file entry.'),
        ...apiErrorResponses,
        400: apiErrorResponse(
          400,
          'No `file` or invalid fields (`INVALID_FILE`, `INVALID_ARGUMENT`), no such space (`INVALID_SCOPE`), or the application stores no files (`FILES_UNAVAILABLE`).',
        ),
        404: spaceNotFound,
        409: apiErrorResponse(
          409,
          'The slug is taken (`KNOWLEDGE_SLUG_TAKEN`), the parent is archived (`KNOWLEDGE_ARCHIVED`), or it would nest too deep (`KNOWLEDGE_DEPTH_EXCEEDED`).',
        ),
        413: fileTooLargeResponse,
        415: notMultipartResponse,
      },
      ...cliRoute({
        identities: ['person'],
        command: 'kb doc upload',
        flags: { scopeId: OWNER_FLAG, parentId: { name: 'parent' } },
        examples: ['kb doc upload --file ./runbook.pdf --scope system'],
      }),
    }),
    sizeLimit(knowledge.files.maxBytes),
    async (c) => {
      const { fields, file } = await formOf(c, UploadFields);
      return c.json({ data: await files.upload(viewer(c), fields, file) });
    },
  );
}

const knowledgeUploadDoc: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'edit',
    );
    return knowledgeUploadDocRoute(context, authenticate);
  });

export default knowledgeUploadDoc;
