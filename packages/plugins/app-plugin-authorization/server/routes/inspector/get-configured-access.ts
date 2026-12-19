import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import { type AuthorizationSubject } from '@nocobase/authorization/core';
import {
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import {
  AUTHORIZATION_API_TAGS as tags,
  ConfiguredAccessQuery,
  ConfiguredAccessSchema,
  authorizationToken,
  requireAuthorization,
  inspectorQueries,
  inspectorGuard,
  settingsRouteError,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import { Hono } from 'hono';

const authorizationGetConfiguredAccess: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const host = container.resolve(authorizationToken);

    const { resolved, subjectsOf } = inspectorQueries(host);
    const permissionSets = host.permissionSets;

    return new Hono().onError(settingsRouteError()).get(
      '/authorization/inspector/configuredAccess',
      requireAuthorization(container),

      inspectorGuard,
      describeRoute({
        tags,
        summary: "Summarize a subject's configured access",
        operationId: 'authorizationGetConfiguredAccess',
        description:
          'What the stored grants of the Permission Sets a subject holds cover, and which assignment brings each set. Requires an unrestricted role.',
        responses: {
          200: dataResponse(ConfiguredAccessSchema),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', ConfiguredAccessQuery),
      async (context) => {
        const query = context.req.valid('query');
        const asked: AuthorizationSubject = {
          type: query.subjectType,
          id: query.subjectId,
        };
        // A key's roles are those of the identity it acts as.
        const found = await resolved(asked);
        const subject = found?.holder ?? asked;
        const keyScope = found?.identity.keyScope;
        const subjects = await subjectsOf(subject);
        const [sets, assignments] = await Promise.all([
          permissionSets.getEffective({ principal: subject, subjects }),
          permissionSets.listAssignments(),
        ]);
        const holders = [subject, ...subjects];
        const resources = [
          ...new Map(
            sets.flatMap((set) =>
              set.grants
                .filter((grant) => grant.actions.length > 0)
                .map(
                  (grant) =>
                    [JSON.stringify(grant.resource), grant.resource] as const,
                ),
            ),
          ).values(),
        ];
        return context.json({
          data: {
            unrestricted: sets.some(
              (set) =>
                permissionSets.protection(set.key)?.unrestricted === true,
            ),
            types: [...new Set(resources.map((resource) => resource.type))],
            resources,
            identity: {
              subjects: subjects.map(({ type, id }) => ({ type, id })),
            },
            // What a credential adds on top of the roles: its state, what it covers and the records it keeps.
            ...(found && keyScope
              ? {
                  credential: {
                    keyId: keyScope.keyId,
                    holder: { type: subject.type, id: subject.id },
                    state: found.credential?.state ?? 'active',
                    expiresAt: found.credential?.expiresAt ?? null,
                    personless: keyScope.personless === true,
                    permissions:
                      keyScope.permissions?.map(({ resource, actions }) => ({
                        resource,
                        actions: actions.map((action) => {
                          const policy = keyScope.policy?.(resource, action);
                          return policy ? { action, policy } : { action };
                        }),
                      })) ?? null,
                    objects: found.credential?.objects ?? {},
                  },
                }
              : {}),
            // Which assignment of the principal or its subjects brings each set.
            sets: sets.map((set) => ({
              key: set.key,
              ...(set.title === undefined ? {} : { title: set.title }),
              // An owner's implementation detail, such as a system key's own set: not a role anyone manages.
              ...(permissionSets.protection(set.key)?.hidden
                ? { hidden: true }
                : {}),
              sources: assignments
                .filter(
                  (assignment) =>
                    assignment.permissionSet === set.key &&
                    holders.some(
                      (holder) =>
                        holder.type === assignment.subject.type &&
                        holder.id === assignment.subject.id,
                    ),
                )
                .map(({ subject: { type, id } }) => ({ type, id })),
            })),
          },
        });
      },
    );
  });

export default authorizationGetConfiguredAccess;
