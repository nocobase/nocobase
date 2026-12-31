import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  AUTHORIZATION_ERROR_DOMAIN,
  TotalMetaSchema,
  AUTHORIZATION_API_TAGS as tags,
  ListPermissionSetsQuery,
  PermissionSetSchema,
  authorizationToken,
  requireRoleAuthorization,
  roleGuard,
  settingsRouteError,
  summarize,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import {
  cliRoute,
  ApiError,
  apiErrorResponses,
  apiValidator,
  describeRoute,
  listResponse,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import { type Principal } from '@nocobase/authorization/core';
import { Hono } from 'hono';

const authorizationListPermissionSets: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const host = container.resolve(authorizationToken);
    const api = host.permissionSets;

    return new Hono().onError(settingsRouteError()).get(
      '/authorization/permissionSets',
      requireRoleAuthorization(container),

      roleGuard('view'),
      describeRoute({
        security: credentialRouteSecurity,
        ...cliRoute({ action: 'authorization.roles/view' }),
        tags,
        summary: 'List Permission Sets',
        operationId: 'authorizationListPermissionSets',
        description:
          'Every Permission Set, or with `subjectType` and `subjectId` (given together) only the sets that subject holds, including the default sets every subject holds. A bounded configuration list: it is not paged. Requires `resource:authorization.roles` `view`.',
        responses: {
          200: listResponse(PermissionSetSchema, TotalMetaSchema),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', ListPermissionSetsQuery),
      async (context) => {
        const { subjectType, subjectId } = context.req.valid('query');
        if ((subjectType === undefined) !== (subjectId === undefined))
          throw new ApiError({
            status: 'INVALID_ARGUMENT',
            reason: 'INVALID_INPUT',
            domain: AUTHORIZATION_ERROR_DOMAIN,
            message: 'subjectType and subjectId are given together.',
            fieldViolations: [
              {
                field: subjectType === undefined ? 'subjectType' : 'subjectId',
                description: 'Required when the other subject field is given.',
              },
            ],
          });
        const principal: Principal | undefined =
          subjectType !== undefined && subjectId !== undefined
            ? { type: subjectType, id: subjectId }
            : undefined;
        // A hidden set is its owner's implementation detail (an API key's own grants, say): not listed here.
        const sets = (
          principal ? await api.getEffective({ principal }) : await api.list()
        ).filter((set) => !api.protection(set.key)?.hidden);
        // A bounded configuration list: every matching Permission Set, with `meta.total`.
        return context.json({
          data: sets.map((set) => summarize(api, set)),
          meta: { total: sets.length },
        });
      },
    );
  });

export default authorizationListPermissionSets;
