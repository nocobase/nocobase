import {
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
  proposalNotFoundResponse,
  tags,
  KnowledgeProposalSchema,
  ProposalParams,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
  knowledgeToken,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeGetProposalRoute(
  { knowledge, viewer }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { proposals } = knowledge;
  return routes.get(
    '/knowledge/proposals/:proposalId',
    authenticate,
    describeRoute({
      tags,
      summary: 'Get a proposal',
      operationId: 'knowledgeGetProposal',
      description:
        'With the content at its base version and now, for the diffs a stale proposal shows.',
      responses: {
        200: dataResponse(KnowledgeProposalSchema),
        ...apiErrorResponses,
        404: proposalNotFoundResponse,
      },
      ...cliRoute({
        command: 'kb proposal get',
        flags: { proposalId: { name: 'proposal' } },
      }),
    }),
    apiValidator('param', ProposalParams),
    async (c) =>
      c.json({
        data: await proposals.get(viewer(c), c.req.valid('param').proposalId),
      }),
  );
}

const knowledgeGetProposal: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    if (!container.resolve(knowledgeToken).proposals.enabled())
      return new Hono();
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'read',
    );
    return knowledgeGetProposalRoute(context, authenticate);
  });

export default knowledgeGetProposal;
