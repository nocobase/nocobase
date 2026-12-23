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
  systemKeyNotFound,
  tags,
  manageAccess,
  CreatedSystemKeySchema,
  IdentityParams,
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

const apiKeysRotateSystemKey: AppApiRouteContribution<AppPluginApplication> =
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
      '/systemApiKeys/:identityId/rotate',
      keyAdministrationGuards(container),
      access('manage'),
      describeAudit({
        operationName: auditOperationName('rotateSystemKey'),
        resource: 'apikey',
        captureBody: false,
        target: (context) => ({
          collection: 'apiKeySystemKeys',
          key: context.req.param('identityId'),
        }),
        resolveTargets: ({ response }, context) => ({
          source: {
            collection: 'apiKeySystemKeys',
            key: context.req.param('identityId'),
          },
          targets: [
            {
              collection: 'apikey',
              key: auditRecordKey(response, 'data', 'key', 'id'),
            },
          ],
        }),
      }),
      describeRoute({
        security: keyManagementSecurity,
        ...cliRoute({
          command: 'api-key system rotate',
          action: 'apiKeys/manage',
          args: ['identityId'],
          confirm: 'Rotate this key? The old secret stops working.',
        }),
        tags,
        summary: 'Rotate a system key',
        operationId: 'apiKeysRotateSystemKey',
        description: `${manageAccess} A new value; the old one stops at once, and the identity, name, permissions and activity stay.`,
        responses: {
          200: dataResponse(CreatedSystemKeySchema),
          ...apiErrorResponses,
          404: systemKeyNotFound,
        },
      }),
      apiValidator('param', IdentityParams),
      async (context) => {
        context.header('Cache-Control', 'no-store');
        return context.json({
          data: await systemKeys.rotate(
            context.req.valid('param').identityId,
            userId(context),
            { identity: await identity(context, keys) },
          ),
        });
      },
    );
  });

export default apiKeysRotateSystemKey;
