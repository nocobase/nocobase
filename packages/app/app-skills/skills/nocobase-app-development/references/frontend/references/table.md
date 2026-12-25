# List pages

A list page renders `PageHeader`, the `DataTable` (with its search, filters and pagination) and, at the end of `PageContainer`, the `<Outlet />` where its create, detail and edit child-route overlays open (see [`overlay.md`](overlay.md)). Copy [`list.tsx`](../../../assets/ui-reference/client/pages/ui-reference/list.tsx) from the UI reference; what a list is judged by is in [the rules](../ui-rules.md). For the route declaration see [`page.md`](page.md); for the file layout of child routes see [`child-routes.md`](child-routes.md).

## 1. The table component

Use the standard `DataTable` and companions shipped in `client/components/data-table/`, imported through `#components/data-table`: `DataTableColumnHeader`, `DataTablePagination`, `DataTableViewOptions`, `DataTableSearch`, `DataTableFilter` and `DataTableSortMenu`. The Default template declares `@tanstack/react-table` through the repository's v8 catalog range (the lockfile resolves 8.21.3). The application owns these source files; do not rebuild them per app or replace TanStack with a hand-written table engine. A short list inside a card uses the same component with `pagination={false}`. An older application missing the standard files copies the template's `data-table/` directory (including `sort-menu.tsx`), its primitives and dependencies first.

If the installed dependency does not expose `useReactTable` and `getCoreRowModel`, inspect the resolved version and repair it to the supported v8 range (for example `pnpm add -D @tanstack/react-table@^8.21.3`); never install an unqualified latest major, invent substitute hooks or abandon TanStack. Verify the repaired exports with a normal install and a compile test. A historical `.agents/rules/components.md` note about missing exports records a migration issue, not an accepted substitute; update that note only after the restored implementation passes its checks.

| Scenario                                                                                                | What to use                                                                                                                         |
| ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| A list that fits in one page of the endpoint (at most 100 records), sorted and paginated in the browser | `DataTable`, with a cap notice when the successful current-query total exceeds the rows returned ([section 4](#4-loading-the-list)) |
| Larger data sets that the endpoint paginates, returning the total                                       | `DataTable` with server pagination and sorting, below                                                                               |

Leave search and filtering to the backend: pass the filters as endpoint parameters; `DataTable` only displays, sorts and paginates.

Server pagination passes `manualPagination`, `rowCount`, controlled `paginationState` and `onPaginationChange`; server sorting adds `manualSorting`, `sortingState` and `onSortingChange`. The component then does not paginate or sort the server page again. `useTableUrlState` ([section 9](#9-restore-list-position)) supplies all of these from the URL: spread it into `DataTable`.

- Keep `page`, `pageSize` and the sort in the URL beside `q` and the filters, include them in the request path, and reset `page` when a filter, the search, the sort or the page size changes, keeping the other parameters.
- Sort on the server, never one page in the browser; the endpoint must accept every sortable column in `orderBy`.
- While a page loads, keep the previous page's rows on screen. Decide "empty" by the endpoint's `total`, not by an empty page: a page past the end is empty while records exist.

## 2. DataTable props

| Prop                                                                    | Description                                                                                                                                                                                          |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `columns`                                                               | `ColumnDef<T>[]`, created with `useMemo`                                                                                                                                                             |
| `data`                                                                  | Row data, `T[]`                                                                                                                                                                                      |
| `getRowId`                                                              | Returns a stable row id, for example `(row) => row.id`; selection then follows records across reloads                                                                                                |
| `listState`, `onRetry`, `loading`, `loadingIdentity`                    | State and identity ([section 5](#5-list-feedback-states)), Retry (`request.reload`), and the busy flag, which disables paging but keeps rows                                                         |
| `emptyMessage`, `emptyAction`                                           | Optional business-specific content for a successful unfiltered empty response only; never the standard create button (L7)                                                                            |
| `search`, `filters`, `filterCount`, `summary`                           | `DataTableSearch`, the `DataTableFilter`s with the number applied, and an optional result count; `DataTable` lays them out and on a phone collapses the filters into a "Filters" sheet               |
| `placeholder`                                                           | Optional `{ density, empty, noResults, error }`: the page's own icon, title and description per state, and `density: 'inline'` inside a card, drawer or panel ([section 5](#5-list-feedback-states)) |
| `filtered`, `onClearFilters`                                            | Whether a search or filter is applied, and the clear callback; the toolbar shows "Clear filters" with the rows, and the message shows it when nothing matched                                        |
| `getColumnLabel`                                                        | Translated column names, for `DataTableViewOptions` and the phone "Sort" menu                                                                                                                        |
| `renderCard`, `actionsColumnId`, `selectionColumnId`                    | Optional phone cards ([section 3](#3-phone-layout-and-optional-cards)); the ids default to `actions` and `select`                                                                                    |
| `pageSize`, `pageSizeOptions`                                           | Rows per page, default 10; options default to `[10, 20, 30, 40, 50]`                                                                                                                                 |
| `pagination`                                                            | `false` shows all rows with no pagination bar                                                                                                                                                        |
| `toolbar`                                                               | `(table) => ReactNode`, with access to the table instance: `DataTableViewOptions` and bulk actions, never the search, filters or a sort menu                                                         |
| `onRowClick`                                                            | Makes the whole row clickable. Not with links, buttons or menus in the row, and not keyboard-reachable, so the first column still needs a link                                                       |
| `className`                                                             | Class name of the outer container                                                                                                                                                                    |
| `manualPagination`, `rowCount`, `paginationState`, `onPaginationChange` | Server paging: rows are the current server page, the total controls the page count                                                                                                                   |
| `manualSorting`, `sortingState`, `onSortingChange`, `sortableColumns`   | Server sorting: the endpoint applies the controlled sort; only `sortableColumns` sort, in the headers and the phone menu                                                                             |
| `showSelectedCount`                                                     | Defaults to `true`; pass `false` on a table without row selection, or the pagination bar shows "0 of N row(s) selected"                                                                              |
| `views`, `conditions`, `searchBox`                                      | Filled only by `@nocobase/app-plugin-table-views` ([section 7](#7-personal-table-settings))                                                                                                          |

### Known DataTable behavior

| Behavior                                              | What to do                                                                                                                                                                                                     |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No `showSelectedCount` in an older application's copy | Add `readonly showSelectedCount?: boolean` to `DataTableProps`, default it to `true` and pass it to `<DataTablePagination>`                                                                                    |
| `DataTableViewOptions` shows raw column ids           | Render `toolbar={(table) => <DataTableViewOptions table={table} getColumnLabel={(column) => t(…)} />}`; when the page needs no column toggling, set `enableHiding: false` on the columns instead               |
| A sortable column's header menu includes "Hide"       | Without a "Toggle columns" entry a hidden column cannot come back: set `enableHiding: false` or offer `DataTableViewOptions`                                                                                   |
| No initial sorting state                              | The endpoint returns the default order. A URL-sorted list shows the default direction; for a browser-sorted list add an optional `initialSorting` prop to `DataTable`                                          |
| Returns to page 1 when the data changes               | To stay on the page, add an optional `autoResetPageIndex` prop passed to `useReactTable` and handle a page past the end after a delete; a controlled table (`useTableUrlState`) leaves page resets to the host |
| Browser sorting compares character codes              | Chinese is not sorted by pinyin: give the column a `sortingFn` comparing with `Intl.Collator(locale)`, or no sorting                                                                                           |

## 3. Phone layout and optional cards

By default pass no `renderCard`: below the `md` breakpoint the list stays a `DataTable`, which scrolls sideways inside its own frame while the page itself does not (M1.2). Search and filters keep one toolbar row and the filters fold into a "Filters" bottom sheet; header sort, paging, selection and the row actions menu work by tap as on desktop (M3.2). [`list.tsx`](../../../assets/ui-reference/client/pages/ui-reference/list.tsx) and [`queue-split.tsx`](../../../assets/ui-reference/client/pages/ui-reference/queue-split.tsx) show this.

Cards are an optional capability for a list whose business explicitly needs a card layout. Pass `renderCard` to show one card per record below the `md` breakpoint; `DataTable` renders a semantic list of the cards in place of the table and keeps everything else (list states, refresh indicator, geometry while a new query loads, selection and pagination). It reads the viewport on the first render, so a phone never flashes the table, and changing width sends no request. A short glance list in [`dashboard.tsx`](../../../assets/ui-reference/client/pages/ui-reference/dashboard.tsx) opts into cards with `renderCard`. With cards:

- A card opens its record through its own link; `onRowClick` applies only to table rows.
- `renderCard(row, card)` receives the actions column's cell as `card.actions`, already at a 32px tap size. Place it in the card; a card that leaves it out still gets it in its top-right corner. Never add a second, different action control to the card.
- With `getColumnLabel` and `sortableColumns` (from `useTableUrlState`), phone cards get an icon "Sort" menu (`DataTableSortMenu`) on the search row, driving the same sorting state as the headers. Render `DataTableSortMenu` yourself only for a list outside `DataTable`.
- With selection, render a `Checkbox` in the card with the selection column's `aria-label`, from `row.getIsSelected()` and `row.toggleSelected`. With the selection column's id `select` (or `selectionColumnId`), `DataTable` renders the select-all checkbox above the cards with the visible label "Select all on this page".

## 4. Loading the list

Use the application-owned `#hooks/use-list-data`, `#hooks/use-list-location` and `#hooks/use-table-url-state`; the prepared Users, Roles and Default access pages show the integration. Do not write a page-local request loop. `useSettingsData` remains a compatibility alias of `useListData`.

- `useListLocation()` returns the committed `params`, `setParams` and `active`. Build the request path from these parameters: resource, search, filters, ordering, page, size and any result-changing tab. A covered parent keeps its ancestor query and suspends reads; returning through a link or browser history starts a fresh read, and a direct detail link is verified on return too.
- `useListData<T>(path, { active, keepPreviousData: true })` keeps rows during a refresh, cancels superseded reads and rejects responses invalidated by `reload()` at once. `request.reload` has a stable identity and invalidates the previous request synchronously before advancing the refresh revision.
- `loading` stays true until the request identity (path, refresh revision, active state) succeeds or fails, and while `active` is false; it is a readiness flag, not proof that a request is running. Pass `loading={active && request.loading}` to `DataTable`: an explicit `false` suppresses first-load and refresh feedback while the parent is paused, but never turns missing data into an empty result. Omitting `loading` keeps `listState`-driven feedback for other request adapters.
- Pass the current successful total to `useTableUrlState` only when `!request.loading && !request.error`, with `active` and `revision: request.revision`. For full client pagination use the count of the complete filtered data and omit `manualPagination`; a capped response is not a complete client list.
- Derive whether the displayed rows were filtered from `request.path`, which identifies their response, not from the current URL while the next query loads, so clearing filters does not flash "No data yet".
- A list endpoint caps `pageSize` at 100. A browser-paginated list requesting 100 rows shows a cap notice when the successful total exceeds the rows returned; larger lists use server pagination.
- An automatic page correction replaces only `page` and keeps search, filters, ordering, page size, unrelated parameters and tabs. There are at most two corrective reads per refresh/query chain; continued concurrent shrinkage shows the localized list-changed error until Retry or a new query. While correcting an out-of-range page with a positive total, show loading, not empty.
- Delay only the presentation of the refresh indicator (the shared 300ms/10s thresholds), never requests, data updates or error handling. Keep current-query rows, table structure and cached geometry; never show another query's rows.

## 5. List feedback states

Resolve the request snapshot with `resolveListState(snapshot, rowCount, filtered)` from `@nocobase/app-client` and pass the result to `DataTable` as `listState`, or render `ListFeedback` from `#components/list-feedback` around a card list. `resolveListState` neither fetches nor caches; `listStateShowsData(state)` is true for `ready` and `refresh-failed`, the only states whose rows may be shown. The Default template ships the sources with English and Chinese text (the `listFeedback` keys in `client/locales/system/`); an older application follows the upgrade Skill's list feedback source checklist, since updating a dependency does not change copied source, and an installed `@nocobase/list-feedback` merges the `listFeedback` translations its README lists.

Loading keeps the body's footprint at once and shows the indicator and one status after 300ms, under the column headers. `empty`, `no-results` and `failed` replace the whole table, including its frame, headers, counts and pagination, with one centered message on the page canvas: an icon, a title, one sentence and at most one outline button. `DataTable` keeps the search and filters above `no-results` and `failed`, and hides them for a collection that has no records at all. `forbidden` and `unauthenticated` hide the rows and show one icon and one short line, and a refresh failure puts its line, "Refresh failed; showing previous data", before the retained rows.

| `ListState`       | Snapshot                                                      | Feedback                                                                                               |
| ----------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `loading`         | Active initial pending, or a previous query's placeholder     | Loading; never empty                                                                                   |
| (none)            | Inactive without current data (`loading={false}`)             | Nothing; resume the read on return                                                                     |
| `ready`           | Successful with rows                                          | The rows                                                                                               |
| `empty`           | Successful empty, no effective filters                        | `ListEmpty`: No data yet; the authorized create stays in the page header                               |
| `no-results`      | Successful empty with effective filters                       | `ListNoResults`: No matching results, with Clear filters under it                                      |
| `forbidden`       | HTTP 403, even after cached data                              | Access denied; hide cached rows and the header create, make no existence probe                         |
| `unauthenticated` | HTTP 401                                                      | Session expired; hide cached rows; Sign in opens `/login`                                              |
| `failed`          | Network, timeout or server failure without current-query data | `ListError`: Unable to load data, with Retry for the same query; no count, empty text or header create |
| `refresh-failed`  | Same-query refresh failure with earlier data                  | Keep the rows; one stale-data line; Retry                                                              |

`ListFeedback` takes `state`, `children` (shown for `ready` and `refresh-failed`), `empty` and `emptyAction` (business-specific content and action for `empty` only, never the standard create button), `placeholder`, `onClear`, `onRetry` with `busy`, and `identity`. `ListFeedbackActions` renders the recovery controls in the host's existing toolbar: it takes `state`, `onClear`, `filtered` (a search or filter is applied, so Clear filters shows with the rows too, not only for `no-results`), `onRetry` and `busy`; Retry is a `PendingButton`, so pass the real retry request's pending state as `busy`. `DataTable` places these controls itself when `onClearFilters` or `onRetry` is passed. Pass the current query's stable identity, such as its request path, as `identity` (`loadingIdentity` on `DataTable`), so a new query restarts the display delay without remounting the list.

```tsx
const createPermission = useCan(actionAccess('projects', 'create'));
const requestPath = `projects?${new URLSearchParams({ q: search.trim(), ...(status ? { status } : {}), page: String(page), pageSize: String(pageSize), orderBy })}`;
const request = useListData<ProjectList>(requestPath, {
  active,
  keepPreviousData: true,
});
const hasCurrentResponse = request.path === requestPath;
const displayedQuery = new URLSearchParams(request.path.split('?')[1]);
const rowsFiltered = Boolean(
  displayedQuery.get('q') || displayedQuery.get('status'),
);
const state = resolveListState(
  {
    data: hasCurrentResponse ? request.data : undefined,
    error: request.error,
    isPending: request.loading && !hasCurrentResponse,
  },
  hasCurrentResponse ? (request.data?.data.length ?? 0) : 0,
  rowsFiltered,
);
const rows = listStateShowsData(state) ? (request.data?.data ?? []) : [];
const canShowCreate =
  createPermission.can &&
  !createPermission.isPending &&
  ['empty', 'ready', 'no-results', 'refresh-failed'].includes(state);

<PageHeader actions={canShowCreate ? <CreateButton /> : undefined} />
<DataTable
  columns={columns}
  data={rows}
  listState={state}
  loading={active && request.loading}
  loadingIdentity={requestPath}
  onRetry={request.reload}
  onClearFilters={clearFilters}
/>;
```

`ListFeedback` renders the three messages with `ListEmpty`, `ListNoResults` and `ListError` from `@nocobase/app-client`, whose default text ships in every built-in language. Say what the page's records are through `placeholder`, and leave out what the default already says:

```tsx
<DataTable
  placeholder={{
    empty: {
      icon: <FolderIcon />,
      title: t('projects.empty.title'),
      description: t('projects.empty.description'),
    },
    noResults: { title: t('projects.noMatch') },
  }}
/>
```

- `density: 'page'` (the default) stands in for a page's main list on the bare canvas; `'inline'` is shorter, for a list inside a card, drawer or panel that already has a frame. Neither draws a card, border or dashed frame, so do not add one around it.
- A page that uses neither `DataTable` nor `ListFeedback` renders the three components itself: `ListEmpty` takes `action`, `ListNoResults` takes `onClear`, and `ListError` takes `onRetry` and `retrying`; all three take `icon`, `title`, `description` and `density`.
- Use `ListEmpty` only when the collection itself has no records. A default time range or status is a filter too: pass `filtered`, or compute the state with it, so the page says that nothing matched rather than that nothing exists.
- Show Clear filters and Retry once. `DataTable` puts them in the message for `no-results` and `failed`; a card list either passes `onClear` and `onRetry` to `ListFeedback`, or leaves them to `ListFeedbackActions`, never both for the same state.

A card list puts `ListFeedbackActions` in its existing controls and `ListFeedback` around the cards:

```tsx
<>
  <div className='flex flex-wrap items-center gap-2'>
    <SearchAndFilters />
    <ListFeedbackActions
      state={state}
      filtered={rowsFiltered}
      onClear={clearFilters}
      onRetry={request.reload}
      busy={active && request.loading}
    />
  </div>
  {active || state !== 'loading' ? (
    <ListFeedback state={state} empty={businessEmpty} identity={requestPath}>
      <ProjectCards rows={rows} />
    </ListFeedback>
  ) : null}
</>
```

- `useCan` keeps `can` false while `isPending` is true, so the header create stays hidden until permission resolves, and on denial or a permission error. Gate it from the list state and the permission result, never from the read response itself.
- `resolveListState` reads the structured `ApiClientError.status`; it never parses messages or infers permission from an empty array. Never swallow a failure into an empty array, put retry counters in keys, or add a count probe to explain emptiness.
- A failed refresh of a successful empty response is a refresh failure; do not stack the empty message beneath the stale-data line.
- Retry keeps filters, sorting and pagination. `clearFilters` cancels the pending search debounce and resets the controls, the applied filters and `page` together, keeping sort and page size.

## 6. Search and filters in the URL

The search term and filter values live in URL query parameters (`?q=…&status=…`), and the request follows the URL, not the input. The search box is `useUrlSearch` ([`use-url-search.ts`](../../../assets/ui-reference/client/hooks/use-url-search.ts) in the UI reference; copy it to `client/hooks/`): the page passes its `inputProps` to the search box and uses `updateParams` and `clear`; do not reimplement it. `resetParams` names the parameters a new search resets (`['page']`). Both the search box and the filter controls need an `aria-label`.

- **Do not bind the search box directly to the URL** (`value={searchParams.get('q')}` with `setSearchParams` in `onChange`). React Router changes the URL inside a transition, and between keystrokes React resets the input to the old value: an input method leaves raw pinyin, the cursor jumps to the end and fast typing drops characters. `tsc`, ESLint and one-step `fill()` tests cannot catch this; verify with real typing and an input method.
- What the hook does: the text lives in state, typing starts a 300ms timer and nothing is scheduled while an input method composes; the timer writes `q` with `{ replace: true }` through `updateParams`, which starts from the latest parameters (`setSearchParams((prev) => …)` can see stale ones when two writes race); back, forward and links update the input during render, and a timer whose `q` changed underneath it drops its write; `clear` cancels the timer, empties the box and `q`, and removes the parameters passed to it.
- A filter `Select` gets `items`; `'all'`, `null` and an unknown URL value all mean no filter.
- Pass `filtered` from the applied conditions, the URL's `q` and filter values, as `list.tsx` does: "Clear filters" shows once a search or filter takes effect, after the typing pause for a search (T1.2 in [the rules](../ui-rules.md)). After clearing, focus the search box.

A list rendered below another page (a tab of a record's page, a list in a drawer) shares the query string with the pages above it, which keep their own search and filters there:

- Name its parameters after what it lists (`ordersQ`, `ordersStatus`; `useUrlSearch({ param: 'ordersQ' })`), never the `q` or `status` of a page above it, and read and change only those.
- Add them to the parameters the owning page removes when the user leaves (see [`page.md`](page.md)).

## 7. Personal table settings

Saved per-person columns, widths, frozen columns, sort, default conditions, row height, rows per page, CSV export of what the table shows and an everyone default come from `@nocobase/app-plugin-table-views`, not from page code. The Default template preinstalls it without registering it, so it changes nothing until a customer asks for it. Read its `nocobase-app-plugin-table-views` Skill before offering or building any of these: it says which lists to offer it for and how to register the plugin and one table. Do not rebuild these settings in a page or persist them in `localStorage`. An application whose `DataTable` copy predates the `views`, `conditions` and `searchBox` props merges the current UI Library `data-table` source first.

## 8. Columns, row actions and selection

- Create `columns` with `useMemo`, with everything it uses (`t`, formatters, `location.search`) in the dependency array.
- The first column is a `RecordLink` from `#components/record-link` to the detail child route: `to={{ pathname: row.original.id, search: location.search }}`. The relative path keeps the query, so closing the detail returns to the same result.
- A sortable column uses `DataTableColumnHeader` as its `header` and sets `enableHiding: false`.
- Enumerated values use `StatusBadge` from `#components/status-badge`, through one shared per-field component (such as `ProjectStatusBadge`, see [`status-badge.tsx`](../../../assets/ui-reference/client/pages/ui-reference/status-badge.tsx)) used by the list and the detail.
- Dates and numbers: create `Intl.DateTimeFormat` and `Intl.NumberFormat` in `useMemo` from `useLocale()`'s `locale`, so they follow a language switch.
- Right-aligning numbers: `DataTable` has no per-column alignment, so align inside a `div` in the header and the cell (`text-right` does nothing on an inline `span`), with `tabular-nums` in the cell. A sortable number column passes `className='justify-end text-right'` to `DataTableColumnHeader` itself (its root is a flex row when the column sorts and a plain `div` when it does not).
- Long text: a cell does not wrap, so content is cut off only where a column limits its width; there use `className='block max-w-60 truncate'` with `title` holding the full value, as `list.tsx` does. `truncate` shows an ellipsis only on a block element: on a flex element such as a `StatusBadge` it clips without one, so put the text in a `<span className='truncate'>` inside and give the badge `min-w-0 shrink`. `line-clamp` only clips in a cell, which prevents wrapping.

### Row actions

`RowActions` from `#components/row-actions` renders a row's "⋮" trigger and menu; do not compose a `DropdownMenu`, buttons or links in the actions cell yourself.

```tsx
{
  id: 'actions',
  enableHiding: false,
  header: () => <span className='sr-only'>{t('projects.actions.label')}</span>,
  cell: ({ row }) => (
    <RowActions
      label={t('projects.actions.more', { name: row.original.name })}
      actions={[
        canUpdate && {
          key: 'edit',
          label: t('projects.actions.edit'),
          render: <Link to={{ pathname: `edit/${encodeURIComponent(row.original.id)}`, search: location.search }} />,
        },
        canDelete && {
          key: 'delete',
          label: t('projects.actions.delete'),
          destructive: true,
          onClick: () => setDeletion({ open: true, project: row.original }),
        },
      ]}
    />
  ),
}
```

- `label` is the trigger's `aria-label` and names the record.
- `actions` is the stable item order. Leave out an item the viewer may not do (`canX && { … }`); with none left, `RowActions` renders nothing. Choose a state-dependent item (Start or Stop) in this array; use `disabled` only for an item temporarily unavailable, such as while it runs.
- An item that navigates renders a link through `render`; an external link uses `render={<a href={url} target='_blank' rel='noreferrer' />}`. "Edit" links to the list's own `edit/:id` child route, as `list.tsx` does, so the dialog opens alone over the list and closing it returns to the list with its query unchanged; `:id/edit` is the edit route under the detail page or drawer, which a row must not link to (see [section 2.1 of `overlay.md`](overlay.md#21-declare-the-child-routes)).
- `destructive: true` items come last, after a separator, in the destructive style.
- Clicks on the trigger and items do not reach the row, so `onRowClick` neither navigates nor toggles selection.
- The column has no fixed width and no pinning; pin it only for a wide table whose actions would be out of reach, and record why.
- `exposed={['start']}` shows the named actions as ghost buttons before the "⋮" on every row. Use it only when the user asked for it or a confirmed design shows it (an authorized departure from T1.5 in [the rules](../ui-rules.md)); `list.tsx` does not.
- A server action keeps its permission check, confirmation and feedback when moved into the menu; the menu itself closes at once. The delete confirmation follows [`overlay.md`](overlay.md); after a successful delete, refresh the list and focus the search box.

### Selection and bulk actions

Add a selection column (id `select`, first in `columns`) only for a bulk action; `list.tsx` has one, built on the `checkbox` primitive (an application without it adds it as [`shadcn.md`](shadcn.md#1-what-the-template-ships-and-how-to-add-the-rest) describes). Its header uses `table.getIsAllPageRowsSelected()`, `indeterminate` from `getIsSomePageRowsSelected()` and `toggleAllPageRowsSelected`; each row's checkbox uses `row.getIsSelected()` and `row.toggleSelected` with an `aria-label` naming the record; set `enableSorting: false` and `enableHiding: false`. Pass `getRowId` and keep the default `showSelectedCount` ([section 2](#2-datatable-props)).

- Read the selection in `toolbar={(table) => …}`, the only place the table instance is available: `table.getSelectedRowModel().rows`. Render the bulk action only when it is not empty, with the count in its label. The batch edit page is [`batch-edit.tsx`](../../../assets/ui-reference/client/pages/ui-reference/batch-edit.tsx).
- A destructive bulk action confirms in an `AlertDialog`, calls one bulk endpoint rather than one request per row, refreshes the list and calls `table.resetRowSelection()`. With individual endpoints, wait for `Promise.allSettled`, keep each failed record and its error, and refresh once after all outcomes are known; report how many failed.

### Deleting and refreshing

- After a successful deletion call `request.reload()` once; never subtract rows from a cached total. A wholly rejected deletion keeps the loaded list and its URL, shows the error and allows retry. When the outcome is uncertain, refresh to verify but never resubmit a deletion automatically.
- Declare the list's `scopes` and announce each confirmed write instead of passing reload callbacks through the `Outlet` context ([keeping views current after a write](api.md)). A detail deletion announces the deleted record and returns to the source list, which reads once on return and corrects its page if needed. Keep permissions, constraints, soft/hard delete semantics and hooks on the server endpoint.
- A plain parent with its own children may pass `reload` and `afterDelete` through a memoized `<Outlet context={…} />` (see [`overlay.md`](overlay.md)). A delete from the detail drawer calls `afterDelete()` before closing, which refreshes the list and, once `loading` is false, focuses the search box.
- Normal deletion costs one list read; an out-of-range page usually two, three at the concurrent-change limit. No separate count call or polling is needed. This contract supports numbered server pages with an accurate total and complete client data; cursor pagination, infinite scrolling and truncated client results need their own navigation contract.

## 9. Restore list position

`#hooks/use-table-url-state` adapts `DataTable`'s controlled pagination and sorting to the `page`, `pageSize`, `sort` and `order` query parameters. Pass an explicit allowlist of sortable column ids, and spread the result into `DataTable` (or use it through `RoleList.tableState`); server lists also send those values to the API. Supply `rowCount` as [section 4](#4-loading-the-list) says; client lists keep the full dataset for local sorting and paging.

Use `readTableUrlState(params, options)` when the request must be built before its result can be passed to `useTableUrlState`, with the identical options; never re-parse the sort parameters separately. `sortFormat: 'sort-order'` is the single-column contract; `sortFormat: 'orderBy'` uses a comma-separated ordered field list (`name,updatedAt desc`) for endpoints that support it; do not enable multi-column sorting for an endpoint that accepts one field. `defaultSorting` is the fallback for controls and requests; invalid fields or directions fall back to it. A page size change resets to page one even when TanStack supplies an old index. Loading, failures and stale responses never clamp an out-of-range page. Test reload, history and removing the last row on a page.

List context belongs to its route and dataset. For tabbed lists and sensitive conditions follow the list-tab recipe in [`child-routes.md`](child-routes.md); public shareable parameters stay in the URL, private conditions never go there. There is no cross-session preference storage.
