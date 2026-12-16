import { every } from 'hono/combine';
import { withSettingsSubmission } from './submission.js';
import type { DatabaseConnection } from '@nocobase/db';
import type { RepositoryIdempotencyConfig } from '@nocobase/app-server/router';
import type { Auth } from '@nocobase/app-plugin-authentication';
import {
  getForwardedApiContextObserver,
  apiErrorHandler,
  getRequestId,
  requestIdHeader,
} from '@nocobase/app-server/router';
import type { AuthorizationEnv } from '@nocobase/authorization/core';
import { Hono, type Context, type MiddlewareHandler } from 'hono';
import type { AppAuthorization } from '../authorization.js';

/**
 * Forwards paths contributed through the Authorization extension registry.
 */
export function createAuthorizationRoutes(
  auth: Auth,
  authorization: AppAuthorization,
  submission?: {
    connection: DatabaseConnection;
    protection?: RepositoryIdempotencyConfig;
  },
): Hono<AuthorizationEnv> {
  const routes = new Hono<AuthorizationEnv>();
  routes.onError(apiErrorHandler);
  const authenticate: MiddlewareHandler<AuthorizationEnv> = every(
    auth.required({ scopedKeys: true }),
    authorization.middleware(),
  );

  // The dispatcher is middleware for every path below `/api/authorization`, not an endpoint, so it declares nothing: a
  // `describeRoute()` here would apply to every route below it. The provider registers the settings routers it forwards
  // to with the API documentation (`documentAuthorizationRoutes`), which documents and checks them at their full paths.
  routes.all('*', async (context, next) => {
    const path = mountedPath(context);
    if (
      !authorization.routes
        .list()
        .some((route) => path === route || path.startsWith(`${route}/`))
    )
      return next();
    return authenticate(context, async () => {
      const dispatch = () =>
        authorization.routes.handle({
          request: withRequestId(context.req.raw, getRequestId(context)),
          path,
          authorization: context.get('authz'),
          onContext: getForwardedApiContextObserver(context),
        });
      const response = submission
        ? withSettingsSubmission({ ...submission, context }, dispatch)
        : dispatch();
      if (response) context.res = await response;
    });
  });
  return routes;
}

/** The request path with the mount removed. */
function mountedPath(context: Context<AuthorizationEnv>): string {
  const wildcard = context.req.routePath.indexOf('*');
  const mount =
    wildcard === -1
      ? ''
      : context.req.routePath.slice(0, wildcard).replace(/\/$/, '');
  return context.req.path.slice(mount.length) || '/';
}

/** The request carrying this request's id, so a settings router answers with the same one. */
function withRequestId(request: Request, requestId: string): Request {
  if (request.headers.get(requestIdHeader) === requestId) return request;
  const headers = new Headers(request.headers);
  headers.set(requestIdHeader, requestId);
  return new Request(request, { headers });
}

import { authenticationToken } from '@nocobase/app-plugin-authentication';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  repositoryIdempotencyToken,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';

import { authorizationToken } from '../tokens.js';

const extensionGateway: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const router = new Hono();
    router.route(
      '/authorization',
      createAuthorizationRoutes(
        container.resolve(authenticationToken),
        container.resolve(authorizationToken),
        container.has(databaseManagerToken)
          ? {
              connection: container.resolve(databaseManagerToken).connection(),
              protection: container.has(repositoryIdempotencyToken)
                ? container.resolve(repositoryIdempotencyToken)
                : undefined,
            }
          : undefined,
      ),
    );
    return router;
  });

export default extensionGateway;
