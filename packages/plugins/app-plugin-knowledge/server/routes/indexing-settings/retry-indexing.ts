import { type AuthorizationEnv } from '@nocobase/authorization/core';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';
import {
  knowledgeErrorHandler,
  tags,
  RetryIndexingBody,
  KnowledgeIndexingReceiptSchema,
  knowledgeRouteContext,
  knowledgeIndexingToken,
  requireIndexingAccess,
  indexingBodyLimit,
  indexingPrecondition,
  indexingConflicts,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { KnowledgeIndexing } from '@nocobase/app-plugin-knowledge/server/indexing';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this indexing operation with its settings permission. */
export function knowledgeRetryIndexingRoute(
  service: KnowledgeIndexing,
  authorization: MiddlewareHandler<AuthorizationEnv>,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  return new Hono().onError(knowledgeErrorHandler).post(
    '/knowledge/indexingSettings/retry',
    authenticate,
    authorization,
    requireIndexingAccess('rebuild'),
    describeRoute({
      tags,
      summary: 'Retry failed work in the current Knowledge index',
      operationId: 'knowledgeRetryIndexing',
      responses: {
        202: dataResponse(KnowledgeIndexingReceiptSchema),
        ...apiErrorResponses,
        ...indexingPrecondition,
        ...indexingConflicts,
        413: apiErrorResponse(413),
      },
    }),
    indexingBodyLimit,
    apiValidator('json', RetryIndexingBody),
    async (c) =>
      c.json(
        { data: await service.retry(c.get('authz'), c.req.valid('json')) },
        202,
      ),
  );
}

const knowledgeRetryIndexing: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    if (
      !container.has(authorizationToken) ||
      !container.has(knowledgeIndexingToken)
    )
      return new Hono();
    const { authenticate } = await knowledgeRouteContext(container);
    return knowledgeRetryIndexingRoute(
      container.resolve(knowledgeIndexingToken),
      container.resolve(authorizationToken).middleware(),
      authenticate,
    );
  });

export default knowledgeRetryIndexing;
