/** Compatibility router used by the plugin's standalone test harnesses. */
import { mountEndpoint } from '../route-support/mount-endpoint.js';
import { domainRouter } from '../kernel/http.js';
import type { Hono } from 'hono';
import { type MiddlewareHandler } from 'hono';
import { type Agents } from '../composition.js';
import { type AdminEnv } from '../route-support/admin.js';
export type { ModelRoutesOptions } from '../route-support/models.js';
import type { ModelRoutesOptions } from '../route-support/models.js';
import { createRoute as agentsListModels } from '../routes/models/get.js';
import { createRoute as agentsCheckModel } from '../routes/checkModel/post.js';
import { createRoute as agentsListModelProviders } from '../routes/modelProviders/get.js';
import { createRoute as agentsListModelServices } from '../routes/services/get.js';
import { createRoute as agentsCreateModelService } from '../routes/services/post.js';
import { createRoute as agentsDiscoverModels } from '../routes/discoverModels/post.js';
import { createRoute as agentsCheckConnection } from '../routes/checkConnection/post.js';
import { createRoute as agentsUpdateModelService } from '../routes/services/patch-by-id.js';
import { createRoute as agentsDeleteModelService } from '../routes/services/delete-by-id.js';
export function createModelRoutes(
  agents: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  scoped: MiddlewareHandler<AdminEnv> = guard,
  options: ModelRoutesOptions = {},
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();
  mountEndpoint(router, agentsListModels(agents, guard, options), '/agents');
  mountEndpoint(router, agentsCheckModel(agents, guard, options), '/agents');
  mountEndpoint(
    router,
    agentsListModelProviders(agents, scoped, options),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsListModelServices(agents, scoped, options),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsCreateModelService(agents, scoped, options),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsDiscoverModels(agents, scoped, options),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsCheckConnection(agents, scoped, options),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsUpdateModelService(agents, scoped, options),
    '/agents',
  );
  mountEndpoint(
    router,
    agentsDeleteModelService(agents, scoped, options),
    '/agents',
  );
  return router;
}
