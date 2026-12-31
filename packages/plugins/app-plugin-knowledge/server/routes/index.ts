import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type {
  AppApiRouteContribution,
  AppRouteContribution,
} from '@nocobase/app-server/router';

import knowledgeRedeemTicket from './tickets/redeem-ticket.js';
import knowledgeGetIndexingSettings from './indexing-settings/get-indexing-settings.js';
import knowledgeReplaceIndexingSettings from './indexing-settings/replace-indexing-settings.js';
import knowledgeGetIndexingStatus from './indexing-settings/get-indexing-status.js';
import knowledgeRebuildIndexing from './indexing-settings/rebuild-indexing.js';
import knowledgeRetryIndexing from './indexing-settings/retry-indexing.js';
import knowledgeListIndexingInstances from './indexing-instances/list-indexing-instances.js';
import knowledgeListEmbeddingModels from './embedding-models/list-embedding-models.js';
import knowledgeGetCapabilities from './capabilities/get-capabilities.js';
import knowledgeListSpaces from './spaces/list-spaces.js';
import knowledgeSearchDocs from './search/search-docs.js';
import knowledgeGetChunking from './chunking/get-chunking.js';
import knowledgeUpdateChunking from './chunking/update-chunking.js';
import knowledgeListUnindexedDocs from './indexing/list-unindexed-docs.js';
import knowledgeListSubjects from './subjects/list-subjects.js';
import knowledgeCreateDoc from './docs/create-doc.js';
import knowledgeUploadDoc from './docs/upload-doc.js';
import knowledgeGetDoc from './docs/get-doc.js';
import knowledgeUpdateDoc from './docs/update-doc.js';
import knowledgeListDocVersions from './docs/list-doc-versions.js';
import knowledgeGetDocVersion from './docs/get-doc-version.js';
import knowledgeMoveDoc from './docs/move-doc.js';
import knowledgeArchiveDoc from './docs/archive-doc.js';
import knowledgeRestoreDoc from './docs/restore-doc.js';
import knowledgeVerifyDoc from './docs/verify-doc.js';
import knowledgeReplaceDocFile from './docs/replace-doc-file.js';
import knowledgeGetDocFile from './docs/get-doc-file.js';
import knowledgeReparseDoc from './docs/reparse-doc.js';
import knowledgeGetDocIndex from './docs/get-doc-index.js';
import knowledgeReindexDoc from './docs/reindex-doc.js';
import knowledgeGetDocPermissions from './docs/get-doc-permissions.js';
import knowledgeReplaceDocPermissions from './docs/replace-doc-permissions.js';
import knowledgeGetDocAccess from './docs/get-doc-access.js';
import knowledgeListProposals from './proposals/list-proposals.js';
import knowledgeCreateProposal from './proposals/create-proposal.js';
import knowledgeUploadProposal from './proposals/upload-proposal.js';
import knowledgeGetProposal from './proposals/get-proposal.js';
import knowledgeGetProposalFile from './proposals/get-proposal-file.js';
import knowledgeAcceptProposal from './proposals/accept-proposal.js';
import knowledgeRejectProposal from './proposals/reject-proposal.js';
import knowledgeWithdrawProposal from './proposals/withdraw-proposal.js';

export const semanticIndexRoutes: readonly AppApiRouteContribution<AppPluginApplication>[] =
  [
    knowledgeGetChunking,
    knowledgeUpdateChunking,
    knowledgeListUnindexedDocs,
    knowledgeReindexDoc,
  ];

const routes: readonly AppRouteContribution<AppPluginApplication>[] = [
  knowledgeRedeemTicket,
  knowledgeGetIndexingSettings,
  knowledgeReplaceIndexingSettings,
  knowledgeGetIndexingStatus,
  knowledgeRebuildIndexing,
  knowledgeRetryIndexing,
  knowledgeListIndexingInstances,
  knowledgeListEmbeddingModels,
  knowledgeGetCapabilities,
  knowledgeListSpaces,
  knowledgeSearchDocs,
  knowledgeGetChunking,
  knowledgeUpdateChunking,
  knowledgeListUnindexedDocs,
  knowledgeListSubjects,
  knowledgeCreateDoc,
  knowledgeUploadDoc,
  knowledgeGetDoc,
  knowledgeUpdateDoc,
  knowledgeListDocVersions,
  knowledgeGetDocVersion,
  knowledgeMoveDoc,
  knowledgeArchiveDoc,
  knowledgeRestoreDoc,
  knowledgeVerifyDoc,
  knowledgeReplaceDocFile,
  knowledgeGetDocFile,
  knowledgeReparseDoc,
  knowledgeGetDocIndex,
  knowledgeReindexDoc,
  knowledgeGetDocPermissions,
  knowledgeReplaceDocPermissions,
  knowledgeGetDocAccess,
  knowledgeListProposals,
  knowledgeCreateProposal,
  knowledgeUploadProposal,
  knowledgeGetProposal,
  knowledgeGetProposalFile,
  knowledgeAcceptProposal,
  knowledgeRejectProposal,
  knowledgeWithdrawProposal,
];

export default routes;
