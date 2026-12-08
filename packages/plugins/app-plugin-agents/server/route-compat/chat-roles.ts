/** Compatibility router used by the plugin's standalone test harnesses. */
import { mountEndpoint } from '../route-support/mount-endpoint.js';
import { domainRouter } from '../kernel/http.js';
import type { Hono } from 'hono';
import { type MiddlewareHandler } from 'hono';
import { type ChatRole } from '../../shared/agents.js';
import { type AdminEnv } from '../route-support/admin.js';

import { createRoute as agentsListChatRoles } from '../routes/chatRoles/get.js';
export function createChatRoleRoutes(
  roles: () => Promise<readonly ChatRole[]>,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();
  mountEndpoint(router, agentsListChatRoles(roles, guard), '/agents');
  return router;
}
