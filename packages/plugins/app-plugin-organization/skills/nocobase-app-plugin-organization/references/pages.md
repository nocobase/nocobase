# Where the organization pages open

Organization has two pages, Departments and Members. By default they are System settings pages in their own category, **Organization**, ordered 150 among the categories: `/settings/organization/departments` and `/settings/organization/members`. An application can also, or instead, put them in its business menu, so people open them beside the business pages and keep the business navigation. Use the plugin's `routes` option for this. Never copy the pages, add a page that redirects to `/settings/...`, or link to a hard-coded settings path.

This reference covers only where the management pages open. A department picker or a department filter inside a business page is a separate concern; build it with the business page, not with these options.

## Choose the entries

Pass `routes` to `organization()` in `client/plugins.ts`. `settings` keeps the System settings entries (`true`, the default), removes them (`false`) or keeps only some (`{ pages: [...] }`). `menu` adds business menu entries: `path` is the prefix the pages open under, `parent` the application's menu group, `order` places the pages among the group's other entries, and `pages` mounts only some of them. Page keys are `departments` and `members`.

| What the application wants                   | `routes`                                                                              |
| -------------------------------------------- | ------------------------------------------------------------------------------------- |
| System settings only (default)               | omitted                                                                               |
| Business menu only                           | `{ settings: false, menu: { path: '/hr', parent: '<app>:hr' } }`                      |
| Both entries                                 | `{ menu: { path: '/hr', parent: '<app>:hr' } }`                                       |
| Members in the menu, Departments in settings | `{ settings: { pages: ['departments'] }, menu: { path: '/hr', pages: ['members'] } }` |

Declare the menu group in the application's `client/routes.ts`. Its id is the application's package name from `client/runtime.ts` and the group's name, such as `@nocobase/app-template-default:hr`. A group without its own `path` keeps the plugin's prefix as the full path; when the group declares one, the prefix follows it.

```ts
// client/routes.ts, inside the application's defineAppRoutes([...])
{
  name: 'hr',
  navigation: { title: 'navigation.hr', icon: UsersRound, order: 20 },
  children: [],
},
```

```ts
// client/plugins.ts
const HR_MENU = '@nocobase/app-template-default:hr';

organization({
  routes: {
    settings: false,
    menu: { path: '/hr', parent: HR_MENU },
  },
}),
```

With this, Departments opens at `<base path>/hr/departments` and Members at `<base path>/hr/members`, in the application's shell with its menu. Add `navigation.hr` to the application's client locales. Without `parent` the pages are top-level menu entries. Deep links, `?department=<id>`, refreshing and the browser's back and forward buttons work in both entries, because the page state lives in the address.

The plugin refuses a configuration it cannot honor when the application starts: a `menu.path` of `/`, one under `/settings` or `/me`, or one with parameters; a page listed twice; and a list that is not page keys. A path another route already holds fails with the framework's `conflicts with route` error that names both routes; choose another prefix or rename the application's page. Registering `organization()` twice fails as for any plugin. A page key no page has, such as a misspelling, mounts nothing; check the menu after changing the lists.

## Permissions

Each page keeps its one page grant in both entries: **Departments** (`settings.organization.departments`) and **Members** (`settings.organization.members`). Granting a page opens it wherever it is mounted, and existing grants keep working when the entries change. The ids keep their `settings.` prefix for that reason; do not register other page ids for the menu entries. The data still needs **View departments and members** (`organization` `read`), and changes need **Manage departments and members** (`organization` `manage`). The API checks those actions on every request, whichever entry sent it and for direct calls too.

Role editing is unchanged. When the settings entries are removed, **Roles & permissions** lists the two pages under the business menu where they now appear, with the same grants, and the **Organization** permissions stay where they were. Removing the organization settings entries removes only this plugin's category; other settings pages and their permissions are not affected.

Check three accounts after changing the entries: one without the page grants, one with the pages and `read`, and one with `manage`. Each sees the same thing from the menu, from System settings and from a direct link, and the API answers them the same: 403 without the action, the data read-only with `read`, and changes accepted with `manage`.

## Links between the pages

The pages link to each other: the empty Members page offers **Go to organization management**, and the Departments page shows **View members** for the selected department. A link opens the page in the entry the viewer is in, falls back to the other entry when the page is mounted only there, and is left out when the page is mounted nowhere or the viewer may not open it. The application's base path is added by the router.

Build links to these pages the same way in application code and in extensions:

```tsx
import { useOrganizationPageLink } from '@nocobase/app-plugin-organization/client';
import { Link } from 'react-router';

const members = useOrganizationPageLink('members', {
  search: { department: departmentId },
});
return members ? <Link to={members}>View members</Link> : null;
```

`resolveOrganizationPageRoute(routes, key, pathname)` is the same choice without React, for a test or a helper.

## Replace a page

The route ids are stable. System settings routes are `ORGANIZATION_ROUTES.departments` and `.members`. Menu routes are `ORGANIZATION_MENU_ROUTES.departments` and `.members`, named `menuDepartments` and `menuMembers`. To replace a page's component, list `routeComponentOverrides` for both ids. An override for an entry the application did not mount is dropped instead of failing, so the same overrides work in every configuration. `pnpm nocobase plugin eject organization` offers `departments`, `members`, `menuDepartments` and `menuMembers`. The two units of a page share its source file.

## Mount an extension's pages the same way

An extension that adds organization pages, such as an organization chart, follows the application's choice instead of asking for a second one. The application passes one options object to both plugins:

```ts
// client/plugins.ts
const organizationRoutes = {
  settings: false,
  menu: { path: '/hr', parent: HR_MENU },
} satisfies OrganizationRouteOptions;

organization({ routes: organizationRoutes }),
organizationChart({ routes: organizationRoutes }),
```

The extension declares its pages with `defineOrganizationPageRoutes(options, pages)` from its own `routes`:

```ts
import { defineClientPlugin, pageAccess } from '@nocobase/app-client/plugins';
import {
  defineOrganizationPageRoutes,
  type OrganizationRouteOptions,
} from '@nocobase/app-plugin-organization/client';

export default defineClientPlugin<{ routes?: OrganizationRouteOptions }>({
  packageName: '@example/app-plugin-organization-chart',
  locales,
  routes: (options) =>
    defineOrganizationPageRoutes(options?.routes, [
      {
        key: 'chart',
        path: '/chart',
        authz: pageAccess('settings.organization.chart'),
        navigation: { title: 'navigation.chart', order: 30 },
        componentLoader: () => import('./pages/chart.js'),
        children: [
          {
            name: 'chartPositions',
            path: 'positions',
            componentLoader: () => import('./pages/chart-positions.js'),
          },
        ],
      },
    ]),
});
```

- The page opens at `/settings/organization/chart` in the Organization category and at `<menu.path>/chart` in the menu. Its settings route is named after the key (`chart`), its menu route `menuChart`, and its children are copied into both entries, the menu copies renamed the same way (`menuChartPositions`). Tabs are child routes whose paths are relative to the page, so the current tab comes from the address in both entries.
- `pages` in either entry lists keys of every package that uses the options, so `pages: ['members', 'chart']` mounts this plugin's Members and the extension's chart. A key that is left out is still declared but disabled, so its path stays free and overrides naming it are dropped.
- `authz` is the same in both entries. Declare the page access once, list it in the server resource's `usedOn`, and never give a menu entry its own page id.
- `navigation.order` orders the page among the organization pages: Departments is 10 and Members 20. `menu.order` shifts all of them together.
- Links to the extension's pages use `useOrganizationPageLink('chart', { packageName: '@example/app-plugin-organization-chart' })`. Links keep the query parameters they are given, such as `?department=<id>`, so a page can hand its context to the next one.
- An extension that replaces Departments or Members lists overrides for both their settings and menu route ids, as above.

## Verify

1. Start the application with each configuration it supports. Open the menu entries and, when kept, the System settings entries. Confirm the settings category keeps its place when present and is gone when no organization page is left there.
2. Open a department deep link such as `/hr/members?department=<id>`, refresh, and use back and forward. The same department stays selected.
3. In an empty organization, follow **Go to organization management** from Members, and **View members** from Departments. Each opens the page in the same entry, or in the other entry when the page is mounted only there. With a page mounted nowhere, its link is gone.
4. Repeat steps 1 and 3 with the three accounts from Permissions, and call `GET /api/organization/departments` and a write with each.
