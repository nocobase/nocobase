import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { describeAudit } from '@nocobase/audit';
import { type AuthEnv } from '../auth.js';
import { authAuditOptions } from '../audit.js';
import {
  defineApiRoutes,
  describeRoute,
  getClientAddress,
  isApiExecutionResultObserved,
} from '@nocobase/app-server/router';
import { Hono, type Context } from 'hono';
import { authenticationToken } from '../tokens.js';

const authGateway: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const auth = container.resolve(authenticationToken);

    const router = new Hono();
    router.on(
      ['GET', 'POST'],
      '/auth/*',
      describeAudit((context) =>
        context.req.method === 'POST'
          ? authAuditOptions(
              context.req.path.slice(context.req.routePath.indexOf('*') - 1),
            )
          : false,
      ),
      describeRoute({ hide: true }),
      (context: Context<AuthEnv>) =>
        auth.handler(context.req.raw, {
          clientAddress: getClientAddress(context),
          onIdentity: isApiExecutionResultObserved(context)
            ? ({ userId, session }) => {
                if (session) context.set('auth', session);
                context.set('authHttpIdentity', { userId });
              }
            : undefined,
        }),
    );
    return router;
  });

export default authGateway;
