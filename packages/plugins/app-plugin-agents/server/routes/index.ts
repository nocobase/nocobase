import agentsPersonalResetWorkspace from './me/workspaces-post-reset.js';
import agentsPersonalSetVariable from './me/variables-put-by-id.js';
import agentsPersonalRevealVariables from './me/variables-post-reveal.js';
import agentsPersonalListVariables from './me/variables-get-by-id.js';
import agentsPersonalListVariableAudits from './me/variables-get-audits.js';
import agentsPersonalDeleteVariable from './me/variables-delete-by-id.js';
import agentsPersonalGetUsage from './me/usage-get.js';
import agentsPersonalGetModelUsage from './me/usage-get-models.js';
import agentsPersonalListUsageGroups from './me/usage-get-groups.js';
import agentsPersonalReplaceSkillAttachments from './me/skillAttachments-put-by-id.js';
import agentsPersonalGetSkillAttachments from './me/skillAttachments-get-by-id.js';
import agentsPersonalRetryRun from './me/runs-post-retry.js';
import agentsPersonalCancelRun from './me/runs-post-cancel.js';
import agentsPersonalListRuns from './me/runs-get.js';
import agentsPersonalListRunEvents from './me/runs-get-events.js';
import agentsPersonalGetRun from './me/runs-get-by-id.js';
import agentsPersonalGetRunBrief from './me/runs-get-brief.js';
import agentsPersonalRevokeRunner from './me/runners-post-revoke.js';
import agentsPersonalCreateRunnerRegistrationToken from './me/runners-post-registration-tokens.js';
import agentsPersonalClearRunnerQuota from './me/runners-post-quota-clear.js';
import agentsPersonalUpdateRunner from './me/runners-patch-by-id.js';
import agentsPersonalListRunners from './me/runners-get.js';
import agentsPersonalRunnerWorkspaces from './me/runners-get-workspaces.js';
import agentsPersonalListRunnerWork from './me/runners-get-work.js';
import agentsPersonalListRunnerRuns from './me/runners-get-runs.js';
import agentsPersonalListRunnerRegistrationTokens from './me/runners-get-registration-tokens.js';
import agentsPersonalGetRunner from './me/runners-get-by-id.js';
import agentsPersonalDeleteRunner from './me/runners-delete-by-id.js';
import agentsPersonalListRunAgents from './me/runAgents-get.js';
import agentsPersonalListAgentNames from './me/agentNames-get.js';
import agentsChatGetChatSettings from './chat/chatSettings-get.js';
import agentsChatListModels from './chat/models-get.js';
import agentsChatGetAgent from './chat/agents-get-by-id.js';
import agentsChatListAgents from './chat/agents-get.js';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';

import agentsGetCliInfo from './distribution/cli-info.js';
import agentsGetCliSettings from './cli/settings-get.js';
import agentsUpdateCliSettings from './cli/settings-patch.js';
import agentsGetMcpSettings from './mcp/settings-get.js';
import agentsUpdateMcpSettings from './mcp/settings-patch.js';
import agentsGetMcpInfo from './mcp/info-get.js';
import agentsGetRunnerInstallScript from './distribution/install-script.js';
import agentsCreateDistDownloadToken from './distribution/create-download-token.js';
import agentsGetDistManifest from './distribution/manifest.js';
import agentsResolveDistArtifact from './distribution/resolve-artifact.js';
import agentsDownloadDistFile from './distribution/download-file.js';
import agentsRunnerRegister from './runners/post-register.js';
import agentsRunnerHeartbeat from './runners/post-heartbeat.js';
import agentsRunnerDiagnostics from './runners/post-diagnostics-by-id.js';
import agentsRunnerReportWorkspaces from './runners/post-workspaces.js';
import agentsRunnerClaimWork from './runners/post-claim.js';
import agentsRunnerRenewRunLease from './runners/post-runs-lease.js';
import agentsRunnerStartRun from './runners/post-runs-start.js';
import agentsRunnerReportRunEvents from './runners/post-runs-events.js';
import agentsRunnerGetRunStatus from './runners/get-runs-status.js';
import agentsRunnerCompleteRun from './runners/post-runs-complete.js';
import agentsRunnerFailRun from './runners/post-runs-fail.js';
import agentsRunnerGetRunSkill from './runners/get-runs-skills-by-id.js';
import agentsRunnerGetRunMount from './runners/get-runs-mounts-by-id.js';
import agentsRunnerGetRunGitCredential from './runners/post-runs-git-credentials.js';
import agentsRunnerGetRunNpmCredential from './runners/post-runs-npm-credentials.js';
import agentsRunnerAcknowledgeRunCancel from './runners/post-runs-cancel-ack.js';
import agentsRunnerRenewJobLease from './runners/post-jobs-lease.js';
import agentsRunnerStartJob from './runners/post-jobs-start.js';
import agentsRunnerReportJobEvents from './runners/post-jobs-events.js';
import agentsRunnerGetJobStatus from './runners/get-jobs-status.js';
import agentsRunnerCompleteJob from './runners/post-jobs-complete.js';
import agentsRunnerFailJob from './runners/post-jobs-fail.js';
import agentsRunnerAcknowledgeJobCancel from './runners/post-jobs-cancel-ack.js';
import agentsListRunners from './runners/get.js';
import agentsListRunnerRegistrationTokens from './runners/get-registration-tokens.js';
import agentsCreateRunnerRegistrationToken from './runners/post-registration-tokens.js';
import agentsGetRunner from './runners/get-by-id.js';
import agentsListRunnerWork from './runners/get-work.js';
import agentsListRunnerRuns from './runners/get-runs.js';
import agentsUpdateRunner from './runners/patch-by-id.js';
import agentsRevokeRunner from './runners/post-revoke.js';
import agentsDeleteRunner from './runners/delete-by-id.js';
import agentsClearRunnerQuota from './runners/post-quota-clear.js';
import agentsRunnerWorkspaces from './runners/get-workspaces.js';
import agentsGetCurrentRun from './runs/get-current.js';
import agentsGetCurrentRunContext from './runs/get-current-context.js';
import agentsSetCurrentRunConversationTitle from './runs/patch-current-conversation.js';
import agentsAskCurrentRunConversationOwner from './runs/post-current-conversation-ask-owner.js';
import agentsListRunRequests from './runRequests/get.js';
import agentsGetRunRequest from './runRequests/get-by-id.js';
import agentsConfirmRunRequest from './runRequests/post-confirm.js';
import agentsRejectRunRequest from './runRequests/post-reject.js';
import agentsWithdrawRunRequest from './runRequests/post-withdraw.js';
import agentsRunRunRequestAsMe from './runRequests/post-run-as-me.js';
import agentsListAvailableAgents from './available/get.js';
import agentsListConversations from './conversations/get.js';
import agentsCreateConversation from './conversations/post.js';
import agentsGetConversation from './conversations/get-by-id.js';
import agentsConversationShareCandidates from './conversations/get-share-candidates.js';
import agentsListConversationShares from './conversations/get-shares.js';
import agentsGrantConversationShare from './conversations/put-shares-by-id.js';
import agentsRevokeConversationShare from './conversations/delete-shares-by-id.js';
import agentsUpdateConversation from './conversations/patch-by-id.js';
import agentsDeleteConversation from './conversations/delete-by-id.js';
import agentsListConversationMessages from './conversations/get-messages.js';
import agentsGetConversationModelFailure from './conversations/get-messages-model-failure.js';
import agentsSendConversationMessage from './conversations/post-messages.js';
import agentsQueueConversationMessage from './conversations/post-queue.js';
import agentsWithdrawConversationMessage from './conversations/post-messages-withdraw.js';
import agentsResendConversationMessage from './conversations/post-resend.js';
import agentsRespondConversationApproval from './conversations/post-approval.js';
import agentsFinalizeConversation from './conversations/post-finalize.js';
import agentsSwitchConversationAgent from './conversations/post-switch-agent.js';
import agentsConversationRunners from './conversations/get-runners.js';
import agentsSwitchConversationRunner from './conversations/post-switch-runner.js';
import agentsMarkConversationRead from './conversations/post-mark-read.js';
import agentsStopConversation from './conversations/post-stop.js';
import agentsMarkConversationSeen from './conversations/post-mark-seen.js';
import agentsListConversationLinks from './conversations/get-links.js';
import agentsCreateConversationLink from './conversations/post-links.js';
import agentsDeleteConversationLink from './conversations/delete-links-by-id.js';
import agentsGetConversationUsage from './conversations/get-usage.js';
import agentsGetConversationAttention from './conversationAttention/get.js';
import agentsConversationEvents from './conversations/get-events.js';
import agentsGetConversationConfig from './conversations/get-config.js';
import agentsUpdateConversationConfig from './conversations/patch-config.js';
import agentsListChatAgents from './chatAgents/get.js';
import agentsGetChatPreferences from './chatPreferences/get.js';
import agentsUpdateChatPreferences from './chatPreferences/patch.js';
import agentsGetChatSettings from './chatSettings/get.js';
import agentsUpdateChatSettings from './chatSettings/patch.js';
import agentsUploadChatAttachment from './chatAttachments/post.js';
import agentsDeleteChatAttachment from './chatAttachments/delete-by-id.js';
import agentsDownloadChatAttachment from './chatAttachments/get-content.js';
import agentsListModels from './models/get.js';
import agentsCheckModel from './checkModel/post.js';
import agentsListModelProviders from './modelProviders/get.js';
import agentsListModelServices from './services/get.js';
import agentsCreateModelService from './services/post.js';
import agentsDiscoverModels from './discoverModels/post.js';
import agentsCheckConnection from './checkConnection/post.js';
import agentsUpdateModelService from './services/patch-by-id.js';
import agentsDeleteModelService from './services/delete-by-id.js';
import agentsListChatRoles from './chatRoles/get.js';
import agentsListActions from './actions/get.js';
import agentsGetVocabulary from './vocabulary/get.js';
import agentsListUsers from './users/get.js';
import agentsListAvailableModels from './availableModels/get.js';
import agentsCreateRunnerAgent from './runnerAgents/post.js';
import agentsCreateChatAgents from './chatAgents/post.js';
import agentsListAgentNames from './agentNames/get.js';
import agentsListVariables from './variables/get-by-id.js';
import agentsListVariableAudits from './variables/get-audits.js';
import agentsRevealVariables from './variables/post-reveal.js';
import agentsSetVariable from './variables/put-by-id.js';
import agentsDeleteVariable from './variables/delete-by-id.js';
import agentsListSkills from './skills/get.js';
import agentsCreateSkill from './skills/post.js';
import agentsGetSkill from './skills/get-by-id.js';
import agentsSaveSkill from './skills/patch-by-id.js';
import agentsDeleteSkill from './skills/delete-by-id.js';
import agentsListSkillVersions from './skills/get-versions.js';
import agentsGetSkillVersion from './skills/get-versions-by-id.js';
import agentsRestoreSkillVersion from './skills/post-versions-restore.js';
import agentsGetSkillShippedUpdate from './skills/get-shipped-update.js';
import agentsApplySkillShippedUpdate from './skills/post-apply-shipped-update.js';
import agentsDismissSkillShippedUpdate from './skills/post-dismiss-shipped-update.js';
import agentsUploadSkillFile from './skills/post-uploads.js';
import agentsImportSkill from './skills/post-import.js';
import agentsExportSkill from './skills/get-archive.js';
import agentsGetSkillFile from './skills/get-versions-file.js';
import agentsGetSkillAttachments from './skillAttachments/get-by-id.js';
import agentsReplaceSkillAttachments from './skillAttachments/put-by-id.js';
import agentsListRuns from './runs/get.js';
import agentsListRunAgents from './runAgents/get.js';
import agentsGetRun from './runs/get-by-id.js';
import agentsGetRunBrief from './runs/get-brief.js';
import agentsListRunEvents from './runs/get-events.js';
import agentsCancelRun from './runs/post-cancel.js';
import agentsRetryRun from './runs/post-retry.js';
import agentsGetUsage from './usage/get.js';
import agentsListUsageGroups from './usage/get-groups.js';
import agentsGetModelUsage from './usage/get-models.js';
import agentsGetPrices from './prices/get.js';
import agentsReplacePrices from './prices/put.js';
import agentsResetWorkspace from './workspaces/post-reset.js';
import agentsListAgents from './agents/get.js';
import agentsGetAgent from './agents/get-by-id.js';
import agentsListAgentHistory from './history/get.js';
import agentsGetAgentReach from './reach/get.js';
import agentsUpdateAgent from './agents/patch-by-id.js';
import agentsDeleteAgent from './agents/delete-by-id.js';
import agentsPreviewAgentBrief from './previewBrief/get.js';

/** Endpoints in mounting order, with fixed segments before parameter siblings. */
const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  agentsGetCliInfo,
  agentsGetRunnerInstallScript,
  agentsCreateDistDownloadToken,
  agentsGetDistManifest,
  agentsResolveDistArtifact,
  agentsDownloadDistFile,
  agentsRunnerRegister,
  agentsRunnerHeartbeat,
  agentsRunnerDiagnostics,
  agentsRunnerReportWorkspaces,
  agentsRunnerClaimWork,
  agentsRunnerRenewRunLease,
  agentsRunnerStartRun,
  agentsRunnerReportRunEvents,
  agentsRunnerGetRunStatus,
  agentsRunnerCompleteRun,
  agentsRunnerFailRun,
  agentsRunnerGetRunSkill,
  agentsRunnerGetRunMount,
  agentsRunnerGetRunGitCredential,
  agentsRunnerGetRunNpmCredential,
  agentsRunnerAcknowledgeRunCancel,
  agentsRunnerRenewJobLease,
  agentsRunnerStartJob,
  agentsRunnerReportJobEvents,
  agentsRunnerGetJobStatus,
  agentsRunnerCompleteJob,
  agentsRunnerFailJob,
  agentsRunnerAcknowledgeJobCancel,
  agentsPersonalListRunners,
  agentsListRunners,
  agentsPersonalListRunnerRegistrationTokens,
  agentsListRunnerRegistrationTokens,
  agentsPersonalCreateRunnerRegistrationToken,
  agentsCreateRunnerRegistrationToken,
  agentsPersonalGetRunner,
  agentsGetRunner,
  agentsPersonalListRunnerWork,
  agentsListRunnerWork,
  agentsPersonalListRunnerRuns,
  agentsListRunnerRuns,
  agentsPersonalUpdateRunner,
  agentsUpdateRunner,
  agentsPersonalRevokeRunner,
  agentsRevokeRunner,
  agentsPersonalDeleteRunner,
  agentsDeleteRunner,
  agentsPersonalClearRunnerQuota,
  agentsClearRunnerQuota,
  agentsPersonalRunnerWorkspaces,
  agentsRunnerWorkspaces,
  agentsGetCurrentRun,
  agentsGetCurrentRunContext,
  agentsSetCurrentRunConversationTitle,
  agentsAskCurrentRunConversationOwner,
  agentsListRunRequests,
  agentsGetRunRequest,
  agentsConfirmRunRequest,
  agentsRejectRunRequest,
  agentsWithdrawRunRequest,
  agentsRunRunRequestAsMe,
  agentsListAvailableAgents,
  agentsListConversations,
  agentsCreateConversation,
  agentsGetConversation,
  agentsConversationShareCandidates,
  agentsListConversationShares,
  agentsGrantConversationShare,
  agentsRevokeConversationShare,
  agentsUpdateConversation,
  agentsDeleteConversation,
  agentsListConversationMessages,
  agentsGetConversationModelFailure,
  agentsSendConversationMessage,
  agentsQueueConversationMessage,
  agentsWithdrawConversationMessage,
  agentsResendConversationMessage,
  agentsRespondConversationApproval,
  agentsFinalizeConversation,
  agentsSwitchConversationAgent,
  agentsConversationRunners,
  agentsSwitchConversationRunner,
  agentsMarkConversationRead,
  agentsStopConversation,
  agentsMarkConversationSeen,
  agentsListConversationLinks,
  agentsCreateConversationLink,
  agentsDeleteConversationLink,
  agentsGetConversationUsage,
  agentsGetConversationAttention,
  agentsConversationEvents,
  agentsGetConversationConfig,
  agentsUpdateConversationConfig,
  agentsListChatAgents,
  agentsGetChatPreferences,
  agentsUpdateChatPreferences,
  agentsChatGetChatSettings,
  agentsGetChatSettings,
  agentsUpdateChatSettings,
  agentsUploadChatAttachment,
  agentsDeleteChatAttachment,
  agentsDownloadChatAttachment,
  agentsChatListModels,
  agentsListModels,
  agentsCheckModel,
  agentsListModelProviders,
  agentsListModelServices,
  agentsCreateModelService,
  agentsDiscoverModels,
  agentsCheckConnection,
  agentsUpdateModelService,
  agentsDeleteModelService,
  agentsListChatRoles,
  agentsListActions,
  agentsGetVocabulary,
  agentsListUsers,
  agentsListAvailableModels,
  agentsCreateRunnerAgent,
  agentsCreateChatAgents,
  agentsPersonalListAgentNames,
  agentsListAgentNames,
  agentsPersonalListVariables,
  agentsListVariables,
  agentsPersonalListVariableAudits,
  agentsListVariableAudits,
  agentsPersonalRevealVariables,
  agentsRevealVariables,
  agentsPersonalSetVariable,
  agentsSetVariable,
  agentsPersonalDeleteVariable,
  agentsDeleteVariable,
  agentsListSkills,
  agentsCreateSkill,
  agentsGetSkill,
  agentsSaveSkill,
  agentsDeleteSkill,
  agentsListSkillVersions,
  agentsGetSkillVersion,
  agentsRestoreSkillVersion,
  agentsGetSkillShippedUpdate,
  agentsApplySkillShippedUpdate,
  agentsDismissSkillShippedUpdate,
  agentsUploadSkillFile,
  agentsImportSkill,
  agentsExportSkill,
  agentsGetSkillFile,
  agentsPersonalGetSkillAttachments,
  agentsGetSkillAttachments,
  agentsPersonalReplaceSkillAttachments,
  agentsReplaceSkillAttachments,
  agentsPersonalListRuns,
  agentsListRuns,
  agentsPersonalListRunAgents,
  agentsListRunAgents,
  agentsPersonalGetRun,
  agentsGetRun,
  agentsPersonalGetRunBrief,
  agentsGetRunBrief,
  agentsPersonalListRunEvents,
  agentsListRunEvents,
  agentsPersonalCancelRun,
  agentsCancelRun,
  agentsPersonalRetryRun,
  agentsRetryRun,
  agentsPersonalGetUsage,
  agentsGetUsage,
  agentsPersonalListUsageGroups,
  agentsListUsageGroups,
  agentsPersonalGetModelUsage,
  agentsGetModelUsage,
  agentsGetPrices,
  agentsReplacePrices,
  agentsPersonalResetWorkspace,
  agentsResetWorkspace,
  agentsChatListAgents,
  agentsListAgents,
  agentsChatGetAgent,
  agentsGetAgent,
  agentsListAgentHistory,
  agentsGetAgentReach,
  agentsUpdateAgent,
  agentsDeleteAgent,
  agentsPreviewAgentBrief,
  agentsGetCliSettings,
  agentsUpdateCliSettings,
  agentsGetMcpInfo,
  agentsGetMcpSettings,
  agentsUpdateMcpSettings,
];

export default routes;
