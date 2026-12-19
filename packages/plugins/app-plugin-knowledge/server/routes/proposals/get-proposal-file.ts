import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  knowledgeErrorHandler,
  fileContentResponse,
  tags,
  FileQuery,
  ProposalParams,
  serve,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
  knowledgeToken,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeGetProposalFileRoute(
  { knowledge, viewer }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { proposals } = knowledge;
  return routes.get(
    '/knowledge/proposals/:proposalId/file',
    authenticate,
    describeRoute({
      tags,
      summary: 'Download the file of a proposal',
      operationId: 'knowledgeGetProposalFile',
      description:
        '`download=true` serves it as an attachment; `version` is ignored.',
      responses: {
        200: fileContentResponse,
        ...apiErrorResponses,
        404: apiErrorResponse(
          404,
          'The proposal or its file does not exist, or the caller may not read it (`PROPOSAL_NOT_FOUND`, `FILE_NOT_FOUND`).',
        ),
      },
      ...cliRoute({
        command: 'kb proposal download',
        flags: {
          proposalId: { name: 'proposal' },
          version: { hidden: true },
          download: { hidden: true },
        },
      }),
    }),
    apiValidator('param', ProposalParams),
    apiValidator('query', FileQuery),
    async (c) =>
      serve(
        await proposals.file(viewer(c), c.req.valid('param').proposalId),
        c.req.valid('query').download === 'true',
      ),
  );
}

const knowledgeGetProposalFile: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    if (!container.resolve(knowledgeToken).proposals.enabled())
      return new Hono();
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'read',
    );
    return knowledgeGetProposalFileRoute(context, authenticate);
  });

export default knowledgeGetProposalFile;
