# @nocobase/app-plugin-department

Community plugin enabled by default in new Default applications. In a custom application, register the default export from `/server` after Users and call the default factory from `/client` after Users. The directory owns one extension registry per application. Import the original tokens from `/server/tokens` and `/client`. Register contributions at boot and retain disposers for shutdown.

The plugin registers department queries, selectable sources, two personal record scopes, four signed-in picker endpoints and four Users conditions. It requires Users, Authorization and Authentication. The conditions name the leaders or members of chosen departments, or of the department a person belongs to or one above it, and a person's superiors. See [Directory integration](DIRECTORY.md) for permission boundaries and an isolated example. This package installs no sample records.

## Pages

`department()` registers System settings › Departments, a module whose tabs are **Departments & members** (`/settings/department/members`) and **Job titles** (`/settings/department/job-titles`). Both open with the page access `settings.department`; the data needs the `department` resource's `read`, and without `manage` the pages are read-only. Other plugins can add pages to the same tab bar.

- Departments & members: the department tree with headcounts beside the people of the selection, All / Assigned / Unassigned counts, Include sub-departments, search across departments, names and usernames, and drawers to add a department, show and edit its details and heads, delete it with each member's destination and the records' disposition, add members with job titles, and edit one person's departments. People sort by name, each department stays beside its job title, and a row's menu opens the person's departments. Below 1024 pixels the tree opens from a department bar as a sheet, so the people of the selection come first; on a phone they show as cards with the same menu.
- Job titles: each title with its current holders, departments and status, sortable by the first three, with a name search and a status filter; add and rename in a dialog, disable with a reminder that holders keep it, and delete only titles nobody ever held; the row menu says why a used one cannot be deleted.

The search, filters, sort and page of both lists stay in the address, so a refresh, a link and Back show the same rows.

Choose where the pages open with the route options; route ids are `@nocobase/app-plugin-department:members` and `:jobTitles`, and `:menuMembers` and `:menuJobTitles` in the business menu:

```ts
department({
  routes: {
    settings: { pages: ['jobTitles'] }, // or false; all pages by default
    menu: { path: '/hr', parent: 'myapp:people', pages: ['members'] },
  },
});
```

Dialogs and drawers are child routes (`departments/new`, `departments/:departmentId`, `departments/:departmentId/remove`, `add`, `users/:userId`, `actions/:actionKey`; `new` and `:jobTitleId` for job titles), so they can be linked and closed with Back. Another plugin adds a button and panel to the member list through `memberListActions` (opened at `actions/:actionKey`; with `availableWhenEmpty: true` also offered beside Add department, in the middle of the empty page, while no department exists) and a section to the member editor through `memberEditorSections`.

A section that asks about unsaved changes itself before opening another page calls its `allowLeave` right before navigating, so the editor does not ask a second time.

A host shows the pages over its own source, read-only or with its own saving through `DepartmentWorkspaceProvider`, and keeps their drawers to one region with `OverlayScopeProvider`; another plugin adds a tab through `moduleTabs`. See [Place Department pages](skills/nocobase-app-plugin-department/references/pages-and-menu.md).

Every page is ejectable (`nocobase plugin eject department`); a page file only composes what `@nocobase/app-plugin-department/client/page-kit` exports.

The pages read `/api/departments/*`.

See the [integration guide](skills/nocobase-app-plugin-department/SKILL.md) for the public integration contract and prerequisites.

## Installation

Enable Authentication, Authorization, Concurrency and Users before Departments. Disable Organization and Organization Pro first. Their data remains in place. This plugin creates five tables in the main database, with no initial job titles or automatic account updates. For multiple server processes configure a shared concurrency backend. After first activation, review and apply primary department reconciliation before relying on account department fields.

## Management API

All paths are relative to `/api/departments`. Read operations require `department/read` and accept sessions, API keys and authorized runs. Writes require `department/manage` and a session or API key. The generated OpenAPI document lists input fields and response formats. The login-only selection, name and personal lookup routes are separate contributions and must be registered before the parameterized detail route.

| Method        | Path                                 | Result                                                                            |
| ------------- | ------------------------------------ | --------------------------------------------------------------------------------- |
| GET           | `/tree`                              | Active departments, leaders, distinct subtree headcounts and assignment totals    |
| GET           | `/search`                            | Department and person matches by `q` with separate totals                         |
| GET           | `/members`                           | People and active assignments, by subtree, assignment or `search` text            |
| GET           | `/people`                            | Account candidates, including disabled people and excluding service accounts      |
| GET           | `/users/{userId}`                    | Membership editor data and registered extension values                            |
| GET           | `/{departmentId}`                    | Path, leaders, direct member count and membership version                         |
| POST          | collection root                      | Create a department with a nullable parent                                        |
| PATCH         | `/{departmentId}`                    | Rename, reparent or replace leaders                                               |
| POST          | `/{departmentId}/addMembers`         | Add up to 500 people atomically                                                   |
| POST          | `/users/{userId}/replaceAssignments` | Replace active assignments and supplied extension sections                        |
| POST          | `/{departmentId}/remove`             | Close a leaf and transfer or archive its records                                  |
| GET, POST     | `/job-titles`                        | List or create shared job titles                                                  |
| PATCH, DELETE | `/job-titles/{jobTitleId}`           | Rename, toggle or delete a never-used job title                                   |
| POST          | `/users/syncPrimaryDepartments`      | Submit `{"dryRun":true}` for a count and up to 20 examples. Submit `{}` to apply. |

`/members` and `/job-titles` take an optional `orderBy`, which sorts every match before paging: `name` or `name desc` for members; `name`, `activeCount` or `departmentCount`, each optionally followed by ` desc`, for job titles. Names follow the request's language. Without it members are listed by primary department path and then name, and job titles by name.

For removal, copy the detail response's `memberCount` and `membersVersion` into `members.expected.count` and `members.expected.version`. Provide `members.groups` containing assignment IDs and a destination per group. An optional `members.default` covers remaining assignments. Destinations are `"leave"` or `{"departmentId":"..."}`. Specify `records.mode` as `archive` or `transfer` with a receiving `departmentId`. Refresh on `MEMBERS_CHANGED`. A transfer keeps an existing destination assignment and fills its missing job title. A departure promotes the oldest remaining assignment when necessary.

The CLI command is `department users sync-primary`. The people picker is hidden from CLI discovery and retains its explicit read action for authorized runs.

## Transaction contract

Use `departmentExtensionsToken.mutate(actorId, callback)` for extension writes. Edit the maps in the callback using root-to-parent ancestor IDs. Use its connection for all extension writes. The application lock is `department:directory` with a ten-second acquisition timeout. `departmentDirectoryState` holds one row with the directory's `revision`. Every write reads it before the directory and advances it before writing. If another process saved in between, for example after the lock expired in a paused process, the whole transaction rolls back with `LOCK_TIMEOUT` and can be retried. Never write that table yourself. A user removal uses the existing account transaction. The graph compares typed edges before and after the plan. An added edge within a strongly connected component rejects the transaction with `REPORTING_CYCLE`. Existing cycles can be repaired.

Read active assignments with `endedAt IS NULL`. The only active primary is mirrored to the account. Ended rows retain their job title and lose both flags. Read `departmentScopeEntries` on the main connection using an active ancestor ID. Mode `self` includes transferred records resolving to that department. Add `below` for descendants. Archived and broken transfer chains yield no entries. Recheck permissions on each request and deny access on lookup failure. Transactional permission notifications refresh open clients after commit.

## Test data

Run `pnpm --filter @nocobase/app-plugin-department test` from the source workspace. Server tests use an isolated database, and client tests use a test-only directory with fictional people.
