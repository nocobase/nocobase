import { checkDelegation } from '../../grant-ceiling.js';
import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  auditOperationName,
  AUTHORIZATION_ERROR_DOMAIN,
  AUTHORIZATION_API_TAGS as tags,
  AssignmentParams,
  authorizationToken,
  requireRoleAuthorization,
  roleGuard,
  PERMISSION_SETS_SETTINGS,
  settingsRouteError,
  setsCollection,
  assignmentsCollection,
  protectedDescription,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import { describeAudit } from '@nocobase/audit';
import {
  cliRoute,
  ApiError,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  describeRoute,
  emptyResponse,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const authorizationRevokePermissionSetAssignment: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const host = container.resolve(authorizationToken);
    const api = host.permissionSets;

    return new Hono().onError(settingsRouteError()).delete(
      '/authorization/permissionSets/:key/assignments/:assignmentId',
      requireRoleAuthorization(container),

      describeAudit({
        operationName: auditOperationName('unassignPermissionSet'),
        action: 'assign',
        // Audit entries keep the name they have always had, so their history reads as one.
        resource: `settings:${PERMISSION_SETS_SETTINGS}`,
        target: (context) => ({
          source: { collection: setsCollection, key: context.req.param('key') },
          targets: [
            {
              collection: assignmentsCollection,
              key: context.req.param('assignmentId'),
            },
          ],
        }),
      }),
      roleGuard('assign'),
      describeRoute({
        security: credentialRouteSecurity,
        ...cliRoute({ action: 'authorization.roles/assign' }),
        tags,
        summary: 'Revoke an assignment of a Permission Set',
        operationId: 'authorizationRevokePermissionSetAssignment',
        description: `Revoking the last assignment of a set the application must keep in use answers \`400 FAILED_PRECONDITION\` with reason \`LAST_ASSIGNMENT\`. ${protectedDescription} Requires \`resource:authorization.roles\` \`assign\`.`,
        responses: {
          204: emptyResponse('The assignment was revoked.'),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'The set must keep at least one assignment (`LAST_ASSIGNMENT`), or its protection forbids revoking it (`PROTECTED_PERMISSION_SET`).',
          ),
          404: apiErrorResponse(
            404,
            'The Permission Set has no assignment with this id (`ASSIGNMENT_NOT_FOUND`).',
          ),
        },
      }),
      apiValidator('param', AssignmentParams),
      async (context) => {
        const { key, assignmentId } = context.req.valid('param');
        const assignment = (await api.listAssignments(key)).find(
          (item) => item.id === assignmentId,
        );
        if (!assignment)
          throw new ApiError({
            status: 'NOT_FOUND',
            reason: 'ASSIGNMENT_NOT_FOUND',
            domain: AUTHORIZATION_ERROR_DOMAIN,
            message: `Assignment ${assignmentId} of Permission Set ${key} was not found.`,
          });
        api.assertWritable(key, 'revoke');
        await checkDelegation(
          host,
          context.var.authz,
          [],
          [],
          api.protection(key)?.unrestricted,
        );
        await api.revoke(assignmentId);
        return context.body(null, 204);
      },
    );
  });

export default authorizationRevokePermissionSetAssignment;
