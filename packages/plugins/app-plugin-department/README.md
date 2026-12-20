# @nocobase/app-plugin-department

Community plugin enabled by default in new Default applications. In a custom application, register the default export from `/server` after Users and call the default factory from `/client` after Users. The directory owns one extension registry per application. Import the original tokens from `/server/tokens` and `/client`. Register contributions at boot and retain disposers for shutdown.

The plugin registers department queries, selectable sources, two personal record scopes, four signed-in picker endpoints and four Users conditions. It requires Users, Authorization and Authentication. See [Directory integration](DIRECTORY.md) for permission boundaries and an isolated example. This package installs no sample records.

## Pages

`department()` registers System settings › Departments, a module whose tabs are **Departments & members** (`/settings/department/members`) and **Job titles** (`/settings/department/job-titles`). Both open with the page access `settings.department`; the data needs the `department` resource's `read`, and without `manage` the pages are read-only. Extensions can register additional pages in the same tab bar.

- Departments & members: the department tree with headcounts beside the people of the selection, All / Assigned / Unassigned counts, Include sub-departments, search across departments, names and usernames, and drawers to add a department, show and edit its details and heads, delete it with each member's destination and the records' disposition, add members with job titles, and edit one person's departments. On a phone the tree opens from a department bar as a sheet and people show as cards.
- Job titles: each title with its current holders and status, add and rename in a dialog, disable with a reminder that holders keep it, and delete only titles nobody ever held.

Choose where the pages open with the route options; route ids are `@nocobase/app-plugin-department:members` and `:jobTitles`, and `:menuMembers` and `:menuJobTitles` in the business menu:

```ts
department({
  routes: {
    settings: { pages: ['jobTitles'] }, // or false; all pages by default
    menu: { path: '/hr', parent: 'myapp:people', pages: ['members'] },
  },
});
```

Dialogs and drawers are child routes (`departments/new`, `departments/:departmentId`, `departments/:departmentId/remove`, `add`, `users/:userId`, `actions/:actionKey`; `new` and `:jobTitleId` for job titles), so they can be linked and closed with Back. Another plugin adds a button and panel to the member list through `memberListActions` (opened at `actions/:actionKey`) and a section to the member editor through `memberEditorSections`.

Every page is ejectable (`nocobase plugin eject department`); a page file only composes what `@nocobase/app-plugin-department/client/page-kit` exports.

The pages read `/api/departments/*`.

See the [integration guide](skills/nocobase-app-plugin-department/SKILL.md) for the public integration contract and prerequisites.

## Installation

Enable Authentication, Authorization, Concurrency and Users before Departments. Disable Organization and Organization Pro first. Their data remains in place. This plugin creates four tables in the main database, with no initial job titles or automatic account updates. For multiple server processes configure a shared concurrency backend. After first activation, review and apply primary department reconciliation before relying on account department fields.

## Upgrading from position names

Job titles were called positions in earlier versions. Upgrading runs the migration `202612200001_department_job_titles`, which moves the `departmentPositions` table to `departmentJobTitles` and `departmentAssignments.positionId` to `jobTitleId` with every ID, name, status and assignment kept; rolling the migration back restores the earlier names. The old names are not served alongside the new ones, so update every caller in the same upgrade:

| Area                   | Earlier name                                                                                                      | Current name                                                                                                      |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| HTTP paths             | `/api/departments/positions`, `/api/departments/positions/{positionId}`                                           | `/api/departments/job-titles`, `/api/departments/job-titles/{jobTitleId}`                                         |
| Operation IDs          | `departmentListPositions`, `departmentCreatePosition`, `departmentUpdatePosition`, `departmentDeletePosition`     | `departmentListJobTitles`, `departmentCreateJobTitle`, `departmentUpdateJobTitle`, `departmentDeleteJobTitle`     |
| Request and response   | `positionId`, `positionName`, `positionEnabled`                                                                   | `jobTitleId`, `jobTitleName`, `jobTitleEnabled`                                                                   |
| Error reasons          | `POSITION_NAME_TAKEN`, `POSITION_DISABLED`, `POSITION_IN_USE`                                                     | `JOB_TITLE_NAME_TAKEN`, `JOB_TITLE_DISABLED`, `JOB_TITLE_IN_USE`                                                  |
| Page key and route ids | `'positions'`, `:positions`, `:menuPositions`                                                                     | `'jobTitles'`, `:jobTitles`, `:menuJobTitles`                                                                     |
| Ejectable pages        | `positions`, `positionsCreate`, `positionsEdit` and their `menu` copies                                           | `jobTitles`, `jobTitlesCreate`, `jobTitlesEdit` and their `menu` copies                                           |
| Client exports         | `DepartmentPositionsPage`, `PositionsView`, `PositionForm`, `Position`, `DepartmentApi.positions` and its writers | `DepartmentJobTitlesPage`, `JobTitlesView`, `JobTitleForm`, `JobTitle`, `DepartmentApi.jobTitles` and its writers |
| Server types           | `AssignmentInput.positionId`, `UserDepartment.position`, `DirectoryDraft.positions`, `MyDepartment.positionName`  | `AssignmentInput.jobTitleId`, `UserDepartment.jobTitle`, `DirectoryDraft.jobTitles`, `MyDepartment.jobTitleName`  |
| Page addresses         | `…/department/positions`, `…/positions/new`, `…/positions/{id}`                                                   | `…/department/job-titles`, `…/job-titles/new`, `…/job-titles/{id}`                                                |

1. Replace the earlier names in code, scripts and API clients that call these routes, and in `department({ routes })` page lists.
2. If the application took over a Job titles page with `nocobase plugin eject`, take over the current keys again (`pnpm nocobase plugin eject @nocobase/app-plugin-department jobTitles`), carry your changes over, and remove the overrides of the earlier keys.
3. Run `pnpm nocobase db apply`, then check the Job titles page and a person's departments.

Saved links to the earlier page addresses keep opening the same page or dialog; nothing else answers to the earlier names.

## Management API

All paths are relative to `/api/departments`. Read operations require `department/read` and accept sessions, API keys and authorized runs. Writes require `department/manage` and a session or API key. The generated OpenAPI document lists input fields and response formats. The login-only selection, name and personal lookup routes are separate contributions and must be registered before the parameterized detail route.

| Method        | Path                                 | Result                                                                            |
| ------------- | ------------------------------------ | --------------------------------------------------------------------------------- |
| GET           | `/tree`                              | Active departments, leaders, distinct subtree headcounts and assignment totals    |
| GET           | `/search`                            | Department and person matches by `q` with separate totals                         |
| GET           | `/members`                           | People and active assignments, optionally restricted to a subtree                 |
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

For removal, copy the detail response's `memberCount` and `membersVersion` into `members.expected.count` and `members.expected.version`. Provide `members.groups` containing assignment IDs and a destination per group. An optional `members.default` covers remaining assignments. Destinations are `"leave"` or `{"departmentId":"..."}`. Specify `records.mode` as `archive` or `transfer` with a receiving `departmentId`. Refresh on `MEMBERS_CHANGED`. A transfer keeps an existing destination assignment and fills its missing job title. A departure promotes the oldest remaining assignment when necessary.

The CLI command is `department users sync-primary`. The people picker is hidden from CLI discovery and retains its explicit read action for authorized runs.

## Transaction contract

Use `departmentExtensionsToken.mutate(actorId, callback)` for extension writes. Edit the maps in the callback using root-to-parent ancestor IDs. Use its connection for all extension writes. The application lock is `department:directory` with a ten-second acquisition timeout. A user removal uses the existing account transaction. The graph compares typed edges before and after the plan. An added edge within a strongly connected component rejects the transaction with `REPORTING_CYCLE`. Existing cycles can be repaired.

Read active assignments with `endedAt IS NULL`. The only active primary is mirrored to the account. Ended rows retain their job title and lose both flags. Read `departmentScopeEntries` on the main connection using an active ancestor ID. Mode `self` includes transferred records resolving to that department. Add `below` for descendants. Archived and broken transfer chains yield no entries. Recheck permissions on each request and deny access on lookup failure. Transactional permission notifications refresh open clients after commit.

## Test data

Run `pnpm --filter @nocobase/app-plugin-department test` from the source workspace. Server tests use an isolated database, and client tests use a test-only directory with fictional people.
