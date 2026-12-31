# Subjects, configuration and administration

## Inherited teams or departments

When the application has no organisation model yet, build it with the application development Skill's `references/organization.md`; this section covers only the subject registration contract. To decide which sets go to departments, to department heads as a derived fixed subject, or to people, and which department data scope each grant uses, read that Skill's `references/organization/permission-design.md`; it works with permission sets alone and marks what needs a rule plugin.

Register the type through `authz.subjects.add('org.team', { resolveFor, filterActive, administration })` in provider boot and call the function it returns on shutdown. `resolveFor(principal)` returns membership IDs from the authoritative team service; `filterActive(ids, transaction?)` excludes inactive/deleted teams. Use the passed transaction when reading validity during protected assignment changes. The registration below is a minimal flat team. It assumes the feature owns `teams` (id, title, active) and `teamMembers` (userId, teamId); adapt those table names to the customer model.

```ts
import type { AppAuthorization } from '@nocobase/app-plugin-authorization/server';
import type { DatabaseConnection, DatabaseManager } from '@nocobase/db';
import { buildFilter } from '@nocobase/repository-input';

export const TEAM_SUBJECT = 'org.team';
const TEAMS = 'teams';

export function registerTeams(
  authz: AppAuthorization,
  database: DatabaseManager,
): () => void {
  return authz.subjects.add<DatabaseConnection>(TEAM_SUBJECT, {
    async resolveFor(principal) {
      if (principal.type !== 'user') return [];
      const memberships = await database
        .connection()
        .query.selectFrom('teamMembers')
        .select('teamId')
        .where('userId', '=', principal.id)
        .execute();
      return memberships.map((row) => String(row.teamId));
    },
    async filterActive(ids, transaction) {
      if (!ids.length) return [];
      const rows = await (transaction ?? database.connection()).query
        .selectFrom(TEAMS)
        .select('id')
        .where('active', '=', true)
        .where('id', 'in', ids)
        .execute();
      return rows.map((row) => String(row.id));
    },
    administration: {
      title: 'Teams',
      selection: {
        type: 'collection',
        async list({ search, page, pageSize }) {
          const teams = database.repository<{
            id: string;
            title: string;
            active: boolean;
          }>(TEAMS);
          const filter = buildFilter((f) =>
            f.and([
              f.boolean('active').isTrue(),
              ...(search
                ? [f.string('title').includes(search, { mode: 'insensitive' })]
                : []),
            ]),
          );
          const [rows, total] = await Promise.all([
            teams.findMany({
              filter,
              select: (s) => s.fields('id', 'title'),
              sort: (s) => [s.field('title').asc(), s.field('id').asc()],
              offset: (page - 1) * pageSize,
              limit: pageSize,
            }),
            teams.count({ filter }),
          ]);
          return {
            items: rows.map((row) => ({
              id: row.id,
              title: row.title,
            })),
            total,
          };
        },
        async resolve(ids) {
          if (!ids.length) return [];
          const rows = await database
            .connection()
            .query.selectFrom(TEAMS)
            .select(['id', 'title'])
            .where('active', '=', true)
            .where('id', 'in', ids)
            .orderBy('id', 'asc')
            .execute();
          return rows.map((row) => ({
            id: String(row.id),
            title: String(row.title),
          }));
        },
      },
    },
  });
}
```

Store the returned unregister callback in the owning provider and call it on shutdown.

The App middleware adds `authenticated:*` and resolves active memberships for authenticated users. User inspection uses the resolver too. Background jobs/tests that call `authz.for(identity)` must explicitly supply verified subjects; never trust client-submitted memberships. Direct inspection of a team describes the team itself, not the union of its users.

Expose `administration: { title, selection }` for assignment and rule pickers. A collection selection implements `list({ search, page, pageSize }, { authz })` returning `{ items, total }`, and `resolve(ids, { authz })` returning `{ id, title, description? }[]`; `title` and `description` may be plain text or a `{ key, ns }` translation descriptor, rendered in the viewer's language. The calling endpoint checks the management permission. Enforce additional directory read authorization and row constraints in both callbacks only when the directory has those independent requirements; ordinary management pickers need no extra capability. Fixed audiences use `{ type: 'fixed', id: '*' }`. Picker access does not authorize saving assignments; preserve inaccessible stored subjects by ID instead of silently dropping them.

Test direct and inherited grants together. Removing a membership, disabling a team or revoking its permission set must stop inherited access on a new request while preserving independent direct grants. The server re-evaluates membership on each request, so membership changes affect only client freshness: call `authz.permissionSets.withTransaction(connection).notifyAssignmentsChanged({ type: 'user', id })` inside the membership transaction for each affected user; it refreshes that user's clients once the transaction commits. Outside a transaction, call the unbound `authz.permissionSets.notifyAssignmentsChanged` after the write. An assignment change on any non-user subject already refreshes every client.

## Permission-set lifecycle

Use `create`, `update`, `assign`, `revoke` and `replaceSubjectAssignments`; updates contain the complete definition. For user-management editors, pass the explicit `managedPermissionSets` subset so unrelated assignments survive. Let ordinary administrators use the existing permission workspace rather than creating a second editor.

Code-owned sets can declare `authz.permissionSets.protect({ owner, keys, allow, requireActiveAssignment, assignableTo, unrestricted })`. Generic management enforces protection and forbids changing protected keys, including renaming another set onto a protected key. Default-set title and grant edits remain available when allowed. Trusted owner APIs intentionally bypass generic write protection; explicitly call `assertWritable` when exposing another management surface. Root is unrestricted and assignable only to user accounts in the App integration.

`revoke` and `replaceSubjectAssignments` run in the database store's transaction. For disabling or deleting a user, bind `authz.permissionSets.withTransaction(connection)`, call `assertSubjectRemovable(subject)`, and perform the user mutation in that same transaction. Call `notifyAssignmentsChanged(subject)` on the bound API in that transaction; it publishes only after a successful commit. Test simultaneous removals as well as the single remaining administrator; the invariant is at least one active assignment, not merely one stored row.

## Extension surfaces

Use `authz.surfaces.register({ id, agentDefaultVisible, beforeAuthorize })` before declaring resources on a new surface. The callback receives `{ actor, authz }`. Return `{ allow: false, reason }` when disabled, then check the independent container grant with `await authz.can(containerCheck, actor)`. Avoid recursive checks against the same surface. Verify the gate across direct checks, policies, delegated jobs, snapshots and unrestricted actors.

With Multi-portal installed, use its `portalSurface(id)` and `portalAccess(id)` from `@nocobase/app-plugin-multi-portal/shared`. The extension owns the outer gate. Declare local pages through `definePortalRoutes`, use qualified IDs for stored page grants and `usedOn`, and call the scoped API with `usePortalApi()`. Check the route root, portal switcher, `/api/portals/<key>/*` dispatcher and underlying action surface. A key may need the container grant and operation but never a page. Keep portal management on a separate settings resource. Use [editor extensions](client-development.md#extend-the-roles-and-permissions-page) for the tab.

## Diagnose and accept

Inspect configuration health for obsolete resources, actions or slots. Development startup can reject stale grants. Reconcile persisted data through an authorized migration. In Permission check, compare the effective subject, assignment sources, action decision and sample rows with real API requests. Review [optional rule effects](optional-capabilities.md) before widening any role. Keep the inspector restricted to authorized administrators.
