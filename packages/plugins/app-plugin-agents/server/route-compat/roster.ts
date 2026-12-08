/** Compatibility router used by the plugin's standalone test harnesses. */
import { mountEndpoint } from '../route-support/mount-endpoint.js';
import { domainRouter } from '../kernel/http.js';
import type { Hono } from 'hono';
import { type MiddlewareHandler } from 'hono';
import { type Agents } from '../composition.js';
import { type AdminEnv } from '../route-support/admin.js';

import { createRoute as agentsListAvailableAgents } from '../routes/available/get.js';
export function createRosterRoutes(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();
  mountEndpoint(router, agentsListAvailableAgents(services, guard), '/agents');
  return router;
}
