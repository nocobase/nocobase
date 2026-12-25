# Organization

> **Deprecated:** This plugin (along with `@nocobase/app-plugin-organization-pro`) is deprecated (`nocobase.pluginPolicy: "deprecated"`). Existing applications that already depend on it can continue using and maintaining it, but it is not recommended for new applications. Use `@nocobase/app-plugin-department` (enabled by default in the Default template) for new applications.

Organization manages departments, department managers and the memberships of existing NocoBase users. The Default template does not preinstall or enable it; new applications should use `@nocobase/app-plugin-department` instead. Once registered in a legacy application, it adds System settings › Organization with the Departments and Members pages, and the OpenAPI document lists its endpoints under `/api/organization`.

## Adding it to an application

For an existing application or an explicit legacy installation, install and register the plugin once from the application root (first-time registration of a deprecated plugin requires `--allow-deprecated`):

1. Run `pnpm nocobase plugin register @nocobase/app-plugin-organization --allow-deprecated`, or install it with `pnpm add @nocobase/app-plugin-organization` and wire the composition roots below.
2. Ensure `@nocobase/app-plugin-organization/client` is registered once in `client/plugins.ts`, after `users()`.
3. Ensure `@nocobase/app-plugin-organization/server` is registered once in `server/plugins.ts`, after `authentication`, `authorization` and `users`.
4. Start the application, or run `pnpm nocobase db apply`. The migrations create the organization tables; existing accounts appear as people without a department, and existing roles and grants stay as they were.

Enabling the plugin grants nothing by itself. In **Roles & permissions**, give a role the Departments and Members pages and the **Organization** permissions: **View departments and members** (`organization` `read`) shows the data and **Manage departments and members** (`organization` `manage`, high risk) changes it.

## Pages

The client adds an Organization category to System settings with two pages. Departments (`/settings/organization/departments`, route id `@nocobase/app-plugin-organization:departments`) shows the department tree with a name search and the selected department's parent, department manager, and member counts; managers create, rename, delete, and drag departments to a new parent there, and Delete stays disabled with the reason while a department has members or sub-departments. Members (`/settings/organization/members`, route id `@nocobase/app-plugin-organization:members`) opens on **All people**, above the department tree, with the tabs **All** and **Unassigned** for people without any department; `?department=<id>` opens that department instead, with the tabs **Include sub-departments** and **This department only**. The table shows each person's primary department and other departments, with the full path on hover or focus and a Manager badge where they head the department. The search finds departments and people; picking a person lists only them until **Clear** or a new search. Managers use **Change departments** on a row to edit one person's whole list of departments, each with Department manager and Primary department, and see what saving will change and warn about before they save. Checking people shows **Change departments in bulk**, which moves their primary department to one department and either removes or keeps the previous one; people already there are skipped. **Add members** on a department lists everyone with their primary department without searching, shows the first 50 and asks to search for more, and marks people already in the department. Each page needs its own page access, and its data needs `organization` `read`; without `manage` both are read-only. Every picker uses the organization's own person list, so `read` with `manage` is enough without read access to users; `manage` alone shows no list. The earlier per-department endpoints to make or remove the manager, set the primary department and remove a person remain available.

An application can also, or instead, put both pages in its business menu, where they keep the application's navigation: `organization({ routes: { menu: { path: '/hr', parent: '<app>:hr' } } })` opens them at `/hr/departments` and `/hr/members` under the application's `hr` menu group, `settings: false` removes the System settings entries and `pages` in either entry mounts only some pages. Each page keeps its one page grant wherever it is mounted, so existing grants keep working; the role editor lists the pages where they appear, and with no settings page left it lists the Organization actions under System settings › Capabilities without a settings page. Links between the pages, such as **View members** on a selected department and the empty organization's **Go to Departments**, open the page in the entry the viewer is in, or in the other one when it is mounted only there, and disappear when the page is mounted nowhere, only in System settings while `client.systemSettings.enabled` is `false`, or the viewer may not open it; `useOrganizationPageLink()` builds the same links and fills path parameters from `params`, linking to nothing while one is missing. A menu path of `/`, one under `/settings`, `/me` or a prefix the server answers itself (`/api`, `/assets`, `/runtime-modules`), or one another route holds is refused when the application starts. An extension page without `navigation` opens by its address in both entries without a menu entry, such as a tab beside Departments with its own grant. The [pages reference](skills/nocobase-app-plugin-organization/references/pages.md) has the options, permissions and examples.

`ORGANIZATION_ROUTES` names the settings route ids and `ORGANIZATION_MENU_ROUTES` the menu route ids, which stay stable: another plugin or the application replaces a page's component with `routeComponentOverrides` under them, keeping the path, permission, and menu entry, and an override for an entry the application did not mount is dropped. Both pages are also ejectable; `@nocobase/app-plugin-organization/client/page-kit` exports `DepartmentsView`, `MembersView`, and the dialogs they compose. An extension that adds organization pages mounts them with `defineOrganizationPageRoutes()` and the same options, so they follow the application's choice.

## Primary department in Users

With Users enabled, **My department** in user management matches people who share the viewer's current primary department. A viewer without one sees nobody through that scope. Adding a second membership leaves the primary department unchanged. Ending the primary assignment promotes the earliest remaining active assignment or clears the department if none remains. The next request uses the new scope, even in an existing session. Profile edits cannot change it.

Organization starts synchronizing a person on their first assignment. Installation does not rewrite existing accounts. Live changes update `user.departmentId` in the same transaction through the Users service, including account removal. A failed change rolls back both sides. Drafts, dry runs and historical reads leave the directory alone. The organization scopes below still use all active memberships, and existing business records keep their original department.

## Deleted accounts

Organization joins the authentication plugin's account removal: when an account is deleted, its active memberships end and the departments it managed are left without a manager, in the same transaction, and the change is recorded with the deleting person as the actor and in their language. If any later step of the deletion fails, the organization keeps its memberships. Deleted and service accounts never appear in the pages, the pickers or the counts. Memberships a deleted account kept from before the hook ran stay out of the pages too; with the account's id, remove them with `DELETE /api/organization/departments/{departmentId}/members/{userId}` and clear the manager role with `PATCH` on the same path and `{ "isHead": false }`.

Default does not configure user deletion, so the Users page offers no Delete until an application registers a role scope that both vets (`assertCanDelete`) and cleans up (`onDelete`) a deleted account; see the Users plugin.

The `@nocobase/app-plugin-organization/shared` entry exports the model, its indexes, and mutation rules. Extensions should register with `organizationServiceToken` during provider boot. The organization service wraps writes in a transaction, compares snapshots, and calls live commit hooks before committing. Register another storage and call `createRoutes` from a route registration to reuse the HTTP operations with a different authorization resource and storage. The storage supplies its transaction boundary and serializes edits to its own model. Keep identifiers and assignment creation timestamps when carrying draft records into live storage. `registerApiFields` adds request fields (`fields`, `apply`) or response fields (`response`, `respond`) to the department and member write endpoints; response fields are resolved in the write's transaction after the commit hooks, and an endpoint no extension extends keeps its original request and response. The database task lock coordinates live writes across server instances.

## Department roles and record access

In **Roles & permissions**, open a role, choose **Members**, and select **Department**. Search by name or parent path to distinguish departments with the same name. Assigning the role to a department includes members of every active sub-department, including ones created later. A person with several memberships receives the union of their roles. Moving a team changes inherited roles for everyone in it. Removing a membership or retiring a department removes that source of access. A receiving department does not inherit the retired department's grants. Direct grants remain in effect.

**Do not grant highly privileged roles to departments.** Assign them directly to individual users. Review who has `organization:manage` before enabling department roles. Anyone who can add people or move departments can change their own access and other people's access. Only user accounts can receive the unrestricted administrator role.

For business collections with both `ownerId` and `departmentId`, choose one of these record access options on a role.

- **My departments** includes records in any department where the user has an active membership, plus records the user owns.
- **My departments and sub-departments** also includes records in all active departments below those departments.

Both options require at least one active membership, even for the user's own records. Other roles may grant additional access. Moving the owner leaves the record in its original department. The departments in scope are one bound set condition however many there are; an empty set matches no record, and the scope is intersected with the request's own filter.

**The server must set the department on creation.** Record scopes do not validate new rows. Default to the creator's primary department and reject any selection outside their memberships. Authorize cross-department transfers separately. Follow the [Organization Skill](skills/nocobase-app-plugin-organization/SKILL.md) for setup and tests, and the [contract example](skills/nocobase-app-plugin-organization/references/contracts.md) for the migration, role editor and server checks.

## Department choices in business applications

Applications can register department sources with `businessDepartmentsToken` from `@nocobase/app-plugin-organization/server/business`. The application binds each source to a business action and decides which departments it allows. No source is available until registered. Ordinary users need no Organization settings access.

Use `GET /api/organization/departmentSources/{source}/options` for a searchable tree and the caller's assignment markers. Use `POST /api/organization/departmentSources/{source}/resolveNames` for a batch of labels, including explicitly permitted historical names. Both return the live organization revision. The [business integration guide](skills/nocobase-app-plugin-organization/references/department-choices.md) covers registration, request types, refresh, errors, server-side filters and write checks.

Business screens import `DepartmentFilterTree`, `DepartmentSelect`, `DepartmentLabel` and the hooks `useDepartmentTree`, `useDepartmentOptions`, `useDepartmentFilter`, `useMyDepartments` and `useDepartmentNames` from `@nocobase/app-plugin-organization/client/business`. They read only registered sources, share requests and caches per session and permissions, batch labels and load large trees page by page. Options, chosen values and labels show each department's full path from the root, naming ancestors the user cannot choose without offering them, so departments with the same name stay apart; `DepartmentLabel` takes `format='name'` for the short name. They are maintained separately from the settings pages, and neither side imports the other. See [department components and hooks](skills/nocobase-app-plugin-organization/references/business-components.md) for a contract list, form and transfer dialog, and the same screen built with hooks only.

## Read the live organization from another server plugin

Import the original token from `@nocobase/app-plugin-organization/server/tokens`. Declare the organization plugin as a peer dependency. A missing registration means the feature is unavailable. Hide it or report the missing plugin to the operator. An empty manager list means the plugin is present and found no manager.

```ts
import { organizationQueryServiceToken } from '@nocobase/app-plugin-organization/server/tokens';

if (!container.has(organizationQueryServiceToken)) {
  throw new Error('This operation requires Organization.');
}
const queries = container.resolve(organizationQueryServiceToken);
const managers = await queries.managersOf(userIds);
const chain = await queries.managementChainsOf([userId], { departmentId });

await connection.transaction(async (transaction) => {
  const local = queries.withConnection(transaction);
  const memberships = await local.membershipsOf(userIds);
  // Use memberships in this transaction.
});
```

**Always use `withConnection(transaction)` inside a transaction.** This lets the organization and account reads see pending changes. A call through the outer service can time out waiting for the only SQLite connection held by the caller. Discard the bound service when the transaction ends.

**Check permissions in the calling plugin.** The server service does not check `organization:read`. Authorize the request before sending results to a browser. Resolve user names and contact details through Authentication's `userAdministrationServiceToken`.

Resolve the token after registration. Wait until Organization has started to query it. A plugin that queries in its own `start()` must come after Organization. Calls from request handlers, jobs and `ready()` are safe.

Each batch returns a map with one entry per distinct input id. Missing results are empty arrays or `null`.

| Method                                  | Result per id                                                                                                                         |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `managersOf(userIds, options?)`         | People at the nearest occupied level.                                                                                                 |
| `managementChainsOf(userIds, options?)` | Levels from nearest to highest, with a department id and people at each level.                                                        |
| `headsOf(departmentIds)`                | The department's own head, or `null` for a vacancy, revoked department or unknown id.                                                 |
| `membershipsOf(userIds)`                | Active departments, primary first, with head and primary flags and ancestor ids from the root.                                        |
| `membersOf(departmentIds, options?)`    | Unique member ids including heads. Set `includeDescendants: true` to include the subtree.                                             |
| `departmentsById(departmentIds)`        | Name, status, ancestor ids and active descendant ids, excluding the department itself. Only this method includes revoked departments. |

Manager queries start at the primary assignment. Pass `{ departmentId }` to select a membership there, preferring the head assignment and otherwise the earliest assignment. A missing membership gives an empty result. The default line goes to the department head, then to successive parent heads. It follows the same line through vacancies, excludes the original person and repeated people, and stops at the root or a repeated position. Multiple occupants are ordered by assignment start date, creation time and id.

Head and manager queries omit deleted and service accounts. Disabled people remain eligible as starting points and appear with `disabled: true`. Both membership queries skip account checks, so check eligibility before assigning work or sending messages.

`revision()` returns an opaque value for the live organization. Compare it only for equality. Account changes alone do not invalidate organizational data. Each query checks the revision before using a cached snapshot. If a consistent snapshot cannot be obtained in three attempts, the service reports `ORGANIZATION_BUSY`.

The token name and export path, the six batch signatures, result fields and default rules are stable. Future versions can add methods, optional parameters or fields. Use `Pick<OrganizationQueryService, 'managersOf'>` for a test double that needs only one method. The mutation service, model, index and `registerManagementLine` are extension contracts. An extension may register a management line once in `boot()`. Its factory receives the model and index once per snapshot.

## Test fixtures

`tests/fixtures/quality-seed.ts` builds a large organization for measurements. From the repository root, run `APP_TEST_DATA=perf node --import tsx packages/plugins/app-plugin-organization/tests/fixtures/quality-seed.ts` on SQLite; for PostgreSQL, set `NOCOBASE_TEST_DB_DIALECT=postgres` and point the test database environment at a server that can create an isolated schema. It reports medians in milliseconds for writes, snapshot rebuilds and the first pages of the lists.

For permission and API checks, set `APP_TEST_DATA=quality`, supply a synthetic `ORGANIZATION_QUALITY_PASSWORD` of at least 12 characters and run the same file with `--serve`. It starts an isolated SQLite application on a loopback port and prints the API URL and a manifest of the sample identities, their grants, protected records and parameter bindings. Stop the process when finished.
