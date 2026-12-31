import {
  apiErrorResponse,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  Knowledge,
  knowledgeErrorHandler,
  docNotFoundResponse,
  fileTooLargeResponse,
  tags,
  KnowledgeProposalSchema,
  TicketParams,
  filenameOf,
  bodyFile,
  knowledgeToken,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this endpoint with the supplied Knowledge access context. */
export function knowledgeRedeemTicketRoute(knowledge: Knowledge): Hono {
  const routes = new Hono().onError(knowledgeErrorHandler);

  return routes.post(
    '/knowledge/tickets/:ticketId/redeem',

    describeRoute({
      tags,
      summary: 'Upload the file of a proposal ticket',
      operationId: 'knowledgeRedeemTicket',
      description:
        "Takes no session or API key: the credential is the ticket's one-time token, as `Authorization: Bearer <token>`, issued with the ticket to a client that sends a file apart from its request (an agent's command). The body is the file's bytes, named by `Content-Disposition` when the ticket names none. The file is proposed as the ticket's request said, on behalf of the person and actor the ticket was issued to; the ticket is spent.",
      security: [],
      requestBody: {
        required: true,
        content: {
          'application/octet-stream': {
            schema: {
              type: 'string',
              format: 'binary',
              description: 'The file, of any type.',
            },
          },
        },
      },
      responses: {
        200: dataResponse(KnowledgeProposalSchema, 'The proposal made.'),
        400: apiErrorResponse(
          400,
          'The application stores no files (`FILES_UNAVAILABLE`), or the proposal the ticket holds is refused (`INVALID_*`).',
        ),
        401: apiErrorResponse(
          401,
          'The ticket is unknown, its token wrong, or it was used or expired (`INVALID_TICKET`).',
        ),
        403: apiErrorResponse(
          403,
          'The person the ticket was issued to may no longer propose there (`FORBIDDEN`).',
        ),
        404: docNotFoundResponse,
        409: apiErrorResponse(
          409,
          'The document is archived (`KNOWLEDGE_ARCHIVED`), or a pending proposal or the run limit stands in the way (`KNOWLEDGE_PROPOSAL_PENDING`, `KNOWLEDGE_PROPOSAL_LIMIT`).',
        ),
        413: fileTooLargeResponse,
        500: apiErrorResponse(500),
      },
      // Plumbing: the CLI streams `kb upload`'s file here with the ticket's credential.
      ...cliRoute(false),
    }),
    apiValidator('param', TicketParams),
    async (c) => {
      const { ticketId } = c.req.valid('param');
      const header = c.req.header('authorization') ?? '';
      const token = header.startsWith('Bearer ') ? header.slice(7) : null;
      // The route is public: nothing of the body is read for a request without a ticket to redeem.
      await knowledge.proposals.checkTicket(ticketId, token);
      const file = await bodyFile(
        c,
        knowledge.files.maxBytes,
        filenameOf(c.req.header('content-disposition')) ?? 'file',
      );
      return c.json({
        data: await knowledge.proposals.redeem(ticketId, token, file),
      });
    },
  );
}

const knowledgeRedeemTicket: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    if (!container.resolve(knowledgeToken).proposals.enabled())
      return new Hono();
    return knowledgeRedeemTicketRoute(container.resolve(knowledgeToken));
  });

export default knowledgeRedeemTicket;
