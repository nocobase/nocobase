import { type AuthorizationEnv } from '@nocobase/authorization/core';
import {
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
  KnowledgeIndexingSettingsSchema,
  knowledgeRouteContext,
  knowledgeIndexingToken,
  requireIndexingAccess,
} from '@nocobase/app-plugin-knowledge/server/route-kit';
import type { KnowledgeIndexing } from '@nocobase/app-plugin-knowledge/server/indexing';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Registers this indexing operation with its settings permission. */
export function knowledgeGetIndexingSettingsRoute(
  service: KnowledgeIndexing,
  authorization: MiddlewareHandler<AuthorizationEnv>,
  authenticate: MiddlewareHandler<AuthEnv> = (_context, next) => next(),
): Hono {
  return new Hono().onError(knowledgeErrorHandler).get(
    '/knowledge/indexingSettings',
    authenticate,
    authorization,
    requireIndexingAccess('read'),
    describeRoute({
      tags,
      summary: 'Read global Knowledge index settings',
      operationId: 'knowledgeGetIndexingSettings',
      responses: {
        200: dataResponse(KnowledgeIndexingSettingsSchema),
        ...apiErrorResponses,
      },
    }),
    async (c) => c.json({ data: await service.settings(c.get('authz')) }),
  );
}

const knowledgeGetIndexingSettings: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async ({ container }) => {
    if (
      !container.has(authorizationToken) ||
      !container.has(knowledgeIndexingToken)
    )
      return new Hono();
    const { authenticate } = await knowledgeRouteContext(container);
    return knowledgeGetIndexingSettingsRoute(
      container.resolve(knowledgeIndexingToken),
      container.resolve(authorizationToken).middleware(),
      authenticate,
    );
  });

export default knowledgeGetIndexingSettings;
