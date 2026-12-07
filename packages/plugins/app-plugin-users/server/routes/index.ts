import { auditOperationName } from '../audit-operation-name.js';
import { auditRecordKey, describeAudit } from '@nocobase/audit';
import {
  authenticationToken,
  userAdministrationServiceToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { loggingToken } from '@nocobase/app-server/logging';
import {
  ApiError,
  apiErrorHandler,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  emptyResponse,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono, type Context } from 'hono';
import { getRequestLocale } from '@nocobase/i18n/server';
import { z } from 'zod';

import {
  handleUsersApiError,
  logUserSecurityEvent,
  requireSignIn,
  requireUserPermission,
} from '../route-kit.js';
import {
  UserManagementError,
  userManagementServiceToken,
  userPreferencesServiceToken,
  userScopeServiceToken,
} from '../tokens.js';
import {
  AcceptInvitationInput,
  InvitationParams,
  ResendInvitationQuery,
  InvitationTokenInput,
  InviteUsersInput,
  PreferenceInput,
  PreferenceParams,
  PreferencesInput,
  UsersPageMeta,
  AcceptedInvitationSchema,
  InvitationsMeta,
  PublicUserInvitationSchema,
  UserInvitationResultSchema,
  UserInvitationSchema,
  UserPreferenceSchema,
  UserPreferencesSchema,
  ListUserScopeCandidatesQuery,
  ResolveUserScopeInput,
  ResolvedUserScopeSchema,
  UserScopeTypeSchema,
  UserScopeTypesMeta,
  UserScopeUserSchema,
  type UserScopeUserView,
} from './schemas.js';
import {
  requireUserAction,
  toInvitationTokenError,
  toUserScopeApiError,
  toUsersApiError,
} from './support.js';
import usersCreateUser from './users/create.js';
import usersDeleteUser from './users/delete.js';
import usersDisableUser from './users/disable.js';
import usersEnableUser from './users/enable.js';
import usersGetUser from './users/get.js';
import usersListUsers from './users/list.js';
import usersListUserOptions from './users/options.js';
import usersReplaceUserRoleScope from './users/replace-role-scope.js';
import usersResetUserPassword from './users/reset-password.js';
import usersRevokeUserSessions from './users/revoke-sessions.js';
import usersUpdateUser from './users/update.js';

const tags = ['Users'];

/** The caller's interface language as the i18n middleware resolved it, when the application mounts one. */
function inviterLocale(context: Context): { inviterLocale?: string } {
  const locale = getRequestLocale(context);
  return locale ? { inviterLocale: locale } : {};
}

function invitationAudit(
  operation: Parameters<typeof auditOperationName>[0],
): ReturnType<typeof describeAudit> {
  return describeAudit({
    operationName: auditOperationName(operation),
    redact: { fields: ['inviteUrl'] },
    target: (context) => ({
      collection: 'userInvitations',
      key: context.req.param('invitationId'),
    }),
    resolveTargets: ({ response }, context) => ({
      collection: 'userInvitations',
      key:
        context.req.param('invitationId') ??
        auditRecordKey(response, 'data', 'id'),
    }),
  });
}

/**
 * The signed-in person's own preferences, accepting an invitation, and user scopes. None of them is ejectable: the
 * invitation routes are public, and the others are not part of user management. Mounted first, before every
 * `/users/:userId` route that would otherwise match their fixed segments.
 */
export const apiRoutes: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const router = new Hono();
    const users = container.resolve(userManagementServiceToken);
    const authentication = container.resolve(authenticationToken);
    const securityLogger = container.has(loggingToken)
      ? container.resolve(loggingToken).getLogger('security')
      : undefined;

    // Public on purpose: the invitee has no account yet. The token (32 random
    // bytes, stored only as a hash) is the credential and opens one pending,
    // unexpired invitation; it travels in the body so request logs never
    // record it. No route here requires a session.
    const invitations = new Hono<AuthEnv>();
    invitations.onError((error, context) =>
      apiErrorHandler(
        toInvitationTokenError(error) ?? toUsersApiError(error) ?? error,
        context,
      ),
    );
    const closedInvitation = apiErrorResponse(
      400,
      'The invitation has expired, been accepted or been revoked (`INVITATION_EXPIRED`, `INVITATION_ACCEPTED`, `INVITATION_REVOKED`).',
    );
    invitations.post(
      '/lookup',
      describeAudit(false),
      describeRoute({
        tags,
        summary: 'Look up an invitation by its token',
        operationId: 'usersLookupInvitation',
        // The sign-up page's: the invitation link's token is the credential.
        ...cliRoute(false),
        description:
          'Public: the token from the invitation link is the credential. An unknown token is `400` with `INVITATION_NOT_FOUND` on `token`.',
        security: [],
        responses: {
          200: dataResponse(PublicUserInvitationSchema),
          400: closedInvitation,
          500: apiErrorResponse(500),
        },
      }),
      apiValidator('json', InvitationTokenInput),
      async (context) =>
        context.json({
          data: await users.lookupInvitation(context.req.valid('json').token),
        }),
    );
    invitations.post(
      '/accept',
      authentication.optional(),
      describeRoute({
        tags,
        summary: 'Accept an invitation',
        operationId: 'usersAcceptInvitation',
        // The sign-up page's: accepting creates the account from the invitation link.
        ...cliRoute(false),
        description:
          'The token authorizes only this invitation. Creating an account requires `name` and `password` and accepts an optional `username` for sign-in. An existing account must be signed in as the invited user; its name, username and password remain unchanged.',
        security: [],
        responses: {
          200: dataResponse(AcceptedInvitationSchema),
          400: apiErrorResponse(
            400,
            'The invitation is unknown or closed, the account input is invalid, the invited account must sign in (`INVITATION_SIGN_IN_REQUIRED`).',
          ),
          ...apiErrorResponses,
          409: apiErrorResponse(
            409,
            'The new account conflicts with an existing email or username (`USER_IDENTITY_CONFLICT`). Choose another username and retry with the same invitation.',
          ),
        },
      }),
      apiValidator('json', AcceptInvitationInput),
      async (context) => {
        const auth = context.get('auth');
        if (
          auth &&
          (await authentication.isScopedSession(auth, context.req.raw))
        )
          throw new ApiError({
            status: 'PERMISSION_DENIED',
            domain: 'authentication',
            reason: 'SCOPED_KEY_FORBIDDEN',
            message:
              'This endpoint does not accept scoped API keys or service-account keys.',
          });
        const accepted = await users.acceptInvitation(
          context.req.valid('json'),
          auth?.user.id,
        );
        securityLogger?.info(
          { event: 'user.invitation.accept', targetUserId: accepted.userId },
          'user.invitation.accept',
        );
        return context.json({
          data: {
            email: accepted.email,
            existingAccount: accepted.existingAccount,
          },
        });
      },
    );

    // The signed-in person's own preferences. No grant is needed: nobody reaches anyone else's. `required()` refuses a
    // scoped API key and a service account's key, so only a sign-in or a person's unscoped key reads or writes them.
    const preferences = new Hono<{
      Variables: { auth: { user: { id: string } } };
    }>();
    preferences.onError((error, context) =>
      apiErrorHandler(toUsersApiError(error) ?? error, context),
    );
    preferences.use('*', authentication.required());
    const preferenceService = () =>
      container.resolve(userPreferencesServiceToken);
    const ownerOf = (
      context: { get(key: 'auth'): { user: { id: string } } },
      expectedUserId?: string,
    ) => {
      const id = context.get('auth').user.id;
      if (expectedUserId !== undefined && expectedUserId !== id) {
        throw new ApiError({
          status: 'ABORTED',
          domain: 'users',
          reason: 'USER_PREFERENCE_IDENTITY_CHANGED',
          message: 'The signed-in account changed.',
        });
      }
      return id;
    };
    const preferenceErrors = {
      400: apiErrorResponse(
        400,
        'A key or value is invalid or too large, or there are too many preferences (`INVALID_PREFERENCE_KEY`, `INVALID_PREFERENCE_VALUE`, `TOO_MANY_PREFERENCES`).',
      ),
      401: apiErrorResponse(401),
      500: apiErrorResponse(500),
    };
    preferences.get(
      '/',
      describeRoute({
        tags,
        summary: 'List my preferences',
        operationId: 'usersListMyPreferences',
        ...cliRoute({ command: 'user preference list' }),
        description:
          "The signed-in person's own preferences; a scoped or service-account API key is refused.",
        responses: {
          200: dataResponse(UserPreferencesSchema),
          400: apiErrorResponse(400),
          409: apiErrorResponse(
            409,
            'The authenticated user differs from expectedUserId (`USER_PREFERENCE_IDENTITY_CHANGED`).',
          ),
          401: apiErrorResponse(401),
          500: apiErrorResponse(500),
        },
      }),
      apiValidator(
        'query',
        z.object({
          expectedUserId: z
            .string()
            .min(1)
            .optional()
            .describe(
              'Refuse the read if the authenticated user changed before it reached the server.',
            ),
        }),
      ),
      async (context) =>
        context.json({
          data: await preferenceService().list(
            ownerOf(context, context.req.valid('query').expectedUserId),
          ),
        }),
    );
    preferences.patch(
      '/',
      describeRoute({
        tags,
        summary: 'Set several of my preferences',
        operationId: 'usersUpdateMyPreferences',
        ...cliRoute({ command: 'user preference update', bodyFile: 'file' }),
        description:
          'Stores each given key in one transaction and answers every preference.',
        responses: {
          200: dataResponse(UserPreferencesSchema),
          ...preferenceErrors,
        },
      }),
      apiValidator('json', PreferencesInput),
      async (context) => {
        await preferenceService().setMany(
          ownerOf(context),
          context.req.valid('json'),
        );
        return context.json({
          data: await preferenceService().list(ownerOf(context)),
        });
      },
    );
    preferences.put(
      '/:key',
      describeRoute({
        tags,
        summary: 'Set one of my preferences',
        operationId: 'usersSetMyPreference',
        ...cliRoute({ command: 'user preference set' }),
        description:
          'Set a preference for the signed-in person. expectedUserId optionally prevents writes queued under a previous account.',
        responses: {
          200: dataResponse(UserPreferenceSchema),
          ...preferenceErrors,
          409: apiErrorResponse(
            409,
            'The authenticated user differs from expectedUserId (`USER_PREFERENCE_IDENTITY_CHANGED`).',
          ),
        },
      }),
      apiValidator('param', PreferenceParams),
      apiValidator('json', PreferenceInput),
      async (context) => {
        const { key } = context.req.valid('param');
        const { value, expectedUserId } = context.req.valid('json');
        await preferenceService().set(
          ownerOf(context, expectedUserId),
          key,
          value,
        );
        return context.json({ data: { value } });
      },
    );
    preferences.delete(
      '/:key',
      describeRoute({
        tags,
        summary: 'Remove one of my preferences',
        operationId: 'usersRemoveMyPreference',
        ...cliRoute({ command: 'user preference delete' }),
        responses: {
          204: emptyResponse('The preference was removed.'),
          ...preferenceErrors,
        },
      }),
      apiValidator('param', PreferenceParams),
      async (context) => {
        await preferenceService().remove(
          ownerOf(context),
          context.req.valid('param').key,
        );
        return context.body(null, 204);
      },
    );

    router.route('/users/me/preferences', preferences);
    router.route('/users/invitations', invitations);
    router.route('/users/scopes', userScopeRoutes(container));
    return router;
  });

/**
 * Managing invitations: listing, sending, resending and revoking them. Not ejectable. Mounted after `GET /users/options`
 * and before `/users/:userId`, where the routes always were.
 */
export const invitationRoutes: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const users = container.resolve(userManagementServiceToken);
    const invitations = new Hono();
    invitations.onError(handleUsersApiError);

    // Pending and expired invitations only, a bounded list: accepted and revoked ones drop out.
    invitations.get(
      '/users/invitations',
      requireSignIn(container),
      requireUserPermission('invite', '*'),
      describeRoute({
        tags,
        summary: 'List pending and expired invitations',
        operationId: 'usersListInvitations',
        ...cliRoute({
          command: 'user invitation list',
          columns: ['id', 'email', 'status', 'invitedBy.name', 'expiresAt'],
        }),
        description:
          'Accepted and revoked invitations drop out, so the list is bounded and not paged.',
        responses: {
          200: listResponse(UserInvitationSchema, InvitationsMeta),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const data = await users.listInvitations();
        return context.json({ data, meta: { total: data.length } });
      },
    );

    invitations.post(
      '/users/invitations',
      requireSignIn(container),
      invitationAudit('inviteUsers'),
      requireUserPermission('invite', '*'),
      describeRoute({
        tags,
        summary: 'Invite people by email',
        operationId: 'usersInviteUsers',
        ...cliRoute({
          command: 'user invitation create',
          columns: [
            'email',
            'outcome',
            'invitationId',
            'emailSent',
            'inviteUrl',
          ],
          examples: ['user invitation create --emails ann@example.com'],
        }),
        description:
          'Requires the `invite` action, and `assign-role` as well when `roleScopes` is given. An address that already has an account gets nothing and is reported as `existingUser`.',
        responses: {
          201: dataResponse(
            z.array(UserInvitationResultSchema),
            'One result per address.',
          ),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'An address is invalid (`INVALID_INVITATION`), or a role scope or role value is invalid.',
          ),
        },
      }),
      apiValidator('json', InviteUsersInput),
      async (context) => {
        const { emails, roleScopes, locale } = context.req.valid('json');
        if (roleScopes) await requireUserAction(context, '*', 'assign-role');
        const invitedBy = context.get('authz').identity.principal.id;
        const results = await users.invite({
          emails,
          invitedBy,
          ...(roleScopes ? { roleScopes } : {}),
          ...(locale ? { locale } : {}),
          ...inviterLocale(context),
          origin: new URL(context.req.url).origin,
        });
        logUserSecurityEvent(container, context, 'user.invite', invitedBy, {
          invited: results.length,
        });
        return context.json({ data: results }, 201);
      },
    );

    invitations.post(
      '/users/invitations/:invitationId/resend',
      requireSignIn(container),
      invitationAudit('resendInvitation'),
      requireUserPermission('invite', '*'),
      describeRoute({
        tags,
        summary: 'Send an invitation again',
        operationId: 'usersResendInvitation',
        ...cliRoute({
          command: 'user invitation resend',
          flags: { invitationId: { name: 'invitation' } },
        }),
        responses: {
          200: dataResponse(UserInvitationResultSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
          409: apiErrorResponse(
            409,
            'The invitation is no longer pending (`INVITATION_CLOSED`).',
          ),
        },
      }),
      apiValidator('param', InvitationParams),
      apiValidator('query', ResendInvitationQuery),
      async (context) => {
        const { invitationId } = context.req.valid('param');
        const invitation = await users.getInvitation(invitationId);
        if (!invitation)
          throw new UserManagementError(
            'INVITATION_NOT_FOUND',
            'This invitation does not exist.',
            404,
          );
        const sendEmail = context.req.valid('query').sendEmail !== 'false';
        const own =
          invitation.invitedBy.id ===
          context.get('authz').identity.principal.id;
        // Plugin-owned credentials must be retrieved through their domain's authorization checks.
        const canReturnLink = own && Object.keys(invitation.data).length === 0;
        if (!canReturnLink && !sendEmail)
          throw new ApiError({
            status: 'PERMISSION_DENIED',
            domain: 'users',
            reason: 'INVITATION_LINK_FORBIDDEN',
            message:
              'Only the original inviter can retrieve a link through the originating application.',
          });
        if (own && Object.keys(invitation.roleScopes).length > 0)
          await requireUserAction(context, '*', 'assign-role');
        const result = await users.resendInvitation(invitationId, {
          sendEmail,
          ...inviterLocale(context),
          origin: new URL(context.req.url).origin,
        });
        return context.json({
          // Failed delivery must not bypass the credential authorization boundary either.
          data: canReturnLink ? result : { ...result, inviteUrl: undefined },
        });
      },
    );

    invitations.delete(
      '/users/invitations/:invitationId',
      requireSignIn(container),
      requireUserPermission('invite', '*'),
      describeRoute({
        tags,
        summary: 'Revoke an invitation',
        operationId: 'usersRevokeInvitation',
        ...cliRoute({
          command: 'user invitation delete',
          flags: { invitationId: { name: 'invitation' } },
          confirm: 'Revoke this invitation? Its link stops working.',
        }),
        responses: {
          204: emptyResponse('The invitation was revoked.'),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
          409: apiErrorResponse(
            409,
            'The invitation is no longer pending (`INVITATION_CLOSED`).',
          ),
        },
      }),
      apiValidator('param', InvitationParams),
      async (context) => {
        await users.revokeInvitation(context.req.valid('param').invitationId);
        return context.body(null, 204);
      },
    );
    return invitations;
  });

/**
 * Configuring and previewing user scopes: who may list the application's people (`read` on `user`) may also see whom a
 * scope names. Server-side callers, such as an approval starting, use `userScopeServiceToken` and are not checked here.
 */
/** The business action of the user scope routes, the same `read` on `user` their middleware requires. */
const USER_READ_ACTION = 'user/read';

function userScopeRoutes(
  container: AppPluginApplication['container'],
): Hono<AuthorizationEnv> {
  const routes = new Hono<AuthorizationEnv>();
  const authentication = container.resolve(authenticationToken);
  const authorization = container.resolve(authorizationToken);
  const scopes = () => container.resolve(userScopeServiceToken);
  const accounts = () => container.resolve(userAdministrationServiceToken);
  const view = (user: {
    id: string;
    name: string;
    username?: string;
    email: string;
  }): UserScopeUserView => ({
    id: user.id,
    name: user.name,
    ...(user.username ? { username: user.username } : {}),
    email: user.email,
  });

  routes.onError((error, context) =>
    apiErrorHandler(toUserScopeApiError(error) ?? error, context),
  );
  routes.use('*', authentication.required(), authorization.middleware());

  routes.get(
    '/types',
    requireUserPermission('read', '*'),
    describeRoute({
      tags,
      summary: 'List the condition types a user scope can use',
      operationId: 'usersListScopeTypes',
      ...cliRoute({
        command: 'user scope types',
        columns: ['key', 'title'],
        action: USER_READ_ACTION,
      }),
      description:
        'The built-in `users` and `role` types and every type another plugin registered on the server. A bounded list, not paged.',
      responses: {
        200: listResponse(UserScopeTypeSchema, UserScopeTypesMeta),
        ...apiErrorResponses,
      },
    }),
    (context) => {
      const data = scopes().list();
      return context.json({ data, meta: { total: data.length } });
    },
  );
  routes.get(
    '/candidates',
    requireUserPermission('read', '*'),
    describeRoute({
      tags,
      summary: 'Search the people a user scope can name',
      operationId: 'usersListScopeCandidates',
      ...cliRoute({
        command: 'user scope candidates',
        columns: ['id', 'name', 'email'],
        action: USER_READ_ACTION,
      }),
      description:
        'Enabled people, by name, for choosing specific users. `ids` looks up the named people instead, in the order given, for labelling a saved selection; absent and disabled accounts are left out.',
      responses: {
        200: listResponse(UserScopeUserSchema, UsersPageMeta),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', ListUserScopeCandidatesQuery),
    async (context) => {
      const { page, pageSize, q, ids } = context.req.valid('query');
      const userIds = ids
        ?.split(',')
        .map((id) => id.trim())
        .filter(Boolean);
      const result = await accounts().list({
        ...(userIds
          ? { userIds: [...new Set(userIds)].slice(0, 100), pageSize: 100 }
          : { page, pageSize, search: q, sort: 'name' as const }),
        status: 'enabled',
        kind: 'person',
      });
      const items = userIds
        ? userIds.flatMap((id) => {
            const user = result.items.find((item) => item.id === id);
            return user ? [user] : [];
          })
        : result.items;
      return context.json({
        data: items.map(view),
        meta: {
          page: result.page,
          pageSize: result.pageSize,
          total: result.total,
        },
      });
    },
  );
  routes.post(
    '/resolve',
    requireUserPermission('read', '*'),
    describeRoute({
      tags,
      summary: 'Resolve a user scope into the people it names',
      operationId: 'usersResolveScope',
      ...cliRoute({
        command: 'user scope resolve',
        bodyFile: 'file',
        action: USER_READ_ACTION,
      }),
      description:
        'Resolves each condition in order and merges the results without duplicates, each person where they first appear; disabled accounts are left out. An unregistered type (`USER_SCOPE_TYPE_NOT_FOUND`), invalid parameters (`INVALID_USER_SCOPE_PARAMS`) a reference that no longer exists, such as a deleted role (`USER_SCOPE_REFERENCE_NOT_FOUND`), or a condition relative to a person resolved without one (`USER_SCOPE_SUBJECT_REQUIRED`) answers `400` with a field violation naming the condition. Conditions relative to a person, such as a department leader, resolve for `subjectId`, or for the signed-in user without it. Naming anyone other than the signed-in user also requires `update` on that user (`403` otherwise).',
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
        await requireUserAction(context, subjectId, 'update');
      const subject = subjectId ?? self;
      const userIds = await scopes().resolve(
        conditions,
        subject ? { subjectId: subject } : {},
      );
      const head = userIds.slice(0, previewSize);
      const found = head.length
        ? (
            await accounts().list({
              userIds: head,
              pageSize: Math.max(head.length, 1),
              kind: 'person',
            })
          ).items
        : [];
      const users = head.flatMap((id) => {
        const user = found.find((item) => item.id === id);
        return user ? [view(user)] : [];
      });
      return context.json({
        data: { userIds, total: userIds.length, users },
      });
    },
  );
  return routes;
}

/**
 * Every route contribution of the plugin, mounted in this order. Fixed segments, such as `/users/options` and
 * `/users/invitations`, come before the `/users/:userId` routes, which would otherwise match them. An application that
 * overrides one of the user-management routes (`./users/*.ts`) has its copy mounted in that route's place.
 */
const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  apiRoutes,
  usersListUserOptions,
  invitationRoutes,
  usersListUsers,
  usersCreateUser,
  usersGetUser,
  usersUpdateUser,
  usersDeleteUser,
  usersDisableUser,
  usersEnableUser,
  usersReplaceUserRoleScope,
  usersResetUserPassword,
  usersRevokeUserSessions,
];

export default routes;
