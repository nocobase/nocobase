import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  auditOperationName,
  submitSettingsMutation,
  AUTHORIZATION_API_TAGS as tags,
  PermissionSetParams,
  PermissionSetSchema,
  UpdatePermissionSetBody,
  authorizationToken,
  requireRoleAuthorization,
  roleGuard,
  checkDelegation,
  PERMISSION_SETS_SETTINGS,
  ROLE_ACTIONS,
  settingsRouteError,
  settingsSubmission,
  notFound,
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
import { PermissionSetProtectedError } from '@nocobase/authorization/permission-sets';
import { Hono } from 'hono';

const authorizationUpdatePermissionSet: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const host = container.resolve(authorizationToken);
    const api = host.permissionSets;

    return new Hono().onError(settingsRouteError()).patch(
      '/authorization/permissionSets/:key',
      requireRoleAuthorization(container),
      settingsSubmission(container),
      describeAudit({
        operationName: auditOperationName('updatePermissionSet'),
        action: 'update',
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
      roleGuard('edit'),
      describeRoute({
        security: credentialRouteSecurity,
        ...cliRoute({ action: 'authorization.roles/edit' }),
        tags,
        summary: 'Update a Permission Set',
        operationId: 'authorizationUpdatePermissionSet',
        description: `Changes only the fields the body names: \`key\` renames the set, \`title: null\` clears its title and \`grants\` replaces every grant. A protected set cannot be renamed. ${protectedDescription} Requires \`resource:authorization.roles\` \`edit\`.`,
        responses: {
          200: dataResponse(PermissionSetSchema),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'A grant the registered resource types do not accept (`INVALID_AUTHORIZATION_INPUT`), or the set’s protection forbids the change (`PROTECTED_PERMISSION_SET`).',
          ),
          404: apiErrorResponse(
            404,
            'The Permission Set does not exist (`PERMISSION_SET_NOT_FOUND`).',
          ),
          409: apiErrorResponse(
            409,
            'Another Permission Set already uses the new key (`PERMISSION_SET_CONFLICT`).',
          ),
        },
      }),
      apiValidator('param', PermissionSetParams),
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
      apiValidator('json', UpdatePermissionSetBody),
      async (context) => {
        const { key } = context.req.valid('param');
        const changes = context.req.valid('json');
        // Checked before the write transaction, which owns the only connection on SQLite; the check reads the caller's
        // own roles and rules. Saving at the revision it compared with keeps a concurrent edit from invalidating it.
        let checkedRevision: string | undefined;
        if (changes.grants !== undefined) {
          const current = await api.get(key);
          if (!current) throw notFound(key);
          const input = permissionSetInput({
            key: current.key,
            grants: changes.grants,
          });
          validateGrants(host, input);
          await checkDelegation(
            host,
            context.var.authz,
            input.grants,
            current.grants,
          );
          checkedRevision = current.revision;
        }
        const data = await submitSettingsMutation(
          changes,
          async (transaction) => {
            const bound = transaction ? api.withTransaction(transaction) : api;
            const existing = await bound.get(key);
            if (!existing) throw notFound(key);
            const input = permissionSetInput({
              key: changes.key ?? existing.key,
              title:
                changes.title === undefined ? existing.title : changes.title,
              grants: changes.grants ?? existing.grants,
            });
            validateGrants(host, input);
            // Stored grants are checked only when the body replaces them, so a title change still saves a set whose grants a
            // later schema change invalidated; startup reports those.
            if (changes.grants !== undefined)
              await validateWriteGrants(host, input.grants);
            const titleOnly =
              changes.title !== undefined &&
              changes.key === undefined &&
              changes.grants === undefined;
            const titleAllowed =
              titleOnly && api.protection(key)?.allow.includes('updateTitle');
            api.assertWritable(key, titleAllowed ? 'updateTitle' : 'update');
            if (input.key !== key)
              for (const candidate of [key, input.key]) {
                const protection = api.protection(candidate);
                if (protection)
                  throw new PermissionSetProtectedError(
                    candidate,
                    protection.owner,
                    'update',
                  );
              }
            return summarize(
              bound,
              await bound.update(
                key,
                input,
                changes.expectedRevision ?? checkedRevision,
              ),
            );
          },
          () => context.var.authz.require(ROLE_ACTIONS.view),
        );
        return context.json({ data });
      },
    );
  });

export default authorizationUpdatePermissionSet;
