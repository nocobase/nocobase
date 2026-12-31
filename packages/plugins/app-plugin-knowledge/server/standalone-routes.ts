import { Hono, type Context } from 'hono';

import type { SpaceRef } from '../shared/knowledge.js';
import type { KnowledgeReader } from './services/access.js';
import type { Knowledge } from './services/knowledge.js';
import {
  knowledgeErrorHandler,
  knowledgeReadSecurity,
  resolveKnowledgeSpace,
} from './route-kit.js';
import { knowledgeRedeemTicketRoute } from './routes/tickets/redeem-ticket.js';
import { knowledgeGetCapabilitiesRoute } from './routes/capabilities/get-capabilities.js';
import { knowledgeListSpacesRoute } from './routes/spaces/list-spaces.js';
import { knowledgeSearchDocsRoute } from './routes/search/search-docs.js';
import { knowledgeGetChunkingRoute } from './routes/chunking/get-chunking.js';
import { knowledgeUpdateChunkingRoute } from './routes/chunking/update-chunking.js';
import { knowledgeListUnindexedDocsRoute } from './routes/indexing/list-unindexed-docs.js';
import { knowledgeListSubjectsRoute } from './routes/subjects/list-subjects.js';
import { knowledgeCreateDocRoute } from './routes/docs/create-doc.js';
import { knowledgeUploadDocRoute } from './routes/docs/upload-doc.js';
import { knowledgeGetDocRoute } from './routes/docs/get-doc.js';
import { knowledgeUpdateDocRoute } from './routes/docs/update-doc.js';
import { knowledgeListDocVersionsRoute } from './routes/docs/list-doc-versions.js';
import { knowledgeGetDocVersionRoute } from './routes/docs/get-doc-version.js';
import { knowledgeMoveDocRoute } from './routes/docs/move-doc.js';
import { knowledgeArchiveDocRoute } from './routes/docs/archive-doc.js';
import { knowledgeRestoreDocRoute } from './routes/docs/restore-doc.js';
import { knowledgeVerifyDocRoute } from './routes/docs/verify-doc.js';
import { knowledgeReplaceDocFileRoute } from './routes/docs/replace-doc-file.js';
import { knowledgeGetDocFileRoute } from './routes/docs/get-doc-file.js';
import { knowledgeReparseDocRoute } from './routes/docs/reparse-doc.js';
import { knowledgeGetDocIndexRoute } from './routes/docs/get-doc-index.js';
import { knowledgeReindexDocRoute } from './routes/docs/reindex-doc.js';
import { knowledgeGetDocPermissionsRoute } from './routes/docs/get-doc-permissions.js';
import { knowledgeReplaceDocPermissionsRoute } from './routes/docs/replace-doc-permissions.js';
import { knowledgeGetDocAccessRoute } from './routes/docs/get-doc-access.js';
import { knowledgeListProposalsRoute } from './routes/proposals/list-proposals.js';
import { knowledgeCreateProposalRoute } from './routes/proposals/create-proposal.js';
import { knowledgeUploadProposalRoute } from './routes/proposals/upload-proposal.js';
import { knowledgeGetProposalRoute } from './routes/proposals/get-proposal.js';
import { knowledgeGetProposalFileRoute } from './routes/proposals/get-proposal-file.js';
import { knowledgeAcceptProposalRoute } from './routes/proposals/accept-proposal.js';
import { knowledgeRejectProposalRoute } from './routes/proposals/reject-proposal.js';
import { knowledgeWithdrawProposalRoute } from './routes/proposals/withdraw-proposal.js';

export interface KnowledgeRouteOptions {
  readonly acceptOnlineAgent?: boolean;
  /** Include the operations that require semantic indexing. Defaults to true. */
  readonly indexing?: boolean;
}

const semanticRoutes = [
  knowledgeGetChunkingRoute,
  knowledgeUpdateChunkingRoute,
  knowledgeListUnindexedDocsRoute,
  knowledgeReindexDocRoute,
] as const;

const proposalRoutes = [
  knowledgeListProposalsRoute,
  knowledgeCreateProposalRoute,
  knowledgeUploadProposalRoute,
  knowledgeGetProposalRoute,
  knowledgeGetProposalFileRoute,
  knowledgeAcceptProposalRoute,
  knowledgeRejectProposalRoute,
  knowledgeWithdrawProposalRoute,
] as const;

const documentRoutes = [
  knowledgeGetCapabilitiesRoute,
  knowledgeListSpacesRoute,
  knowledgeSearchDocsRoute,
  knowledgeGetChunkingRoute,
  knowledgeUpdateChunkingRoute,
  knowledgeListUnindexedDocsRoute,
  knowledgeListSubjectsRoute,
  knowledgeCreateDocRoute,
  knowledgeUploadDocRoute,
  knowledgeGetDocRoute,
  knowledgeUpdateDocRoute,
  knowledgeListDocVersionsRoute,
  knowledgeGetDocVersionRoute,
  knowledgeMoveDocRoute,
  knowledgeArchiveDocRoute,
  knowledgeRestoreDocRoute,
  knowledgeVerifyDocRoute,
  knowledgeReplaceDocFileRoute,
  knowledgeGetDocFileRoute,
  knowledgeReparseDocRoute,
  knowledgeGetDocIndexRoute,
  knowledgeReindexDocRoute,
  knowledgeGetDocPermissionsRoute,
  knowledgeReplaceDocPermissionsRoute,
  knowledgeGetDocAccessRoute,
] as const;

/** Composes the Knowledge API relative to a host's own mount path and access context. */
export function createKnowledgeRoutes(
  knowledge: Knowledge,
  viewer: (context: Context) => KnowledgeReader,
  spaces: (space: SpaceRef) => SpaceRef | null,
  options: KnowledgeRouteOptions = {},
): Hono {
  const router = new Hono().onError(knowledgeErrorHandler);
  const context = {
    knowledge,
    viewer,
    spaceOf: (space: SpaceRef) => resolveKnowledgeSpace(space, spaces),
    readSecurity: knowledgeReadSecurity(options.acceptOnlineAgent === true),
  };
  const routes = [
    ...documentRoutes.filter(
      (route) =>
        options.indexing !== false ||
        !semanticRoutes.some((semanticRoute) => semanticRoute === route),
    ),
    ...(knowledge.proposals.enabled() ? proposalRoutes : []),
  ];
  for (const createRoute of routes)
    mountRelative(router, createRoute(context), '/knowledge');
  return router;
}

/** Composes the ticket endpoint relative to a host's ticket mount path. */
export function createKnowledgeTicketRoutes(knowledge: Knowledge): Hono {
  const router = new Hono().onError(knowledgeErrorHandler);
  if (knowledge.proposals.enabled())
    mountRelative(
      router,
      knowledgeRedeemTicketRoute(knowledge),
      '/knowledge/tickets',
    );
  return router;
}

function mountRelative(router: Hono, endpoint: Hono, prefix: string): void {
  for (const route of endpoint.routes)
    router.on(route.method, route.path.slice(prefix.length), route.handler);
}
