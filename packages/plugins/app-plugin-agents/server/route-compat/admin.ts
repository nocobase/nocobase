/** Compatibility router used by the plugin's standalone test harnesses. */
import { mountEndpoint } from '../route-support/mount-endpoint.js';
import { domainRouter } from '../kernel/http.js';
import type { Hono } from 'hono';
import { type MiddlewareHandler } from 'hono';
import { type Agents } from '../composition.js';
import { type SkillPolicy, type UsagePolicy } from '../tokens.js';
export type { AdminCaller } from '../route-support/admin.js';
export type { AdminEnv } from '../route-support/admin.js';
import type { AdminEnv } from '../route-support/admin.js';
export type { ScopedEnv } from '../route-support/admin.js';
import { createRoute as agentsListActions } from '../routes/actions/get.js';
import { createRoute as agentsGetVocabulary } from '../routes/vocabulary/get.js';
import { createRoute as agentsListUsers } from '../routes/users/get.js';
import { createRoute as agentsListAvailableModels } from '../routes/availableModels/get.js';
import { createRoute as agentsCreateRunnerAgent } from '../routes/runnerAgents/post.js';
import { createRoute as agentsCreateChatAgents } from '../routes/chatAgents/post.js';
import { createRoute as agentsListAgentNames } from '../routes/agentNames/get.js';
import { createRoute as agentsListVariables } from '../routes/variables/get-by-id.js';
import { createRoute as agentsListVariableAudits } from '../routes/variables/get-audits.js';
import { createRoute as agentsRevealVariables } from '../routes/variables/post-reveal.js';
import { createRoute as agentsSetVariable } from '../routes/variables/put-by-id.js';
import { createRoute as agentsDeleteVariable } from '../routes/variables/delete-by-id.js';
import { createRoute as agentsListSkills } from '../routes/skills/get.js';
import { createRoute as agentsCreateSkill } from '../routes/skills/post.js';
import { createRoute as agentsGetSkill } from '../routes/skills/get-by-id.js';
import { createRoute as agentsSaveSkill } from '../routes/skills/patch-by-id.js';
import { createRoute as agentsDeleteSkill } from '../routes/skills/delete-by-id.js';
import { createRoute as agentsListSkillVersions } from '../routes/skills/get-versions.js';
import { createRoute as agentsGetSkillVersion } from '../routes/skills/get-versions-by-id.js';
import { createRoute as agentsRestoreSkillVersion } from '../routes/skills/post-versions-restore.js';
import { createRoute as agentsUploadSkillFile } from '../routes/skills/post-uploads.js';
import { createRoute as agentsImportSkill } from '../routes/skills/post-import.js';
import { createRoute as agentsExportSkill } from '../routes/skills/get-archive.js';
import { createRoute as agentsGetSkillFile } from '../routes/skills/get-versions-file.js';
import { createRoute as agentsGetSkillAttachments } from '../routes/skillAttachments/get-by-id.js';
import { createRoute as agentsReplaceSkillAttachments } from '../routes/skillAttachments/put-by-id.js';
import { createRoute as agentsListRuns } from '../routes/runs/get.js';
import { createRoute as agentsListRunAgents } from '../routes/runAgents/get.js';
import { createRoute as agentsGetRun } from '../routes/runs/get-by-id.js';
import { createRoute as agentsGetRunBrief } from '../routes/runs/get-brief.js';
import { createRoute as agentsListRunEvents } from '../routes/runs/get-events.js';
import { createRoute as agentsCancelRun } from '../routes/runs/post-cancel.js';
import { createRoute as agentsRetryRun } from '../routes/runs/post-retry.js';
import { createRoute as agentsGetUsage } from '../routes/usage/get.js';
import { createRoute as agentsListUsageGroups } from '../routes/usage/get-groups.js';
import { createRoute as agentsGetModelUsage } from '../routes/usage/get-models.js';
import { createRoute as agentsGetPrices } from '../routes/prices/get.js';
import { createRoute as agentsReplacePrices } from '../routes/prices/put.js';
import { createRoute as agentsResetWorkspace } from '../routes/workspaces/post-reset.js';
import { createRoute as agentsListAgents } from '../routes/agents/get.js';
import { createRoute as agentsGetAgent } from '../routes/agents/get-by-id.js';
import { createRoute as agentsListAgentHistory } from '../routes/history/get.js';
import { createRoute as agentsGetAgentReach } from '../routes/reach/get.js';
import { createRoute as agentsUpdateAgent } from '../routes/agents/patch-by-id.js';
import { createRoute as agentsDeleteAgent } from '../routes/agents/delete-by-id.js';
import { createRoute as agentsPreviewAgentBrief } from '../routes/previewBrief/get.js';
export function createAdminRoutes(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  scoped: MiddlewareHandler<AdminEnv> = guard,
  /** The application's skill policy, read on each request: it may be bound after the routes are made. */
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  /** The application's usage policy, read on each request like `skillPolicy`. */
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();
  mountEndpoint(
    router,
    agentsListActions(services, guard, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(router, agentsGetVocabulary(services, guard), '/agents');
  mountEndpoint(
    router,
    agentsListUsers(services, guard, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsListAvailableModels(services, guard, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsCreateRunnerAgent(services, scoped, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsCreateChatAgents(services, scoped, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(router, agentsListAgentNames(services, guard), '/agents');
  mountEndpoint(
    router,
    agentsListVariables(services, guard, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsListVariableAudits(services, guard, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsRevealVariables(services, guard, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsSetVariable(services, guard, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsDeleteVariable(services, guard, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsListSkills(services, scoped, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsCreateSkill(services, scoped, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsGetSkill(services, scoped, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsSaveSkill(services, scoped, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsDeleteSkill(services, scoped, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsListSkillVersions(services, scoped, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsGetSkillVersion(services, scoped, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsRestoreSkillVersion(services, scoped, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(router, agentsUploadSkillFile(services, scoped), '/agents');
  mountEndpoint(
    router,
    agentsImportSkill(services, scoped, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsExportSkill(services, scoped, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsGetSkillFile(services, scoped, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsGetSkillAttachments(services, guard, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsReplaceSkillAttachments(services, guard, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsListRuns(services, guard, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsListRunAgents(services, guard, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsGetRun(services, guard, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsGetRunBrief(services, guard, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsListRunEvents(services, guard, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsCancelRun(services, guard, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsRetryRun(services, guard, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsGetUsage(services, scoped, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsListUsageGroups(services, scoped, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsGetModelUsage(services, scoped, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsGetPrices(services, scoped, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsReplacePrices(services, scoped, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(router, agentsResetWorkspace(services, guard), '/agents');
  mountEndpoint(router, agentsListAgents(services, guard), '/agents');
  mountEndpoint(
    router,
    agentsGetAgent(services, guard, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsListAgentHistory(services, guard, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsGetAgentReach(services, guard, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsUpdateAgent(services, scoped, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsDeleteAgent(services, scoped, skillPolicy, usagePolicy),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsPreviewAgentBrief(services, guard, skillPolicy, usagePolicy),
    '/agents',
  );
  return router;
}
