import {
  apiErrorResponse,
  apiErrorResponses,
  cliRoute,
  dataResponse,
  describeRoute,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  knowledgeErrorHandler,
  fileTooLargeResponse,
  multipartBody,
  notMultipartResponse,
  tags,
  KnowledgeProposalSchema,
  ProposeFileFields,
  ProposeFileForm,
  sizeLimit,
  formOf,
  proposalOfForm,
  knowledgeRouteContext,
  type KnowledgeRouteContext,
  knowledgeToken,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeUploadProposalRoute(
  { knowledge, viewer }: KnowledgeRouteContext,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);
  const { proposals } = knowledge;
  return routes.post(
    '/knowledge/proposals/upload',
    authenticate,
    describeRoute({
      tags,
      summary: 'Propose a new file, or a replacement',
      operationId: 'knowledgeUploadProposal',
      description:
        "Requires `propose`. A multipart body of one `file` and the proposal's fields: `create` a new file entry, or `update` the file entry `docId`. The file waits unparsed until the proposal is accepted.",
      requestBody: multipartBody(ProposeFileForm),
      responses: {
        200: dataResponse(KnowledgeProposalSchema, 'The proposal.'),
        ...apiErrorResponses,
        400: apiErrorResponse(
          400,
          'No `file` or invalid fields (`INVALID_FILE`, `INVALID_ARGUMENT`), the document is missing or not a file (`DOC_NOT_FOUND`, `INVALID_KIND`), or the application stores no files (`FILES_UNAVAILABLE`).',
        ),
        409: apiErrorResponse(
          409,
          'A proposal from the same source is pending (`KNOWLEDGE_PROPOSAL_PENDING`), the run has proposed its limit (`KNOWLEDGE_PROPOSAL_LIMIT`), or the document is archived (`KNOWLEDGE_ARCHIVED`).',
        ),
        413: fileTooLargeResponse,
        415: notMultipartResponse,
      },
      // `kb upload` proposes a file by slug in the caller's spaces.
      ...cliRoute(false),
    }),
    sizeLimit(knowledge.files.maxBytes),
    async (c) => {
      const { fields, file } = await formOf(c, ProposeFileFields);
      return c.json({
        data: await proposals.proposeFile(
          viewer(c),
          proposalOfForm(fields),
          file,
        ),
      });
    },
  );
}

const knowledgeUploadProposal: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    if (!container.resolve(knowledgeToken).proposals.enabled())
      return new Hono();
    const { context, authenticate } = await knowledgeRouteContext(
      container,
      'propose',
    );
    return knowledgeUploadProposalRoute(context, authenticate);
  });

export default knowledgeUploadProposal;
