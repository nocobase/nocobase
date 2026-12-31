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
  tags,
  KnowledgeSubjectSchema,
  KnowledgeSubjectsMetaSchema,
  SubjectsQuery,
  OWNER_FLAG,
  spaceNotFound,
  unknownSpace,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeListSubjectsRoute(
  { knowledge, viewer, spaceOf, readSecurity }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { permissions } = knowledge;
  return routes.get(
    '/knowledge/subjects',
    authenticate,
    describeRoute({
      tags,
      summary: 'Search the subjects access can be granted to',
      operationId: 'knowledgeListSubjects',
      ...readSecurity,
      description:
        'For someone who manages the space: the best `pageSize` matches of each subject type (or of `type`), and the types in `meta`. A search has no next page.',
      responses: {
        200: listResponse(KnowledgeSubjectSchema, KnowledgeSubjectsMetaSchema),
        ...apiErrorResponses,
        400: unknownSpace,
        404: spaceNotFound,
      },
      ...cliRoute({
        identities: ['person'],
        command: 'kb subject list',
        flags: { scopeId: OWNER_FLAG, pageSize: { name: 'limit' } },
        columns: ['type', 'id', 'label', 'hint'],
        examples: ['kb subject list --scope system --q alice'],
      }),
    }),
    apiValidator('query', SubjectsQuery),
    async (c) => {
      const query = c.req.valid('query');
      const found = await permissions.subjects(
        viewer(c),
        spaceOf(query),
        query.q,
        {
          ...(query.type ? { type: query.type } : {}),
          limit: query.pageSize,
        },
      );
      // The best `pageSize` matches of each type; a search has no next page.
      return c.json({ data: found.subjects, meta: { types: found.types } });
    },
  );
}

const knowledgeListSubjects: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'manage',
    );
    return knowledgeListSubjectsRoute(context, authenticate);
  });

export default knowledgeListSubjects;
