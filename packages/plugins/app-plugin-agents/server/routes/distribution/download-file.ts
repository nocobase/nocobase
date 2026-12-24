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
  requireDistributionSession,
  DistFileParams,
} from '@nocobase/app-plugin-agents/server/route-kit';
import {
  agentsToken,
  cliAccessServiceToken,
} from '@nocobase/app-plugin-agents/server/tokens';

import { Readable } from 'node:stream';

/** GET /api/agents/dist/products/:product/versions/:version/files/:file. */
const agentsDownloadDistFile: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const services = app.container.resolve(agentsToken);
    const cliAccess = app.container.has(cliAccessServiceToken)
      ? app.container.resolve(cliAccessServiceToken)
      : undefined;
    const isCliEnabled = cliAccess
      ? () => cliAccess.settings().enabled
      : undefined;
    const fallback = requireDistributionSession(
      app.container,
      isCliEnabled ? { isCliEnabled } : undefined,
    ) as unknown as MiddlewareHandler;
    return new Hono()
      .onError(errorHandler)
      .get(
        '/agents/dist/products/:product/versions/:version/files/:file',
        requireDistributionAccess(
          services,
          fallback,
          isCliEnabled ? { isCliEnabled } : undefined,
        ),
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
