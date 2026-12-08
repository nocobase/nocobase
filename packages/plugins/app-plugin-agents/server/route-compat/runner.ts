/** Compatibility router used by the plugin's standalone test harnesses. */
import { mountEndpoint } from '../route-support/mount-endpoint.js';
import { domainRouter } from '../kernel/http.js';
import type { Hono } from 'hono';
import { type Agents } from '../composition.js';
import { type RunnerEnv } from '../runners/index.js';
export type { RunnerRoutesOptions } from '../route-support/runner.js';
import type { RunnerRoutesOptions } from '../route-support/runner.js';
import { createRoute as agentsRunnerRegister } from '../routes/runners/post-register.js';
import { createRoute as agentsRunnerHeartbeat } from '../routes/runners/post-heartbeat.js';
import { createRoute as agentsRunnerDiagnostics } from '../routes/runners/post-diagnostics-by-id.js';
import { createRoute as agentsRunnerReportWorkspaces } from '../routes/runners/post-workspaces.js';
import { createRoute as agentsRunnerClaimWork } from '../routes/runners/post-claim.js';
import { createRoute as agentsRunnerRenewJobLease } from '../routes/runners/post-jobs-lease.js';
import { createRoute as agentsRunnerStartJob } from '../routes/runners/post-jobs-start.js';
import { createRoute as agentsRunnerReportJobEvents } from '../routes/runners/post-jobs-events.js';
import { createRoute as agentsRunnerGetJobStatus } from '../routes/runners/get-jobs-status.js';
import { createRoute as agentsRunnerCompleteJob } from '../routes/runners/post-jobs-complete.js';
import { createRoute as agentsRunnerFailJob } from '../routes/runners/post-jobs-fail.js';
import { createRoute as agentsRunnerAcknowledgeJobCancel } from '../routes/runners/post-jobs-cancel-ack.js';
import { createRoute as agentsRunnerRenewRunLease } from '../routes/runners/post-runs-lease.js';
import { createRoute as agentsRunnerStartRun } from '../routes/runners/post-runs-start.js';
import { createRoute as agentsRunnerReportRunEvents } from '../routes/runners/post-runs-events.js';
import { createRoute as agentsRunnerGetRunStatus } from '../routes/runners/get-runs-status.js';
import { createRoute as agentsRunnerCompleteRun } from '../routes/runners/post-runs-complete.js';
import { createRoute as agentsRunnerFailRun } from '../routes/runners/post-runs-fail.js';
import { createRoute as agentsRunnerGetRunSkill } from '../routes/runners/get-runs-skills-by-id.js';
import { createRoute as agentsRunnerGetRunMount } from '../routes/runners/get-runs-mounts-by-id.js';
import { createRoute as agentsRunnerGetRunGitCredential } from '../routes/runners/post-runs-git-credentials.js';
import { createRoute as agentsRunnerGetRunNpmCredential } from '../routes/runners/post-runs-npm-credentials.js';
import { createRoute as agentsRunnerAcknowledgeRunCancel } from '../routes/runners/post-runs-cancel-ack.js';
export function createRunnerRoutes(
  services: Agents,
  options: RunnerRoutesOptions = {},
): Hono<RunnerEnv> {
  const router = domainRouter<RunnerEnv>();
  mountEndpoint(router, agentsRunnerRegister(services), '/agents/runners');
  mountEndpoint(router, agentsRunnerHeartbeat(services), '/agents/runners');
  mountEndpoint(router, agentsRunnerDiagnostics(services), '/agents/runners');
  mountEndpoint(
    router,
    agentsRunnerReportWorkspaces(services),
    '/agents/runners',
  );
  mountEndpoint(
    router,
    agentsRunnerClaimWork(services, options),
    '/agents/runners',
  );
  mountEndpoint(router, agentsRunnerRenewRunLease(services), '/agents/runners');
  mountEndpoint(router, agentsRunnerStartRun(services), '/agents/runners');
  mountEndpoint(
    router,
    agentsRunnerReportRunEvents(services),
    '/agents/runners',
  );
  mountEndpoint(router, agentsRunnerGetRunStatus(services), '/agents/runners');
  mountEndpoint(router, agentsRunnerCompleteRun(services), '/agents/runners');
  mountEndpoint(router, agentsRunnerFailRun(services), '/agents/runners');
  mountEndpoint(router, agentsRunnerGetRunSkill(services), '/agents/runners');
  mountEndpoint(router, agentsRunnerGetRunMount(services), '/agents/runners');
  mountEndpoint(
    router,
    agentsRunnerGetRunGitCredential(services),
    '/agents/runners',
  );
  mountEndpoint(
    router,
    agentsRunnerGetRunNpmCredential(services),
    '/agents/runners',
  );
  mountEndpoint(
    router,
    agentsRunnerAcknowledgeRunCancel(services),
    '/agents/runners',
  );
  mountEndpoint(router, agentsRunnerRenewJobLease(services), '/agents/runners');
  mountEndpoint(router, agentsRunnerStartJob(services), '/agents/runners');
  mountEndpoint(
    router,
    agentsRunnerReportJobEvents(services),
    '/agents/runners',
  );
  mountEndpoint(router, agentsRunnerGetJobStatus(services), '/agents/runners');
  mountEndpoint(router, agentsRunnerCompleteJob(services), '/agents/runners');
  mountEndpoint(router, agentsRunnerFailJob(services), '/agents/runners');
  mountEndpoint(
    router,
    agentsRunnerAcknowledgeJobCancel(services),
    '/agents/runners',
  );
  return router;
}
