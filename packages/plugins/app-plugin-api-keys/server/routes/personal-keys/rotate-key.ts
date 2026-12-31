import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  auditOperationName,
  scopedApiKeysToken,
  ApiKeyParams,
  CreatedApiKeySchema,
  handleApiKeysRouteError,
  identity,
  keyManagementSecurity,
  personalKeyGuards,
  mayCreate,
  tags,
  personalKeyAccess,
  keyNotFound,
  creationForbidden,
  userId,
} from '@nocobase/app-plugin-api-keys/server/route-kit';
import { auditRecordKey, describeAudit } from '@nocobase/audit';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import {
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const apiKeysRotateKey: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const router = new Hono();
    if (!container.has(authenticationToken)) return router;
    const keys = container.resolve(scopedApiKeysToken);
    return router.onError(handleApiKeysRouteError).post(
      '/apiKeys/:keyId/rotate',
      personalKeyGuards(container),
      describeAudit({
        operationName: auditOperationName('rotatePersonalKey'),
        resource: 'apikey',
        captureBody: false,
        resolveTargets: ({ response }, context) => {
          const key = auditRecordKey(response, 'data', 'key', 'id');
          return key === undefined
            ? undefined
            : {
                source: {
                  collection: 'apikey',
                  key: context.req.param('keyId'),
                },
                targets: [{ collection: 'apikey', key }],
              };
        },
        target: (context) => ({
          collection: 'apikey',
          key: context.req.param('keyId'),
        }),
      }),
      mayCreate(keys),
      describeRoute({
        security: keyManagementSecurity,
        tags,
        summary: 'Rotate an API key',
        operationId: 'apiKeysRotateKey',
        ...cliRoute({
          identities: ['person'],
          command: 'api-key rotate',
          flags: { keyId: { name: 'key' } },
          confirm: 'Rotate this key? The old secret stops working.',
        }),
        description: `${personalKeyAccess} Replaces the key with a new secret, keeping its name, scope and lifetime; the old secret stops working.`,
        responses: {
          200: dataResponse(CreatedApiKeySchema),
          ...apiErrorResponses,
          403: creationForbidden,
          404: keyNotFound,
        },
      }),
      apiValidator('param', ApiKeyParams),
      async (context) => {
        context.header('Cache-Control', 'no-store');
        return context.json({
          data: await keys.rotate(
            userId(context),
            context.req.valid('param').keyId,
            await identity(context, keys),
          ),
        });
      },
    );
  });

export default apiKeysRotateKey;
