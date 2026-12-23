import { type AuthorizationEnv } from '@nocobase/authorization/core';
import {
  cliRoute,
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
  RebuildIndexingBody,
  KnowledgeIndexingReceiptSchema,
  knowledgeIndexingToken,
  requireIndexingAccess,
  indexingBodyLimit,
  indexingPrecondition,
  indexingConflicts,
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
export function knowledgeRebuildIndexingRoute(
  service: KnowledgeIndexing,
  authorization: MiddlewareHandler<AuthorizationEnv>,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  return new Hono().onError(knowledgeErrorHandler).post(
    '/knowledge/indexingSettings/rebuild',
    authenticate,
    authorization,
    requireIndexingAccess('rebuild'),
    describeRoute({
      tags,
      summary: 'Rebuild the Knowledge index across all spaces',
      operationId: 'knowledgeRebuildIndexing',
      security: credentialRouteSecurity,
      ...cliRoute({
        command: 'kb indexing rebuild',
        action: 'kb.indexing/rebuild',
      }),
      description: 'Requires kb.indexing/rebuild.',
      responses: {
        202: dataResponse(KnowledgeIndexingReceiptSchema),
        ...apiErrorResponses,
        ...indexingPrecondition,
        ...indexingConflicts,
        413: apiErrorResponse(413),
      },
    }),
    indexingBodyLimit,
    apiValidator('json', RebuildIndexingBody),
    async (c) =>
      c.json(
        { data: await service.rebuild(c.get('authz'), c.req.valid('json')) },
        202,
      ),
  );
}

const knowledgeRebuildIndexing: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    if (
      !container.has(authorizationToken) ||
      !container.has(knowledgeIndexingToken)
    )
      return new Hono();

    return knowledgeRebuildIndexingRoute(
      container.resolve(knowledgeIndexingToken),
      container.resolve(authorizationToken).middleware(),
      container.resolve(authenticationToken).required({ scopedKeys: true }),
    );
  });

export default knowledgeRebuildIndexing;
