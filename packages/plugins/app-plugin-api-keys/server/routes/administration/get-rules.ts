import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  type ApiKeysConfig,
  memberApiKeysToken,
  access,
  handleApiKeysRouteError,
  keyAdministrationGuards,
  keyManagementSecurity,
  tags,
  readAccess,
  readRulesView,
  canManageApiKeys,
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
    return router.onError(handleApiKeysRouteError).get(
      '/apiKeys/rules',
      keyAdministrationGuards(container),
      access('read'),
      describeRoute({
        security: keyManagementSecurity,
        ...cliRoute({
          command: 'api-key rules get',
          action: 'apiKeys/read',
        }),
        tags,
        summary: 'Get the rules for API keys',
        operationId: 'apiKeysGetRules',
        description: `${readAccess} The rules as they apply now, from the application's configuration (\`apiKeys\`): \`null\` days mean no limit or off. \`fields\` says where each rule comes from (a default, \`config.yml\`, an environment variable or a value saved from the settings page) and whether the caller can change it with \`PATCH /api/apiKeys/rules\`; \`configuration\` gives the revision to save over.`,
        responses: { 200: dataResponse(RulesSchema), ...apiErrorResponses },
      }),
      async (context) =>
        context.json({
          data: readRulesView(config, await canManageApiKeys(context)),
        }),
    );
  });

export default apiKeysGetRules;
