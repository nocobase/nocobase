import { checkDelegation } from '../../grant-ceiling.js';
import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  auditOperationName,
  submitSettingsMutation,
  AUTHORIZATION_API_TAGS as tags,
  CreatePermissionSetBody,
  PermissionSetSchema,
  authorizationToken,
  requireRoleAuthorization,
  roleGuard,
  PERMISSION_SETS_SETTINGS,
  ROLE_ACTIONS,
  settingsRouteError,
  settingsSubmission,
  summarize,
  validateGrants,
  validateWriteGrants,
  permissionSetInput,
  setsCollection,
  protectedDescription,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import { auditRecordKey, describeAudit } from '@nocobase/audit';
import { z } from 'zod';
import {
  cliRoute,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const authorizationCreatePermissionSet: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const host = container.resolve(authorizationToken);
    const api = host.permissionSets;

    return new Hono().onError(settingsRouteError()).post(
      '/authorization/permissionSets',
      requireRoleAuthorization(container),
      settingsSubmission(container),
      describeAudit({
        operationName: auditOperationName('createPermissionSet'),
        action: 'create',
        // Audit entries keep the name they have always had, so their history reads as one.
        resource: `settings:${PERMISSION_SETS_SETTINGS}`,
        target: (context) => ({
          collection: setsCollection,
          key: context.req.param('key'),
        }),
        resolveTargets: ({ response }, context) => {
          const previous = context.req.param('key');
          const key = auditRecordKey(response, 'data', 'key') ?? previous;
          return {
            source:
              previous && previous !== key
                ? { collection: setsCollection, key: previous }
                : undefined,
            targets: [{ collection: setsCollection, key }],
          };
        },
      }),
      roleGuard('create'),
      describeRoute({
        security: credentialRouteSecurity,
        ...cliRoute({ action: 'authorization.roles/create' }),
        tags,
        summary: 'Create a Permission Set',
        operationId: 'authorizationCreatePermissionSet',
        description: `A grant the registered resource types do not accept answers \`400\` with reason \`INVALID_AUTHORIZATION_INPUT\`, naming each offending field where it can. ${protectedDescription} Requires \`resource:authorization.roles\` \`create\`.`,
        responses: {
          201: dataResponse(PermissionSetSchema, 'The created Permission Set.'),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'A grant the registered resource types do not accept (`INVALID_AUTHORIZATION_INPUT`), or the set’s protection forbids creating it (`PROTECTED_PERMISSION_SET`).',
          ),
          409: apiErrorResponse(
            409,
            'A Permission Set with this key already exists (`PERMISSION_SET_CONFLICT`).',
          ),
        },
      }),
      apiValidator(
        'header',
        z.object({
          'idempotency-key': z
            .string()
            .optional()
            .describe(
              'Required when operation receipts are strict; reuse the original key and input when retrying.',
            ),
        }),
      ),
      apiValidator('json', CreatePermissionSetBody),
      async (context) => {
        const input = permissionSetInput(context.req.valid('json'));
        validateGrants(host, input);
        await validateWriteGrants(host, input.grants);
        api.assertWritable(input.key, 'create');
        await checkDelegation(host, context.var.authz, input.grants);
        const data = await submitSettingsMutation(
          input,
          async (transaction) => {
            const bound = transaction ? api.withTransaction(transaction) : api;
            return summarize(bound, await bound.create(input));
          },
          () => context.var.authz.require(ROLE_ACTIONS.view),
        );
        return context.json({ data }, 201);
      },
    );
  });

export default authorizationCreatePermissionSet;
