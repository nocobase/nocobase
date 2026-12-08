import { Hono } from 'hono';
import type { InstallRoutesOptions } from '../route-support/install.js';
import { createRoute } from '../routes/distribution/install-script.js';
import { mountEndpoint } from '../route-support/mount-endpoint.js';

export {
  installScript,
  requestedServer,
  type InstallRoutesOptions,
  type InstallScriptOptions,
} from '../route-support/install.js';

/** Install script at the relative path used by standalone plugin tests. */
export function createInstallRoutes(options: InstallRoutesOptions): Hono {
  const router = new Hono();
  mountEndpoint(router, createRoute(options), '/agents/dist');
  return router;
}
