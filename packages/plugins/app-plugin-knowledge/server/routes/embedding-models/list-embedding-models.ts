import { type AuthorizationEnv } from '@nocobase/authorization/core';
import {
  cliRoute,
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
  KnowledgeEmbeddingServiceSchema,
  KnowledgeIndexingDirectoryMetaSchema,
  knowledgeIndexingToken,
  requireIndexingAccess,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { KnowledgeIndexing } from '@nocobase/app-plugin-knowledge/server/indexing';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server/route-kit';
import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this indexing operation with its settings permission. */
export function knowledgeListEmbeddingModelsRoute(
  service: KnowledgeIndexing,
  authorization: MiddlewareHandler<AuthorizationEnv>,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  return new Hono().onError(knowledgeErrorHandler).get(
    '/knowledge/embeddingModels',
    authenticate,
    authorization,
    requireIndexingAccess('read'),
    describeRoute({
      tags,
      summary: 'List embedding models available to Knowledge',
      operationId: 'knowledgeListEmbeddingModels',
      security: credentialRouteSecurity,
      ...cliRoute({
        command: 'kb embedding-model list',
        action: 'kb.indexing/read',
      }),
      description: 'Requires kb.indexing/read.',
      responses: {
        200: listResponse(
          KnowledgeEmbeddingServiceSchema,
          KnowledgeIndexingDirectoryMetaSchema,
        ),
        ...apiErrorResponses,
      },
    }),
    async (c) => {
      const result = await service.models(c.get('authz'));
      return c.json({
        data: result.items,
        meta: { total: result.items.length, reason: result.reason },
      });
    },
  );
}

const knowledgeListEmbeddingModels: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    if (
      !container.has(authorizationToken) ||
      !container.has(knowledgeIndexingToken)
    )
      return new Hono();

    return knowledgeListEmbeddingModelsRoute(
      container.resolve(knowledgeIndexingToken),
      container.resolve(authorizationToken).middleware(),
      container.resolve(authenticationToken).required({ scopedKeys: true }),
    );
  });

export default knowledgeListEmbeddingModels;
