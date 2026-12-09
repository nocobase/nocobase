import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  auditOperationName,
  submitSettingsMutation,
  requireSettings,
  AUTHORIZATION_API_TAGS as tags,
  PermissionSetParams,
  authorizationToken,
  requireAuthorization,
  settingsGuard,
  settingsRouteError,
  settingsSubmission,
  notFound,
  setsCollection,
  protectedDescription,
  PERMISSION_SETS_SETTINGS,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import { describeAudit } from '@nocobase/audit';
import { z } from 'zod';
import {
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
      requireAuthorization(container),
      settingsSubmission(container),
      describeAudit({
        operationName: auditOperationName('deletePermissionSet'),
        action: 'delete',
        resource: `settings:${PERMISSION_SETS_SETTINGS}`,
        target: (context) => ({
          collection: setsCollection,
          key: context.req.param('key'),
        }),
      }),
      settingsGuard(PERMISSION_SETS_SETTINGS, 'delete'),
      describeRoute({
        tags,
        summary: 'Delete a Permission Set',
        operationId: 'authorizationDeletePermissionSet',
        description: `${protectedDescription} Requires \`settings:authorization.permission-sets\` \`delete\`.`,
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
          () =>
            requireSettings(
              context.var.authz,
              PERMISSION_SETS_SETTINGS,
              'read',
            ),
        );
        return context.body(null, 204);
      },
    );
  });

export default authorizationDeletePermissionSet;
