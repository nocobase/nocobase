import { userAdministrationServiceToken } from '@nocobase/app-plugin-authentication';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  handleUserScopeApiError,
  requireSignIn,
  USERS_ACTIONS,
  guardUsers,
  ResolvedUserScopeSchema,
  ResolveUserScopeInput,
  toUserScopeUser,
} from '@nocobase/app-plugin-users/server/route-kit';
import {
  userManagementServiceToken,
  userScopeServiceToken,
} from '@nocobase/app-plugin-users/server/tokens';

/**
 * `POST /api/users/scopes/resolve`: the people a user scope names. Server-side callers, such as an approval starting,
 * use `userScopeServiceToken` instead and are not checked here.
 */
const usersResolveScope: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().onError(handleUserScopeApiError).post(
      '/users/scopes/resolve',
      requireSignIn(container, { scopedKeys: true }),
      guardUsers(container, 'view'),
      describeRoute({
        tags: ['Users'],
        summary: 'Resolve a user scope into the people it names',
        operationId: 'usersResolveScope',
        ...cliRoute({
          command: 'user scope resolve',
          bodyFile: 'file',
          action: 'users/view',
        }),
        description:
          'Resolves each condition in order and merges the results without duplicates, each person where they first appear; disabled accounts are left out. An unregistered type (`USER_SCOPE_TYPE_NOT_FOUND`), invalid parameters (`INVALID_USER_SCOPE_PARAMS`) a reference that no longer exists, such as a deleted role (`USER_SCOPE_REFERENCE_NOT_FOUND`), or a condition relative to a person resolved without one (`USER_SCOPE_SUBJECT_REQUIRED`) answers `400` with a field violation naming the condition. Conditions relative to a person, such as a department leader, resolve for `subjectId`, or for the signed-in user without it. Naming anyone other than the signed-in user also requires `edit` on that user (`403` otherwise).',
        responses: {
          200: dataResponse(ResolvedUserScopeSchema),
          ...apiErrorResponses,
        },
      }),
      apiValidator('json', ResolveUserScopeInput),
      async (context) => {
        const {
          conditions,
          previewSize = 20,
          subjectId,
        } = context.req.valid('json');
        const principal = context.get('authz').identity.principal;
        const self = principal.type === 'user' ? principal.id : undefined;
        // Resolving for someone else can reveal what a type knows about them, such as whom they report to, so it takes
        // the same grant as changing that person's account; anyone who may read users may resolve for themselves.
        if (subjectId !== undefined && subjectId !== self)
          await container
            .resolve(userManagementServiceToken)
            .get(
              subjectId,
              await context.get('authz').policy(USERS_ACTIONS.edit),
            );
        const subject = subjectId ?? self;
        const userIds = await container
          .resolve(userScopeServiceToken)
          .resolve(conditions, {
            subjectId: subject,
            policy: context.get('userPolicies')[0],
          });
        const head = userIds.slice(0, previewSize);
        const found = head.length
          ? (
              await container.resolve(userAdministrationServiceToken).list(
                {
                  userIds: head,
                  pageSize: Math.max(head.length, 1),
                  kind: 'person',
                },
                context.get('userPolicies')[0],
              )
            ).items
          : [];
        const users = head.flatMap((id) => {
          const user = found.find((item) => item.id === id);
          return user ? [toUserScopeUser(user)] : [];
        });
        return context.json({
          data: { userIds, total: userIds.length, users },
        });
      },
    ),
  );

export default usersResolveScope;
