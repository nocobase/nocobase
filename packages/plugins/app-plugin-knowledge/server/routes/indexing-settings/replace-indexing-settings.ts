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
  SaveIndexingBody,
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
export function knowledgeReplaceIndexingSettingsRoute(
  service: KnowledgeIndexing,
  authorization: MiddlewareHandler<AuthorizationEnv>,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  return new Hono().onError(knowledgeErrorHandler).put(
    '/knowledge/indexingSettings',
    authenticate,
    authorization,
    requireIndexingAccess('configure'),
    describeRoute({
      tags,
      summary: 'Replace global Knowledge index settings',
      operationId: 'knowledgeReplaceIndexingSettings',
      description:
        'A non-null configuration acknowledges reindexing all spaces and possible model costs. A receipt confirms durable acceptance, not completion.',
      responses: {
        200: dataResponse(KnowledgeIndexingReceiptSchema),
        ...apiErrorResponses,
        ...indexingPrecondition,
        ...indexingConflicts,
        413: apiErrorResponse(413),
      },
    }),
    indexingBodyLimit,
    apiValidator('json', SaveIndexingBody),
    async (c) =>
      c.json({ data: await service.save(c.get('authz'), c.req.valid('json')) }),
  );
}

const knowledgeReplaceIndexingSettings: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    if (
      !container.has(authorizationToken) ||
      !container.has(knowledgeIndexingToken)
    )
      return new Hono();
    const { authenticate } = await knowledgeRouteContext(container);
    return knowledgeReplaceIndexingSettingsRoute(
      container.resolve(knowledgeIndexingToken),
      container.resolve(authorizationToken).middleware(),
      authenticate,
    );
  });

export default knowledgeReplaceIndexingSettings;
