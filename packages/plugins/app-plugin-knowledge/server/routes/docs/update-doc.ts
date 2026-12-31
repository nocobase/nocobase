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
  tags,
  DocParams,
  KnowledgeDocSchema,
  UpdateDocBody,
  archived,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeUpdateDocRoute(
  { knowledge, viewer, readSecurity }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { docs } = knowledge;
  return routes.patch(
    '/knowledge/docs/:docId',
    authenticate,
    describeRoute({
      tags,
      summary: 'Save a new version of a document',
      operationId: 'knowledgeUpdateDoc',
      ...readSecurity,
      description:
        "Requires `edit`. Written against `expectedVersion`, the version read. A file entry's new version keeps its file (replace it with `knowledgeReplaceDocFile`); a folder is renamed, with no version.",
      responses: {
        200: dataResponse(KnowledgeDocSchema),
        ...apiErrorResponses,
        404: docNotFoundResponse,
        409: apiErrorResponse(
          409,
          `The document moved past \`expectedVersion\` (\`KNOWLEDGE_VERSION_CONFLICT\`), or ${archived.charAt(0).toLowerCase()}${archived.slice(1)}.`,
        ),
      },
      ...cliRoute({
        identities: ['person'],
        command: 'kb doc update',
        flags: { docId: { name: 'doc' }, content: { contentFile: true } },
        examples: [
          'kb doc update <doc> --expected-version 3 --content-file ./doc.md',
        ],
      }),
    }),
    apiValidator('param', DocParams),
    apiValidator('json', UpdateDocBody),
    async (c) =>
      c.json({
        data: await docs.update(
          viewer(c),
          c.req.valid('param').docId,
          c.req.valid('json'),
        ),
      }),
  );
}

const knowledgeUpdateDoc: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'edit',
    );
    return knowledgeUpdateDocRoute(context, authenticate);
  });

export default knowledgeUpdateDoc;
