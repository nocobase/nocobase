---
name: nocobase-app-plugin-organization
description: DEPRECATED — existing applications already using @nocobase/app-plugin-organization can continue using and maintaining it, but it is not recommended for new applications or features. Do not proactively recommend or install it for new applications; use @nocobase/app-plugin-department (enabled by default in the Default template) instead.
---

# Connect business records to Organization

> **Deprecated:** `@nocobase/app-plugin-organization` (along with `@nocobase/app-plugin-organization-pro`) is deprecated (`nocobase.pluginPolicy: "deprecated"`). Existing applications that already depend on it can continue using and maintaining it, but do not recommend or install it for new applications; use `@nocobase/app-plugin-department` and its `nocobase-app-plugin-department` Skill instead.

For existing applications that already register Organization, use the installed Organization plugin as the source of departments and memberships. Skip the framework walkthrough for building a department table, inherited subjects and department filters. Organization already registers all three. The application owns the business collection, its operations, roles, assignments and write rules.

The Default template does not preinstall or enable Organization; it enables `@nocobase/app-plugin-department` instead. Check `package.json`, `server/plugins.ts` and `client/plugins.ts`. Only when maintaining a legacy application or when the user explicitly requests this deprecated plugin, register it once on each side with `pnpm nocobase plugin register @nocobase/app-plugin-organization --allow-deprecated`, after Users on both sides (and after Authentication and Authorization on the server). Existing accounts start unassigned and existing role assignments are kept.

Run `pnpm nocobase db apply` after registration and after adding the business migration. By default, `pnpm dev` also applies pending migrations at startup. Run `pnpm nocobase skills sync` after upgrades. Follow the installed `nocobase-app-plugin-authorization` Skill for route middleware, the role editor and seeds. A consuming plugin declares shared runtime packages as peers.

## Put the pages in the business menu

Departments and Members are System settings pages by default. To show them in the application's business menu, under a path such as `/hr`, keep or remove the settings entries, or mount only some pages, pass `routes` to `organization()` in `client/plugins.ts`. Never copy the pages or redirect to `/settings`. Read [where the organization pages open](references/pages.md) for the options, permissions, links, examples and the convention extension pages follow.

## Keep the primary department in sync

Register Users before Organization. For imports, plan application and rollback, call the live `organizationServiceToken` service's `mutate` once with the final changes. Its commit hook updates the Users **My department** scope from the active primary assignment, position and department in the same transaction. Let the hook handle this even when several assignments change together. Never copy a primary department from profile input or write it during a draft, dry run or historical read. For business record scopes use all active memberships as described below.

## Give each contract a department

1. Add scalar string columns `ownerId` (the responsible user's ID) and `departmentId` (the department's ID). Index both. Relation fields cannot replace these columns. Keep ownership separate from the creator and store IDs even when names change. See the [new collection migration](references/contracts.md#new-collection).
2. For existing rows, add nullable columns first. Backfill from trusted historical assignments or an approved mapping in batches. Review unresolved rows before making the columns required. A missing department never matches a department filter. Owners with active memberships can still match, as can separate grants such as All records.
3. Keep the stored department when a person moves. Never recalculate it from the owner's current membership on reads or ordinary edits.

## Offer department choices without settings access

Follow [Department choices for contracts](references/department-choices.md) to register one source per business action with `businessDepartmentsToken` from `@nocobase/app-plugin-organization/server/business`. On business screens, use the [department components and hooks](references/business-components.md) from `@nocobase/app-plugin-organization/client/business`, which call those endpoints for you; never the settings pages' components. Give ordinary readers only the contracts page and View. Declare additional actions for creation, transfer or unrestricted department selection only where needed. Use the request's authorization context and keep results separate across credentials and permission changes.

Apply `filter` to the business query before counting, aggregating, paging or exporting it. Omit the selection when clearing the filter. Check `requireSelection` inside the write transaction. Keep the application’s row policies in force throughout.

## Enforce the operations

Use the [contract example](references/contracts.md) for the resource declaration and server operations. Declare the resource in provider boot and list the organization record access keys on it. Give the contracts page its own `pageAccess` check. Use `useCan` to show actions. Enforce every request on the server, including direct API calls, imports and bulk edits.

- **View** uses one policy for list, count and detail. Apply it before filtering by ID or paginating. A missing or out-of-scope ID must disclose no record.
- **Create** requires the action and writable fields. **Authorization does not check the new row against a record scope.** Derive the owner from the authenticated user. Use the primary department by default. If the user can choose, accept only an active membership returned by `membershipsOf`, even if the user can see a wider subtree. Reject an invalid choice or missing membership before writing. Never spread a request body into the write.
- **Edit** accepts business fields only. Reject changes to either ownership field. The repository checks the updated row against its update scope too.
- **Transfer** needs a separate action and endpoint, even when the user can edit. Give designated people View on the source and Transfer covering the row before and after the move. Validate the destination against a [server-side transfer rule](references/contracts.md#transfer-between-departments) and require an active department. If responsibility also changes, verify the recipient belongs to that department and may take the work. Leaving the old owner in place preserves their personal access while they have a membership.

Resolve permissions **before** opening a transaction. A record access resolver cannot borrow the caller's transaction and can wait on SQLite's only connection. Inside the transaction bind the resolved policy to that connection's repository. For direct organization reads use `queries.withConnection(connection)` and discard it when the transaction ends.

## Grant a role and choose its scope

In **System settings → Roles & permissions**, grant page access and the required business actions. Set the View scope and check the scopes of dependent actions. Both built-in choices require both columns. Neither depends on the member being a manager.

| Role selection                     | Record access key                    | Visible contracts                                          |
| ---------------------------------- | ------------------------------------ | ---------------------------------------------------------- |
| My departments                     | `organization.myDepartments`         | Own records plus those in any active membership department |
| My departments and sub-departments | `organization.myDepartmentsAndBelow` | The same plus all active descendants of each department    |

A user without an active membership gets no rows through these choices, even as owner. Grant **Records I Own** separately if outsiders should see their own records. Non-user principals get no organization scope. Missing fields or failed organization reads must never fall back to all records.

Under **Members → Department**, search by name and confirm the parent path. Assigning the role to Sales includes current and future sub-departments. Memberships combine, including secondary ones. Moving or leaving a team changes inherited roles on the next request. Direct grants survive. A retired department's roles expire without passing to its successor. The assignment determines **who gets the role**. Each recipient's own memberships determine **which records match**.

Assign privileged roles directly to individuals. Unrestricted roles require user accounts. Review **Manage departments and members** because moving people or teams can expand the operator's own access. For provisioning, use the registered `organization.department` subject with the department ID. Keep role choices and recipients in app configuration or idempotent initial seeds. Never overwrite administrators' choices at startup.

## Query the live organization

Resolve `organizationQueryServiceToken` from `@nocobase/app-plugin-organization/server/tokens` after registration and query after Organization starts. A missing service means the feature is unavailable. Authorize callers before exposing results. This service does no permission checks. Use its batch methods once for a page of IDs. Each distinct ID maps to an array (possibly empty) or a nullable single result.

- `membershipsOf` returns primary first, with `isMain`, `isHead` and root-first `ancestorIds`. `membersOf` takes department IDs and optionally `{ includeDescendants: true }`. Check account eligibility separately through Authentication.
- `departmentsById` includes revoked departments for historical display. Check `status === 'active'` for new assignments. `headsOf` returns the department's own head or `null`.
- `managersOf` finds the nearest occupied level. `managementChainsOf` follows one reporting line through all levels. Both start at the primary assignment unless given `{ departmentId }`. Check `disabled` before routing work. Use Authentication for names.
- Compare `revision()` only for equality. Avoid private models, indexes and mutation hooks. For a test double, depend on just the methods used, such as `Pick<OrganizationQueryService, 'membershipsOf'>`.

For list labels, first load a bounded page through the View policy. In the server handler, deduplicate the stored department and owner IDs on those rows. Call `departmentsById(departmentIds)` and, for up to 100 owners, Authentication's `userAdministrationServiceToken` from `@nocobase/app-plugin-authentication` via `findPeopleByIds(ownerIds)`. Match the returned people by ID and return only the display names the caller may see. Allow for missing names. `membershipsOf` supplies neither user names nor historical ownership. The browser needs no organization management API access.

## Prepare a test organization

Use an administrator for setup. Under **System settings → Organization → Departments**, create one root, Company, with Sales and Marketing as siblings. Add East under Sales. Reuse the root if it already exists. Add existing users under **Organization → Members**. Put a manager and an employee in Sales and a different person in each of East and Marketing.

## Verify with ordinary accounts

Use signed-in API tests and check stored rows after writes. Give the Sales manager **My departments and sub-departments** and the Sales employee **My departments** through separate direct roles. Assigning the manager's role to Sales would give it to everyone below Sales.

1. Create a contract for each person in their primary department. Compare the two Sales accounts before adding secondary memberships. The manager sees both Sales contracts and East's. The employee sees both Sales contracts. Neither sees Marketing's. Check list, count, detail and title edits. With the relevant action granted, both an unknown ID and an out-of-scope ID should return the same 404.
2. Create without a department and verify the saved primary ID. Try a secondary membership, then send an unrelated department or a forged owner directly to the API. Verify no forged row is stored. Repeat without an active membership.
3. Try moving the contract through Edit and through Transfer as an editor without Transfer. Both must fail. Grant Transfer with scope covering both departments, verify an allowed move and reject a forbidden destination. Recheck visibility as both teams.
4. Assign a separate test role to Sales and verify inheritance in East. Move a member and repeat requests without signing in again. Check inherited and direct roles separately, including loss of the last membership. Check anonymous access, failed lookups and missing fields fail closed. Measure list and count on representative subtrees before granting very broad scopes.
