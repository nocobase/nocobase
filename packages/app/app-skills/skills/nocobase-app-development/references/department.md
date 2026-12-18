# Connect an application to Department

Use one directory per application. The Default template does not preinstall `@nocobase/app-plugin-department`. Install and register it on demand. Check the installed package exports and the signed-in application's `/api/swagger` document before integrating components or calling endpoints.

## Choose one directory

- Inspect package.json, client/plugins.ts and server/plugins.ts. If Organization or its Enterprise extension is active, preserve the existing application and follow the [cutover guide](../../nocobase-app-upgrade/references/organization-upgrade.md). Never enable two writers of user.departmentId.
- Run `pnpm nocobase plugin register @nocobase/app-plugin-department` from the application root. Verify that its server plugin and client factory each appear once after Users. Run `pnpm nocobase db apply` and `pnpm nocobase skills sync`. Read `nocobase-app-plugin-department` from the app's synchronized Skills. The plugin owns the directory, positions, assignments and primary department. Do not add membership tables or edit Users.
- For Enterprise features, follow [commercial package access](plugins.md#commercial-package-access) to verify authorization for `@nocobase/app-plugin-department-pro` and install a compatible version. Register it after Department on both sides and repeat the migration and Skill synchronization steps. Consult `nocobase-app-plugin-department-pro` for Excel import, direct superiors, organization charts and reporting. Keep Community routes, fields and scopes unchanged. Disabling the extension hides its pages and retains direct relationships. Direct queries fall back to department superiors. Check suspended relationships and removed users before relying on reactivated edges.

## Adapt a business collection

1. On the main database, register the authorization resource and add a static nullable `departmentId` string of length 64 with an index. Keep the ID stable across renames. Name and path are display values. Use the plugin Skill's business-department-field and backfill references for migrations and database-specific SQL.
2. Create departments and assign members first. Reconcile primary assignments before filling null business fields. Use the owner's primary department, falling back to the creator only when there is no owner. Count missing values before and after. Keep existing values. Department scopes exclude unassigned records. Under these grants they remain visible only through owner or full access.
3. On create, default to the authenticated creator's primary department on the server. Use DepartmentSelect with a registered source. Resolve departmentSourcesToken from `@nocobase/app-plugin-department/server/tokens` and call `await sources.assertSelectable(sourceKey, userId, [departmentId], connection)` in the write transaction. Fix the source and actor on the server. Validate transfers too. Never accept account department changes through a profile form.
4. Choose My department or My department and below for each relevant action and optionally Records I own. Include all current assignments. The existing authorization resource determines the available scopes without a separate business table list. Change affected role rules before removing the field. Fail closed on lookup errors.
5. Pass departmentIds and includeDescendants from DepartmentFilterTree to the business endpoint. Resolve departmentScopeServiceToken and call `await scope.departmentFilter({ userId, scope: 'departments', departmentIds, includeDescendants, connection })`. Intersect the result with existing record rules for rows and counts. A false result means no matches. See the installed filter-lists reference for the paired example.

## Resolve people without widening access

Import DepartmentPeoplePicker, DepartmentName and useMyDepartments from `@nocobase/app-plugin-department/client`. Keep the existing Users visibility policy for selection and preview. Do not add a management permission to general people selection.

Use the Users scope service for department.members and department.leaders with departmentIds. For department.subjectLeaders and department.subjectSuperiors, validate subject support and supply the authorized reference person's subjectId. For example, { level: 2, type: 'department' } selects just the second level. Never substitute the operator for a missing reference person. Resolve departmentQueryServiceToken only in trusted server code. Keep raw memberships out of browser responses.

For interactive previews, `POST /api/users/scopes/resolve` requires Users view permission and defaults an omitted subject to the signed-in user. A hidden or missing reference person returns 404. Another visible person requires edit permission or the request returns 403. The viewer's policy filters the returned IDs, count and preview users.

For in-process calls, import `userScopeServiceToken` from `@nocobase/app-plugin-users/server` and resolve it with `const scopes = container.resolve(userScopeServiceToken)`. The service does not authorize the reference person. When acting for a viewer, first check the reference person's visibility and the viewer's permission to edit another person, as the HTTP route does. Obtain the viewer's Users view policy as `view`. Deny the preview if the policy is unavailable. Call `await scopes.resolve(conditions, { subjectId, policy: view, connection })` with the current transaction's connection when available. Omitting the optional `policy` skips viewer filtering. Never use those unfiltered results or counts for a restricted preview.

## Verify the result

Grant settings.department for the settings pages and department.read or department.manage for management actions. Test ordinary users separately. The signed-in me query may return only the caller's assignments including isPrimary, isLeader and positionName. Options and names omit rosters. Verify parent and child visibility, an unrelated user, records without departments and rejection of an invalid department on create. Check the installed pages-and-menu reference before embedding or ejecting pages. Merge changes into app-owned overrides manually.
