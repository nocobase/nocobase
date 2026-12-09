import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  auditOperationName,
  submitSettingsMutation,
  requireSettings,
  AUTHORIZATION_API_TAGS as tags,
  CreatePermissionSetBody,
  PermissionSetSchema,
  authorizationToken,
  requireAuthorization,
  settingsGuard,
  settingsRouteError,
  settingsSubmission,
  summarize,
  validateGrants,
  validateWriteGrants,
  permissionSetInput,
  setsCollection,
  protectedDescription,
  PERMISSION_SETS_SETTINGS,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import { auditRecordKey, describeAudit } from '@nocobase/audit';
import { z } from 'zod';
import {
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
      requireAuthorization(container),
      settingsSubmission(container),
      describeAudit({
        operationName: auditOperationName('createPermissionSet'),
        action: 'create',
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
      settingsGuard(PERMISSION_SETS_SETTINGS, 'create'),
      describeRoute({
        tags,
        summary: 'Create a Permission Set',
        operationId: 'authorizationCreatePermissionSet',
        description: `A grant the registered resource types do not accept answers \`400\` with reason \`INVALID_AUTHORIZATION_INPUT\`, naming each offending field where it can. ${protectedDescription} Requires \`settings:authorization.permission-sets\` \`create\`.`,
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
        const data = await submitSettingsMutation(
          input,
          async (transaction) => {
            const bound = transaction ? api.withTransaction(transaction) : api;
            return summarize(bound, await bound.create(input));
          },
          () =>
            requireSettings(
              context.var.authz,
              PERMISSION_SETS_SETTINGS,
              'read',
            ),
        );
        return context.json({ data }, 201);
      },
    );
  });

export default authorizationCreatePermissionSet;
