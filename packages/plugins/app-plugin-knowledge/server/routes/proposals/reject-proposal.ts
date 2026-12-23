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
  RejectBody,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
  knowledgeToken,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeRejectProposalRoute(
  { knowledge, viewer, readSecurity }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { proposals } = knowledge;
  return routes.post(
    '/knowledge/proposals/:proposalId/reject',
    authenticate,
    describeRoute({
      tags,
      summary: 'Reject a proposal',
      operationId: 'knowledgeRejectProposal',
      ...readSecurity,
      description:
        'Requires `edit` where the proposal applies. The same content from the same source is refused from then on.',
      responses: {
        200: dataResponse(KnowledgeProposalSchema, 'The rejected proposal.'),
        ...apiErrorResponses,
        404: proposalNotFoundResponse,
        409: apiErrorResponse(
          409,
          'It is no longer pending (`KNOWLEDGE_PROPOSAL_DECIDED`).',
        ),
      },
      ...cliRoute({
        identities: ['person'],
        command: 'kb proposal reject',
        flags: { proposalId: { name: 'proposal' } },
        confirm:
          'Reject the proposal? The same content is refused from then on.',
      }),
    }),
    apiValidator('param', ProposalParams),
    apiValidator('json', RejectBody),
    async (c) =>
      c.json({
        data: await proposals.reject(
          viewer(c),
          c.req.valid('param').proposalId,
          c.req.valid('json'),
        ),
      }),
  );
}

const knowledgeRejectProposal: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    if (!container.resolve(knowledgeToken).proposals.enabled())
      return new Hono();
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'edit',
    );
    return knowledgeRejectProposalRoute(context, authenticate);
  });

export default knowledgeRejectProposal;
