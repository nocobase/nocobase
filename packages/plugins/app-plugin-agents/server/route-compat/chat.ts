/** Compatibility router used by the plugin's standalone test harnesses. */
import { mountEndpoint } from '../route-support/mount-endpoint.js';
import { domainRouter } from '../kernel/http.js';
import type { Hono } from 'hono';
import { type MiddlewareHandler } from 'hono';
import { type Agents } from '../composition.js';
import { type AdminEnv } from '../route-support/admin.js';

import { createRoute as agentsListConversations } from '../routes/conversations/get.js';
import { createRoute as agentsCreateConversation } from '../routes/conversations/post.js';
import { createRoute as agentsGetConversation } from '../routes/conversations/get-by-id.js';
import { createRoute as agentsConversationShareCandidates } from '../routes/conversations/get-share-candidates.js';
import { createRoute as agentsListConversationShares } from '../routes/conversations/get-shares.js';
import { createRoute as agentsGrantConversationShare } from '../routes/conversations/put-shares-by-id.js';
import { createRoute as agentsRevokeConversationShare } from '../routes/conversations/delete-shares-by-id.js';
import { createRoute as agentsUpdateConversation } from '../routes/conversations/patch-by-id.js';
import { createRoute as agentsDeleteConversation } from '../routes/conversations/delete-by-id.js';
import { createRoute as agentsListConversationMessages } from '../routes/conversations/get-messages.js';
import { createRoute as agentsGetConversationModelFailure } from '../routes/conversations/get-messages-model-failure.js';
import { createRoute as agentsSendConversationMessage } from '../routes/conversations/post-messages.js';
import { createRoute as agentsQueueConversationMessage } from '../routes/conversations/post-queue.js';
import { createRoute as agentsWithdrawConversationMessage } from '../routes/conversations/post-messages-withdraw.js';
import { createRoute as agentsResendConversationMessage } from '../routes/conversations/post-resend.js';
import { createRoute as agentsRespondConversationApproval } from '../routes/conversations/post-approval.js';
import { createRoute as agentsFinalizeConversation } from '../routes/conversations/post-finalize.js';
import { createRoute as agentsSwitchConversationAgent } from '../routes/conversations/post-switch-agent.js';
import { createRoute as agentsConversationRunners } from '../routes/conversations/get-runners.js';
import { createRoute as agentsSwitchConversationRunner } from '../routes/conversations/post-switch-runner.js';
import { createRoute as agentsMarkConversationRead } from '../routes/conversations/post-mark-read.js';
import { createRoute as agentsStopConversation } from '../routes/conversations/post-stop.js';
import { createRoute as agentsMarkConversationSeen } from '../routes/conversations/post-mark-seen.js';
import { createRoute as agentsListConversationLinks } from '../routes/conversations/get-links.js';
import { createRoute as agentsCreateConversationLink } from '../routes/conversations/post-links.js';
import { createRoute as agentsDeleteConversationLink } from '../routes/conversations/delete-links-by-id.js';
import { createRoute as agentsGetConversationUsage } from '../routes/conversations/get-usage.js';
import { createRoute as agentsGetConversationAttention } from '../routes/conversationAttention/get.js';
import { createRoute as agentsConversationEvents } from '../routes/conversations/get-events.js';
import { createRoute as agentsGetConversationConfig } from '../routes/conversations/get-config.js';
import { createRoute as agentsUpdateConversationConfig } from '../routes/conversations/patch-config.js';
import { createRoute as agentsListChatAgents } from '../routes/chatAgents/get.js';
import { createRoute as agentsGetChatPreferences } from '../routes/chatPreferences/get.js';
import { createRoute as agentsUpdateChatPreferences } from '../routes/chatPreferences/patch.js';
import { createRoute as agentsGetChatSettings } from '../routes/chatSettings/get.js';
import { createRoute as agentsUpdateChatSettings } from '../routes/chatSettings/patch.js';
import { createRoute as agentsUploadChatAttachment } from '../routes/chatAttachments/post.js';
import { createRoute as agentsDeleteChatAttachment } from '../routes/chatAttachments/delete-by-id.js';
import { createRoute as agentsDownloadChatAttachment } from '../routes/chatAttachments/get-content.js';
export function createChatRoutes(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  personOrRun: MiddlewareHandler<AdminEnv> = guard,
  personOrOnlineAgent: MiddlewareHandler<AdminEnv> = guard,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();
  mountEndpoint(
    router,
    agentsListConversations(services, personOrOnlineAgent),
    '/agents',
  );
  mountEndpoint(router, agentsCreateConversation(services, guard), '/agents');
  mountEndpoint(
    router,
    agentsGetConversation(services, personOrOnlineAgent),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsConversationShareCandidates(services, guard),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsListConversationShares(services, guard),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsGrantConversationShare(services, guard),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsRevokeConversationShare(services, guard),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsUpdateConversation(services, personOrOnlineAgent),
    '/agents',
  );
  mountEndpoint(router, agentsDeleteConversation(services, guard), '/agents');
  mountEndpoint(
    router,
    agentsListConversationMessages(services, guard),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsGetConversationModelFailure(services, guard),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsSendConversationMessage(services, guard),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsQueueConversationMessage(services, guard),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsWithdrawConversationMessage(services, guard),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsResendConversationMessage(services, guard),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsRespondConversationApproval(services, guard),
    '/agents',
  );
  mountEndpoint(router, agentsFinalizeConversation(services, guard), '/agents');
  mountEndpoint(
    router,
    agentsSwitchConversationAgent(services, guard),
    '/agents',
  );
  mountEndpoint(router, agentsConversationRunners(services, guard), '/agents');
  mountEndpoint(
    router,
    agentsSwitchConversationRunner(services, guard),
    '/agents',
  );
  mountEndpoint(router, agentsMarkConversationRead(services, guard), '/agents');
  mountEndpoint(router, agentsStopConversation(services, guard), '/agents');
  mountEndpoint(router, agentsMarkConversationSeen(services, guard), '/agents');
  mountEndpoint(
    router,
    agentsListConversationLinks(services, guard),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsCreateConversationLink(services, guard),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsDeleteConversationLink(services, guard),
    '/agents',
  );
  mountEndpoint(router, agentsGetConversationUsage(services, guard), '/agents');
  mountEndpoint(
    router,
    agentsGetConversationAttention(services, guard),
    '/agents',
  );
  mountEndpoint(router, agentsConversationEvents(services, guard), '/agents');
  mountEndpoint(
    router,
    agentsGetConversationConfig(services, guard),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsUpdateConversationConfig(services, guard),
    '/agents',
  );
  mountEndpoint(router, agentsListChatAgents(services, guard), '/agents');
  mountEndpoint(router, agentsGetChatPreferences(services, guard), '/agents');
  mountEndpoint(
    router,
    agentsUpdateChatPreferences(services, guard),
    '/agents',
  );
  mountEndpoint(router, agentsGetChatSettings(services, guard), '/agents');
  mountEndpoint(router, agentsUpdateChatSettings(services, guard), '/agents');
  mountEndpoint(
    router,
    agentsUploadChatAttachment(services, personOrRun),
    '/agents',
  );
  mountEndpoint(router, agentsDeleteChatAttachment(services, guard), '/agents');
  mountEndpoint(
    router,
    agentsDownloadChatAttachment(services, personOrRun),
    '/agents',
  );
  return router;
}
