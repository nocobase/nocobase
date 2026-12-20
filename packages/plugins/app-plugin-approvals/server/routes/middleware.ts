import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { apiBodyLimitMiddleware } from '@nocobase/app-server/router';
import type { MiddlewareHandler } from 'hono';
import { approvalExtensionsToken } from '../tokens.js';

import type { ApprovalFlowsEnv } from './http.js';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

const JSON_LIMIT = 256 * 1024;

/** Applies scoped sign-in, the approval agent gate, and authorization to each endpoint. */
export function approvalRouteMiddleware(app: AppPluginApplication): {
  operation: (operationId: string) => {
    operationId: string;
    security: Record<string, string[]>[];
    'x-cli': import('@nocobase/app-server/router').CliRouteOptions | false;
  };
  auth: MiddlewareHandler<ApprovalFlowsEnv>;
  authz: MiddlewareHandler<ApprovalFlowsEnv>;
} {
  const { container } = app;
  // Scoped credentials are accepted because every route checks its business action through the authorization
  // plugin; an agent's credential is then held to what agents may do (`agents.ts`).
  const authenticate = container.resolve(authenticationToken).required({
    scopedKeys: true,
  }) as unknown as MiddlewareHandler<ApprovalFlowsEnv>;
  const extensions = container.has(approvalExtensionsToken)
    ? container.resolve(approvalExtensionsToken)
    : undefined;
  const gate: MiddlewareHandler<ApprovalFlowsEnv> =
    extensions?.requestGate ?? (async (_c, next) => next());
  const auth: MiddlewareHandler<ApprovalFlowsEnv> = (c, next) =>
    authenticate(c, async () => {
      await gate(c, async () => {
        if (extensions) c.set('approvalExtensions', extensions);
        if (extensions?.requestScope) {
          const allowed = await extensions.requestScope(c.get('auth'));
          if (allowed) c.set('approvalRunActions', allowed);
        }
        await next();
      });
    });
  const authz: MiddlewareHandler<ApprovalFlowsEnv> = container.has(
    authorizationToken,
  )
    ? (container
        .resolve(authorizationToken)
        .middleware() as unknown as MiddlewareHandler<ApprovalFlowsEnv>)
    : async (_c, next) => next();
  return {
    auth,
    authz,
    operation: (operationId) => ({
      operationId,
      ...(extensions?.routeMetadata?.(operationId) ?? {
        security: [{ cookieAuth: [] }, { apiKeyAuth: [] }],
        'x-cli': { hidden: true, identities: ['person'] },
      }),
    }),
  };
}

/** Limits approval requests that accept JSON. */
export const jsonLimit: MiddlewareHandler = apiBodyLimitMiddleware(JSON_LIMIT);

/** Keeps private approval responses out of shared caches. */
export const noStore: MiddlewareHandler = async (c, next) => {
  await next();
  c.header('Cache-Control', 'private, no-store');
};
