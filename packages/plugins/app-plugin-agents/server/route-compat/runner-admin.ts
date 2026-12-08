/** Compatibility router used by the plugin's standalone test harnesses. */
import { mountEndpoint } from '../route-support/mount-endpoint.js';
import { domainRouter } from '../kernel/http.js';
import type { Hono } from 'hono';
import { type MiddlewareHandler } from 'hono';
import { type Agents } from '../composition.js';
export type { AdminCaller } from '../route-support/runner-admin.js';
export type { AdminEnv } from '../route-support/runner-admin.js';
import type { AdminEnv } from '../route-support/runner-admin.js';
export type { AdminAuditLogger } from '../route-support/runner-admin.js';
export type { AdminRoutesOptions } from '../route-support/runner-admin.js';
import type { AdminRoutesOptions } from '../route-support/runner-admin.js';
import { createRoute as agentsListRunners } from '../routes/runners/get.js';
import { createRoute as agentsListRunnerRegistrationTokens } from '../routes/runners/get-registration-tokens.js';
import { createRoute as agentsCreateRunnerRegistrationToken } from '../routes/runners/post-registration-tokens.js';
import { createRoute as agentsGetRunner } from '../routes/runners/get-by-id.js';
import { createRoute as agentsListRunnerWork } from '../routes/runners/get-work.js';
import { createRoute as agentsListRunnerRuns } from '../routes/runners/get-runs.js';
import { createRoute as agentsUpdateRunner } from '../routes/runners/patch-by-id.js';
import { createRoute as agentsRevokeRunner } from '../routes/runners/post-revoke.js';
import { createRoute as agentsDeleteRunner } from '../routes/runners/delete-by-id.js';
import { createRoute as agentsClearRunnerQuota } from '../routes/runners/post-quota-clear.js';
import { createRoute as agentsRunnerWorkspaces } from '../routes/runners/get-workspaces.js';
export function createAdminRoutes(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  options: AdminRoutesOptions = {},
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();
  mountEndpoint(router, agentsListRunners(services, guard), '/agents/runners');
  mountEndpoint(
    router,
    agentsListRunnerRegistrationTokens(services, guard),
    '/agents/runners',
  );
  mountEndpoint(
    router,
    agentsCreateRunnerRegistrationToken(services, guard),
    '/agents/runners',
  );
  mountEndpoint(router, agentsGetRunner(services, guard), '/agents/runners');
  mountEndpoint(
    router,
    agentsListRunnerWork(services, guard),
    '/agents/runners',
  );
  mountEndpoint(
    router,
    agentsListRunnerRuns(services, guard),
    '/agents/runners',
  );
  mountEndpoint(router, agentsUpdateRunner(services, guard), '/agents/runners');
  mountEndpoint(
    router,
    agentsRevokeRunner(services, guard, options),
    '/agents/runners',
  );
  mountEndpoint(router, agentsDeleteRunner(services, guard), '/agents/runners');
  mountEndpoint(
    router,
    agentsClearRunnerQuota(services, guard),
    '/agents/runners',
  );
  mountEndpoint(
    router,
    agentsRunnerWorkspaces(services, guard),
    '/agents/runners',
  );
  return router;
}
