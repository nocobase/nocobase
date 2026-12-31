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
  KnowledgeIndexingSettingsSchema,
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
      security: credentialRouteSecurity,
      ...cliRoute({
        command: 'kb indexing settings get',
        action: 'kb.indexing/read',
      }),
      description: 'Requires kb.indexing/read.',
      responses: {
        200: dataResponse(KnowledgeIndexingSettingsSchema),
        ...apiErrorResponses,
      },
    }),
    async (c) => c.json({ data: await service.settings(c.get('authz')) }),
  );
}

const knowledgeGetIndexingSettings: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    if (
      !container.has(authorizationToken) ||
      !container.has(knowledgeIndexingToken)
    )
      return new Hono();

    return knowledgeGetIndexingSettingsRoute(
      container.resolve(knowledgeIndexingToken),
      container.resolve(authorizationToken).middleware(),
      container.resolve(authenticationToken).required({ scopedKeys: true }),
    );
  });

export default knowledgeGetIndexingSettings;
