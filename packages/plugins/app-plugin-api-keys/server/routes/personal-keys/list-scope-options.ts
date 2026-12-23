import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  scopedApiKeysToken,
  KeyScopeOptionsSchema,
  handleApiKeysRouteError,
  identity,
  keyManagementSecurity,
  personalKeyGuards,
  tags,
  personalKeyAccess,
  userId,
} from '@nocobase/app-plugin-api-keys/server/route-kit';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import {
  apiErrorResponses,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const apiKeysListScopeOptions: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const router = new Hono();
    if (!container.has(authenticationToken)) return router;
    const keys = container.resolve(scopedApiKeysToken);
    return router.onError(handleApiKeysRouteError).get(
      '/apiKeys/scopeOptions',
      personalKeyGuards(container),
      describeRoute({
        security: keyManagementSecurity,
        tags,
        summary: 'List what a scoped key may be limited to',
        operationId: 'apiKeysListScopeOptions',
        deprecated: true,
        ...cliRoute({
          identities: ['person'],
          command: 'api-key scope-options',
        }),
        description: `Deprecated: read \`GET /api/apiKeys/grantable\`. ${personalKeyAccess}`,
        responses: {
          200: dataResponse(KeyScopeOptionsSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) =>
        context.json({
          data: {
            ...(await keys.scopeOptions(
              userId(context),
              await identity(context, keys),
            )),
            mayCreate: await keys.mayCreateOwn(userId(context)),
          },
        }),
    );
  });

export default apiKeysListScopeOptions;
