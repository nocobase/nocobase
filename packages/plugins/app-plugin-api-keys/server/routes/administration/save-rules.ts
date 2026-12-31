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
  manageAccess,
  readRulesView,
  RulesInput,
  RulesSavedSchema,
  updateRules,
  userId,
} from '@nocobase/app-plugin-api-keys/server/route-kit';
import { describeAudit } from '@nocobase/audit';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  apiErrorResponse,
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
    return router
      .onError(async (error, context) =>
        handleApiKeysRouteError(
          (await config.toApiError?.(error)) ?? error,
          context,
        ),
      )
      .patch(
        '/apiKeys/rules',
        keyAdministrationGuards(container),
        access('manage'),
        describeRoute({
          security: keyManagementSecurity,
          ...cliRoute({
            command: 'api-key rules update',
            action: 'apiKeys/manage',
            bodyFile: 'file',
          }),
          tags,
          summary: 'Change the rules for API keys',
          operationId: 'apiKeysSaveRules',
          description: `${manageAccess} Saves the rules given to the application's configuration store, over \`config.yml\`; rules left out stay as they are. \`null\` days mean no limit or off. \`restore\` removes the values saved here, for every rule (\`true\`) or the ones named, so \`config.yml\` or the defaults apply again. They apply at once to keys made or rotated afterwards. \`change.takesEffect\` is \`shadowed\` while an environment variable keeps a value in use.`,
          responses: {
            200: dataResponse(
              RulesSavedSchema,
              'The rules after the change, and what it changed.',
            ),
            ...apiErrorResponses,
            400: apiErrorResponse(
              400,
              'A value is out of range (`CONFIG_INVALID`), the deployment locks a rule (`CONFIG_PATH_NOT_WRITABLE`), the application saves no settings at runtime (`CONFIG_STORE_DISABLED`, `API_KEY_RULES_READ_ONLY`), or a rule is both changed and restored (`INVALID_RULES`).',
            ),
            409: apiErrorResponse(
              409,
              'Someone else changed the configuration first (`CONFIG_REVISION_CONFLICT`); read it again and resubmit.',
            ),
          },
        }),
        // The configuration records the change itself, without values.
        describeAudit(false),
        apiValidator('json', RulesInput),
        async (context) => {
          const change = await updateRules(
            config,
            context.req.valid('json'),
            userId(context),
          );
          return context.json({
            data: { rules: readRulesView(config, true), change },
          });
        },
      );
  });

export default apiKeysSaveRules;
