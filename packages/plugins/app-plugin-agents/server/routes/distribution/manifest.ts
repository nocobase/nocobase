import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';
import {
  errorHandler,
  distributionOpenapi,
  requireDistributionAccess,
  requireDistributionSession,
} from '@nocobase/app-plugin-agents/server/route-kit';
import {
  agentsToken,
  cliAccessServiceToken,
} from '@nocobase/app-plugin-agents/server/tokens';

/** GET /api/agents/dist/manifest. */
const agentsGetDistManifest: AppApiRouteContribution<AppPluginApplication> =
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
        '/agents/dist/manifest',
        requireDistributionAccess(
          services,
          fallback,
          isCliEnabled ? { isCliEnabled } : undefined,
        ),
        describeRoute(distributionOpenapi.manifest),
        async (context) =>
          context.json({ data: await services.dist.manifest() }),
      );
  });

export default agentsGetDistManifest;
