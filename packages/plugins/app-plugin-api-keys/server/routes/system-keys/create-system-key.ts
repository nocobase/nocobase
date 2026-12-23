import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  auditOperationName,
  type ApiKeysConfig,
  systemApiKeysToken,
  access,
  handleApiKeysRouteError,
  keyAdministrationGuards,
  identity,
  keyManagementSecurity,
  scopedApiKeysToken,
  tags,
  manageAccess,
  CreatedSystemKeySchema,
  CreateSystemKeyBody,
  userId,
} from '@nocobase/app-plugin-api-keys/server/route-kit';
import { auditRecordKey, describeAudit } from '@nocobase/audit';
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

const apiKeysCreateSystemKey: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const router = new Hono();
    if (
      !container.has(authenticationToken) ||
      !container.has(authorizationToken) ||
      !container.has(systemApiKeysToken) ||
      config.get<ApiKeysConfig>('apiKeys')?.systemApiKeyRoutes === false
    )
      return router;
    const systemKeys = container.resolve(systemApiKeysToken);
    const keys = container.resolve(scopedApiKeysToken);
    return router.onError(handleApiKeysRouteError).post(
      '/systemApiKeys',
      keyAdministrationGuards(container),
      access('manage'),
      describeAudit({
        operationName: auditOperationName('createSystemKey'),
        resource: 'apikey',
        target: () => ({ collection: 'apikey' }),
        captureBody: false,
        resolveTargets: ({ response }) => ({
          collection: 'apikey',
          key: auditRecordKey(response, 'data', 'key', 'id'),
        }),
      }),
      describeRoute({
        security: keyManagementSecurity,
        ...cliRoute({
          command: 'api-key system create',
          action: 'apiKeys/manage',
          bodyFile: 'file',
        }),
        tags,
        summary: 'Create a system key',
        operationId: 'apiKeysCreateSystemKey',
        description: `${manageAccess} Creates the key's own service account and gives it permissions the caller holds (\`KEY_SCOPE_EXCEEDS_YOURS\`), never an action a person's only (\`KEY_ACTION_HUMAN_ONLY\`), and record scopes of every record or chosen ones (\`SYSTEM_KEY_SCOPE\`). The secret is in this response only.`,
        responses: {
          201: dataResponse(CreatedSystemKeySchema, 'The created key.'),
          ...apiErrorResponses,
        },
      }),
      apiValidator('json', CreateSystemKeyBody),
      async (context) => {
        context.header('Cache-Control', 'no-store');
        return context.json(
          {
            data: await systemKeys.create(
              userId(context),
              context.req.valid('json'),
              null,
              { identity: await identity(context, keys) },
            ),
          },
          201,
        );
      },
    );
  });

export default apiKeysCreateSystemKey;
