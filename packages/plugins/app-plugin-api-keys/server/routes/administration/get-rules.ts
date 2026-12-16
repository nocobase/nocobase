import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  type ApiKeysConfig,
  memberApiKeysToken,
  scopedApiKeysToken,
  access,
  handleApiKeysRouteError,
  keyRouteGuards,
  tags,
  readAccess,
  RulesSchema,
} from '@nocobase/app-plugin-api-keys/server/route-kit';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  apiErrorResponses,
  dataResponse,
  cliRoute,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const apiKeysGetRules: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const router = new Hono();
    if (
      !container.has(authenticationToken) ||
      !container.has(authorizationToken) ||
      !container.has(memberApiKeysToken) ||
      config.get<ApiKeysConfig>('apiKeys')?.keyAdministrationRoutes === false
    )
      return router;
    const keys = container.resolve(scopedApiKeysToken);
    return router.onError(handleApiKeysRouteError).get(
      '/apiKeys/rules',
      keyRouteGuards(container),
      access('read'),
      describeRoute({
        ...cliRoute(false),
        tags,
        summary: 'Get the rules for API keys',
        operationId: 'apiKeysGetRules',
        description: `${readAccess} The rules as they apply now: the saved ones, or the application's configuration (\`saved: false\`).`,
        responses: { 200: dataResponse(RulesSchema), ...apiErrorResponses },
      }),
      async (context) => context.json({ data: await keys.rules() }),
    );
  });

export default apiKeysGetRules;
