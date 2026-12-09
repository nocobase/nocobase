# Child routes

Child pages, page tabs and navigation groups are all declared as routes. Routes are the source of the application's navigation; how child content is presented (inline, covering, dialog, drawer) is decided by page code.

For route fields, `auth`, `authz`, menus and breadcrumbs, see [`page.md`](page.md). For dialogs and drawers (`RouteDialog`, `RouteDrawer`, `useRouteOverlay`, unsaved changes), see [`overlay.md`](overlay.md).

## 1. Basic rules

- **Child routes go in the parent route's `children`**, declared in `client/routes.ts`, not in page component files.
- A child route's `path` is relative to its parent and is appended to the parent's path. A leading `/` is stripped before joining, so `new` and `/new` behave the same; this handbook writes the form without `/`.
- **The parent page must place `<Outlet />` itself**, where the child content should appear. Pages do not insert an Outlet automatically, and neither do `RouteChildPage`, `RouteDialog` or `RouteDrawer`; only a plain navigation group gets its Outlet from the route renderer.
- **A child route that is a page of its own returns `RouteChildPage`.** Only tab content renders inline. Returned bare, a child's `PageContainer` renders at the parent's `Outlet`, below everything the parent shows. A page that returns a bare `PageContainer` belongs on a top-level route instead.
- Child routes inherit the entry route's `auth` and cannot change it, and follow the `authz` inheritance rules in [section 4 of `page.md`](page.md#4-authz-page-authorization): a child page renders only after the parent page's check passes.
- Link to a child route with a relative path and keep the query string. A relative path resolves against the route that renders the link, not the URL on screen ([section 2 of `page.md`](page.md#2-the-page-component)).
- Route declarations have no `index` field. Do not invent an index route, and do not register a child route at the parent's own path; when "opening the parent URL shows a particular child page" is needed, use the redirect in [section 4](#4-page-tabs).
- Menu entries come only from `navigation` on routes ([section 6 of `page.md`](page.md#6-menus)); do not change the shell, the route renderer or the ServiceProvider to add one.
- Design paths around business needs; there is no fixed naming format. Do not write the deployment base path `/main`.

## 2. File layout

A page with child routes becomes a folder: the page itself is `index.tsx`, and each child route is named after its path segment and placed beside it. When a child route has children of its own, it becomes a folder too:

```text
client/pages/projects/
  index.tsx                  /projects                     List page; <Outlet context={outletContext} /> at the end
  new.tsx                    /projects/new                 RouteDialog: new project
  detail/index.tsx           /projects/:projectId          RouteDrawer: project details; <Outlet context={...} /> inside the drawer
  detail/edit.tsx            /projects/edit/:projectId     RouteDialog: edit project from a row's menu, alone over the list
                             /projects/:projectId/edit     The same dialog from the drawer, stacked on it
  project-form.tsx           Form component shared by create and edit
  project-delete-dialog.tsx  Delete confirmation (AlertDialog, state inside the component)
  types.ts
```

- A fixed path segment uses a file of the same name: `/projects/new` is `projects/new.tsx`. A parameter segment uses a name that describes what the page is for: `:projectId` is `detail/`.
- One file serves every route that shows the same thing: both edit routes load `detail/edit.tsx`, and a page that opens the project drawer over itself loads `detail/index.tsx` ([section 2.1 of `overlay.md`](overlay.md#21-declare-the-child-routes)).
- Components and types used only by these pages stay in the same folder, not in `client/components/` (which holds components shared across the whole application).
- Keep components and non-primitive constants in separate files: when one file exports both a component and an object or array constant, Fast Refresh stops working and ESLint (`react-refresh/only-export-components`) reports an error; string and number constants are allowed. Put constants and types in a separate module such as `types.ts`.

Adding a set of child routes usually changes `client/routes.ts` (pages and nested `children`), the parent page (`Outlet`, links or tabs), the child pages (default-exported components), `client/locales/` (`en-US.ts`, `zh-CN.ts`) and `tests/` (the route test of [section 12 of `page.md`](page.md#12-update-the-route-test), and behavior tests).

## 3. Four ways to present a child route

A child route renders in the parent page's Outlet, and what its component returns decides how it is shown. Tab content returns its content and is shown inline; every other child route returns one of the three components below.

|                 | Inline (tabs, etc.)                      | `RouteChildPage`                         | `RouteDialog`                          | `RouteDrawer`               |
| --------------- | ---------------------------------------- | ---------------------------------------- | -------------------------------------- | --------------------------- |
| Position        | Where the Outlet sits in the parent page | Covers the whole content area            | Center of the page                     | Side of the page            |
| Modal           | No                                       | No; the sidebar and header remain usable | Yes                                    | Yes                         |
| `breadcrumb`    | Omit                                     | To name it in the header's trail         | Omit                                   | Omit                        |
| `PageContainer` | None; uses the parent page's             | Its own, inside `RouteChildPage`         | None                                   | None                        |
| How to leave    | Switch to another child route            | Shell parent link or browser back        | Close button, Esc, backdrop, `close()` | Same as left                |
| `presentation`  | None                                     | `{ kind: 'child-page' }`                 | `{ kind: 'dialog', title }`            | `{ kind: 'drawer', title }` |

Declare what the component returns as the route's `presentation`, so the application opens that container first and renders the module wait, the authorization check, a denial and a load failure inside it ([`overlay.md`](overlay.md#declare-the-presentation)). A hosted `RouteChildPage` adds its content to the layer the application opened and moves its `className` onto that layer; an `<Outlet />` the page places beside it is inside that layer too. Classes that rely on the layer's own `z-index`, `overflow` or `absolute inset-0`, which the application's layer already sets, belong on the page's `PageContainer` instead, so check them when you migrate.

## 4. Page tabs

- When building a page with tabs, each tab is a child route by default, including on plugin pages; follow an explicit user request for a different interaction.
- A tab is a view of the parent page, not a separate destination: tab routes declare no `navigation` and no `breadcrumb` (the header's trail stops at the parent page).
- **Derive the selected tab from the URL** with `useListTabs` (`#hooks/use-list-tabs`); do not keep a separate `activeTab` state. Every tab can then be opened directly, survives a reload, and works with back and forward. Fixed tabs and parameterized tabs (`:year`, read with `useParams()`) both use this pattern.

### Default tab redirect

- When the parent page's URL is opened (without a tab), redirect with `replace` to the default tab's URL, keeping the query parameters. The default tab is the one the business specifies when it is accessible, otherwise the first accessible tab in display order.
- While permissions or tab data are still loading, show a loading state; when no tab is accessible, show an empty or no-permission state, and do not redirect.
- Clicking a tab uses ordinary navigation (without `replace`), so back and forward return to previously selected tabs.
- When a tab's URL is opened directly or reloaded, stay on that tab. Do not redirect an explicit child route URL back to the default tab, even without permission for it; leave that to the child route's own permission check and the page's error handling.
- `useListTabs` matches the parent page's own path in full against `location.pathname`; do not decide whether this is the parent URL from "the Outlet is empty" or from a string prefix.

### Example

The "Project reports" page has two tabs, "Summary" and "By owner", and sits in a navigation group beside the projects list:

```ts
const appRoutes: AppClientRouteContribution = defineAppRoutes([
  {
    // Navigation group: only name, navigation and children; no componentLoader or authz, and no path here either.
    name: 'project-management',
    navigation: { title: 'navigation.projectManagement', icon: FolderKanban },
    children: [
      // … the projects route of page.md
      {
        name: 'project-reports',
        path: '/project-reports',
        auth: 'required',
        authz: 'skip',
        navigation: { title: 'navigation.projectReports' },
        componentLoader: () => import('./pages/project-reports/index.js'),
        children: [
          {
            // Tab: no navigation and no breadcrumb.
            name: 'project-reports-summary',
            path: 'summary',
            authz: 'skip',
            componentLoader: () => import('./pages/project-reports/summary.js'),
          },
          {
            name: 'project-reports-owners',
            path: 'owners',
            authz: 'skip',
            componentLoader: () => import('./pages/project-reports/owners.js'),
          },
        ],
      },
    ],
  },
]);
```

The group has no `path`, so the pages inside it use full paths. The parent page, `client/pages/project-reports/index.tsx`:

```tsx
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { Navigate, NavLink, Outlet } from 'react-router';

import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { buttonVariants } from '#components/ui/button';
import { useListTabs } from '#hooks/use-list-tabs';
import { cn } from 'cn';

export default function ProjectReportsPage(): ReactElement {
  const { t } = useTranslation();
  // The order is the display order; the first accessible tab is the default.
  const tabs = [
    {
      path: 'summary',
      dataset: 'summary',
      label: t('projectReports.tabs.summary'),
    },
    {
      path: 'owners',
      dataset: 'owners',
      label: t('projectReports.tabs.owners'),
    },
  ];
  const tabState = useListTabs({
    tabs,
    parameterKeys: [
      'q',
      'status',
      'page',
      'pageSize',
      'sort',
      'order',
      'orderBy',
    ],
  });

  if (tabState.fallback) {
    // replace: leaves no parent URL in the history, so going back does not get redirected again.
    return <Navigate replace to={tabState.fallback} />;
  }

  return (
    <PageContainer>
      <PageHeader
        title={t('projectReports.title')}
        description={t('projectReports.description')}
      />
      <nav
        aria-label={t('projectReports.tabs.label')}
        className='flex gap-1 overflow-x-auto border-b pb-2'
      >
        {tabs.map((tab) => (
          // Tabs are page navigation, so use links. NavLink adds aria-current='page' to the current tab.
          <NavLink
            className={cn(
              buttonVariants({ variant: 'ghost', size: 'sm' }),
              'shrink-0 text-muted-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground',
            )}
            key={tab.path}
            to={tabState.destination(tab)}
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
      {/* Detail pages can use this source in their declared breadcrumb. */}
      <Outlet context={{ source: tabState.source }} />
    </PageContainer>
  );
}
```

A tab page (`summary.tsx`, `owners.tsx`) default-exports its content, such as a `Card`, and renders inside the parent's `PageContainer`, never in another one.

- Opening `/project-reports?range=30d` redirects with `replace` to `/project-reports/summary?range=30d`; opening `/project-reports/owners` directly stays on "By owner"; the sidebar keeps "Project reports" highlighted.
- `useListTabs`: give different datasets different `dataset` values and list every parameter owned by these lists in `parameterKeys`; changing datasets clears those keys and starts the destination at its defaults, retaining enclosing-page parameters. Display tabs for the same dataset share a `dataset` value and retain compatible state. Pass only accessible tabs, and `pending: true` while permission checks load; an absent or deleted tab then replaces the URL with the first accessible tab. Keep the parent route mounted for unknown descendants ([below](#list-tab-breadcrumbs-and-private-conditions)) so it can apply that fallback; the global unmatched-route redirect cannot infer a tab owner.
- Tabs are links because they are page navigation, announced as links with `aria-current` on the selected one; `buttonVariants` on `NavLink` borrows the button look. `<Button render={<NavLink />}>` would announce each tab as a button. The `tabs` primitive is for tabs inside one view that are not routes; using it for route tabs means syncing its value with the URL yourself.

### When tabs have their own permissions

A tab that the parent page's check covers declares `authz: 'skip'`. A tab only for people granted access declares its own request, `authz: { resource: { type: 'page', id: 'project-reports-owners' }, action: 'access' }`, and the parent page checks the same permission with `useCan` so tabs without permission are not shown and the default tab is decided only after the check finishes. Here the business wants "By owner" by default, and "Summary" without permission for it:

```tsx
// Keep in sync with the authz of the owners child route in routes.ts.
const ownersAccess = useCan({
  resource: { type: 'page', id: 'project-reports-owners' },
  action: 'access',
});
// can is false while pending and on failure, so a failed check hides the tab like a denial; the tab route's own check
// still decides a direct URL.
const tabs = [
  {
    path: 'summary',
    dataset: 'summary',
    label: t('projectReports.tabs.summary'),
  },
  ...(ownersAccess.can
    ? [
        {
          path: 'owners',
          dataset: 'owners',
          label: t('projectReports.tabs.owners'),
        },
      ]
    : []),
];
const tabState = useListTabs({ tabs, parameterKeys: [/* … */] });

if (tabState.fallback) {
  // Redirecting before the permission check finishes may land on the wrong tab.
  if (ownersAccess.isPending)
    return (
      <Loading
        className='min-h-[calc(100svh-4rem)]'
        label={t('status.loadingPage')}
      />
    );
  const target = tabs.find((tab) => tab.path === 'owners') ?? tabs[0];
  return <Navigate replace to={tabState.destination(target)} />;
}
```

- When every tab has its own permission and none is accessible, show an empty or no-permission state, and do not redirect.
- A user without permission who opens `/project-reports/owners` directly gets "Access denied" from the child route's check; do not redirect back to the default tab.
- Call `useCan` at the top level of the component, once for each tab that needs a check, never inside a loop or a condition.
- The overlays a page's header declares under a tab inherit that tab's `authz`. An overlay with a check of its own declares it once, in the function that declares it under every tab.

### A record detail page with tabs

A record whose detail has several sections, sub-tables or tabs is a page rather than a drawer:

- Route `/customers/:customerId` with tab children such as `overview` and `orders`, and no `navigation` (the path has a parameter). It covers the list with `RouteChildPage` ([section 5](#5-covering-child-pages-routechildpage)), which keeps the list's state.
- It declares its trail with `usePageBreadcrumb`, including in loading and error states ([section 7 of `page.md`](page.md#7-breadcrumbs-back-navigation-and-detail-pages)); the record name is the `PageHeader` title.
- The page reads the id with `useParams()`, renders an inner component keyed by it, and loads the record once ([`api.md`](api.md)), including its 401, 403 and 404 states. It passes the record to the tabs with a memoized `<Outlet context={…}>`, so the tabs do not load it again; each tab loads only its own data.
- The record's actions sit in the header, above the tabs, and what they open stacks on the tab being shown ([next section](#overlays-opened-from-the-header-of-a-page-with-tabs)). [`detail-page.tsx`](../../../assets/ui-reference/client/pages/ui-reference/detail-page.tsx) is a runnable record page.

### Overlays opened from the header of a page with tabs

A tab is the view the user is on, so a dialog, drawer or covering page that the page's header opens — the record's "Edit", a form too long for a dialog — opens over the tab being shown: `/customers/12/orders/edit`, not `/customers/12/edit`. Declared once under the page, beside the tabs, the overlay would take the tab's place in the page's `Outlet`: the tab unmounts, no tab is selected, and closing goes to `/customers/12`, which redirects to the default tab.

**Declare the header's overlays under every tab.** A function returns them for one tab, so each tab adds them with one call; the tab's route name keeps their names unique. The function that declares the page takes the page that opens it, as `projectDetailRoutes(owner)` does for a drawer, because the same page is declared under every page that opens a customer ([section 5](#the-same-detail-page-over-another-page)):

```ts
/** The overlays a customer page's header opens, declared under each of its tabs; `tab` is that tab's route name. */
function customerHeaderRoutes(tab: string): AppClientRouteDefinition[] {
  return [
    {
      // …/:customerId/<tab>/edit: edit dialog (RouteDialog), over the tab being shown
      name: `${tab}-edit`,
      path: 'edit',
      authz: 'skip',
      presentation: { kind: 'dialog', title: 'customers.edit.title' },
      componentLoader: () => import('./pages/customers/detail/edit.js'),
    },
  ];
}

/** A customer's page, its tabs and the overlays its header opens, under a page that opens customers. */
function customerDetailRoutes(owner: string): AppClientRouteDefinition[] {
  const page = `${owner}-detail`;
  return [
    {
      // …/:customerId: the customer's page (RouteChildPage), covering the page that declares it
      name: page,
      path: ':customerId',
      authz: 'skip',
      presentation: { kind: 'child-page' },
      componentLoader: () => import('./pages/customers/detail/index.js'),
      children: [
        {
          name: `${page}-overview`,
          path: 'overview',
          authz: 'skip',
          componentLoader: () => import('./pages/customers/detail/overview.js'),
          children: customerHeaderRoutes(`${page}-overview`),
        },
        {
          name: `${page}-orders`,
          path: 'orders',
          authz: 'skip',
          componentLoader: () => import('./pages/customers/detail/orders.js'),
          // A tab's own children, such as an order's drawer, go beside the header's overlays.
          children: customerHeaderRoutes(`${page}-orders`),
        },
      ],
    },
  ];
}
```

The customers list adds the page with `...customerDetailRoutes('customer')` among its `children`. Write each tab out rather than generating the tabs from a list: every `componentLoader` needs a literal `import()` path, and a tab may have an `authz` and children of its own.

**Link from the header through the tab on screen.** The header belongs to the page's route, where a bare `edit` resolves to `/customers/12/edit` whichever tab is showing. The page finds the current tab among the tabs it renders — ``matchPath({ path: `${pagePath.pathname}/${tab.path}`, end: false }, location.pathname)`` — and passes its path to the header's actions, which link to ``{ pathname: `${tab}/edit`, search: location.search }``.

**Each tab places an `Outlet` and passes the page's context on.** The header's overlays render through the tab, and a child route reads the context of the nearest `Outlet` above it: without one, the dialog at `…/orders/edit` renders nothing; with other data, its `onSaved` and `onNotFound` never reach the page.

```tsx
// client/pages/customers/detail/orders.tsx
export default function CustomerOrdersTab(): ReactElement {
  const context = useOutletContext<CustomerPageOutletContext>();
  return (
    <>
      {/* … the customer's orders, which this tab loads itself */}
      {/* The overlays the page's header opens render here, over this tab: pass them the page's context. */}
      <Outlet context={context} />
    </>
  );
}
```

- **An action that belongs to one tab stays in that tab** — "New order" in the Orders tab's toolbar — and links with a bare segment, which resolves under the tab by itself; its overlay is declared under that tab only. Only actions on the record itself go in the header and are declared under every tab.
- **Do not get back to the tab through `closeTo`, `location.state` or a query parameter** instead: the tab still unmounts while the overlay is open, state is lost on a refresh or a shared link, and a query parameter travels with every link that keeps the query string.
- **An action that leaves the page** — back to the list after the record is deleted — navigates from the page's own route, in the page component or in a function the page passes through its context: `navigate({ pathname: '..', search: withoutParams(location.search, CUSTOMER_PAGE_PARAMS) }, { relative: 'route', replace: true })`, which returns the list's parameters and removes the page's own. Counted from inside an overlay, the number of `..` levels changes with the tab.
- **A covering page the header opens** (`RouteChildPage`) is declared under every tab the same way and renders through the tab's `Outlet`; it still covers this page whole, header and tab bar included ([section 5](#5-covering-child-pages-routechildpage)).
- Registration rejects two children of one tab with the same path, so a header overlay and one of the tab's own children cannot share a segment (`new` for both); name them apart.

"Edit" on `/customers/12/orders?status=vip` opens `/customers/12/orders/edit?status=vip` with Orders selected and mounted behind it; closing, saving, Esc and Back return to `/customers/12/orders?status=vip` without passing through the default-tab redirect; opening the edit URL directly shows the page, Orders and the dialog.

## 5. Covering child pages (RouteChildPage)

When a child page has a lot of content (a long form, many sections) and needs the whole page area, but the parent page's state must be preserved, cover the parent page with `RouteChildPage`. For example, an "Import projects" page at `/projects/import` under the projects list:

```ts
{
  // A covering child page, among the children of the projects route; the shell supplies its parent link.
  name: 'project-import',
  path: 'import',
  breadcrumb: { title: 'projects.import.title' },
  authz: 'skip',
  presentation: { kind: 'child-page' },
  componentLoader: () => import('./pages/projects/import.js'),
},
```

```tsx
// client/pages/projects/import.tsx
export default function ProjectImportPage(): ReactElement {
  const { t } = useTranslation();
  return (
    <>
      <RouteChildPage>
        <PageContainer>
          <PageHeader
            title={t('projects.import.title')}
            description={t('projects.import.description')}
          />
          {/* The page's own content */}
        </PageContainer>
      </RouteChildPage>
      {/* Deeper child routes: the Outlet goes beside RouteChildPage, not inside it */}
      <Outlet />
    </>
  );
}
```

The list page links to it from its header with `<Button variant='outline' nativeButton={false} render={<Link to={{ pathname: 'import', search: location.search }} />}>`. [`detail-page.tsx`](../../../assets/ui-reference/client/pages/ui-reference/detail-page.tsx), [`settings.tsx`](../../../assets/ui-reference/client/pages/ui-reference/settings.tsx) and [`wizard.tsx`](../../../assets/ui-reference/client/pages/ui-reference/wizard.tsx) are runnable covering pages.

- The route's `breadcrumb` names this page ("Projects > Import projects"), and the shell breadcrumb and phone parent arrow return to the list with its recorded query. Put no "Back to list" button in `actions` and no `BackButton`; a dynamic or logical parent declares its trail with `usePageBreadcrumb` ([section 7 of `page.md`](page.md#7-breadcrumbs-back-navigation-and-detail-pages)).
- Put the deeper `<Outlet />` beside `RouteChildPage`, not inside it, so the next level is a sibling of this page's layer and covers the content area as this one does. A child page that can only render inside — a covering page under a tab of this page, through the tab's `Outlet` — still covers this page whole: `RouteChildPage` positions from an outer element that does not scroll, and switches off everything of this page around it.
- The covered parent page keeps its own DOM, including half-filled form input and the scroll position. While covering, `RouteChildPage` makes the sibling elements before it `inert` and restores them when it leaves.
- It is not modal: the sidebar and header remain usable. It has no close button and does not respond to Esc; users follow the shell parent link or the browser's back button.
- A form on it is a `FeedbackForm` with `values` and `savedValues`, and the page asks before discarding by itself ([section 2.5 of `overlay.md`](overlay.md#25-saving-unsaved-changes-and-beforeclose)).
- Use it only for child pages that cover their parent page, never on a top-level page.

### The same detail page over another page

A page that shows a record whose detail is a page of its own — an orders list's customer column, a payment list's expense number — opens that page over itself, the way a dashboard opens a project's drawer ([`overlay.md`](overlay.md#the-same-drawer-over-another-page)). Declare it under this page's route with the function that declares it under its own list, so it brings its tabs and the overlays its header opens, every route under a unique name:

```ts
{
  name: 'orders',
  path: '/orders',
  // … auth, authz, navigation and componentLoader
  children: [
    // … the orders page's own overlays
    // /orders/:customerId, its tabs and the overlays its header opens, over the orders page.
    ...customerDetailRoutes('order-customer'),
  ],
},
```

- The link is relative — `{ pathname: String(row.customerId), search: location.search }` — never the other module's path (`/customers/12`). It keeps the whole query string, the orders page's own filters included. The customer page and its tabs name their own parameters apart from the orders page's, read only those, and remove them on the way back.
- **The declared breadcrumb on the shared page follows its actual owner**: resolve it with `useResolvedPath('..')` and its recorded query ([section 7 of `page.md`](page.md#7-breadcrumbs-back-navigation-and-detail-pages)); a hard-coded `to` sends the user who came from `/orders` to `/customers`. The page's Cancel, close and redirect paths follow the same rule.
- Route names are unique across the application, so the function composes every name from its owner, outside in — `order-customer-detail`, `order-customer-detail-orders`, `order-customer-detail-orders-edit` — and the added routes join the route test's page-grant list ([section 12 of `page.md`](page.md#12-update-the-route-test)).
- The shared page returns `RouteChildPage` under every parent.

## 6. Navigation groups and clickable parents

- **Group**: only `name`, `navigation` and `children`, with no `componentLoader`. `path` is optional; when present, it becomes the prefix of the child routes' paths; when absent, the group is only a set of entries in the menu.
- A group renders no business component (the route renderer provides its Outlet), cannot declare `authz`, and carries no page permission of its own: the first page below a group with no page above it declares its own `authz`.
- Groups can contain groups. A group's `name` must be unique, like a route name.
- **How a group shows in the menu**: a top-level group is a section, its title a small heading over its entries, which are always shown. A group inside another group is a collapsible sub-menu. `NavigationMenu`'s `sections={false}` draws top-level groups as collapsible sub-menus too.
- **Clickable parent**: a page can also have `navigation` and child pages with `navigation`. In the menu it is then both a link and expandable: the link and the expand button are two separate controls.
- Pages that should not appear in the menu, such as details and tab content, have no `navigation`. A descendant can still declare `navigation` when its ancestor does not. A path with a parameter cannot have `navigation`.
- `navigation.order` sets the order among siblings; lower numbers come first.
- Collapsible groups keep their expanded or collapsed state while the navigation tree stays mounted; opening a new page automatically expands its ancestor groups.

## 7. Settings pages

- A settings page is an ordinary App page in the System settings structure ([section 5 of `page.md`](page.md#5-settings-pages)); a settings module with several views uses URL-backed tabs through `SettingsModulePage` ([System settings navigation](../../settings-navigation.md)).
- A settings page checks its settings item; its child pages and tabs inherit that check or declare another action or item of their own, never a page grant.

## 8. Verify

Write these as tests in `tests/` ([`testing.md`](testing.md)):

1. The parent URL, with a trailing `/` and with query parameters, redirects once with `replace` to the default accessible tab and keeps the query; going back does not loop; while loading, or when no tab is accessible, it does not redirect.
2. Each child route, typed directly and reloaded with the deployment base path, stays on the requested tab; back and forward keep the selected tab and the menu highlight in step with the URL.
3. Removing permission for the parent page blocks every child page; removing it for one child that declares `authz` blocks only that one.
4. A covering child page covers the parent from the top of the content area whatever its scroll position; going back returns to the list with exactly the search and filters it had, nothing the child page wrote left in the list's URL, and the covered page's input and scroll position kept.
5. From a tab other than the default, each overlay the header opens has the tab's URL plus its own segment, keeps the tab selected and mounted behind it, and returns to that tab on close, save, Esc and Back.

## List-tab breadcrumbs and private conditions

Register each detail under its actual list tab, including when several tabs open the same detail component. The list places `Outlet` after its table and the detail returns `RouteChildPage`. For a tab layout, pass `tabState.source` through outlet context and use it as the list level of `usePageBreadcrumb` in the detail, followed by the detail's label: this links to the source tab and its recorded list query instead of the tab group's default redirect. Keep existing enclosing breadcrumb levels. A direct detail has no recorded list query and uses the source tab's default list. Never hard-code the other module's list for a shared detail.

Keep sensitive conditions in the mounted list's `useState` only — never in URLs, history state, browser storage, logs or a global cache. Refresh resets them; the template's identity-keyed session boundary unmounts the list on account changes. Keep page and sorting state in that same local owner when they depend on private conditions, and reset to page one when a condition changes. A private condition must filter the complete authorized dataset before computing its total and slicing a page; filtering only the fetched server page loses matching records and leaves the total wrong. For a small bounded dataset, fetch the complete authorized collection through its existing API and keep the condition, pagination and sorting in list memory; for larger data, use an existing approved private query channel rather than adding URL or persistent state. Test with a condition that matches a record outside the previously visible page, then verify the total, the return paths, refresh and account changes.

So that `useListTabs` can recover from a deleted or unknown tab, declare a final child under the tab group with `path: ':unavailableTab'`, a component returning `null`, and fallback children matching every supported detail shape (static tab routes take precedence):

```ts
{
  name: 'reports-unavailable-tab',
  path: ':unavailableTab',
  componentLoader: () => import('./missing-tab.js'),
  children: [
    {
      name: 'reports-unavailable-detail',
      path: ':id',
      componentLoader: () => import('./missing-tab.js'),
    },
  ],
}
```

Include any deeper supported routes (such as `:id/edit`) as well: a single `:unavailableTab` only matches the list URL and cannot recover `/reports/deleted/42`. The runtime does not accept wildcard page paths. Give this route the same inherited access boundary as its parent and no menu or breadcrumb.
