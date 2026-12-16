import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  auditOperationName,
  scopedApiKeysToken,
  ApiKeyParams,
  handleApiKeysRouteError,
  keyRouteGuards,
  tags,
  signInOnly,
  keyNotFound,
  userId,
} from '@nocobase/app-plugin-api-keys/server/route-kit';
import { describeAudit } from '@nocobase/audit';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import {
  apiErrorResponses,
  apiValidator,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  emptyResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const apiKeysRevokeKey: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const router = new Hono();
    if (!container.has(authenticationToken)) return router;
    const keys = container.resolve(scopedApiKeysToken);
    return router.onError(handleApiKeysRouteError).delete(
      '/apiKeys/:keyId',
      keyRouteGuards(container),
      describeAudit({
        operationName: auditOperationName('revokePersonalKey'),
        resource: 'apikey',
        target: (context) => ({
          collection: 'apikey',
          key: context.req.param('keyId'),
        }),
      }),
      describeRoute({
        tags,
        summary: 'Revoke an API key',
        operationId: 'apiKeysRevokeKey',
        ...cliRoute({
          command: 'api-key delete',
          flags: { keyId: { name: 'key' } },
          confirm: 'Revoke this key? Whatever uses it stops working.',
        }),
        description: signInOnly,
        responses: {
          204: emptyResponse('The key was revoked.'),
          ...apiErrorResponses,
          404: keyNotFound,
        },
      }),
      apiValidator('param', ApiKeyParams),
      async (context) => {
        await keys.revoke(userId(context), context.req.valid('param').keyId);
        return context.body(null, 204);
      },
    );
  });

export default apiKeysRevokeKey;
