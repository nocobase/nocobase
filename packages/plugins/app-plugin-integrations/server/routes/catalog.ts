import type { AuthorizationEnv } from '@nocobase/app-plugin-authorization/server';
import {
  apiErrorResponses,
  apiValidator,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';
import { createMiddleware } from 'hono/factory';

import { INTEGRATIONS_SETTINGS } from '../constants.js';
import type { IntegrationCatalog } from '../services/catalog.js';
import {
  CatalogQuery,
  IntegrationCatalogEntrySchema,
  IntegrationCatalogMetaSchema,
} from './schemas.js';

export interface CatalogRoutesOptions {
  readonly authenticate: MiddlewareHandler;
  readonly authorization: MiddlewareHandler;
  readonly catalog: IntegrationCatalog;
  /** `app.publicOrigin`, when the application configures it. */
  readonly publicOrigin: () => string | null;
  readonly publicBasePath: () => string;
}

/**
 * `GET /api/integrations/catalog`: the integration cards the application's plugins declare in their manifests, with
 * whether each plugin is enabled and what enables it. Behind the `integrations` settings item `read`.
 */
export function createCatalogRoutes(
  options: CatalogRoutesOptions,
): Hono<AuthorizationEnv> {
  const read = createMiddleware<AuthorizationEnv>(async (context, next) => {
    await context.get('authz').require({
      resource: { type: 'settings', id: INTEGRATIONS_SETTINGS },
      action: 'read',
    });
    await next();
  });
  return new Hono<AuthorizationEnv>().get(
    '/integrations/catalog',
    options.authenticate,
    options.authorization,
    read,
    describeRoute({
      tags: ['Integrations'],
      summary: 'List the integration cards the plugins declare',
      operationId: 'integrationsListCatalog',
      description:
        "Reads `nocobase.integrations` from the manifest of every plugin the application declares or registers, the way the Plugins page reads plugins, so a plugin that is installed but not registered still has its card with the command that enables it. The icon is the SVG the manifest names and the prompt the Markdown it names per locale, read only from inside the plugin's package. Requires the `integrations` settings item `read`.",
      responses: {
        '200': listResponse(
          IntegrationCatalogEntrySchema,
          IntegrationCatalogMetaSchema,
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', CatalogQuery),
    async (context) => {
      const { client } = context.req.valid('query');
      const { data, meta } = await options.catalog.list(
        client === undefined
          ? undefined
          : Array.isArray(client)
            ? client
            : [client],
      );
      return context.json({
        data,
        meta: {
          ...meta,
          total: data.length,
          publicOrigin: options.publicOrigin(),
          publicBasePath: options.publicBasePath(),
        },
      });
    },
  );
}
