/** Compatibility router used by the plugin's standalone test harnesses. */
import { mountEndpoint } from '../route-support/mount-endpoint.js';
import { domainRouter } from '../kernel/http.js';
import type { Hono } from 'hono';
import { type MiddlewareHandler } from 'hono';
import { type Agents } from '../composition.js';
import { type AdminEnv } from '../route-support/admin.js';

import { createRoute as agentsListRunRequests } from '../routes/runRequests/get.js';
import { createRoute as agentsGetRunRequest } from '../routes/runRequests/get-by-id.js';
import { createRoute as agentsConfirmRunRequest } from '../routes/runRequests/post-confirm.js';
import { createRoute as agentsRejectRunRequest } from '../routes/runRequests/post-reject.js';
import { createRoute as agentsWithdrawRunRequest } from '../routes/runRequests/post-withdraw.js';
import { createRoute as agentsRunRunRequestAsMe } from '../routes/runRequests/post-run-as-me.js';
export function createRunRequestRoutes(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();
  mountEndpoint(router, agentsListRunRequests(services, guard), '/agents');
  mountEndpoint(router, agentsGetRunRequest(services, guard), '/agents');
  mountEndpoint(router, agentsConfirmRunRequest(services, guard), '/agents');
  mountEndpoint(router, agentsRejectRunRequest(services, guard), '/agents');
  mountEndpoint(router, agentsWithdrawRunRequest(services, guard), '/agents');
  mountEndpoint(router, agentsRunRunRequestAsMe(services, guard), '/agents');
  return router;
}
