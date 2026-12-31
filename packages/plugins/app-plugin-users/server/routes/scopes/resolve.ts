import { userAdministrationServiceToken } from '@nocobase/app-plugin-authentication';
import type { RepositoryPolicy } from '@nocobase/db';
import { AuthorizationDeniedError } from '@nocobase/authorization/core';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponse,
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
  type UserScopeTraceView,
  type UserScopeUserView,
} from '@nocobase/app-plugin-users/server/route-kit';
import {
  UserManagementError,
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
          'Resolves each condition in order and merges the results without duplicates, each person where they first appear; disabled accounts are left out. An unregistered type (`USER_SCOPE_TYPE_NOT_FOUND`), invalid parameters (`INVALID_USER_SCOPE_PARAMS`), a reference that no longer exists, such as a deleted role (`USER_SCOPE_REFERENCE_NOT_FOUND`), or a condition relative to a person resolved without one (`USER_SCOPE_SUBJECT_REQUIRED`) answers `400` with a field violation naming the condition. Conditions that require variables return `400` with `USER_SCOPE_VARIABLES_REQUIRED`. This endpoint accepts no variables. Conditions relative to a person, such as a department leader, resolve for `subjectId`, or for the signed-in user without it. Naming another person requires `view` and `edit` on that account. Hidden or missing accounts return `404`. Visible accounts outside the `edit` scope return `403`. `traces` says how conditions that work in steps found their people; it is withheld when it could disclose a person the signed-in user may not view.',
        responses: {
          200: dataResponse(ResolvedUserScopeSchema),
          404: apiErrorResponse(404),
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
        const directory = container.resolve(userAdministrationServiceToken);
        const view = context.get('userPolicies')[0];
        // A relative condition can reveal information about another person.
        // Check visibility first so an edit denial cannot disclose hidden accounts.
        if (subjectId !== undefined) {
          if ((await directory.get(subjectId, view))?.kind !== 'person')
            throw new UserManagementError(
              'USER_NOT_FOUND',
              'User not found.',
              404,
            );
        }
        if (subjectId !== undefined && subjectId !== self) {
          const edit = await context.get('authz').policy(USERS_ACTIONS.edit);
          if (!coversEveryone(edit) && !(await directory.get(subjectId, edit)))
            throw new AuthorizationDeniedError({
              effect: 'deny',
              reasons: [
                {
                  code: 'USER_ACTION_DENIED',
                  message: 'You cannot perform this action on this account.',
                },
              ],
            });
        }
        const subject = subjectId ?? self;
        const explained = await container
          .resolve(userScopeServiceToken)
          .explain(conditions, { subjectId: subject, policy: view });
        const { userIds } = explained;
        const head = userIds.slice(0, previewSize);
        const traced = explained.conditions.flatMap(
          ({ trace, userIds: found }, condition) =>
            trace ? [{ condition, trace, found }] : [],
        );
        const named = [
          ...new Set([
            ...head,
            ...(subject ? [subject] : []),
            ...traced.flatMap(({ trace, found }) => [
              ...found.slice(0, previewSize),
              ...trace.flatMap((step) => step.userIds ?? []),
            ]),
          ]),
        ];
        const people = new Map<string, UserScopeUserView>();
        for (let start = 0; start < named.length; start += 100) {
          const page = await directory.list(
            {
              userIds: named.slice(start, start + 100),
              pageSize: 100,
              kind: 'person',
            },
            view,
          );
          for (const user of page.items)
            people.set(user.id, toUserScopeUser(user));
        }
        const names = (ids: readonly string[]) =>
          ids.flatMap((id) => {
            const user = people.get(id);
            return user ? [{ id, name: user.name }] : [];
          });
        const users = head.flatMap((id) => people.get(id) ?? []);
        const viewsEveryone = coversEveryone(view);
        const traces = traced.map(
          ({ condition, trace, found }): UserScopeTraceView =>
            // "This department has a leader" tells of a person the viewer may not see; saying nothing at all, whether
            // the department is vacant or not, tells nothing.
            !viewsEveryone && !found.length
              ? { condition, steps: [], total: 0, users: [], withheld: true }
              : {
                  condition,
                  steps: trace.map(({ label, note, userIds: passed }) => ({
                    label,
                    ...(note ? { note } : {}),
                    ...(passed ? { users: names(passed) } : {}),
                  })),
                  total: found.length,
                  users: names(found.slice(0, previewSize)),
                },
        );
        return context.json({
          data: {
            userIds,
            total: userIds.length,
            users,
            subject: (subject && names([subject])[0]) || null,
            traces,
          },
        });
      },
    ),
  );

/** Whether the policy lets its holder read every account. */
function coversEveryone({ read }: RepositoryPolicy): boolean {
  return read === true || (read !== false && read.scope === true);
}

export default usersResolveScope;
