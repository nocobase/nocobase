# Pages, menus and routes

A page is a React component under `client/pages/`; routes and menus are declared in `client/routes.ts`. For child pages, tabs and navigation groups, see [`child-routes.md`](child-routes.md); for dialogs and drawers, see [`overlay.md`](overlay.md).

Before writing a new page, copy the closest page of the UI reference, as [the page types table](../ui-baseline.md) names it: [`list.tsx`](../../../assets/ui-reference/client/pages/ui-reference/list.tsx) for a list, [`detail-page.tsx`](../../../assets/ui-reference/client/pages/ui-reference/detail-page.tsx) for a record's page, [`settings.tsx`](../../../assets/ui-reference/client/pages/ui-reference/settings.tsx) for a settings page. How a page is judged is in [the rules](../ui-rules.md); how to use each component comes from the shadcn skill ([`shadcn.md`](shadcn.md)).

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

The projects list page to append. Its overlay children (create, the edit dialog a row's menu opens, and the detail drawer with the edit stacked on it, declared once by a `projectDetailRoutes` helper so other pages can open the same drawer) are declared as [section 2.1 of `overlay.md`](overlay.md#21-declare-the-child-routes) shows:

```ts
const appRoutes: AppClientRouteContribution = defineAppRoutes([
  // … existing routes (home, sign-in pages); keep them
  {
    name: 'projects',
    path: '/projects',
    auth: 'required',
    authz: 'skip',
    navigation: { title: 'navigation.projects', icon: FolderKanban },
    componentLoader: () => import('./pages/projects/index.js'),
    // new, edit/:projectId and ...projectDetailRoutes('project'): see overlay.md §2.1
    children: [],
  },
]);
```

| Field             | Description                                                                                                                                                                                                                                                                                                                                        |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`            | Route name. Only letters, digits, `.`, `_` and `-` are allowed; kebab-case is recommended. Unique among the application's App routes. It is the target of route overrides, so do not change it after release                                                                                                                                       |
| `path`            | A root route starts with `/`; a child route is relative to its parent, usually one segment (`new`, `:projectId`), two for a second way into the same overlay (`edit/:projectId`). It cannot contain query parameters, `#`, `*` or `..`. Two routes whose paths differ only in parameter names are rejected as the same path                        |
| `auth`            | Who can open the page; see [section 3](#3-auth-who-can-open-the-page). Defaults to `'required'`                                                                                                                                                                                                                                                    |
| `authz`           | Page authorization; declare it on the first page of every path, nested pages inherit it; see [section 4](#4-authz-page-authorization)                                                                                                                                                                                                              |
| `navigation`      | Menu entry: `title` (translation key), `icon`, `order`, `badge`, `visibility` (`'default'` or `'optional'`, supported across main app, System settings, and Personal settings menus); see [section 6](#6-menus). Omit it when the page needs no menu entry                                                                                         |
| `breadcrumb`      | Breadcrumb title (translation key) the header shows for this level; a menu page without one shows its `navigation.title`; see [section 7](#7-breadcrumbs-back-navigation-and-detail-pages)                                                                                                                                                         |
| `componentLoader` | Lazily loads the page module; the module must `export default` the page component                                                                                                                                                                                                                                                                  |
| `presentation`    | How a child route presents itself, so the application opens that container before the module, its authorization and its data are ready: `{ kind: 'child-page' }`, or `{ kind: 'dialog' \| 'drawer', title: '<translation key>' }`; see ["Declare the presentation" in `overlay.md`](overlay.md#declare-the-presentation). Pages only, never groups |
| `children`        | Child routes; see [`child-routes.md`](child-routes.md)                                                                                                                                                                                                                                                                                             |

- **Keep `componentLoader` lazy**. Route information is declared synchronously, so the router can resolve navigation without downloading every page; page code is downloaded only when the page is visited.
- **Write import paths with the `.js` extension**, even when the source file is `.tsx`. This is how this project resolves modules, not a typo.
- **Paths are internal to the application**: do not write the deployment base path `/main`. The application is mounted under a base path (`/main` by default), and the runtime adds it automatically: `/projects` is `/main/projects` in the browser.
- **Reserved paths**: `/login`, `/register`, `/forgot-password` and `/reset-password` can only use `auth: 'guest'`. They are already declared in `client/routes.ts`, and their pages are in `client/pages/auth/`.
- Every page shares one path space. Registration rejects a path that another route already uses. Administration pages are ordinary App pages in the System settings structure ([section 5](#5-settings-pages)); there is no separate settings layout or `/dev` surface.

## 2. The page component

Put the page in `client/pages/<feature>/index.tsx`, default-export the component, and build its skeleton with `PageContainer` and `PageHeader`; [`list.tsx`](../../../assets/ui-reference/client/pages/ui-reference/list.tsx) is a complete list page:

```tsx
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

- **`PageContainer`** (`#components/page-container`) renders a `section` that owns the full width, the spacing between blocks and the responsive padding; everything of the page goes inside it. Do not hand-write an outer `div`, `main` or `section` with page padding, and do not change its spacing on one page (to change it everywhere, change the component).
- **One `PageContainer` per page, provided by the component that owns the page**: inline child content (including tab content) renders inside the parent's; a covering child page uses its own inside `RouteChildPage` ([`child-routes.md`](child-routes.md#5-covering-child-pages-routechildpage)); dialog and drawer content uses the overlay's own container. A child route that returns a bare `PageContainer` renders at the parent's `Outlet`, below the parent's content; a page that returns one belongs on a top-level route.
- **`PageHeader`** (`#components/page-header`) props: `title` (required), `description`, `actions` (page-level actions). On every viewport, including phones (`< 640px`), `actions` stay aligned on the right of the title while `description` spans the full width below; header action buttons collapse to 32×32 icon-only buttons below `sm` (with a `max-sm:sr-only` label and `aria-label`) so they fit beside the title without wrapping. The title is 24px and shrinks to 20px below `md` (768px); a page that writes its own `h1` matches it with `text-2xl max-md:py-0.5 max-md:text-xl`, where the padding keeps the first line centred on 32px header buttons.
- A page with child routes places `<Outlet />` itself, at the end of `PageContainer`, or the child routes do not render ([section 1 of `child-routes.md`](child-routes.md#1-basic-rules)).

Navigate to a child route with a relative path (`new`, `id`, `` `edit/${id}` ``) and keep the query string ([section 2.2 of `overlay.md`](overlay.md#22-place-the-outlet-in-the-parent-page)). **A relative path resolves against the route that renders the link, not against the URL on screen.** `edit`, `./edit` and `{ pathname: 'edit' }` are the same link: each is appended to the path of the route whose component renders it, directly or through any component inside that one. `..` removes that route's own segments, which is where `closeTo` and `BackButton` go by default. A component above the view it acts on — a page's header, above its tabs — cannot reach that view with a bare segment:

| URL on screen               | The link is rendered by                | `to`                                         | Resolves to                                             |
| --------------------------- | -------------------------------------- | -------------------------------------------- | ------------------------------------------------------- |
| `/customers/12/orders`      | `:customerId`, the page and its header | `edit` or `./edit`                           | `/customers/12/edit`: beside the tabs, replacing Orders |
| `/customers/12/orders`      | `:customerId`, the page and its header | `` `${tab}/edit` ``, `tab` read from the URL | `/customers/12/orders/edit`: over Orders                |
| `/customers/12/orders`      | `orders`, the tab                      | `edit`                                       | `/customers/12/orders/edit`                             |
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

## 4. authz: page authorization

Use `pageAccess` and `actionAccess` from `@nocobase/app-client/plugins` or shared constants from `@nocobase/authorization/core`. An array of checks is OR. Authentication and authorization are separate.

- **A page that declares `authz`** uses it. A malformed value raises an error at registration.
- **Nested pages** inherit the nearest page check. An explicit child check must pass in addition to all ancestor checks.
- **Protected entries** without a check default to `'unrestricted'` with a development warning. Guest, optional and personal settings entries default to `'skip'`.

**Always declare `authz` on the first page of every path.** The default keeps an omission from stopping the application; it is not a design choice. `'unrestricted'` may also be declared explicitly for a page only root may open; nothing grants it, so it never appears in the permission set page.

- The check follows `authz`, regardless of `auth`.
- A navigation group cannot have `authz` (it raises an error at registration) and carries no permission of its own.
- A child page renders only after the parent page's check passes. Writing `'skip'` on a child page does not bypass the parent page's check; `'skip'` skips only this page's own check, while the sign-in requirement, the parent's check and server authorization all still apply.
- Without permission, the menu entry is hidden, and opening the URL directly shows "Access denied" without loading the page component. While the check is pending, protected content is not shown; a failed check is treated as no permission.
- A page opens only the browser entry. Authenticate and enforce independent actions on the [server](../../server-routes.md). Never authorize an API with a page check.

| Entry                  | Browser declaration                       |
| ---------------------- | ----------------------------------------- |
| All signed-in users    | `authz: 'skip'`                           |
| Business module        | `authz: pageAccess('projects')`           |
| Detail                 | Inherit the parent                        |
| Edit child             | `authz: actionAccess('projects', 'edit')` |
| Privileged diagnostics | `authz: 'unrestricted'`                   |
| System settings        | `authz: pageAccess('settings.projects')`  |

A stable page ID is the stored grant identifier. Group several URLs under one module grant and keep it independent of path changes.

### Permission display names

Every application route that resolves to a `page` permission needs a non-empty, translated display name, including URL-addressable forms, dialogs, drawers and detail pages. Navigation/breadcrumb titles provide it where already appropriate. For a page that intentionally has neither (especially an overlay), add its existing application route `name` and a static application translation key to `client/pages/settings/page-permission-titles.ts`. This mapping labels permissions only; do not add a menu/breadcrumb or change a route name, `authz.resource.id`, inheritance, `'skip'` or stored grants to repair copy. Plugin routes retain their owning namespace and are not overridden by an application's same-named route.

Provide English and Chinese text without unresolved interpolation placeholders. The permission catalog uses `pagePermissionResources()` and a localized unnamed-page/path fallback instead of exposing technical ids. That fallback is a diagnostic, not successful delivery: `tests/client/page-permission-titles.test.ts` must pass against the application's actual resolved routes and locales; it rejects missing labels, stale mapping keys and untranslated keys. When fixing an existing app, preserve the complete resource/action identity list and grants, and verify display labels without rewriting authorization data.

## 5. Settings pages

System and personal settings routes are enabled by default. Disable either surface in the application runtime with `systemSettingsRoutes: false` or `personalSettingsRoutes: false`.

A page that configures something for the whole application is a System settings page, declared with `defineSystemSettingsRoutes()` by the application or a plugin; a page where each person configures their own account is a personal settings page, declared with `definePersonalSettingsRoutes()`. Place a System settings page in the application's System settings structure — one sidebar entry opening the first page the viewer may open, a settings menu by category, with tabs inside a module — by naming its category with `parent`, as [System settings navigation](../../settings-navigation.md) describes.

The Default template uses the same registered personal settings routes for pages and dialogs. Set `client.personalSettings.openMode: dialog` in the application configuration to open the avatar menu entry over the current page. The default is `page`. Link to `/me/preferences` for a page or set `personalSettings=preferences` in the current URL's search parameters for a dialog. Relative React Router links and nested routes work inside either container.

```ts
// Declared in client/routes.ts inside defineSystemSettingsRoutes([...]), beside the template's settings shell.
{
  // An entry in the application's own Projects category, which its settings routes declare once as
  // `{ name: 'projects', category: true, navigation: { title: 'settings.categories.projects', order: 50 }, children: [] }`.
  parent: 'projects',
  authz: pageAccess('settings.projects'),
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

Register `projectSettings` with `authz.resources.define` on `surface: 'settings'` and `usedOn: ['settings.projects']`. Guard loading with `actionAccess('projectSettings', 'read')` and saving with `actionAccess('projectSettings', 'manage')`. Use `useCan` for the save button. Show read-only values to readers and hide empty navigation groups. See [application permissions](../../authorization.md).

- The page body, one Card per topic with its own load and save, is [`settings.tsx`](../../../assets/ui-reference/client/pages/ui-reference/settings.tsx).

### Append to a navigation group declared elsewhere

A root entry of `defineAppRoutes()` can declare `parent` to be appended to an existing navigation group: a group name in the same package, or `package-name:group-name` for a group another package declares.

- An appended route's `path` is relative to the target group; its translation namespace remains the contributor's own.
- Both pages and groups can be appended this way. Only root entries can declare `parent`; entries inside `children` cannot.
- A group can declare empty `children` for others to append to. Siblings are sorted by `navigation.order` (lower first, default 0); entries with equal `order` keep registration order: the group's own children first, then appended entries in plugin and entry registration order.
- A missing target, a target that is a page rather than a group, a cycle, a duplicate name and a path conflict all raise an error; groups are never silently merged.

## 6. Menus

Write `navigation` on the route. The application sidebar reads its menu entries from route declarations.

| Field        | Description                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `title`      | Translation key, resolved in the namespace that owns the route (`client/locales/` for application routes)                                                                            |
| `icon`       | Optional. An icon component that accepts `className`; use `lucide-react` icons directly. The collapsed icon-mode sidebar shows the label of an entry without icon                    |
| `order`      | Optional. Lower numbers come first among siblings; defaults to 0. Equal values keep registration order                                                                               |
| `badge`      | Optional. A hook returning `{ count, tone? }` or `undefined`; see [below](#a-count-beside-an-entry)                                                                                  |
| `visibility` | Optional. `'default'` (when omitted) appears automatically in the default sidebar and `remaining()`; `'optional'` stays out until explicitly included in `client/config/app-menu.ts` |

- Add the translations to the `navigation` group in `client/locales/en-US.ts` and `zh-CN.ts`, after spreading the system group, for example `navigation: { ...systemEnUS.navigation, projects: 'Projects' }` and `navigation: { ...systemZhCN.navigation, projects: '项目' }` ([`i18n.md`](i18n.md)).
- Pages that should not appear in the menu (details, tab content and so on) have no `navigation`. When such a page is open, the menu highlights the nearest ancestor that has a menu entry.
- **A path with a parameter (`:projectId`) cannot have `navigation`**; registration raises an error, because a menu entry must point to a fixed URL.
- Navigation groups (only `name`, `navigation` and `children`, no `componentLoader`) and clickable parents: [section 6 of `child-routes.md`](child-routes.md#6-navigation-groups-and-clickable-parents).
- To regroup, reorder, collapse into submenus, hide routes, pull in `visibility: 'optional'` built-in pages (such as `@nocobase/app-plugin-agents:agentConversations` or `@nocobase/app-plugin-notification-in-app:inbox`), or promote System settings pages into the main sidebar without switching to the Settings sidebar, export `appMenu` in `client/config/app-menu.ts` using `item`, `submenu`, `group`, `divider`, `hide`, and `remaining` from `@nocobase/app-client`. Do not edit `AppLayout` to rearrange sidebar entries.
- Do not change the shell (`client/layouts/`), the route renderer or the ServiceProvider to add a menu entry; the home page entry is declared in the routes as well.
- A new page with a menu entry usually touches four places: `client/routes.ts`, the page component, `client/locales/` and, for an App page that requires sign-in, the page grant list in `tests/client/client-routes.test.ts` ([section 12](#12-update-the-route-test)).

### A module with its own sidebar

Choose how a module's pages are navigated before adding a second menu:

| Need                                                                                                                           | Use                                                                |
| ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| A few pages that sit among the application's other entries                                                                     | Ordinary `navigation` in the main sidebar, arranged with `appMenu` |
| A module with a menu of its own, entered from one main entry or a header action, keeping the shell's header                    | `sidebar` on the module's root route in `defineAppRoutes()`        |
| Such a module whose navigation comes from its data, such as mail folders and labels, a conversation history or a document tree | `sidebar.contentLoader` on that root route                         |
| A full-screen surface without the header and sidebar, such as a kiosk or an editor                                             | `layout: 'none'`                                                   |

A route declaring `sidebar: true` or `sidebar: { primaryAction, footerItems, backLabel }` works like System settings: on any of its descendants the shell replaces the main menu with a menu built from the route's children (permission-filtered, with their groups, order, icons and badges), Back above it returns to the page the viewer left, and the main menu keeps the route as one entry without its children; a route without `navigation` has no main-menu entry, and its pages stay out of the main menu, even when `appMenu` names them. Its pages show only to viewers the route and its ancestors admit. Never nest a second sidebar inside the module or build one on the page. `primaryAction` is a primary button on Back's row (the collapsed sidebar stacks the two as icons, and Back keeps a labeled row of its own while no primary action shows) and `footerItems` are shortcuts above the sidebar footer, such as the module's System settings page; each names a page by `routeId` (a bare route name of the same package, `<package>:<name>`, or `app:<name>`), shows only to viewers the target page admits, and takes the target's `navigation.title` and `icon` unless it gives `title` and `icon`. Mark the primary action's own route `visibility: 'optional'` so it is not also listed in the menu. A route of another package joins the module with `parent: '<package>:<root>'`; a pathless group adds a heading without changing URLs. `sidebar` is rejected on settings routes, inside another sidebar, on a route that is not `auth: 'required'` and on `layout: 'none'`.

```ts
// client/routes.ts
{
  name: 'projects',
  path: '/projects',
  auth: 'required',
  authz: 'skip',
  navigation: { title: 'navigation.projects', icon: FolderKanban },
  sidebar: { primaryAction: { routeId: 'projects-new' } },
  componentLoader: () => import('./pages/projects/index.js'),
  children: [
    { name: 'projects-list', path: 'list', navigation: { title: 'navigation.allProjects', icon: List }, componentLoader: list },
    { name: 'projects-mine', path: 'mine', navigation: { title: 'navigation.myProjects', icon: User }, componentLoader: mine },
    { name: 'projects-new', path: 'new', navigation: { title: 'navigation.newProject', icon: Plus, visibility: 'optional' }, componentLoader: create },
    { name: 'projects-detail', path: ':projectId', breadcrumb: { title: 'navigation.project' }, componentLoader: detail },
  ],
}
```

- A primary action that does something in place instead of leading to a page, such as opening a composer, declares `primaryAction: { title, icon, useAction }` without `routeId`. `useAction` is a React hook the shell calls inside the plugins' React providers while the sidebar shows: it returns `{ onSelect, disabled }`, or `undefined` to leave the action out, for example without permission. The shell closes the phone drawer before `onSelect` runs.
- Arrange or turn off a module's sidebar in `client/config/app-menu.ts` with `sidebarMenus`, keyed by the route ID (an application route may use its name): the same `item`, `submenu`, `group`, `divider`, `hide` and `remaining` primitives as `appMenu`, applied to that route's own subtree, or `false` to keep the route with its children in the main sidebar. Put the module's entry into the main sidebar with `item('<route-id>')` in `appMenu`; its pages stay in its own sidebar.
- A page whose route has no menu entry, such as a record detail, declares the entry to highlight with `useNavigationSelection('<route name or ID>')` from `@nocobase/app-client`, the way `usePageBreadcrumb` declares its trail; it clears itself when the page closes and works in every menu.
- `useRouteSidebarActive()` returns the ID of the route whose sidebar the shell shows, or `undefined` outside it, in a shell without route sidebars or where `sidebarMenus` turns it off; a plugin page can use it to show compact navigation of its own only then.

#### Sidebar content drawn from data

Keep the default `sidebar` while the module's navigation is a fixed set of pages: the shell builds it from the route's children, with permissions, badges, `sidebarMenus` and the icon mode. When the navigation is data, such as an account's mail folders and labels, a conversation history or a document tree, add `contentLoader` to `sidebar` instead of a second sidebar on the page. It lazily loads a component (`AppClientRouteSidebarContentLoader`, shaped like `componentLoader`) that the shell renders in place of the menu of children; Back, `primaryAction`, `footerItems`, the sidebar footer, the icon mode and the phone drawer stay the shell's. The shell calls the loader only once the viewer enters the route's subtree, keeps the component mounted while they move between its pages, and shows a skeleton while it loads. If the module fails to load or the component throws, the content area says so and offers Retry, and a full page reload once that retry fails too, while Back, the primary action and the footer stay usable; leaving the route and coming back also loads again. The component receives `AppClientRouteSidebarContentProps`:

| Prop                 | Meaning                                                                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `routeId`            | The ID of the route whose sidebar shows                                                                                                                       |
| `collapsed`          | Whether the desktop sidebar is collapsed to icons; draw icons with their names as tooltips then. Always `false` on a phone                                    |
| `closeMobile`        | Closes the phone drawer; call it after the viewer picks an entry that does not follow a link. Does nothing on desktop                                         |
| `primaryActionShown` | Whether the shell draws a `useAction` primary action. A shell from before such actions leaves it unset; content that must work there offers the action itself |

```ts
// client/routes.ts
{
  name: 'library',
  path: '/library',
  auth: 'required',
  authz: pageAccess('library'),
  navigation: { title: 'navigation.library', icon: Library },
  sidebar: {
    primaryAction: { routeId: 'library-new' },
    contentLoader: () => import('./pages/library/library-sidebar.js'),
  },
  componentLoader: () => import('./pages/library/index.js'),
  children: [
    { name: 'library-new', path: 'new', navigation: { title: 'navigation.newDocument', icon: FilePlus, visibility: 'optional' }, componentLoader: create },
    { name: 'library-folder', path: 'folders/:folderId', breadcrumb: { title: 'navigation.folder' }, componentLoader: folder },
  ],
}
```

The content owns its data, permission filtering, highlighting and links; a link inside the phone drawer closes it on its own. `sidebarMenus` cannot arrange it, but `sidebarMenus['<route-id>'] = false` still turns the whole sidebar off: the loader is not called and `useRouteSidebarActive()` returns `undefined`, so the root page renders the same component beside its pages itself (`collapsed: false`, a no-op `closeMobile`). `@nocobase/app-plugin-routes-example`'s document library at `/routes-library` is a complete example.

### A count beside an entry

An entry can show how many things wait on the viewer behind it, such as unread messages or requests to decide. The route declares it with `navigation.badge`, a hook returning `{ count, tone? }` or `undefined` that the menu calls while it renders the entry; `tone: 'attention'` draws the count on the primary color, and `tone: 'danger'` draws it in red for something that stops working until the viewer acts, such as an account to reconnect. The hook runs inside the signed-in session, starts over when the person changes, and owns its data: it reads a query kept current by a realtime topic or a write's invalidation, and never starts a request on each render.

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

In `badges` a number is something waiting; `{ count, live: true, hint }` is work under way, such as runs in progress, drawn in the primary color behind a pulsing dot, with `hint` (translated, such as "2 running") as its words. The menu does the rest: nothing at zero, "99+" above 99, the count in the entry's accessible name and tooltip, and in the collapsed sidebar a dot on the icon's corner. A count shows only on a page entry the menu always shows — a top-level entry or a section's — not on a group or an entry inside a sub-menu. Which counts belong in the menu at all is L8 in [the frontend rules](../ui-rules.md).

## 7. Breadcrumbs, back navigation and detail pages

`AppLayout` renders `Breadcrumbs` (`#components/breadcrumbs`) in its header, after the sidebar toggle, from the route tree it provides; on a phone the header keeps the current title and an arrow to the nearest accessible parent, named "Back to <parent>" for assistive technology, and on a medium screen a trail of three or more levels folds the middle into a menu. A page never places `<Breadcrumbs />`, renders no `BackButton` under `AppLayout` and puts no "Back to list" in `actions`. Declare a page's navigation together with the page, before implementing its successful data state.

### The trail from route declarations

- A route with `breadcrumb` is a level, titled by it; a menu page (`navigation` with a component) without one is a level titled by its `navigation.title`. `breadcrumb.title` is a static translation key naming the kind of page ("Project details"), so it can sit on a path with parameters and is known before anything loads.
- A page directly under a settings module group (`kind: 'module'`) is a tab of that module: it declares `navigation` for its tab and adds no level, so the module is the current page there and links to that tab from a deeper page.
- Other tab, dialog and drawer routes declare neither and add no level: an overlay leaves the page beneath as the current level and keeps its own close/cancel semantics.
- A level the viewer may not open is left out, so a denied page's title never shows. A group without a component is plain text. The last level is the current page and is not a link. A first-level list or home has no invented parent.
- Earlier page levels link to their actual URLs with the query recorded when that ancestor was last visited in the current route ancestry (the route-search map), restoring its search, filters, sort and page without copying detail-only parameters. An ancestor never visited in this mounted shell (a direct detail URL, a reload, a new tab) links without a query — which is why a record page declares its parent with `usePageBreadcrumb` and `useAncestorSearch`, below.

A static nested page can rely on `breadcrumb`. Every independent detail page, and its independent edit page, declares its complete trail with `usePageBreadcrumb` from `@nocobase/app-client`, including before loading succeeds.

### A detail under its source list

Declare the list's `navigation`, the detail's static `breadcrumb` fallback and the independent edit's `breadcrumb` together. Lazy-load all pages and keep the existing permission boundary. Nest the detail under each supported source list or list tab so the list remains mounted and keeps its private state. The detail renders `RouteChildPage`, its own `PageContainer` and its final `Outlet`; an independent edit covers the detail the same way. An edit dialog instead declares no breadcrumb and closes through `useRouteOverlay`. [`detail-page.tsx`](../../../assets/ui-reference/client/pages/ui-reference/detail-page.tsx) and [`master-detail.tsx`](../../../assets/ui-reference/client/pages/ui-reference/master-detail.tsx) are runnable record pages.

```tsx
// In the detail page, before any early loading/error return.
import { usePageBreadcrumb } from '@nocobase/app-client';
import { useResolvedPath } from 'react-router';
import { useAncestorSearch } from '../../../routing/route-context.js';
import { PROJECT_LIST_KEYS } from './types.js';

const owner = useResolvedPath('..').pathname;
const detail = useResolvedPath('.').pathname;
const listLevel = {
  label: t('projects.title'),
  to: { pathname: owner, search: useAncestorSearch(owner, PROJECT_LIST_KEYS) },
};
const recordLevel = {
  label: request.data?.data.name ?? t('projects.detail'),
  to: {
    pathname: detail,
    search: useAncestorSearch(detail, PROJECT_LIST_KEYS),
  },
};
usePageBreadcrumb([listLevel, recordLevel]);
// Pass { listLevel, recordLevel, reload: request.reload } through Outlet context.
// A detail tab does not replace this declaration; under a list tab, listLevel is that tab (below).
```

```tsx
// In an independent edit page; inherited context comes from the record detail.
const { listLevel, recordLevel } = useOutletContext<DetailContext>();
usePageBreadcrumb([listLevel, recordLevel, { label: t('projects.edit') }]);
// Cancel and a successful save navigate to recordLevel.to (replace: true).
// A dialog's Cancel closes the dialog instead; never change overlay semantics.
```

`useAncestorSearch(owner, keys)` returns the query recorded when that level was last visited. After a direct entry or a reload nothing is recorded, so it takes the list's declared keys from the current URL: the list links to a record with `search: location.search`, and the detail links on to its edit with the same query, so after a reload the parent still returns to the same view, search, filters, sort and page. Declare those keys once beside the list's types (`PROJECT_LIST_KEYS`: the search and filter keys plus `TABLE_URL_KEYS` from `#hooks/use-table-url-state`), not in the list component, so the detail does not import the list. Name the detail's own parameters apart from them (`detailTab`, `contactsPage`); the allowlist keeps those out of the list URL. Never fall back to `''` with `searches.get(owner) ?? ''` in a record page: that is the defect where a reloaded edit returns to page 1 of an unfiltered list.

Keep `listLevel` and the record's translated fallback title while loading, on 401/403, on a missing record and on retryable failures; keep the error explanation in the page, and do not turn a failed record into a list or hide its parent. Detail tabs keep the same parent; an edit's parent is the record detail even after switching detail tabs. Do not use `history.back()` or cut a URL segment to determine either parent.

**Under a list with tabs**, register the detail under each tab that opens it ([`child-routes.md`](child-routes.md#list-tab-breadcrumbs-and-private-conditions)); the list passes `tabState.source` from `useListTabs` through outlet context, and the detail uses it, with the tab's translated label, as the list level, followed by its own label. It links to the source tab with its recorded list query instead of the tab group's default redirect; after a direct entry it opens the source tab's default list. Keep any enclosing levels, and never hard-code another module's list for a shared detail.

### A logical parent outside the URL tree

Prefer declaring the same detail under its actual source routes ([`child-routes.md`](child-routes.md#the-same-detail-page-over-another-page)). When the URL must differ, define a small fixed map of permitted sources in the page module. Carry only a source id and known public list query keys in the existing URL contract; never consume `returnUrl`, an arbitrary pathname, external URLs, or location state that survives reload as trusted navigation. Validate the source id against the map, parse public state with the list's existing URL helpers, and fall back to the default source when it is missing, deleted or invalid. A detail parameter is never automatically a list parameter.

```tsx
import { navigationDestination } from '../../../routing/navigation-destination.js';
import {
  useRouteAccess,
  useRouteTree,
  useRouteSearches,
} from '../../../routing/route-context.js';

const sources = {
  completed: { pathname: '/orders/completed', label: t('orders.completed') },
  unpaid: { pathname: '/orders/unpaid', label: t('orders.unpaid') },
};
const routes = useRouteTree();
const access = useRouteAccess();
const searches = useRouteSearches();
const sourceId = params.get('source');
const source =
  sourceId === 'completed' || sourceId === 'unpaid'
    ? sources[sourceId]
    : undefined;
const fallback = sources.completed;
const destination = (item: typeof fallback) =>
  navigationDestination(
    {
      pathname: item.pathname,
      // For an explicit deep-link contract, substitute the validated, allowlisted public query
      // (as useAncestorSearch does for a nested record).
      search: searches.get(item.pathname) ?? '',
    },
    routes,
    access,
  );
const from = source && destination(source);
const to = from || destination(fallback);
usePageBreadcrumb([
  ...(to ? [{ label: from ? source!.label : fallback.label, to }] : []),
  { label: record?.name ?? t('orders.detail') },
]);
```

The route-search map keeps active ancestry only: a source outside it has no recorded query after navigation, so either nest under its owner or explicitly forward validated public list state. Private filters belong to the mounted list and clear on reload or account change; do not create a new persistent cache. Reuse `useListTabs`, `useTableUrlState`, `useListLocation` and their existing pagination and sorting reset rules. A direct open, refresh or new tab without public source context uses the default list state.

### Destination validation

The header validates automatic and explicit destinations (`navigationDestination`) against registered routes and the shell's existing access result, including every ancestor, without a new request. It rejects external, protocol-relative, malformed, unregistered and base-prefixed paths; explicit destinations are application-absolute paths without the deployment base. While permissions are loading, on failure and on revocation it exposes no parent link or parent name. If a source is denied, the page may choose its authorized default parent; otherwise the header uses the nearest remaining declared accessible ancestor, or shows the current page without a parent link. It never invents a home or history fallback. The destination map is the business allowlist; matching any registered route alone does not make an arbitrary source valid. This browser check does not replace server authorization.

### BackButton, only without the shell header

`BackButton` (`#components/back-button`) is for pages without the App header: [`print-page.tsx`](../../../assets/ui-reference/client/pages/ui-reference/print-page.tsx) places it inside `PageContainer`, above `PageHeader`.

- By default it leads to the parent route, resolved by route rather than by path segment, with its recorded query; without a recorded visit it uses the parent with an empty query. A record page under a list passes `to={{ pathname: '..', search: useAncestorSearch(owner, LIST_KEYS) }}`; never borrow arbitrary detail parameters.
- `to` may name another registered, authorized page, for a page that belongs to exactly one parent. A module reused under several parents keeps `..` so it follows the parent it was opened from; a hard-coded path sends a user who came from elsewhere to a page they were not on. `children` replaces the "Back" label (`navigation.back`).
- It navigates rather than going back in history, which a page opened from a link or a refresh does not have, and it replaces the history entry, as closing an overlay does: the browser's Back then does not reopen the page just left.
- A signed-in page with `layout: 'none'` (declared on the route or with `defineAppRoutes(routes, { layout: 'none' })`; a page and its nested pages share one layout) is wrapped in `RouteTreeProvider`, so its child pages use `BackButton` as usual; its `access` is empty (no sidebar check), so `BackButton` validates only that the destination is a registered page. A guest or optional page under `StandalonePageLayout` supplies its own validated back link and never relies on browser history alone.

### Existing applications

This behavior ships as copied template source plus synchronized application Skills. Updating package dependencies alone does not replace an existing application's shell, breadcrumbs, `BackButton`, route declarations or detail pages. Identify its installed `nocobase.templatePackage` baseline and a released target containing this contract, follow the upgrade Skill's BASE/TARGET/PROJECT three-way reconciliation for the shell, routing validator, navigation components and locales, preserve custom permissions, styles and pages, then reconcile each detail's declaration. Never overwrite business copies wholesale, and confirm the published target version before recommending it.

## 8. Show actions by permission (useCan)

Use `useCan` from `@nocobase/app-plugin-authorization/client` to decide whether buttons and other UI elements are shown:

```tsx
export function ExportProjectsButton({
  onExport,
}: ExportProjectsButtonProps): ReactElement | null {
  const { t } = useTranslation();
  const { can } = useCan(actionAccess('projects', 'export'));
  // can is false while pending and on failure: the button never appears and then disappears.
  if (!can) return null;
  return (
    <Button variant='outline' onClick={onExport}>
      <DownloadIcon data-icon='inline-start' />
      {t('projects.export.action')}
    </Button>
  );
}
```

- Register the action with `authz.resources.define`. Use an array of checks when any one suffices.

- It returns `{ can, isPending, error, retry }` and follows live updates to the current session and permissions. `can` is `false` both while the check is pending and when it fails.
- Call it only at the top level of a component, never inside a condition; when no check is needed, pass `{ enabled: false }` as the second argument. A disabled check returns `can: false`, so combine it with your own condition (`enabled ? can : true`) instead of hiding on `!can` alone.
- The three outcomes: `isPending` shows nothing for a single action or navigation entry and a loading state for a block whose content depends on the answer; `error` (the check failed, not a denial) hides a single action or tab as a denial does, while a dependent block shows a retryable error that calls `retry`; `can` false without an error hides the action, or renders the block read-only when the user may still see it (settings pages).
- For a link to a module, check `useCan(pageAccess('projects'))`.
- **`useCan` answers "does this user have this feature", not "can this record be acted on"**. For actions that depend on record state or data scope, the server returns the actions available for each record in the list or detail response, and the UI shows them accordingly; the endpoint checks again when it executes.
- In a component, get the authorization client with `useAuthorizationClient()`; outside React, resolve `authorizationClientToken` from the application container and call `client.can({ resource, action })`. When state you maintain yourself must reload after permissions change, use `useAuthorizationRevision()`. Do not use a global authorization client, and do not store permission results in module-level variables (they linger after switching accounts).
- **Hiding something in the UI does not replace endpoint authorization.** When the business has different job responsibilities, data scopes or field permissions, read the `nocobase-app-plugin-authorization` Skill first.

## 9. Disable a feature (keep the page)

When the user asks to disable or hide a feature, make it reversible by default:

- Keep the page module, components and route definition; do not delete page files, dependencies or business data (unless the user explicitly asks for permanent removal).
- Control it with a flag the application owns in the `client` section of `config.yml`, such as `client.app.projectsEnabled: false`. Everything in that section reaches the browser, so it holds no secrets.
  - Pages, links and buttons read it with `useClientApplication().config.get<boolean>('app.projectsEnabled', true)` (`@nocobase/app-client`).
  - To leave the route and its menu entry out entirely, read it in `client/routes.ts`, which runs before the application exists, the way `client/theme/theme-preferences.ts` reads its defaults: `readAppClientRuntimeConfig()` from `@nocobase/app-client/runtime` (it returns `{}` in tests, so the default applies there). Otherwise keep the route and have the page show "Unavailable" or redirect; its menu entry then stays.
- Routes have no option such as `hidden` or `enabled`; do not invent one.
- **If only the menu entry is removed, the URL can still be opened directly.** A flag in the browser enforces nothing: the server must reject disabled operations independently, including direct endpoint calls.
- Verify that the UI is hidden, what happens when the URL is opened directly, and that endpoint calls are rejected; also tell the user how to re-enable the feature on the frontend and on the backend.

## 10. Customize a plugin's pages

Do not declare a plugin's own page route a second time: registering another `/install` is a conflict, not a customization. Pick one of these, in order of preference:

1. **Plugin options**: when the plugin supports them, pass options where the plugin is registered in `client/plugins.ts`; the plugin's README lists the options it accepts.
2. **Eject the page** when `pnpm nocobase plugin eject <package> --list` names it: the application gets the plugin's page file to edit, which is how a column or a form field is added. See [plugin overrides](../../plugin-overrides.md).
3. **A hand-written route override**, for a page that cannot be ejected or one replaced by a different page.

### A hand-written route override

Add an entry to the runtime's `routeComponentOverrides` beside the generated ones; its `routeId` is `<plugin-package>:<route-name>`.

- An override replaces only `componentLoader`. The route identity, path, `auth` and owning plugin stay the same.
- Route overrides can target registered application or plugin routes.
- Keep the replacement page lazy and default-export the component. Declare `componentEntry` with the same path `componentLoader` imports, so the source can be found without calling the loader.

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
      componentEntry: './pages/plugins/index.js',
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

To remove a plugin page or group, set `excludedRouteIds` in the same `defineAppRuntime()` declaration, such as `excludedRouteIds: ['@example/app-plugin-orders:orders']`. Excluding a parent removes descendants, their navigation entries, and component overrides over them; the removed routes free their paths for application-owned declarations. In system and personal settings, exclude pages or modules by ID; passing a shared settings category ID fails runtime setup. A category emptied by exclusions disappears from navigation. To rearrange, flatten, or regroup visible settings entries without excluding routes, configure `client/config/settings-menu.ts`.

Some plugins offer an option that turns off their own pages, such as `agents({ chatRoutes: false })`, `notificationInApp({ inboxRoute: false })` or `mail({ workspaceRoutes: false })`. Prefer that option when it exists; use `excludedRouteIds` for other pages or finer control. Both behave the same: the paths stay free and overrides or header actions targeting those route IDs are dropped. A plugin implements such an option by passing `{ disabled: true }` to `defineAppRoutes()`, `defineSystemSettingsRoutes()` or `definePersonalSettingsRoutes()`.

To hide a plugin toolbar shortcut while keeping its page, add `{ name, hidden: true }` to `headerActionOverrides` using the name documented by the plugin. A shortcut that declares its target's `routeId` is hidden automatically when that page is excluded or inaccessible to the viewer. A missing target or a group ID fails runtime setup.

## 11. Where rendering happens

- `client/routing/` renders routes, checks access, and handles loading and error states. For a route with a declared `presentation` it renders them inside the child page, dialog or drawer it opens first; Retry loads only that route's module again, and offers a full page reload only after that retry fails too.
- `client/layouts/` holds the App layout; `client/layouts/components/` holds its containers, navigation, branding and account controls. The layout owns its permissions and route rendering; guest and optional pages render in `client/routing/standalone-page-layout.tsx`.
- Declare business routes only in `client/routes.ts`, never in the directories above. When customizing the shell, keep the behaviors [`shell.md`](shell.md) lists.

## 12. Update the route test

`tests/client/client-routes.test.ts` checks the application's routes:

- `keeps the landing page and the authentication pages`: the home page and the four authentication pages still exist.
- `loads every page component`: calls every page's `componentLoader` (child routes at every level included) and confirms that the module default-exports a component; it fails when a page file has no default export. An entry with `parent` pointing at another package's group needs that package's routes registered in `resolveRoutes()` first.
- `pins the page authorization of every signed-in page`: lists, in depth-first order, every page in the app routes that requires sign-in, including child routes. **When you add a page with `auth: 'required'`, including its child routes, add it here, or the comparison fails**: `authorizedAs` is `null` for a page whose resolved `authz` is `'skip'`, `'unrestricted'` for an unrestricted-only page, the resource id for a page that checks page access (`'projects'`), and `type:id` for any other resource (`'composite:project-reports'`); a nested page that omits `authz` shows its parent's value. The projects routes of section 1 add `projects`, `project-new`, `project-edit`, `project-detail` and `project-detail-edit`, all `null`, in that order; a page that declares the drawer under itself adds its own pair, such as `project-dashboard-detail` and `project-dashboard-detail-edit`. A page with tabs whose header opens overlays adds a route per tab and per overlay under each tab (`customerDetailRoutes('customer')` adds `customer-detail`, `customer-detail-overview`, `customer-detail-overview-edit`, `customer-detail-orders` and `customer-detail-orders-edit`); a helper in the test can spell one set out. Stored page grants reference the resource id, so this list is deliberately pinned.

After the change, run `pnpm exec vitest run tests/client/client-routes.test.ts`.

## 13. Verify

- The page opens at its path with the deployment base path (for example `/main/projects`) and stays there after a reload; the menu entry appears, is translated and is highlighted.
- Signed out, a `required` page redirects to sign-in; without permission, a page with `authz` disappears from the menu and its URL does not load the component.
- Child route URLs opened directly (`/projects/1`, `/projects/1/edit`, `/projects/edit/1`, `/customers/1/orders/edit`) show the parent and the right layers.
- Navigation: open the list on a non-default view, search, sort and page 2, open a record and its edit, reload the edit URL, save, then use the header's parent arrow and the desktop breadcrumb: the resulting list URL equals the one you started from, exactly, and shows the same rows. Also check browser Back, the same record from two sources, direct entry, a deleted source, loading and failed record states, a denied ancestor, external and malformed sources and a non-root base: no unauthorized parent name or external navigation appears.
- Page code loads only on navigation and is not in the initial bundle.
- Call the endpoints the page uses directly as an ordinary user, and confirm that server authorization matches the page settings.

### Checking permission states in the browser

Root holds every grant, so a hidden page, a denied tab or a read-only settings card only appears for another account. On the local development application:

1. Create a test role through authorized administration. Try a page-only grant separately from a settings page plus `read` without `manage`.
2. Ask the user to create a test account with that permission set as its role, or to assign the set to an existing test account. Do not choose or enter its password yourself.
3. Confirm the decision before looking at the page with the authorization plugin's check endpoint for that account and each action.
4. Ask the user to sign in as the test account into a second session file, `capture.mjs login --state storage/ui-workflow/auth-limited.json` ([`../scripts/capture.md`](../scripts/capture.md)), and take the permission shots with `"state": "storage/ui-workflow/auth-limited.json"` in their configuration. The same session calls the endpoints "as an ordinary user".
5. Afterwards delete the permission set and ask the user to remove the account, or list both in the report; delete `auth-limited.json` with the other records.

The pending and failed outcomes of `useCan` cannot be produced this way: cover them in a test, setting `permission.isPending` or `permission.error`, which the `useCan` mock of `tests/client/page-harness.test.tsx` returns.
