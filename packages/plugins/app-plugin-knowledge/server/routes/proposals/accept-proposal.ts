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
  AcceptBody,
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
export function knowledgeAcceptProposalRoute(
  { knowledge, viewer, readSecurity }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { proposals } = knowledge;
  return routes.post(
    '/knowledge/proposals/:proposalId/accept',
    authenticate,
    describeRoute({
      tags,
      summary: 'Accept a proposal',
      operationId: 'knowledgeAcceptProposal',
      ...readSecurity,
      description:
        "Requires `edit` where the proposal applies. Applies it as the document's next version (or a new document), authored by its proposer. A stale `update` is refused unless `confirmStale` is true, which makes its content the next version whole.",
      responses: {
        200: dataResponse(KnowledgeProposalSchema, 'The accepted proposal.'),
        ...apiErrorResponses,
        404: proposalNotFoundResponse,
        409: apiErrorResponse(
          409,
          'It is no longer pending (`KNOWLEDGE_PROPOSAL_DECIDED`), it is stale or its document or file is gone (`KNOWLEDGE_PROPOSAL_STALE`), the document is archived (`KNOWLEDGE_ARCHIVED`), or the slug is taken (`KNOWLEDGE_SLUG_TAKEN`).',
        ),
      },
      ...cliRoute({
        identities: ['person'],
        command: 'kb proposal accept',
        flags: { proposalId: { name: 'proposal' } },
        examples: ['kb proposal accept <proposal> --comment "Thanks"'],
      }),
    }),
    apiValidator('param', ProposalParams),
    apiValidator('json', AcceptBody),
    async (c) =>
      c.json({
        data: await proposals.accept(
          viewer(c),
          c.req.valid('param').proposalId,
          c.req.valid('json'),
        ),
      }),
  );
}

const knowledgeAcceptProposal: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    if (!container.resolve(knowledgeToken).proposals.enabled())
      return new Hono();
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'edit',
    );
    return knowledgeAcceptProposalRoute(context, authenticate);
  });

export default knowledgeAcceptProposal;
