# Place Department pages

Grant settings.department for the page, department.read for management reads and department.manage for writes. Settings default to /settings/department with members and job titles under the module `@nocobase/app-plugin-department:department`. Example client registration options:

```ts
department({
  routes: {
    settings: true,
    menu: { path: 'directory', order: 20, pages: ['members', 'jobTitles'] },
  },
});
```

Use a free business path and optionally a parent navigation group. Use settings: false for menu-only placement or { pages: ['members'] } for a subset. Menu copies use menuMembers and menuJobTitles with the same permissions. Embed DepartmentSelect or DepartmentPeoplePicker in a host form without mounting management pages. For app-owned pages list the installed units with `pnpm nocobase plugin eject @nocobase/app-plugin-department --list` and pass the exact page key, such as `members` or the menu copy `menuMembers`, as a separate argument. Review local overrides on upgrades.

## Embed and override

For a custom route, declare the host page permission. Import DepartmentMembersPage or DepartmentJobTitlesPage from `@nocobase/app-plugin-department/client`, render `<DepartmentMembersPage />` or `<DepartmentJobTitlesPage />` in the route's page, and declare `departmentPageChildren('members')` or `departmentPageChildren('jobTitles')` from the same entry as the route's `children`, so adding, editing and deleting open their drawers on that route. The pages load on first render and keep their internal permission checks: without `department.read` they show the no-access state, and without `department.manage` they are read-only. An embedded page shows no module tabs. Use `const { data, loading } = useMyDepartments()` from the same entry for the signed-in person's assignments, primary first.

```tsx
// client/routes.ts of the business plugin
import { departmentPageChildren } from '@nocobase/app-plugin-department/client';
import { defineAppRoutes } from '@nocobase/app-client/plugins';
import { pageAccess } from '@nocobase/authorization/core/access';

defineAppRoutes([
  {
    name: 'team',
    path: '/team',
    auth: 'required',
    authz: pageAccess('team'), // the business page's own permission
    navigation: { title: 'navigation.team' },
    componentLoader: () => import('./pages/team.js'),
    children: departmentPageChildren('members'),
  },
]);

// client/pages/team.tsx
import { DepartmentMembersPage } from '@nocobase/app-plugin-department/client';

export default function TeamPage() {
  return <DepartmentMembersPage />;
}
```

The full page ID is the package name followed by a colon and the page key, for example `@nocobase/app-plugin-department:members`. Keep menu paths outside /, /settings, /me, /api and /assets. Ejected client pages and server handlers are app-owned copies. Merge upstream changes manually on each upgrade. For server overrides match the operation ID to the installed nocobase.ejectable.server manifest.

## Supply the data, saving and tabs

Everything in this section is optional: a page with no provider and no registration reads and saves through `/api/departments` and keeps its own tabs. All names come from `@nocobase/app-plugin-department/client` unless another entry is named.

### Show the pages over another source

Wrap an embedded page in `DepartmentWorkspaceProvider`:

```tsx
import {
  DepartmentMembersPage,
  DepartmentWorkspaceProvider,
  type DepartmentWorkspace,
} from '@nocobase/app-plugin-department/client';
import { useMemo } from 'react';

import { archiveApi, archiveDirectory } from '../archive-client.js';

export function ArchivedMembers({ archiveId }: { archiveId: string }) {
  const workspace = useMemo<DepartmentWorkspace>(
    () => ({
      api: archiveApi(archiveId), // a DepartmentApi
      directory: archiveDirectory(archiveId), // a DepartmentDirectoryClient
      readOnly: true,
    }),
    [archiveId],
  );
  return (
    <DepartmentWorkspaceProvider key={archiveId} value={workspace}>
      <DepartmentMembersPage />
    </DepartmentWorkspaceProvider>
  );
}
```

- `api` answers the management calls of the pages and drawers, `directory` those of the pickers and names. Memoize both; the `key` starts a new source from fresh pages. Names are cached per source.
- `readOnly` hides every control that changes something, even from a viewer with `department.manage`; browsing and search stay. It is not a permission: refuse writes on the server behind `api`. Buttons registered through `memberListActions` are not hidden; read `useDepartmentWorkspace().readOnly` in them.
- `createButton: 'primary' | 'outline'` sets the look of Add department and Add job title and draws Add members as an outline button. Leave it out to keep the usual look.
- `addMembersButton: 'primary' | 'outline'` sets the look of Add members on its own and leaves Add department and Add job title as they are. Leave it out to let it follow `createButton`.
- `createDepartmentApi(client)` from `@nocobase/app-plugin-department/client` builds `api` over any client with `request()`. When your source answers the same requests under another path, pass one that rewrites `path`, then replace the calls that differ.
- `revision` names the state of the source. A new value reads the department tree, the members and the job titles again while what is on screen stays, and leaves an open dialog or drawer as it is. Keep `api` and `directory` the same objects then.
- `highlight: { kind: 'department' | 'person' | 'jobTitle', id }` scrolls to that row and tints it for a moment, opening the departments above it first. Pass a new object each time; the URL is what selects or searches: `?department=` and `?q=`, with `&person=<userId>` beside `q` on Departments & members to select one person.
- To send the viewer to a person, open Departments & members with `?q=<name>&person=<userId>`, and `&department=<departmentId>` for the department the list returns to once the search is cleared. The name fills the search box above the tree, the ID selects exactly that person among people of the same name, and the page points out their row by itself; `person` without `q` selects nobody. The page does so once per person, so pass `highlight` as well when the same link has to point them out again.
- The page and permission checks of the pages still apply: the viewer needs `department.read`, and `department.manage` to change anything.
- `api.members({ search })` narrows the list to names or usernames containing the text, as `GET /api/departments/members?search=` does. The pages' own search box calls `api.search`.

### Take over saving in the editors

`editors.open(target)` runs once an editor has loaded its object. `target` is `{ kind: 'department' | 'person' | 'jobTitle', id, mode: 'edit' | 'remove', data }`. Return a session for the editors to take over and `undefined` for the rest. Adding a department, members or a job title always goes through `api`.

```tsx
const editors: DepartmentEditorExtension = {
  open: (target) => {
    if (target.kind !== 'department' || target.mode !== 'edit')
      return undefined;
    return {
      Header: () => <p>Changes wait for a review before they apply.</p>,
      submit: async (input) => {
        const sent = await sendForReview(target.id, input);
        return sent
          ? { status: 'saved', message: 'Sent for review' }
          : { status: 'open' };
      },
    };
  },
};
```

- `Header` shows above the form, or inside the question before a job title is deleted or disabled.
- `removal: { description?, confirmation? }` replaces what the drawer deleting a department says below its title and in the question before it deletes, for a source where the usual “cannot be undone” does not hold. Pass translated text; one left out stays the usual one.
- `submit` receives what the matching `api` method takes after the ID and replaces that call; an unchanged form submits too. `saved` closes the editor and shows `message` or the usual text. `open` keeps the editor with everything entered. A rejection is reported like a failed `api` call.
- `addedMessage(kind)` supplies the success message after `api` added a `'department'`, `'members'` or a `'jobTitle'`. It is asked once the call has resolved, so `api` can prepare the text; return `undefined` for the usual one.
- Keep `open` free of side effects; React may call it twice in development.

### Add a tab to the module

Register the page as a child of `DEPARTMENT_MODULE_ROUTE` in System settings, render it inside `DepartmentFrame` from `@nocobase/app-plugin-department/client/page-kit`, and name its route in a service provider:

```ts
this.app.container.resolve(departmentClientExtensionsToken).moduleTabs.add({
  key: 'archive',
  order: 25, // the plugin's own tabs are at 10, 20, 30, 40 and 50
  routes: { settings: 'my-plugin:archive' }, // `menu` for the business menu copy
  access: archiveAccess, // optional, checked besides the route's own `authz`
});
```

Give the route the same `navigation.order` as the tab: the Departments entry of System settings opens the module's first page by that order, so a route without one takes the place of Departments & members. The tab shows only in the entries it names and only to viewers who pass both checks. `access` hides the tab alone; protect the page with the route's `authz`.

### Keep drawers and dialogs to one region

`OverlayScopeProvider` makes the drawers and dialogs below it cover only its region, so a panel beside it stays visible and usable:

```tsx
<div className='flex h-full'>
  <OverlayScopeProvider enabled={wide} className='h-full flex-1'>
    <DepartmentMembersPage />
  </OverlayScopeProvider>
  <NotesPanel />
</div>
```

- Give the region a bounded height; its content scrolls inside it.
- Set `enabled` from the width of the content area, not the window's: turn it off where the region is too narrow for a drawer. A panel already open stays where it is, with what the viewer entered.
- It reaches only panels the page opens itself. The application opens the panel of a route that declares `presentation`, over the whole page, so drop it from the children: `departmentPageChildren('members').map(({ presentation: _, ...route }) => route)`.
- `returnFocus` names where focus goes when the element that opened the panel is gone.

Windows of your own that open beside them use `RouteDrawer` and `RouteDialog` from the `page-kit` entry, which follow the same region, and `useDiscardGuard` to ask before unsaved input is lost. A list of your own beside them can use `DataTable`, `DataTableColumnHeader`, `DataTableSearch`, `RecordLink`, `RowActions` and `useTableUrlState` from the same entry.

## Reuse the components in an ejected copy

First check that `pnpm nocobase plugin eject @nocobase/app-plugin-department --list` shows `members`; an installed version that does not declare its pages yet answers `EJECT_MANIFEST_MISSING`. Then `pnpm nocobase plugin eject @nocobase/app-plugin-department members` copies the page into `client/overrides/@nocobase/app-plugin-department/` and registers the copy in place of the plugin's; add `--dry-run` to see the change first. Keep the copy on the public entry: take the pickers from `@nocobase/app-plugin-department/client`, never from the plugin's internal files, so they keep the directory, the permissions and the server's checks. For example, an application that adds a department filter and a reviewer column to its copy:

```tsx
import {
  DepartmentFilterTree,
  DepartmentName,
  DepartmentPeoplePicker,
  type DepartmentFilterValue,
} from '@nocobase/app-plugin-department/client';
import { useState } from 'react';

export default function MembersPage() {
  const [filter, setFilter] = useState<DepartmentFilterValue>({
    departmentIds: [],
    includeDescendants: true,
  });
  const [reviewers, setReviewers] = useState<string[]>([]);
  return (
    <div className='flex gap-4 max-sm:flex-col'>
      <DepartmentFilterTree value={filter} onChange={setFilter} />
      <section className='min-w-0 flex-1'>
        <DepartmentPeoplePicker
          value={reviewers}
          departmentId={filter.departmentIds[0]}
          onChange={setReviewers}
        />
        {filter.departmentIds.map((id) => (
          <DepartmentName key={id} id={id} mode='path' />
        ))}
        {/* The rest of the ejected page, reading its list with `filter`. */}
      </section>
    </div>
  );
}
```

`departmentId` marks the people who already work in that department and keeps them out of the choice. By default the picker reads `GET /api/departments/candidates` with the signed-in person's `users.view`: enabled people by name and username, without head counts or Unassigned. A copy of a management page that needs head counts, Unassigned and disabled people passes `data='management'`, which reads the management directory and requires `department.read`. `DepartmentFilterTree` only proposes a filter: the list endpoint applies it inside the reader's own access, as in [filter-lists.md](filter-lists.md). Run `pnpm nocobase plugin eject --check` after upgrading the plugin and merge its changes into the copy by hand.

## Expected operations

Compare these operation IDs with the signed-in app's /api/swagger before integrating. The three self-service lookups (me, options and names) require sign-in; candidates requires sign-in and `users.view`. Other management reads require department.read and writes require department.manage.

| Method | Route                                                | Operation ID                       |
| ------ | ---------------------------------------------------- | ---------------------------------- |
| GET    | `/api/departments/tree`                              | `departmentGetTree`                |
| GET    | `/api/departments/search`                            | `departmentSearchDirectory`        |
| GET    | `/api/departments/members`                           | `departmentListMembers`            |
| GET    | `/api/departments/users/{userId}`                    | `departmentGetMember`              |
| GET    | `/api/departments/people`                            | `departmentListPeople`             |
| GET    | `/api/departments/{departmentId}`                    | `departmentGetDepartment`          |
| GET    | `/api/departments/job-titles`                        | `departmentListJobTitles`          |
| GET    | `/api/departments/me`                                | `departmentGetMyDepartments`       |
| GET    | `/api/departments/options`                           | `departmentListDepartmentOptions`  |
| GET    | `/api/departments/names`                             | `departmentListDepartmentNames`    |
| GET    | `/api/departments/candidates`                        | `departmentListPeopleCandidates`   |
| POST   | `/api/departments`                                   | `departmentCreateDepartment`       |
| PATCH  | `/api/departments/{departmentId}`                    | `departmentUpdateDepartment`       |
| POST   | `/api/departments/{departmentId}/remove`             | `departmentRemoveDepartment`       |
| POST   | `/api/departments/{departmentId}/addMembers`         | `departmentAddMembers`             |
| POST   | `/api/departments/users/{userId}/replaceAssignments` | `departmentReplaceAssignments`     |
| POST   | `/api/departments/job-titles`                        | `departmentCreateJobTitle`         |
| PATCH  | `/api/departments/job-titles/{jobTitleId}`           | `departmentUpdateJobTitle`         |
| DELETE | `/api/departments/job-titles/{jobTitleId}`           | `departmentDeleteJobTitle`         |
| POST   | `/api/departments/users/syncPrimaryDepartments`      | `departmentSyncPrimaryDepartments` |
