# Select people for a business action

Resolve departmentQueryServiceToken from `@nocobase/app-plugin-department/server/tokens` inside a trusted server action. Use membersOf(ids, { includeDescendants: true }), leadersOf(ids), departmentsOf(userIds), departmentsById(ids) or superiorsOf([subjectId], { levels: 2, type: 'department' }). Read the second level from result[subjectId].levels[1] or use an empty list. Batch IDs and pass connection for transactional reads. Do not expose raw directory results to the browser.

For saved conditions, import `userScopeServiceToken` from `@nocobase/app-plugin-users/server` and use `const scopes = container.resolve(userScopeServiceToken)` in the current application.

| Type                        | Params                                                 | Result                                                               |
| --------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------- |
| department.members          | { departmentIds: ['sales'], includeDescendants: true } | Members including descendants                                        |
| department.leaders          | { departmentIds: ['sales'] }                           | All leaders of the specified department only                         |
| department.subjectLeaders   | {}                                                     | Leaders of the reference person's primary department, including self |
| department.subjectSuperiors | { level: 2, type: 'department' }                       | Only the second level, empty above the root                          |

Validate with `{ subject: true }` only when the host supplies a reference person. Relative conditions require `subjectId` in process and raise `USER_SCOPE_SUBJECT_REQUIRED` without it. Do not substitute the operator. Keep static choices available without a subject. Preserve unavailable saved conditions without preview. No variables are required.

Use `DepartmentPeoplePicker` for interactive selection. General selection uses Users permissions without adding `department.read`: the picker reads `GET /api/departments/candidates`, whose total for a department matches the `department.members` preview below for the same viewer. Both paths below exclude disabled accounts and keep each person in first-match order.

- **HTTP preview.** `POST /api/users/scopes/resolve` requires Users view permission and defaults an omitted subject to the signed-in user. An explicit subject must be visible (404 if hidden or missing). Another visible person also requires edit permission (403 if denied). The viewer's policy filters the IDs, total and preview users.
- **In-process resolution.** The service never checks the reference person. When acting for a viewer, obtain that viewer's Users view policy as `view` and check the reference person yourself before resolving. Apply the same visibility and edit checks as the HTTP route. Deny the preview if the policy is unavailable. Then call `await scopes.resolve(conditions, { subjectId, policy: view, connection })` on the service resolved above, using the current transaction's connection when available. Omitting `policy` skips viewer filtering. Never use such results, including their count, for a restricted preview.

Signed-in /api/departments/me returns only the caller's assignments including isPrimary, isLeader and positionName. It takes no userId. The options and names endpoints provide directory labels, hierarchy and state without rosters.
