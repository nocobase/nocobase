import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  auditOperationName,
  type ApiKeysConfig,
  memberApiKeysToken,
  scopedApiKeysToken,
  access,
  handleApiKeysRouteError,
  keyRouteGuards,
  tags,
  manageAccess,
  RulesSchema,
  RulesInput,
  userId,
} from '@nocobase/app-plugin-api-keys/server/route-kit';
import { describeAudit } from '@nocobase/audit';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  apiErrorResponses,
  apiValidator,
  dataResponse,
  cliRoute,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const apiKeysSaveRules: AppApiRouteContribution<AppPluginApplication> =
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
    return router.onError(handleApiKeysRouteError).put(
      '/apiKeys/rules',
      keyRouteGuards(container),
      access('manage'),
      describeAudit({
        operationName: auditOperationName('updateRules'),
        resource: 'settings:apiKeys',
        target: () => ({ collection: 'apiKeyRules', key: 'default' }),
      }),
      describeRoute({
        ...cliRoute(false),
        tags,
        summary: 'Save the rules for API keys',
        operationId: 'apiKeysSaveRules',
        description: `${manageAccess} They act on keys made or rotated afterwards; idle disabling acts on every key, counting idle time from now (\`INVALID_RULES\` for values out of range).`,
        responses: { 200: dataResponse(RulesSchema), ...apiErrorResponses },
      }),
      apiValidator('json', RulesInput),
      async (context) =>
        context.json({
          data: await keys.setRules(context.req.valid('json'), userId(context)),
        }),
    );
  });

export default apiKeysSaveRules;
