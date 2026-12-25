# Select people for a business action

Resolve departmentQueryServiceToken from `@nocobase/app-plugin-department/server/tokens` inside a trusted server action. Use membersOf(ids, { includeDescendants: true }), leadersOf(ids), departmentsOf(userIds), departmentsById(ids) or superiorsOf([subjectId], { levels: 2, type: 'department' }). Read the second level from result[subjectId].levels[1] or use an empty list. Batch IDs and pass connection for transactional reads. Do not expose raw directory results to the browser.

For saved conditions, import `userScopeServiceToken` from `@nocobase/app-plugin-users/server` and use `const scopes = container.resolve(userScopeServiceToken)` in the current application.

| Type                        | Params                                                 | Result                                                                                                                 |
| --------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| department.members          | { departmentIds: ['sales'], includeDescendants: true } | Members including descendants                                                                                          |
| department.members          | { from: 'subject', up: 0, includeDescendants: false }  | Members of the subject's primary department, or of the one `up` levels above                                           |
| department.leaders          | { departmentIds: ['sales'] }                           | All leaders of the specified department only                                                                           |
| department.leaders          | { from: 'subject', up: 1, onVacant: 'ascend' }         | Leaders of the department `up` levels above the subject's own                                                          |
| department.subjectSuperiors | { level: 2, type: 'department' }                       | Only the second level, empty above the root                                                                            |
| department.subjectLeaders   | {}                                                     | Saved conditions only: leaders of the subject's primary department, including self. Use department.leaders in new ones |

For `department.leaders` with `from: 'subject'`, `up` counts departments from the subject's primary one (0), including those without a leader. When the department reached has no enabled leader, `onVacant: 'ascend'` (the default) looks in the one above until it finds one, and `'stop'` names nobody. When the subject leads that department, the one above decides whatever `onVacant` says. No primary department, too many levels or no leader up to the root names nobody, without an error, so the host's rule for a vacancy applies.

Validate with `{ subject: true }` only when the host supplies the person the conditions are relative to. Relative conditions require `subjectId` in process and raise `USER_SCOPE_SUBJECT_REQUIRED` without it. Do not substitute the operator. Keep static choices available without a subject. Preserve unavailable saved conditions without preview. No variables are required.

Use `DepartmentPeoplePicker` for interactive selection. General selection uses Users permissions without adding `department.read`: the picker reads `GET /api/departments/candidates`, whose total for a department matches the `department.members` preview below for the same viewer. Both paths below exclude disabled accounts and keep each person in first-match order.

- **HTTP preview.** `POST /api/users/scopes/resolve` requires Users view permission and defaults an omitted subject to the signed-in user. An explicit subject must be visible (404 if hidden or missing). Another visible person also requires edit permission (403 if denied). The viewer's policy filters the IDs, total and preview users.
- **In-process resolution.** The service never checks that person. When acting for a viewer, obtain that viewer's Users view policy as `view` and check the subject yourself before resolving. Apply the same visibility and edit checks as the HTTP route. Deny the preview if the policy is unavailable. Then call `await scopes.resolve(conditions, { subjectId, policy: view, connection })` on the service resolved above, using the current transaction's connection when available. Omitting `policy` skips viewer filtering. Never use such results, including their count, for a restricted preview.

Signed-in /api/departments/me returns only the caller's assignments including isPrimary, isLeader and jobTitleName. It takes no userId. The options and names endpoints provide directory labels, hierarchy and state without rosters.
