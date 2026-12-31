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
  KnowledgePageMetaSchema,
  KnowledgeProposalSchema,
  ProposalsQuery,
  OWNER_FLAG,
  unknownSpace,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
  knowledgeToken,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeListProposalsRoute(
  { knowledge, viewer, spaceOf }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { proposals } = knowledge;
  return routes.get(
    '/knowledge/proposals',
    authenticate,
    describeRoute({
      tags,
      summary: 'List proposals',
      operationId: 'knowledgeListProposals',
      description:
        'Proposals of `status` (`pending` by default) in the spaces the caller reads, narrowed to a space or a document; `decidable=true` keeps those the caller may decide.',
      responses: {
        200: listResponse(KnowledgeProposalSchema, KnowledgePageMetaSchema),
        ...apiErrorResponses,
        400: unknownSpace,
      },
      ...cliRoute({
        command: 'kb proposal list',
        flags: {
          scopeId: OWNER_FLAG,
          docId: { name: 'doc' },
          pageSize: { name: 'limit' },
        },
        columns: [
          'id',
          'kind',
          'status',
          'docTitle',
          'proposer.name',
          'reason',
        ],
        examples: ['kb proposal list --decidable true'],
      }),
    }),
    apiValidator('query', ProposalsQuery),
    async (c) => {
      const query = c.req.valid('query');
      const { page, pageSize } = query;
      const { data, total } = await proposals.listPage(
        viewer(c),
        {
          status: query.status,
          ...(query.scope
            ? {
                space: spaceOf({
                  scope: query.scope,
                  scopeId: query.scopeId,
                }),
              }
            : {}),
          ...(query.docId ? { docId: query.docId } : {}),
          decidable: query.decidable === 'true',
        },
        { page, pageSize },
      );
      return c.json({ data, meta: { page, pageSize, total } });
    },
  );
}

const knowledgeListProposals: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    if (!container.resolve(knowledgeToken).proposals.enabled())
      return new Hono();
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'read',
    );
    return knowledgeListProposalsRoute(context, authenticate);
  });

export default knowledgeListProposals;
