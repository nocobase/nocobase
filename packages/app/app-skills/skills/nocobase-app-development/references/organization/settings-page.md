# Organisation routes and settings page

Part of [the organisation dimension](../organization.md). The handlers call [the organisation service](model-and-service.md#the-organisation-service).

## Routes

Authenticate the isolated router and guard every operation before validation. Import `pageAccess` and `actionAccess` from `@nocobase/authorization/core`. See [server routes](../server-routes.md).

```ts
routes.use('*', auth.required());

routes.get(
  '/departments',
  authz.guard(actionAccess('departments', 'view')),
  describeRoute({
    tags: ['Departments'],
    summary: 'List the department tree',
    operationId: 'listDepartments',
    responses: {
      '200': dataResponse(z.array(DepartmentNodeSchema)),
      ...apiErrorResponses,
    },
  }),
  async (c) => c.json({ data: await organization.listTree() }),
);
routes.post(
  '/departments/:departmentId/members',
  authz.guard(actionAccess('departments', 'assign')),
  describeRoute({
    tags: ['Departments'],
    summary: 'Add members to a department',
    operationId: 'addDepartmentMembers',
    responses: {
      '201': dataResponse(DepartmentMembersChangedSchema),
      ...apiErrorResponses,
      '404': apiErrorResponse(404),
    },
  }),
  apiValidator('param', DepartmentParams),
  apiValidator('json', AddDepartmentMembersInput),
  async (c) => {
    const changed = await organization.addMember({
      departmentId: c.req.valid('param').departmentId,
      ...c.req.valid('json'),
    });
    await refreshUsers(changed); // after the commit
    return c.json({ data: { changed } }, 201);
  },
);
```

`refreshUsers` is shown in [refresh sessions](subjects.md#refresh-sessions-after-membership-changes). A denied guard answers `403 PERMISSION_DENIED`, reason `AUTHORIZATION_DENIED`, on its own; turn the service's own validation errors into an `ApiError` (`INVALID_ARGUMENT`, `NOT_FOUND` or `ALREADY_EXISTS`) with a `reason` the page translates, and let anything else propagate. See [HTTP API design](../http-api.md): the schemas live in `server/routes/schemas.ts`, and `describeRoute()` and `apiValidator()` come from `@nocobase/app-server/router`. Validate every input, including that `userId` names an enabled user and that a new `parentId` creates no cycle. Answer an unknown department with 404.

## One localized name

Use one translated department label for navigation, the resource and the subject's `administration.title`. Register these operations in provider boot.

```ts
const label = (key: string) => ({ key, ns: 'my-app' });
authz.resources.define({
  id: 'departments',
  surface: 'settings',
  title: label('departments'),
  usedOn: ['settings.departments'],
  actions: {
    view: { title: label('authz.view') },
    assign: {
      title: label('authz.assign'),
      // Membership decides who may do what: a key or an Agent needs this ticked.
      risk: 'high',
    },
  },
});
```

## Seeded titles are translation descriptors

A department an administrator creates stores its title as plain text. A seeded department stores `encodeAuthorizationTitle({ key, ns })` from `@nocobase/authorization/core`, the way seeded permission-set titles are stored, and its translations ship in the client locales under the same `ns`. Return the stored value unchanged from every endpoint and render it with `titleText`, so the tree, the picker and the workspace all show it in the viewer's language.

## Settings page

Declare one settings page in `client/routes.ts` with `defineSystemSettingsRoutes`, titled with the same key and placed as a card in the Accounts and permissions category of System settings ([System settings navigation](../settings-navigation.md)); the department details are a child route, so they inherit the entry page's `authz`:

```ts
defineSystemSettingsRoutes([
  {
    // A card in the Accounts and permissions category, at /settings/departments.
    parent: SYSTEM_SETTINGS_CATEGORIES.account,
    name: 'departments',
    path: '/departments',
    navigation: {
      title: 'navigation.departments',
      description: 'navigation.departmentsDescription',
      icon: Network,
    },
    authz: pageAccess('settings.departments'),
    componentLoader: () => import('./pages/settings/departments/index.js'),
    children: [
      {
        name: 'department',
        path: ':departmentId',
        componentLoader: () =>
          import('./pages/settings/departments/department.js'),
      },
    ],
  },
]);
```

Lay the page out as a searchable tree on the left with create-child, rename and enable or disable, and the selected department on the right with a members tab (a table with a primary badge, add through a user picker, remove, set primary) and a basic-info tab. Show loading, empty and error states, translate every label and every error code, and gate membership changes with `useCan(actionAccess('departments', 'assign'))`. Register and guard separate `create`, `edit` and status actions when implementing those operations. Follow [pages and routes](../frontend/references/page.md), [child routes](../frontend/references/child-routes.md), [dialogs and drawers](../frontend/references/overlay.md), [list pages](../frontend/references/table.md) and [theme](../frontend/references/theme.md). Assigning permission sets is not part of this page.
