# Pages, menus and routes

A page is a React component under `client/pages/`; routes and menus are declared in `client/routes.ts`. For child pages, tabs and navigation groups, see [`child-routes.md`](child-routes.md); for dialogs and drawers, see [`overlay.md`](overlay.md).

Before writing a new page, find the closest file in the worked example: the task table of [`example.md`](example.md) names where a list page, a form too long for a dialog and a settings page start. How to use each component comes from the shadcn skill ([`shadcn.md`](shadcn.md)).

## 1. Declare the route

Append an entry to the end of the existing `defineAppRoutes([...])` array in `client/routes.ts`. Leave the existing routes (home, sign-in pages) as they are, and do not overwrite the whole file. Add the icon to the existing `lucide-react` import at the top of the file, and the route type to the existing `@nocobase/app-client/plugins` import:

```ts
import { FolderKanban, Home } from 'lucide-react';
import {
  defineAppRoutes,
  type AppClientRouteContribution,
  type AppClientRouteDefinition,
} from '@nocobase/app-client/plugins';
```

The projects list page to append, with child routes for create, edit, detail and the edit stacked on the detail. The detail drawer and its edit dialog come from a function, because every page that opens a project declares the same pair under itself, so the drawer opens over that page ([section 2.1 of `overlay.md`](overlay.md#21-declare-the-child-routes)):

```ts
/** The project drawer and the edit dialog stacked on it, under a page that opens projects; `owner` keeps the names unique. */
function projectDetailRoutes(owner: string): AppClientRouteDefinition[] {
  return [
    {
      // …/:projectId: detail drawer (RouteDrawer), over the page that declares it
      name: `${owner}-detail`,
      path: ':projectId',
      authz: 'skip',
      componentLoader: () => import('./pages/projects/detail/index.js'),
      children: [
        {
          // …/:projectId/edit: edit dialog, stacked on the drawer
          name: `${owner}-detail-edit`,
          path: 'edit',
          authz: 'skip',
          componentLoader: () => import('./pages/projects/detail/edit.js'),
        },
      ],
    },
  ];
}

const appRoutes: AppClientRouteContribution = defineAppRoutes([
  // … existing routes (home, sign-in pages); keep them
  {
    name: 'projects',
    path: '/projects',
    auth: 'required',
    authz: 'skip',
    navigation: { title: 'navigation.projects', icon: FolderKanban },
    componentLoader: () => import('./pages/projects/index.js'),
    children: [
      {
        // /projects/new: create dialog (RouteDialog)
        name: 'project-new',
        path: 'new',
        authz: 'skip',
        componentLoader: () => import('./pages/projects/new.js'),
      },
      {
        // /projects/edit/:projectId: edit dialog opened from a row's menu, alone over the list
        name: 'project-edit',
        path: 'edit/:projectId',
        authz: 'skip',
        componentLoader: () => import('./pages/projects/detail/edit.js'),
      },
      // /projects/:projectId (project-detail) and /projects/:projectId/edit (project-detail-edit)
      ...projectDetailRoutes('project'),
    ],
  },
]);
```

| Field             | Description                                                                                                                                                                                                                                                                                                                         |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`            | Route name. Only letters, digits, `.`, `_` and `-` are allowed; kebab-case is recommended. Unique among the application's App routes. It is the target of route overrides, so do not change it after release                                                                                                                        |
| `path`            | A root route starts with `/`; a child route is relative to its parent, usually one segment (`new`, `:projectId`), two for a second way into the same overlay (`edit/:projectId`). It cannot contain query parameters, `#`, `*` or `..`. Two routes whose paths differ only in parameter names are rejected as the same path         |
| `auth`            | Who can open the page; see [section 3](#3-auth-who-can-open-the-page). Defaults to `'required'`                                                                                                                                                                                                                                     |
| `authz`           | Page authorization; declare it on the first page of every path, nested pages inherit it; see [section 4](#4-authz-page-authorization)                                                                                                                                                                                               |
| `navigation`      | Menu entry: `title` (translation key), `icon`, `order`; see [section 6](#6-menus). Omit it when the page needs no menu entry                                                                                                                                                                                                        |
| `breadcrumb`      | Breadcrumb title (translation key) the header shows for this level; a menu page without one shows its `navigation.title`; see [section 7](#7-back-button-and-breadcrumbs)                                                                                                                                                           |
| `componentLoader` | Lazily loads the page module; the module must `export default` the page component                                                                                                                                                                                                                                                   |
| `presentation`    | How a child route presents itself, so the application opens that container before the module, its authorization and its data are ready: `{ kind: 'child-page' }`, or `{ kind: 'dialog' \| 'drawer', title: '<translation key>' }`; see [section 2.3 of `overlay.md`](overlay.md#declare-the-presentation). Pages only, never groups |
| `children`        | Child routes; see [`child-routes.md`](child-routes.md)                                                                                                                                                                                                                                                                              |

Rules:

- **Keep `componentLoader` lazy**. Route information is declared synchronously, so the router can resolve navigation without downloading every page; page code is downloaded only when the page is visited.
- **Write import paths with the `.js` extension**, even when the source file is `.tsx`. This is how this project resolves modules, not a typo.
- **Paths are internal to the application**: do not write the deployment base path `/main`. The application is mounted under a base path (`/main` by default), and the runtime adds it automatically: `/projects` is `/main/projects` in the browser.
- **Reserved paths**: `/login`, `/register`, `/forgot-password` and `/reset-password` can only use `auth: 'guest'`. They are already declared in `client/routes.ts`, and their pages are in `client/pages/auth/`.
- Every page shares one path space. Registration rejects a path that another route already uses. Administration pages are ordinary App pages in the System settings structure ([section 5](#5-settings-pages)); there is no separate settings layout or `/dev` surface.

## 2. The page component

Put the page in `client/pages/<feature>/index.tsx`, default-export the component, and build its skeleton with `PageContainer` and `PageHeader`:

```tsx
import { useTranslation } from '@nocobase/i18n/client';
import { PlusIcon } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link, Outlet, useLocation } from 'react-router';

import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { Button } from '#components/ui/button';

export default function ProjectsPage(): ReactElement {
  const { t } = useTranslation();
  const location = useLocation();

  return (
    <PageContainer>
      <PageHeader
        title={t('projects.title')}
        description={t('projects.description')}
        actions={
          // Create is the child route /projects/new; keep the query parameters so the filters survive closing the dialog.
          <Button
            nativeButton={false}
            render={<Link to={{ pathname: 'new', search: location.search }} />}
          >
            <PlusIcon data-icon='inline-start' />
            {t('projects.create.action')}
          </Button>
        }
      />
      {/* Toolbar, table… */}
      {/* Child routes (create dialog, detail drawer) render here */}
      <Outlet />
    </PageContainer>
  );
}
```

- **`PageContainer`** (`#components/page-container`) renders a `section` that owns the full width, the spacing between blocks and the responsive padding (`w-full space-y-4 p-4 sm:space-y-6 sm:p-6 md:p-8`, tighter on phones); the back button, the title, actions, content and the loading, empty and error states all go inside it. Do not hand-write an outer `div`, `main` or `section` with page padding, and do not change its spacing on one page (to change it everywhere, change the component).
- **`PageContainer` is provided by the component that owns the page, one per page**:
  - An inline child page (including tab content) renders inside the parent page's `PageContainer`; do not add another one.
  - A covering child page uses its own `PageContainer` inside `RouteChildPage` (see [`child-routes.md`](child-routes.md)). A child route that returns a bare `PageContainer` is neither: it renders at the parent's `Outlet`, below the parent's content.
  - Dialog and drawer content uses the overlay's own container; do not add `PageContainer`.
- **`PageHeader`** (`#components/page-header`) props: `title` (required), `description`, `actions` (page-level actions: on the right of the title from 640px up; on a phone one primary action stays beside the title and several kept buttons wrap onto one row under it, M1.1 of [the phone experience](../mobile.md)). The title matches the menu name (guidelines L1, L3 and L5).
- A page with child routes must place `<Outlet />` itself, or the child route content does not render; put it at the end of `PageContainer`. For how to write child routes, see [`child-routes.md`](child-routes.md) and [`overlay.md`](overlay.md).
- Navigate to a child route with a relative path (`new`, `id`, `` `edit/${id}` ``) and keep the query string, as [section 2.2 of `overlay.md`](overlay.md#22-place-the-outlet-in-the-parent-page) explains.

**A relative path resolves against the route that renders the link, not against the URL on screen.** `edit`, `./edit` and `{ pathname: 'edit' }` are the same link: each is appended to the path of the route whose component renders it, directly or through any component inside that one. `..` removes that route's own segments, which is where `closeTo` and `BackButton` go by default. A link therefore means the same thing wherever the user is below its route, and a component above the view it acts on — a page's header, above its tabs — cannot reach that view with a bare segment:

| URL on screen               | The link is rendered by                | `to`                                         | Resolves to                                             |
| --------------------------- | -------------------------------------- | -------------------------------------------- | ------------------------------------------------------- |
| `/customers/12/orders`      | `:customerId`, the page and its header | `edit` or `./edit`                           | `/customers/12/edit`: beside the tabs, replacing Orders |
| `/customers/12/orders`      | `:customerId`, the page and its header | `` `${tab}/edit` ``, `tab` read from the URL | `/customers/12/orders/edit`: over Orders                |
| `/customers/12/orders`      | `orders`, the tab                      | `edit`                                       | `/customers/12/orders/edit`                             |
| `/customers/12/orders`      | `:customerId`, its `BackButton`        | `..`                                         | `/customers`: the page it covers                        |
| `/customers/12/orders/edit` | `edit`, the dialog closing by default  | `..`                                         | `/customers/12/orders`                                  |

Build a link that targets a deeper route from that route's segment, as ["Overlays opened from the header of a page with tabs" in `child-routes.md`](child-routes.md#overlays-opened-from-the-header-of-a-page-with-tabs) does, or render the link inside that route.

## 3. auth: who can open the page

| Value      | Use for                                                                                              |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| `required` | Only signed-in users can open it. A root route without `auth` gets this                              |
| `guest`    | Sign-in, registration, password reset. Signed-in users who visit are sent away                       |
| `optional` | Opens whether or not the user is signed in; the page adjusts its content to the sign-in state itself |

- Child routes inherit the entry route's `auth` and cannot change it (a different value raises an error at registration).
- A signed-out user who visits a `required` page is taken to the sign-in page.
- `auth` only governs navigation in the browser, not what the server allows (the rules of [section 4](#4-authz-page-authorization)).

## 4. authz: page authorization

`authz` is a `{ resource: { type, id }, action }` request, `'skip'`, or `'unrestricted'`. Nothing is inferred from the route name. Menus, page loading and the permission set page all read the resolved value, which comes from the root down:

- **A page that declares `authz`** uses it. A malformed value raises an error at registration.
- **A nested page that omits it** inherits the value of its nearest ancestor page, through navigation groups and any number of levels. A child that declares its own value overrides it for itself and its descendants.
- **The first page on a path that omits it** still registers, and the application still starts, with a development warning naming the route, its path and the default applied. A protected page (`auth: 'required'`) becomes `'unrestricted'`: only identities with unrestricted access, such as root, may open it, and it is hidden from everyone else's menus. A `guest` or `optional` page becomes `'skip'`.

**Always declare `authz` on the first page of every path.** The default keeps an omission from stopping the application; it is not a design choice. `'unrestricted'` may also be declared explicitly for a page only root may open; nothing grants it, so it never appears in the permission set page.

**Rules:**

- The check follows `authz`, regardless of `auth`.
- A navigation group cannot have `authz` (it raises an error at registration) and carries no permission of its own.
- A child page renders only after the parent page's check passes. Writing `'skip'` on a child page does not bypass the parent page's check.
- Without permission, the menu entry is hidden, and opening the URL directly shows "Access denied" without loading the page component. While the check is pending, protected content is not shown; a failed check is treated as no permission.
- Only root, which is unrestricted, holds every page permission. Every other identity, including one you think of as an administrator, needs the page grant in a permission set. When the feature is for people who do not have it yet, seed or assign the grant as the `nocobase-app-plugin-authorization` Skill describes, and say in your report who can open the page.
- **`auth` and `authz` both act only in the browser**. Endpoints must do their own authentication and authorization (`auth.required()`, `authorization.middleware()`) and cannot rely on the page's settings.
- **A page grant opens the page and authorizes no endpoint.** The endpoints of a restricted App page check a business action instead: an action of a `composite` registered with `authz.compositeResources.define`, which the same permission set grants beside the page. Design the composite, its actions and data scopes with the `nocobase-app-plugin-authorization` Skill; never make an endpoint check `page` `access`.

**How to choose:**

| Situation                                                                                            | What to write                                                                                                                                  |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Every signed-in user may use it (the home page; its endpoints are also open to every signed-in user) | `authz: 'skip'`                                                                                                                                |
| Only for people who have been granted access                                                         | `authz: { resource: { type: 'page', id: '<id>' }, action: 'access' }`; its endpoints check a `composite` action the same permission set grants |
| A child page that needs nothing beyond its parent's check                                            | Omit `authz` to inherit the parent's value, or write `authz: 'skip'`                                                                           |
| Only root, never assignable                                                                          | `authz: 'unrestricted'`                                                                                                                        |
| A child page that needs its own authorization                                                        | `authz: { resource: { type: 'page', id: '<id>' }, action: 'access' }`                                                                          |
| A settings page                                                                                      | Its settings item: see [section 5](#5-settings-pages)                                                                                          |

A page and the endpoints it calls must agree: the example's `/api/projects` is open to every signed-in user, so the projects page uses `authz: 'skip'`. Had the page a page grant, `/api/projects` would check a business action such as `composite:projects` `read`, granted with the page, not the page grant itself.

**`authz: 'skip'` skips only this page's own check**; the sign-in requirement, the parent page's check and server authorization all still apply.

**The resource id is the permission identifier**: the permission set page lists every route whose `authz` checks `page` `access`, keyed by `authz.resource.id` (deduplicated), under the Pages entry with its navigation groups in menu order. Stored grants reference that id, so changing it requires migrating them; renaming the route alone does not.

### Permission display names

Every application route that resolves to a `page` permission needs a non-empty, translated display name, including URL-addressable forms, dialogs, drawers and detail pages. Navigation/breadcrumb titles provide it where already appropriate. For a page that intentionally has neither (especially an overlay), add its existing application route `name` and a static application translation key to `client/pages/settings/page-permission-titles.ts`. This mapping labels permissions only; do not add a menu/breadcrumb or change a route name, `authz.resource.id`, inheritance, `'skip'` or stored grants to repair copy. Plugin routes retain their owning namespace and are not overridden by an application's same-named route.

Provide English and Chinese text without unresolved interpolation placeholders. The permission catalog uses `pagePermissionResources()` and a localized unnamed-page/path fallback instead of exposing technical ids. That fallback is a diagnostic, not successful delivery: `tests/client/page-permission-titles.test.ts` must pass against the application's actual resolved routes and locales; it rejects missing labels, stale mapping keys and untranslated keys. When fixing an existing app, preserve the complete resource/action identity list and grants, and verify display labels without rewriting authorization data.

## 5. Settings pages

System and personal settings routes are enabled by default. Disable either surface in the application runtime with `systemSettingsRoutes: false` or `personalSettingsRoutes: false`.

A page that configures something for the whole application is a System settings page, declared with `defineSystemSettingsRoutes()` by the application or a plugin; a page where each person configures their own account is a personal settings page, declared with `definePersonalSettingsRoutes()`. Place a System settings page in the application's System settings structure — one sidebar entry opening the first page the viewer may open, a settings menu by category, with tabs inside a module — by naming its category with `parent`, as [System settings navigation](../../settings-navigation.md) describes. Add the icons to the `lucide-react` import at the top of the file (here `SlidersHorizontal`):

The Default template uses the same registered personal settings routes for pages and dialogs. Set `client.personalSettings.openMode: dialog` in the application configuration to open the avatar menu entry over the current page. The default is `page`. Link to `/me/preferences` for a page or set `personalSettings=preferences` in the current URL's search parameters for a dialog. Relative React Router links and nested routes work inside either container.

```ts
// Declared in client/routes.ts inside defineSystemSettingsRoutes([...]), beside the template's settings shell.
{
  // An entry in the application's own Projects category, which its settings routes declare once as
  // `{ name: 'projects', category: true, navigation: { title: 'settings.categories.projects', order: 50 }, children: [] }`.
  parent: 'projects',
  // Opens for identities granted read on the project-settings item; the endpoints check the same item.
  authz: {
    resource: { type: 'settings', id: 'project-settings' },
    action: 'read',
  },
  componentLoader: () => import('./pages/settings/projects/index.js'),
  name: 'project-settings',
  navigation: {
    title: 'navigation.projectSettings',
    description: 'navigation.projectSettingsDescription',
    icon: SlidersHorizontal,
  },
  // Relative to /settings: this page is at /settings/projects.
  path: '/projects',
},
```

A configuration page checks a **settings item** rather than a page grant: a named administration capability that the server registers and its endpoints check, so the page and its API follow one grant.

- **Register the item on the server** in the `boot()` of the provider that owns the feature, with the service resolved from `authorizationToken`: `authz.settings.add({ id: 'project-settings', title, actions: [{ name: 'read' }, { name: 'update' }] })`, placed in the permission workspace with `authz.ui.place` (after `authz.ui.sections.add` when it needs a subsection of its own); an unplaced item is listed under "Other" with a startup warning. The server denies an item or action nobody registered, so an unregistered item keeps the page closed. The endpoints check the same item per action, `read` for loading and `update` for saving; see ["Authorization, when identity is not enough" in `../../server-routes.md`](../../server-routes.md#authorization-when-identity-is-not-enough). Actions are business actions (`read`, `update`); there is no conversion such as `list`, `show` or `edit`. Read the `nocobase-app-plugin-authorization` Skill before designing several items or actions.
- **Gate the write controls on the write action**: `useCan({ resource: { type: 'settings', id: 'project-settings' }, action: 'update' })` ([section 8](#8-show-actions-by-permission-usecan)). Without it, render the values read-only instead of hiding the page.
- `authz` is checked before the page loads; without permission its entry disappears from the settings menu, and opening its URL directly does not load the component either. A category or module group whose pages are all denied disappears with them.
- `navigation.order` sets the position in the menu; lower numbers come first.
- For tabs and detail child pages, see [`child-routes.md`](child-routes.md).

The page itself, `client/pages/settings/projects/index.tsx` with its card beside it, is [`example/settings-page.md`](example/settings-page.md) and [`example/members-card.md`](example/members-card.md): it loads the settings with the four states, gates the members card on `update` (waiting for the check before rendering either variant), and falls back to the same values read-only. Assumes the backend provides `GET /api/projectSettings` and `PATCH /api/projectSettings`, both answering `{ data }` and checking `read` and `update`.

- Each Card saves on its own (T4.2); add a Card per topic, each with its own load of the values it edits or one load shared as here.
- The server checks `update` on the `PATCH` endpoint no matter what the page shows; hiding the card only keeps the UI honest.
- A settings page with sections that different people manage uses one settings item per section, or one item with several actions, as the `nocobase-app-plugin-authorization` Skill describes.

### Append to a navigation group declared elsewhere

A root entry of `defineAppRoutes()` can declare `parent` to be appended to an existing navigation group: a group name in the same package, or `package-name:group-name` for a group another package declares.

- An appended route's `path` is relative to the target group; its translation namespace remains the contributor's own.
- Both pages and groups can be appended this way. Only root entries can declare `parent`; entries inside `children` cannot.
- A group can declare empty `children` for others to append to. Siblings are sorted by `navigation.order` (lower first, default 0); entries with equal `order` keep registration order: the group's own children first, then appended entries in plugin and entry registration order.
- A missing target, a target that is a page rather than a group, a cycle, a duplicate name and a path conflict all raise an error; groups are never silently merged.

## 6. Menus

Write `navigation` on the route. The application sidebar reads its menu entries from route declarations.

| Field   | Description                                                                                                                                                                                                                                                                                                                          |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `title` | Translation key, resolved in the namespace that owns the route (`client/locales/` for application routes)                                                                                                                                                                                                                            |
| `icon`  | Optional. An icon component that accepts `className`; use `lucide-react` icons directly. Give the entries of one group icons together or not at all — the collapsed icon-mode sidebar shows the label of an entry that has no icon, so a mixed group reads as inconsistent — and do not repeat a group's own icon on its first child |
| `order` | Optional. Lower numbers come first among siblings; defaults to 0. Equal values keep registration order                                                                                                                                                                                                                               |

- Add the translations to the `navigation` group in `client/locales/en-US.ts` and `zh-CN.ts`, after spreading the system group, for example `navigation: { ...systemEnUS.navigation, projects: 'Projects' }` and `navigation: { ...systemZhCN.navigation, projects: '项目' }` ([`i18n.md`](i18n.md)).
- Pages that should not appear in the menu (details, tab content and so on) have no `navigation`. When such a page is open, the menu highlights the nearest ancestor that has a menu entry.
- **A path with a parameter (`:projectId`) cannot have `navigation`**; registration raises an error, because a menu entry must point to a fixed URL (wildcards are rejected on every route, [section 1](#1-declare-the-route)).
- Navigation group: write only `name`, `navigation` and `children`, without `componentLoader`. For groups and clickable parents, see [`child-routes.md`](child-routes.md).
- Do not change the shell (`client/layouts/`) or the ServiceProvider to add a menu entry; the home page entry is declared in the routes as well.
- A new page with a menu entry usually touches four places: `client/routes.ts`, the page component, `client/locales/` and, for an App page that requires sign-in, the page grant list in `tests/client/client-routes.test.ts` ([section 12](#12-update-the-route-test)).

### A count beside an entry

An entry can show how many things wait on the viewer behind it, such as unread messages or requests to decide. The route declares it with `navigation.badge`, a hook returning `{ count, tone? }` or `undefined` that the menu calls while it renders the entry; `tone: 'attention'` draws the count on the primary color. The hook runs inside the signed-in session, starts over when the person changes, and owns its data: it reads a query kept current by a realtime topic or a write's invalidation, and never starts a request on each render.

```ts
// client/routes.ts
navigation: {
  title: 'navigation.inbox',
  badge: () => {
    const { data: unread = 0 } = useInboxUnreadCount(); // @nocobase/app-plugin-notification-in-app/client/inbox
    return { count: unread, tone: 'attention' };
  },
},
```

The App layout may instead pass a count to `NavigationMenu` in `badges`, keyed by the route's `name`, which replaces what the route declares — for a route the application does not own, or a `live` count:

```tsx
// client/layouts/app-layout.tsx
const { data: unread = 0 } = useInboxUnreadCount(); // @nocobase/app-plugin-notification-in-app/client/inbox

<NavigationMenu
  items={menuItems}
  label={navigationLabel}
  selectedKey={selectedKey}
  badges={{ inbox: unread }}
/>;
```

In `badges` a number is something waiting; `{ count, live: true, hint }` is work under way, such as runs in progress, drawn in the primary color behind a pulsing dot, with `hint` (translated, such as "2 running") as its words. The menu does the rest: nothing at zero, "99+" above 99, the count in the entry's accessible name and tooltip, and in the collapsed sidebar a dot on the icon's corner. A count goes on a page entry the menu always shows — a top-level entry or a section's — not on a group or an entry inside a sub-menu. Which counts belong in the menu at all is guideline L8 of [`../ui-guidelines.md`](../ui-guidelines.md).

## 7. Back button and breadcrumbs

The shell header shows the current page's breadcrumb after the sidebar toggle, on every page; pages never render breadcrumbs themselves. Under `AppLayout`, a covering child page, record detail or independent edit uses the header trail and mobile parent arrow. Do not render a duplicate page back button or add “Back to list” to `actions`. A signed-in page declared with `layout: 'none'` (no header) is inside `RouteTreeProvider`, so `BackButton` in its child pages returns to the validated parent; a guest or optional standalone page without that header supplies its own validated parent navigation.

### The back button

`BackButton` (`#components/back-button`) is a component of its own: the page places it inside `PageContainer`, above `PageHeader`, and uses the route/access context for destination validation. Use it only when the shell header does not already provide the same parent. [Section 5 of `child-routes.md`](child-routes.md#5-covering-child-pages-routechildpage) has the complete example, a covering child page.

- It is a muted text link with an arrow and "Back" (`navigation.back`), turning to the foreground on hover.
- By default the back link leads to the parent route with its recorded query. The parent is resolved by route, not by path segment, so a two-segment detail route returns to its real list too.
- Without a recorded parent visit, including a directly opened detail or reload, the back link uses the default parent with an empty query. A record page under a list passes an explicit `to={{ pathname: '..', search: useAncestorSearch(owner, LIST_KEYS) }}` instead, which takes only the list's declared keys from the current URL after a reload ([navigation](navigation.md)); never borrow arbitrary detail parameters.
- `to` selects another registered, authorized application page, for a page that belongs to exactly one parent, such as a record page declared beside its list: `<BackButton to={{ pathname: '/customers', search: useAncestorSearch('/customers', CUSTOMER_LIST_KEYS) }} />`. For a module reused under several parents — a record's page opened from another page as well (["The same detail page over another page" in `child-routes.md`](child-routes.md#the-same-detail-page-over-another-page)) — omit it, or keep `..` as its `pathname` when only the query string changes, as the previous point does, so the back button follows the parent route it was opened from; a hard-coded path sends a user who came from elsewhere to a page they were not on. `children` replaces the label; keep "Back" unless the destination needs naming.
- It navigates rather than going back in the browser history, which a page opened from a link or a refresh does not have, and it replaces the history entry, as closing an overlay does: the browser's Back then does not reopen the page just left, such as a form that would come back empty.

### The breadcrumb in the header

`AppLayout` renders `Breadcrumbs` (`#components/breadcrumbs`) in their header, after the sidebar toggle, from the route tree it provides. `StandalonePageLayout` has no header and shows none. A page does not place `<Breadcrumbs />`.

By default the trail is generated from the matched route levels:

- A route with `breadcrumb` is a level, titled by it; a menu page (`navigation` with a component) without one is a level titled by its `navigation.title`. Tab, dialog and drawer routes declare neither and add no level, so an overlay leaves the page beneath as the current level.
- A level the viewer may not open is left out, so a denied page's title never shows.
- Earlier page levels link to their actual URLs with the query recorded when that ancestor was last visited in the current route ancestry. This restores its search, filters and page without copying detail-only parameters. An ancestor never visited in this mounted shell (for example, a direct detail URL or a reload) links without a query, so a record page or child page under a list declares its parent with `usePageBreadcrumb` and `useAncestorSearch(owner, LIST_KEYS)`, which then takes the list's declared keys from the current URL ([navigation](navigation.md)). A group without a component is plain text. The last level is the current page and is not a link.
- `breadcrumb.title` is a static translation key and names the kind of page ("Project details"), so it can sit on a path with parameters and is known before anything loads.

Every independent detail page declares its complete trail with `usePageBreadcrumb`, including before loading succeeds. Use the [standard detail → edit pattern](navigation.md) when generating a page: it covers dynamic names, logical parents outside the URL hierarchy, source lists/tabs, direct entry and failure states. Ordinary static nested pages can use `breadcrumb.title`; home and first-level lists do not invent parents.

```tsx
import { usePageBreadcrumb } from '@nocobase/app-client';
import { useAncestorSearch } from '../routing/route-context.js'; // adjust from the page's directory
import { CUSTOMER_LIST_KEYS } from './customers/types.js'; // the list's search, filter and TABLE_URL_KEYS

usePageBreadcrumb([
  {
    label: t('navigation.customers'),
    to: {
      pathname: '/customers',
      search: useAncestorSearch('/customers', CUSTOMER_LIST_KEYS),
    },
  },
  { label: customer.data?.name ?? t('customers.detail.title') },
]);
```

Keep the parent during loading, failure and not-found states; use a translated current-page fallback. Do not forward arbitrary detail queries to the list. List-tab layouts pass `useListTabs().source` through outlet context; use that known source instead of the tab group's redirect. For logical parents outside the mounted ancestry, carry only a declared source id and allowlisted public list parameters through the application's existing URL contract, resolve the id against a fixed local map, and validate access before falling back to the default parent. Never accept an arbitrary return URL. Sensitive filters remain in the mounted list's private memory and clear on reload or account change.

The header validates both automatic and explicit destinations against registered routes and the shell's existing authorization result, including ancestors; it hides parent names and links during permission checks or on denial. Explicit destinations are application-absolute paths without the deployment base. A structural group is plain text. If a source is denied, a page may choose its authorized default parent; otherwise the header uses the nearest remaining declared accessible ancestor. It never invents a home/history fallback. This browser check does not replace server authorization.

On a phone the header keeps the current title and a visible arrow to the nearest accessible parent, named “Back to <parent>” for assistive technology. It omits the duplicate brand. On a medium screen a trail of three or more levels folds the middle into a menu. Under `AppLayout`, omit the duplicate page `BackButton`. Detail tabs keep the same parent; an independent edit page declares detail as its parent and list as the preceding level. A dialog/drawer instead keeps the existing close/cancel semantics and does not add a breadcrumb level.

`StandalonePageLayout` has no header. A guest or optional standalone page supplies an explicit back link with the same destination validation and its route/access context; it must not use browser history as its only fallback. A signed-in page with `layout: 'none'` (declare it on the route or with `defineAppRoutes(routes, { layout: 'none' })`; a page and its nested pages share one layout) is wrapped in `RouteTreeProvider`, so its child pages use `BackButton` as usual. Its `access` is empty (no sidebar check), so `BackButton` validates only that the destination is a registered page.

## 8. Show actions by permission (useCan)

Use `useCan` from `@nocobase/app-plugin-authorization/client` to decide whether buttons and other UI elements are shown:

```tsx
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import { DownloadIcon } from 'lucide-react';
import type { ReactElement } from 'react';

import { Button } from '#components/ui/button';

export interface ExportProjectsButtonProps {
  readonly onExport: () => void;
}

export function ExportProjectsButton({
  onExport,
}: ExportProjectsButtonProps): ReactElement | null {
  const { t } = useTranslation();
  // A business action: the composite resource the server defines and the export endpoint checks with the same pair.
  const { can } = useCan({
    resource: { type: 'composite', id: 'projects' },
    action: 'export',
  });

  // can is false while the check is pending and when it fails: the button is not shown, so it never appears and then disappears.
  if (!can) return null;

  return (
    <Button variant='outline' onClick={onExport}>
      <DownloadIcon data-icon='inline-start' />
      {t('projects.export.action')}
    </Button>
  );
}
```

- The resource is one the server knows; an unknown type or id is denied to everyone but root, so a button that shows for root can still be missing for everyone else. The types a page checks:

  | `resource.type` | `action`                                                     | Registered by                                                              |
  | --------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------- |
  | `page`          | `access`                                                     | Nothing on the server: the client routes whose `authz` checks it           |
  | `settings`      | The actions `authz.settings.add` declared (`read`, `update`) | `authz.settings.add` in a server provider ([section 5](#5-settings-pages)) |
  | `composite`     | The business actions of the composite (`export`, `submit`)   | `authz.compositeResources.define` in a server provider                     |

  Design composites, their actions and data scopes with the `nocobase-app-plugin-authorization` Skill before you add a `useCan` for one; `database.collection` grants belong inside composites, not in page code.

- It returns `{ can, isPending, error, retry }` and follows live updates to the current session and permissions. `can` is `false` both while the check is pending and when it fails.
- Like any other hook, call it only at the top level of a component, never inside a condition; when no check is needed, pass `{ enabled: false }` as the second argument; a disabled check returns `can: false`, so combine it with your own condition (`enabled ? can : true`) instead of hiding on `!can` alone.
- Handle the three outcomes the same way everywhere:
  - `isPending`: nothing for a single action or navigation entry; a loading state for a block whose content depends on the answer.
  - `error` (the check itself failed, not a denial): a single action or tab stays hidden, as when denied; a block whose content depends on the answer shows a retryable error that calls `retry` (the settings page in [`example/settings-page.md`](example/settings-page.md)).
  - `can` is `false` without an error: hide the action, or render the block read-only when the user may still see it (settings pages).
- Use it for page permissions too, for example for an entry on the home page that points to a page: `useCan({ resource: { type: 'page', id: 'projects' }, action: 'access' })`. A route's `authz` uses the same `{ resource: { type, id }, action }`.
- **`useCan` answers "does this user have this feature", not "can this record be acted on"**. For actions that depend on record state or data scope, the server returns the actions available for each record in the list or detail response, and the UI shows them accordingly; the endpoint checks again when it executes.
- Hide actions the user has no permission for; disable actions that are temporarily unavailable and explain why in a tooltip (guideline I7).
- In a component, get the authorization client with `useAuthorizationClient()`; outside React, resolve `authorizationClientToken` from the application container and call `client.can({ resource, action })`. When state you maintain yourself must reload after permissions change, use `useAuthorizationRevision()`. Do not use a global authorization client, and do not store permission results in module-level variables (they linger after switching accounts).
- **Hiding something in the UI does not replace endpoint authorization.**
- When the business has different job responsibilities, data scopes or field permissions, read the `nocobase-app-plugin-authorization` Skill first, then design the pages, business actions and record scopes.

## 9. Disable a feature (keep the page)

When the user asks to disable or hide a feature, make it reversible by default:

- Keep the page module, components and route definition; do not delete page files, dependencies or business data (unless the user explicitly asks for permanent removal).
- Control it with a flag the application owns in the `client` section of `config.yml`, such as `client.app.projectsEnabled: false`. Everything in that section reaches the browser, so it holds no secrets.
  - Pages, links and buttons read it with `useClientApplication().config.get<boolean>('app.projectsEnabled', true)` (`@nocobase/app-client`).
  - To leave the route and its menu entry out entirely, read it in `client/routes.ts`, which runs before the application exists, the way `client/theme/theme-preferences.ts` reads its defaults: `readAppClientRuntimeConfig()` from `@nocobase/app-client/runtime` (it returns `{}` in tests, so the default applies there). Otherwise keep the route and have the page show "Unavailable" or redirect; its menu entry then stays.
- Use only route APIs that actually exist: routes have no option such as `hidden` or `enabled`; do not invent one.
- **If only the menu entry is removed, the URL can still be opened directly.**
- A flag in the browser only affects what is shown; it enforces nothing. The server must reject disabled operations independently, including direct endpoint calls.
- Verify that the UI is hidden, what happens when the URL is opened directly, and that endpoint calls are rejected; also tell the user how to re-enable the feature on the frontend and on the backend.

## 10. Customize a plugin's pages

Do not declare a plugin's own page route a second time: registering another `/install` is a conflict, not a customization. Pick one of these, in order of preference:

1. **Plugin options**: when the plugin supports them, pass options where the plugin is registered in `client/plugins.ts`; the plugin's README lists the options it accepts.
2. **Eject the page** when the plugin lists it as ejectable: `pnpm nocobase plugin eject <package> --list` shows the plugin's ejectable units (a page is named by its route name, such as `settingsUsers`). This is how to add to a plugin page, such as a column or a form field.
3. **A hand-written route override**, only for a page the plugin does not make ejectable or one you replace with a different page.

### Eject a plugin page

```bash
pnpm nocobase plugin eject @nocobase/app-plugin-users --list
pnpm nocobase plugin eject @nocobase/app-plugin-users settingsUsers
```

The command copies the page's source file from the installed package to `client/overrides/<package>/<path below the plugin's client/>`, such as `client/overrides/@nocobase/app-plugin-users/pages/users/users.tsx`, and regenerates `client/overrides/index.ts`, which `client/runtime.ts` already passes as `routeComponentOverrides`. The copy is the plugin's file below a one-line header recording the package, version, source path, hash and units; edit the copy, never the header and never `index.ts`, which the command owns; `pnpm nocobase plugin eject --sync` regenerates both index files from the copies if one was edited or lost. The generated entry declares `presentation: 'inherit'`, so the copy keeps the route's dialog, drawer or child-page container, its path, access and breadcrumb. The copy imports the plugin's building blocks from its public entry and generic UI through `#components/*`, `#hooks/*` and `#lib/*`, which resolve to the application's own copies; the command warns about a `#` import with no file in the application. Change only what the task needs: whatever the copy imports keeps following the plugin's upgrades. A copy translates in the plugin's namespace; look up the keys the application adds with `t('<key>', { ns: APP_NS })` (`APP_NS` from `@nocobase/i18n/client`) and put them in the application's locale files; `tests/client/app-locale-coverage.test.ts` checks those keys, and a page test renders the copy with `namespace` set to the plugin's package name and `application: { namespace: packageMetadata.name, resources: locales }` in `renderWithApp()`. `pnpm nocobase plugin eject <package> <unit...> --remove` gives the page back to the plugin. A page whose change needs its API to return or accept more ejects the API route too ([taking over a plugin's API route](../../server-routes.md#take-over-a-plugins-api-route)); the plugin's Skill has the worked example, such as `nocobase-app-plugin-users`' "Add a field to user management".

### A hand-written route override

Add an entry to the runtime's `routeComponentOverrides` beside the generated ones; its `routeId` is `<plugin-package>:<route-name>`.

- An override replaces only `componentLoader`. The route identity, path, `auth` and owning plugin stay the same.
- Route overrides can target registered application or plugin routes.
- Keep the replacement page lazy, declare `componentEntry` so tools can find the source file, and default-export the component. `componentEntry` is the replacement module's path from the application root, without an extension.

UI Library assets under `client/extensions/` are imported and composed like other application source; adding a file there does not register an extension automatically.

For example, to replace the Plugins page that `@nocobase/app-plugin-foundation` registers in System settings with an application-owned page, create a module of the application's own overrides:

```ts
// client/route-overrides.ts
import {
  defineClientRouteComponentOverrides,
  type AppClientRouteComponentOverrideDefinition,
} from '@nocobase/app-client/plugins';

export const routeComponentOverrides: readonly AppClientRouteComponentOverrideDefinition[] =
  defineClientRouteComponentOverrides([
    {
      routeId: '@nocobase/app-plugin-foundation:plugins',
      componentEntry: './client/pages/plugins/index',
      componentLoader: () => import('./pages/plugins/index.js'),
    },
  ]);

export default routeComponentOverrides;
```

A plugin that expects its pages to be replaced exports their route ids, such as `USERS_ROUTE_ID` from `@nocobase/app-plugin-users/client`; use the constant rather than writing the id.

Then pass both lists in the existing `client/runtime.ts`, renaming the import of the generated module and keeping all other runtime options:

```ts
import ejectedOverrides from './overrides/index.js';
import routeComponentOverrides from './route-overrides.js';

// Other imports and runtime options remain in place.
const appRuntime = defineAppRuntime({
  // …
  routeComponentOverrides: [...ejectedOverrides, ...routeComponentOverrides],
});
```

- **A hand-written override does not inherit the route's `presentation` unless it says `presentation: 'inherit'`.** An override without one builds its own container, as overrides did before presentations existed. When the replacement renders the same `RouteDialog`, `RouteDrawer` or `RouteChildPage` root as the route it replaces, declare `presentation: 'inherit'` (or that `presentation`) on the override.
- **A route can be overridden only once across all sources**, including ejected pages, plugin options and any explicitly configured source extensions; a second override raises an error that names the route id.
- Sign-in, registration, forgot password and reset password are the application's own routes, not the plugin's: edit the matching page in `client/pages/auth/` directly, and do not add another mechanism.

To remove a plugin page or group, set `excludedRouteIds` in the same `defineAppRuntime()` declaration. Excluding a parent removes descendants, their navigation entries, and component overrides over them. The removed routes free their paths for application-owned declarations. For example:

```ts
const appRuntime = defineAppRuntime({
  ...runtimeDefinition,
  excludedRouteIds: ['@example/app-plugin-orders:orders'],
});
```

In system and personal settings, exclude pages or modules by ID. Passing a shared settings category ID to `excludedRouteIds` fails runtime setup. A category emptied by exclusions disappears from navigation. To hide only the category and move its pages to the fallback category, use `defineSettingsCategories()`.

Some plugins offer an option that turns off their own pages, such as `agents({ chatRoutes: false })`, `notificationInApp({ inboxRoute: false })` or `mail({ workspaceRoutes: false })`. Prefer that option when it exists; use `excludedRouteIds` for other pages or finer control. Both behave the same: the paths stay free and overrides or header actions targeting those route IDs are dropped. A plugin implements such an option by passing `{ disabled: true }` to `defineAppRoutes()`, `defineSystemSettingsRoutes()` or `definePersonalSettingsRoutes()`.

To hide a plugin toolbar shortcut while keeping its page, add `{ name, hidden: true }` to `headerActionOverrides` using the name documented by the plugin. A shortcut that declares its target's `routeId` is hidden automatically when that page is excluded or inaccessible to the viewer. A missing target or a group ID fails runtime setup.

## 11. Where rendering happens

- `client/routing/` renders routes, checks access, and handles loading and error states. For a route with a declared `presentation` it renders them inside the child page, dialog or drawer it opens first; Retry loads only that route's module again, and offers a full page reload only after that retry fails too.
- `client/layouts/` holds the App layout; `client/layouts/components/` holds its containers, navigation, branding and account controls. The layout owns its permissions and route rendering; guest and optional pages render in `client/routing/standalone-page-layout.tsx`.
- Declare business routes only in `client/routes.ts`, never in the directories above.

When customizing the shell, keep the behaviors listed in [section 1 of `shell.md`](shell.md#1-behaviors-to-keep).

## 12. Update the route test

`tests/client/client-routes.test.ts` checks the application's routes:

- `keeps the landing page and the authentication pages`: the home page and the four authentication pages still exist. Adding a page does not require changing it.
- `loads every page component`: calls every page's `componentLoader` in turn (including child routes at every level) and confirms that the module default-exports a component. Adding a page does not require changing it; it fails when a page file has no default export. An entry with `parent` pointing at another package's group is the exception: register that package's routes in `resolveRoutes()` first.
- `pins the page authorization of every signed-in page`: lists, in depth-first order, every page in the app routes that requires sign-in, including child routes. **When you add a page with `auth: 'required'`, including its child routes, add it here, or the comparison fails**: `authorizedAs` is `null` for a page whose resolved `authz` is `'skip'`, `'unrestricted'` for an unrestricted-only page, the resource id for a page that checks page access (`'projects'`), and `type:id` for any other resource (`'composite:project-reports'`); a nested page that omits `authz` shows its parent's value. The example's projects routes add `projects`, `project-new`, `project-edit`, `project-detail` and `project-detail-edit`, all `null`, in that order; a page that declares the drawer under itself adds its own pair, such as `project-dashboard-detail` and `project-dashboard-detail-edit`. A page with tabs whose header opens overlays adds a route per tab and per overlay under each tab: `customerDetailRoutes('customer')` adds `customer-detail`, `customer-detail-overview`, `customer-detail-overview-edit`, `customer-detail-orders` and `customer-detail-orders-edit`, every other page that declares it adds the same set under its own owner, and a helper in the test spells one set out (["The route test" in `example/detail-page-tabs.md`](example/detail-page-tabs.md#the-route-test)). Stored page grants reference the resource id, and changing one requires migrating existing grants, so this list is deliberately pinned.

After the change, run `pnpm exec vitest run tests/client/client-routes.test.ts`.

## 13. Verify

- The page opens at its path, including with the deployment base path in the browser (for example `/main/projects`); after a reload it stays on the current page.
- The menu entry appears in the sidebar, its text is correct in every language, and it is highlighted when the page is open.
- Visiting a `required` page while signed out redirects to the sign-in page.
- Without permission, a page with `authz` disappears from the menu, and opening its URL directly does not load the page component.
- Opening a child route URL directly (for example `/projects/1`, `/projects/1/edit` or `/projects/edit/1`) shows the parent page and the child route correctly: the drawer and the dialog on it for the second, the dialog alone for the third.
- On a page with tabs, open each action in the page's header from a tab other than the first: the URL keeps the tab (`/customers/1/orders/edit`), the tab stays selected behind the overlay, and closing returns to it.
- Page code loads only on navigation and is not in the initial bundle.
- Call the endpoints the page uses directly as an ordinary user, and confirm that server authorization matches the page settings.

### Checking permission states in the browser

Root holds every grant, so a hidden page, a denied tab or a read-only settings card only appears for another account. On the local development application:

1. As root, create a permission set for the check through the authorization plugin's API, as the `nocobase-app-plugin-authorization` Skill describes, that grants exactly what the state needs: nothing for a hidden page, the page's `access` for a visible one, `read` without `update` on the settings item for a read-only card.
2. Ask the user to create a test account with that permission set as its role, or to assign the set to an existing test account. Do not choose or enter its password yourself.
3. Confirm the decision before looking at the page with the authorization plugin's check endpoint for that account and each action.
4. Ask the user to sign in as the test account into a second session file, `capture.mjs login --state storage/ui-workflow/auth-limited.json` ([`../scripts/capture.md`](../scripts/capture.md)), and take the permission shots with `"state": "storage/ui-workflow/auth-limited.json"` in their configuration. The same session calls the endpoints "as an ordinary user".
5. Afterwards delete the permission set and ask the user to remove the account, or list both in the report; delete `auth-limited.json` with the other records.

The pending and failed outcomes of `useCan` cannot be produced this way: cover them in a test, setting `permission.isPending` or `permission.error`, which the `useCan` mock of `tests/client/page-harness.test.tsx` returns.

### List context and default return

The standard `BackButton` and route breadcrumbs restore the recorded query of the visited ancestor list. Without a source visit, both use the default ancestor list with an empty query; they do not interpret a detail's parameters as list conditions. An explicit `to` remains an application-owned override. For tabbed lists, preserve the actual tab route as the source and follow [list-tab breadcrumbs](child-routes.md#list-tab-breadcrumbs-and-private-conditions). Sorting, page size and pagination use the [same normalized state](table.md#restore-list-position) for the controls and the request.
