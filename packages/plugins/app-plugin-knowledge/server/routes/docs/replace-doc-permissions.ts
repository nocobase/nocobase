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
  KnowledgePermissionsSchema,
  PermissionsBody,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeReplaceDocPermissionsRoute(
  { knowledge, viewer, readSecurity }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { permissions } = knowledge;
  return routes.put(
    '/knowledge/docs/:docId/permissions',
    authenticate,
    describeRoute({
      tags,
      summary: 'Replace who may do what on a document',
      operationId: 'knowledgeReplaceDocPermissions',
      ...readSecurity,
      description:
        'Requires `manage`, checked before the body is read. `inherit` adds the entries to what the parent grants; `custom` grants only them.',
      responses: {
        200: dataResponse(KnowledgePermissionsSchema),
        ...apiErrorResponses,
        400: apiErrorResponse(
          400,
          'An entry names a subject the application does not know, grants an unknown level or repeats a subject (`INVALID_SUBJECT`, `INVALID_LEVEL`, `DUPLICATE_SUBJECT`).',
        ),
        404: docNotFoundResponse,
      },
      ...cliRoute({
        identities: ['person'],
        command: 'kb doc permission set',
        flags: { docId: { name: 'doc' } },
        bodyFile: 'file',
        confirm: "Replace the document's permissions?",
        examples: ['kb doc permission set <doc> --file ./permissions.json'],
      }),
    }),
    apiValidator('param', DocParams),
    async (c, next) => {
      await permissions.authorize(viewer(c), c.req.valid('param').docId);
      await next();
    },
    apiValidator('json', PermissionsBody),
    async (c) =>
      c.json({
        data: await permissions.replace(
          viewer(c),
          c.req.valid('param').docId,
          c.req.valid('json'),
        ),
      }),
  );
}

const knowledgeReplaceDocPermissions: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'manage',
    );
    return knowledgeReplaceDocPermissionsRoute(context, authenticate);
  });

export default knowledgeReplaceDocPermissions;
