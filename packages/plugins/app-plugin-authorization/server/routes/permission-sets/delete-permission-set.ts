import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  auditOperationName,
  submitSettingsMutation,
  AUTHORIZATION_API_TAGS as tags,
  PermissionSetParams,
  authorizationToken,
  requireRoleAuthorization,
  roleGuard,
  PERMISSION_SETS_SETTINGS,
  ROLE_ACTIONS,
  settingsRouteError,
  settingsSubmission,
  notFound,
  setsCollection,
  protectedDescription,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import { describeAudit } from '@nocobase/audit';
import { z } from 'zod';
import {
  cliRoute,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  describeRoute,
  emptyResponse,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const authorizationDeletePermissionSet: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const host = container.resolve(authorizationToken);
    const api = host.permissionSets;

    return new Hono().onError(settingsRouteError()).delete(
      '/authorization/permissionSets/:key',
      requireRoleAuthorization(container),
      settingsSubmission(container),
      describeAudit({
        operationName: auditOperationName('deletePermissionSet'),
        action: 'delete',
        // Audit entries keep the name they have always had, so their history reads as one.
        resource: `settings:${PERMISSION_SETS_SETTINGS}`,
        target: (context) => ({
          collection: setsCollection,
          key: context.req.param('key'),
        }),
      }),
      roleGuard('delete'),
      describeRoute({
        security: credentialRouteSecurity,
        ...cliRoute({ action: 'authorization.roles/delete' }),
        tags,
        summary: 'Delete a Permission Set',
        operationId: 'authorizationDeletePermissionSet',
        description: `${protectedDescription} Requires \`resource:authorization.roles\` \`delete\`.`,
        responses: {
          204: emptyResponse('The Permission Set was deleted.'),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'The set’s protection forbids deleting it (`PROTECTED_PERMISSION_SET`).',
          ),
          404: apiErrorResponse(
            404,
            'The Permission Set does not exist (`PERMISSION_SET_NOT_FOUND`).',
          ),
        },
      }),
      apiValidator('param', PermissionSetParams),
      apiValidator(
        'header',
        z.object({ 'idempotency-key': z.string().optional() }),
      ),
      async (context) => {
        const { key } = context.req.valid('param');
        api.assertWritable(key, 'delete');
        await submitSettingsMutation(
          { key },
          async (transaction) => {
            const bound = transaction ? api.withTransaction(transaction) : api;
            if (!(await bound.get(key))) throw notFound(key);
            await bound.delete(key);
            return null;
          },
          () => context.var.authz.require(ROLE_ACTIONS.view),
        );
        return context.body(null, 204);
      },
    );
  });

export default authorizationDeletePermissionSet;
