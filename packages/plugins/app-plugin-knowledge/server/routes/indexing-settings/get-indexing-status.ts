import { type AuthorizationEnv } from '@nocobase/authorization/core';
import {
  cliRoute,
  apiErrorResponses,
  dataResponse,
  describeRoute,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';
import {
  knowledgeErrorHandler,
  tags,
  KnowledgeIndexingStatusSchema,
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
export function knowledgeGetIndexingStatusRoute(
  service: KnowledgeIndexing,
  authorization: MiddlewareHandler<AuthorizationEnv>,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  return new Hono().onError(knowledgeErrorHandler).get(
    '/knowledge/indexingSettings/status',
    authenticate,
    authorization,
    requireIndexingAccess('read'),
    describeRoute({
      tags,
      summary: 'Read global Knowledge index progress',
      operationId: 'knowledgeGetIndexingStatus',
      security: credentialRouteSecurity,
      ...cliRoute({
        command: 'kb indexing status',
        action: 'kb.indexing/read',
      }),
      description: 'Requires kb.indexing/read.',
      responses: {
        200: dataResponse(KnowledgeIndexingStatusSchema),
        ...apiErrorResponses,
      },
    }),
    async (c) => c.json({ data: await service.status(c.get('authz')) }),
  );
}

const knowledgeGetIndexingStatus: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    if (
      !container.has(authorizationToken) ||
      !container.has(knowledgeIndexingToken)
    )
      return new Hono();

    return knowledgeGetIndexingStatusRoute(
      container.resolve(knowledgeIndexingToken),
      container.resolve(authorizationToken).middleware(),
      container.resolve(authenticationToken).required({ scopedKeys: true }),
    );
  });

export default knowledgeGetIndexingStatus;
