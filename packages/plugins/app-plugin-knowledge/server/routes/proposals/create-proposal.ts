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
  KnowledgeProposalSchema,
  ProposeBody,
  proposalOfBody,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
  knowledgeToken,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeCreateProposalRoute(
  { knowledge, viewer }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { proposals } = knowledge;
  return routes.post(
    '/knowledge/proposals',
    authenticate,
    describeRoute({
      tags,
      summary: 'Propose a knowledge change',
      operationId: 'knowledgeCreateProposal',
      description:
        'Requires `propose`. `update` and `verify` name the document (`update` against `baseVersion`, the current version when absent); `create` names its space or its parent. Someone who may edit decides. Files are proposed with `knowledgeUploadProposal`.',
      responses: {
        201: dataResponse(KnowledgeProposalSchema, 'The proposal.'),
        ...apiErrorResponses,
        400: apiErrorResponse(
          400,
          'The document or the parent is missing or hidden (`DOC_NOT_FOUND`, `INVALID_PARENT`), no such space (`INVALID_SCOPE`), or a field breaks its rules.',
        ),
        409: apiErrorResponse(
          409,
          'A proposal from the same source is pending for the document (`KNOWLEDGE_PROPOSAL_PENDING`), the run has proposed its limit (`KNOWLEDGE_PROPOSAL_LIMIT`), the same content was rejected before (`KNOWLEDGE_PROPOSAL_REJECTED`), or the document is archived (`KNOWLEDGE_ARCHIVED`).',
        ),
      },
      // `kb propose` proposes by slug in the caller's spaces, from a run's mount too.
      ...cliRoute(false),
    }),
    apiValidator('json', ProposeBody),
    async (c) =>
      c.json(
        {
          data: await proposals.propose(
            viewer(c),
            proposalOfBody(c.req.valid('json')),
          ),
        },
        201,
      ),
  );
}

const knowledgeCreateProposal: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    if (!container.resolve(knowledgeToken).proposals.enabled())
      return new Hono();
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'propose',
    );
    return knowledgeCreateProposalRoute(context, authenticate);
  });

export default knowledgeCreateProposal;
