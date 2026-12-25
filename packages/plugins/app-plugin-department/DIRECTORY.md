# Department directory integration

The directory provider registers the query, scope and source tokens in the application container. During boot it registers the personal rules in Authorization and the conditions in Users. The client provider adds the corresponding editors to the Users picker. Set the scene’s subject capability only when the host can supply the person the conditions are relative to, and name that person with `subjectLabel`.

## Record access

Both personal rules apply to wildcard collections with a scalar `departmentId` on the main connection. The host controls available options, unions with independent grants and intersections with personal key limits. Personless keys cannot use personal rules. Service accounts have no assignments. A missing field or a read failure must deny the decision. No assignments yield an empty contribution. Each decision checks current metadata and makes one distinct join on active assignments and scope entries. No result persists across requests. More than 20,000 visible IDs fails the decision.

Use `departmentFilter` for a business filter in addition to the caller's policy. Treat false as no matches. Historical IDs transferred to an active department participate in its scope. Archived IDs have no entries. For write validation, call `assertSelectable(source, userId, ids, connection)` in the write transaction. Only active departments from the source qualify, including when a historical ID would match the record filter.

## People

Use the query token only inside the server. Supply the caller's connection for transactional reads. Raw query results retain disabled accounts. The Users service removes duplicates and disabled people. On behalf of a viewer, check access to that person and supply the viewer's policy. Never display unfiltered service results as a restricted preview.

- `department.members` takes departmentIds, or `from: 'subject'` with `up`, and optional includeDescendants.
- `department.leaders` takes departmentIds and stops at those departments, or `from: 'subject'` with `up` and `onVacant`.
- `department.subjectLeaders` takes an empty object and returns primary department leaders, including the subject if applicable. The picker no longer offers it; saved conditions keep their meaning and can still be edited.
- `department.subjectSuperiors` takes a positive level and optional type, department by default. Each hop uses the next person's primary assignment. Direct mode falls back per person. The query token reports the starting person's fallback reason and returns levels separately.

`from: 'subject'` starts at the subject's primary department and goes `up` that many levels (0, the default, is the department itself). Levels count departments, whether or not those on the way have a leader. For leaders, a department is vacant when it has no enabled leader: `onVacant: 'ascend'`, the default, goes on to the department above until one has a leader, and `'stop'` names nobody. A subject who leads the department reached never decides on themselves: the department above does, whatever `onVacant` says, and the same rules apply there. No primary department, more levels than there are, or no leader up to the root names nobody. These conditions, `department.subjectLeaders` and `department.subjectSuperiors` also answer a trace of the departments or superiors looked at.

## Picker data

Mount the four fixed GET paths before a department ID parameter. Require sign-in before validating input and disable scoped keys and Run access. The pickers need no department action; candidates also needs `users.view`, checked before its input. The me response uses only the authenticated principal. Options include nonselectable ancestors. Limit search to 200 characters. If more than 2,000 options match, refine the search before retrying. Names accepts up to 200 comma-separated IDs and includes deleted departments. Paths use root-to-leaf names separated by a slash.

| GET endpoint                  | Input                                                                                       | Returned data                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `/api/departments/me`         | No parameters                                                                               | The caller's active departments, primary first, including job title and leader status |
| `/api/departments/options`    | Optional source (any, mine, mineAndBelow or a registered key) and search                    | Matching departments, ancestors, selectable flags and total                           |
| `/api/departments/names`      | ids                                                                                         | Department labels, paths and deletion flags                                           |
| `/api/departments/candidates` | Optional departmentId, includeDescendants (default true), q, ids, page, pageSize (up to 50) | Enabled people's ID, name and username, ordered by name and then ID, with total       |

All four require a signed-in session or unrestricted personal API key. They reject scoped personal keys, system keys and Run credentials. They do not require department management access.

Candidates is what `DepartmentPeoplePicker` reads by default. It lists only enabled people the caller's `users.view` policy shows, so hidden and disabled people are neither listed, found, named by `ids` nor counted, and the total and every page come from one condition. A department and its sub-departments are read with the same member query as the `department.members` condition, so for the same department and viewer its total matches the condition preview of `POST /api/users/scopes/resolve`. A department without members answers zero people, a deleted or unknown department answers 404, and `ids` (up to 50) names a saved selection instead of listing a page. It returns no email, department, job title or assignment of anyone. The department management pages pass `data='management'` to the picker and keep reading the management tree and people list, which require `department.read`. A directory injected through `DepartmentDirectoryProvider` implements `candidates` for the business picker; without it the picker shows that it could not load and never reads `people`. The server-only query token has no corresponding HTTP endpoint.
