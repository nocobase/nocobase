import { type AuthorizationEnv } from '@nocobase/authorization/core';
import {
  apiErrorResponses,
  describeRoute,
  listResponse,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';
import {
  knowledgeErrorHandler,
  tags,
  KnowledgeIndexingInstanceSchema,
  KnowledgeIndexingDirectoryMetaSchema,
  knowledgeRouteContext,
  knowledgeIndexingToken,
  requireIndexingAccess,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { KnowledgeIndexing } from '@nocobase/app-plugin-knowledge/server/indexing';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this indexing operation with its settings permission. */
export function knowledgeListIndexingInstancesRoute(
  service: KnowledgeIndexing,
  authorization: MiddlewareHandler<AuthorizationEnv>,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  return new Hono().onError(knowledgeErrorHandler).get(
    '/knowledge/indexingInstances',
    authenticate,
    authorization,
    requireIndexingAccess('read'),
    describeRoute({
      tags,
      summary: 'List configured Knowledge index instances',
      operationId: 'knowledgeListIndexingInstances',
      responses: {
        200: listResponse(
          KnowledgeIndexingInstanceSchema,
          KnowledgeIndexingDirectoryMetaSchema,
        ),
        ...apiErrorResponses,
      },
    }),
    async (c) => {
      const result = await service.instances(c.get('authz'));
      return c.json({
        data: result.items,
        meta: { total: result.items.length, reason: result.reason },
      });
    },
  );
}

const knowledgeListIndexingInstances: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    if (
      !container.has(authorizationToken) ||
      !container.has(knowledgeIndexingToken)
    )
      return new Hono();
    const { authenticate } = await knowledgeRouteContext(container);
    return knowledgeListIndexingInstancesRoute(
      container.resolve(knowledgeIndexingToken),
      container.resolve(authorizationToken).middleware(),
      authenticate,
    );
  });

export default knowledgeListIndexingInstances;
