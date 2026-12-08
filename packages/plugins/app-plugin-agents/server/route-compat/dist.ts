import type { Hono, Env } from 'hono';
import { domainRouter } from '../kernel/http.js';
import type { Agents } from '../composition.js';
import { mountEndpoint } from '../route-support/mount-endpoint.js';
import type { DistRoutesOptions } from '../route-support/distribution.js';
export {
  artifactEnv,
  npmPackageEnv,
  resolutionEnv,
  type DistRoutesOptions,
} from '../route-support/distribution.js';
import { createRoute as agentsCreateDistDownloadToken } from '../routes/dist/create-download-token.js';
import { createRoute as agentsGetDistManifest } from '../routes/dist/manifest.js';
import { createRoute as agentsResolveDistArtifact } from '../routes/dist/resolve-artifact.js';
import { createRoute as agentsDownloadDistFile } from '../routes/dist/download-file.js';
/** Distribution routes under a caller-selected prefix for standalone plugin tests. */
export function createDistRoutes(
  services: Pick<Agents, 'runners' | 'dist' | 'downloadTokens'>,
  options: DistRoutesOptions = {},
): Hono {
  const router = domainRouter<Env>();
  if (options.person)
    mountEndpoint(
      router,
      agentsCreateDistDownloadToken(
        services,
        options.person,
      ) as unknown as Hono<Env>,
      '/agents/dist',
    );
  mountEndpoint(
    router,
    agentsGetDistManifest(services, options.authenticatePerson),
    '/agents/dist',
  );
  mountEndpoint(
    router,
    agentsResolveDistArtifact(services, options.authenticatePerson),
    '/agents/dist',
  );
  mountEndpoint(
    router,
    agentsDownloadDistFile(services, options.authenticatePerson),
    '/agents/dist',
  );
  return router;
}
