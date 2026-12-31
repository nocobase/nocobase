import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  auditOperationName,
  type ApiKeysConfig,
  memberApiKeysToken,
  access,
  handleApiKeysRouteError,
  keyAdministrationGuards,
  keyManagementSecurity,
  tags,
  manageAccess,
  MemberKeyParams,
} from '@nocobase/app-plugin-api-keys/server/route-kit';
import { describeAudit } from '@nocobase/audit';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  emptyResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const apiKeysRevokeMemberKey: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const router = new Hono();
    if (
      !container.has(authenticationToken) ||
      !container.has(authorizationToken) ||
      !container.has(memberApiKeysToken) ||
      config.get<ApiKeysConfig>('apiKeys')?.keyAdministrationRoutes === false
    )
      return router;
    const members = container.resolve(memberApiKeysToken);
    return router.onError(handleApiKeysRouteError).delete(
      '/apiKeys/members/:keyId',
      keyAdministrationGuards(container),
      access('manage'),
      describeAudit({
        operationName: auditOperationName('revokeMemberKey'),
        resource: 'apikey',
        target: (context) => ({
          collection: 'apikey',
          key: context.req.param('keyId'),
        }),
      }),
      describeRoute({
        security: keyManagementSecurity,
        ...cliRoute({
          command: 'api-key member revoke',
          action: 'apiKeys/manage',
          args: ['keyId'],
          confirm: 'Revoke this key? Whatever uses it stops working.',
        }),
        tags,
        summary: "Revoke a member's personal key",
        operationId: 'apiKeysRevokeMemberKey',
        description: `${manageAccess} Revokes the key; whatever uses it stops at once.`,
        responses: {
          204: emptyResponse('The key was revoked.'),
          ...apiErrorResponses,
          404: apiErrorResponse(
            404,
            'No member key with this id (`KEY_NOT_FOUND`).',
          ),
        },
      }),
      apiValidator('param', MemberKeyParams),
      async (context) => {
        await members.revoke(context.req.valid('param').keyId);
        return context.body(null, 204);
      },
    );
  });

export default apiKeysRevokeMemberKey;
