/** Compatibility router used by the plugin's standalone test harnesses. */
import { mountEndpoint } from '../route-support/mount-endpoint.js';
import { domainRouter } from '../kernel/http.js';
import type { Hono } from 'hono';
import { type Agents } from '../composition.js';
export type { RunEnv } from '../route-support/run.js';
import type { RunEnv } from '../route-support/run.js';
import { createRoute as agentsGetCurrentRun } from '../routes/runs/get-current.js';
import { createRoute as agentsGetCurrentRunContext } from '../routes/runs/get-current-context.js';
import { createRoute as agentsSetCurrentRunConversationTitle } from '../routes/runs/patch-current-conversation.js';
import { createRoute as agentsAskCurrentRunConversationOwner } from '../routes/runs/post-current-conversation-ask-owner.js';
export function createRunRoutes(services: Agents): Hono<RunEnv> {
  const router = domainRouter<RunEnv>();
  mountEndpoint(router, agentsGetCurrentRun(services), '/agents');
  mountEndpoint(router, agentsGetCurrentRunContext(services), '/agents');
  mountEndpoint(
    router,
    agentsSetCurrentRunConversationTitle(services),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsAskCurrentRunConversationOwner(services),
    '/agents',
  );
  return router;
}
