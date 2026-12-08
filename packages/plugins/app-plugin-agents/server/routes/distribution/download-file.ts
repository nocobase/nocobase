import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
  apiValidator,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';
import {
  errorHandler,
  distributionOpenapi,
  requireDistributionAccess,
  DistFileParams,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
import { authenticationToken } from '@nocobase/app-plugin-authentication';

import { Readable } from 'node:stream';

/** GET /api/agents/dist/products/:product/versions/:version/files/:file. */
const agentsDownloadDistFile: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const services = app.container.resolve(agentsToken);
    const fallback = app.container
      .resolve(authenticationToken)
      .required({ scopedKeys: true }) as MiddlewareHandler;
    return new Hono()
      .onError(errorHandler)
      .get(
        '/agents/dist/products/:product/versions/:version/files/:file',
        requireDistributionAccess(services, fallback),
        describeRoute(distributionOpenapi.file),
        apiValidator('param', DistFileParams),
        async (context) => {
          const { product, version, file: name } = context.req.valid('param');
          const file = await services.dist.file(product, version, name);
          const stream = Readable.toWeb(
            file.open(),
          ) as ReadableStream<Uint8Array>;
          return context.body(stream, 200, {
            'content-type': 'application/gzip',
            'content-length': String(file.size),
            'x-checksum-sha256': file.sha256,
            'cache-control': 'private, max-age=31536000, immutable',
          });
        },
      );
  });

export default agentsDownloadDistFile;
