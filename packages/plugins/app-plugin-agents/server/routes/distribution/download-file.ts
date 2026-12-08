import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
  apiValidator,
} from '@nocobase/app-server/router';
import type { Env, Hono, MiddlewareHandler } from 'hono';
import {
  distributionOpenapi,
  domainRouter,
  requireDistributionAccess,
  DistFileParams,
  type Agents,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
import { authenticationToken } from '@nocobase/app-plugin-authentication';

import { Readable } from 'node:stream';

export function createRoute(
  services: Pick<Agents, 'runners' | 'dist' | 'downloadTokens'>,
  fallback?: MiddlewareHandler,
): Hono<Env> {
  return domainRouter<Env>().get(
    '/agents/dist/products/:product/versions/:version/files/:file',
    requireDistributionAccess(services, fallback),
    describeRoute(distributionOpenapi.file),
    apiValidator('param', DistFileParams),
    async (context) => {
      const { product, version, file: name } = context.req.valid('param');
      const file = await services.dist.file(product, version, name);
      const stream = Readable.toWeb(file.open()) as ReadableStream<Uint8Array>;
      return context.body(stream, 200, {
        'content-type': 'application/gzip',
        'content-length': String(file.size),
        'x-checksum-sha256': file.sha256,
        'cache-control': 'private, max-age=31536000, immutable',
      });
    },
  );
}

/** GET /api/agents/dist/products/:product/versions/:version/files/:file. */
const agentsDownloadDistFile: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    (app) =>
      createRoute(
        app.container.resolve(agentsToken),
        app.container
          .resolve(authenticationToken)
          .required({ scopedKeys: true }) as MiddlewareHandler,
      ) as unknown as Hono,
  );
export default agentsDownloadDistFile;
