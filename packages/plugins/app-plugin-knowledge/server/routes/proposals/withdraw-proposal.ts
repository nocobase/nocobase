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
export function knowledgeWithdrawProposalRoute(
  { knowledge, viewer }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { proposals } = knowledge;
  return routes.post(
    '/knowledge/proposals/:proposalId/withdraw',
    authenticate,
    describeRoute({
      tags,
      summary: 'Withdraw a proposal',
      operationId: 'knowledgeWithdrawProposal',
      description: 'For the person it was made for, or the actor that made it.',
      responses: {
        200: dataResponse(KnowledgeProposalSchema, 'The withdrawn proposal.'),
        ...apiErrorResponses,
        404: proposalNotFoundResponse,
        409: apiErrorResponse(
          409,
          'It is no longer pending (`KNOWLEDGE_PROPOSAL_DECIDED`).',
        ),
      },
      ...cliRoute({
        command: 'kb proposal withdraw',
        flags: { proposalId: { name: 'proposal' } },
        confirm: 'Withdraw the proposal?',
      }),
    }),
    apiValidator('param', ProposalParams),
    async (c) =>
      c.json({
        data: await proposals.withdraw(
          viewer(c),
          c.req.valid('param').proposalId,
        ),
      }),
  );
}

const knowledgeWithdrawProposal: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    if (!container.resolve(knowledgeToken).proposals.enabled())
      return new Hono();
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'propose',
    );
    return knowledgeWithdrawProposalRoute(context, authenticate);
  });

export default knowledgeWithdrawProposal;
