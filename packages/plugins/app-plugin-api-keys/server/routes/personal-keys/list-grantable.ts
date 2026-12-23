import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  scopedApiKeysToken,
  GrantablePermissionsSchema,
  handleApiKeysRouteError,
  personalKeyGuards,
  identity,
  tags,
  keyManagementSecurity,
  personalKeyAccess,
  userId,
} from '@nocobase/app-plugin-api-keys/server/route-kit';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import {
  apiErrorResponses,
  dataResponse,
  cliRoute,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const apiKeysListGrantable: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const router = new Hono();
    if (!container.has(authenticationToken)) return router;
    const keys = container.resolve(scopedApiKeysToken);
    return router.onError(handleApiKeysRouteError).get(
      '/apiKeys/grantable',
      personalKeyGuards(container),
      describeRoute({
        security: keyManagementSecurity,
        tags,
        summary: 'List what I may give a key',
        operationId: 'apiKeysListGrantable',
        ...cliRoute({ identities: ['person'], hidden: true }),
        description: `${personalKeyAccess} The actions the caller holds today, those no key may hold marked with the reason, and the templates resolved to what the caller holds.`,
        responses: {
          200: dataResponse(GrantablePermissionsSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) =>
        context.json({
          data: await keys.grantable(
            userId(context),
            await identity(context, keys),
          ),
        }),
    );
  });

export default apiKeysListGrantable;
