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
import { getRequestLocale } from '@nocobase/i18n/server';
import { Hono, type Context } from 'hono';
import { authenticationToken } from '../tokens.js';

const authGateway: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const auth = container.resolve(authenticationToken);

    const router = new Hono();
    router.on(
      ['GET', 'POST'],
      '/auth/*',
      // The same canonical path Better Auth serves, so a trailing slash cannot slip past the audit.
      describeAudit((context) =>
        authAuditOptions(
          context.req.path.slice(context.req.routePath.indexOf('*') - 1),
          context.req.method,
        ),
      ),
      describeRoute({ hide: true }),
      (context: Context<AuthEnv>) =>
        auth.handler(context.req.raw, {
          clientAddress: getClientAddress(context),
          locale: getRequestLocale(context),
          onIdentity: isApiExecutionResultObserved(context)
            ? ({ userId, session, apiKeyId }) => {
                if (session) context.set('auth', session);
                context.set('authHttpIdentity', {
                  userId,
                  ...(apiKeyId ? { apiKeyId } : {}),
                });
              }
            : undefined,
        }),
    );
    return router;
  });

export default authGateway;
