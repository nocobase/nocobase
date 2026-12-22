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
  CreateDocBody,
  KnowledgeDocSchema,
  OWNER_FLAG,
  spaceNotFound,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeCreateDocRoute(
  { knowledge, viewer, readSecurity }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { docs } = knowledge;
  return routes.post(
    '/knowledge/docs',
    authenticate,
    describeRoute({
      tags,
      summary: 'Create an article or a folder',
      operationId: 'knowledgeCreateDoc',
      ...readSecurity,
      description:
        'Requires `edit` on the parent, or on the space at the top. The slug is derived from the title unless given. Files are uploaded with `knowledgeUploadDoc`.',
      responses: {
        201: dataResponse(KnowledgeDocSchema, 'The new document.'),
        ...apiErrorResponses,
        400: apiErrorResponse(
          400,
          'The application has no such space (`INVALID_SCOPE`), the parent is not a document of the space, or is a file (`INVALID_PARENT`), or a title, slug, summary or content breaks its rules.',
        ),
        404: spaceNotFound,
        409: apiErrorResponse(
          409,
          'The slug is taken (`KNOWLEDGE_SLUG_TAKEN`), the parent is archived (`KNOWLEDGE_ARCHIVED`), or it would nest too deep (`KNOWLEDGE_DEPTH_EXCEEDED`).',
        ),
      },
      ...cliRoute({
        identities: ['person'],
        command: 'kb doc create',
        flags: {
          scopeId: OWNER_FLAG,
          parentId: { name: 'parent' },
          content: { contentFile: true },
        },
        examples: [
          'kb doc create --scope system --title "Conventions" --content-file ./conventions.md',
        ],
      }),
    }),
    apiValidator('json', CreateDocBody),
    async (c) =>
      c.json({ data: await docs.create(viewer(c), c.req.valid('json')) }, 201),
  );
}

const knowledgeCreateDoc: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'edit',
    );
    return knowledgeCreateDocRoute(context, authenticate);
  });

export default knowledgeCreateDoc;
