# Dialogs, drawers and confirmation dialogs

This document shows how to write overlays. How they are judged is in [the rules](../ui-rules.md); for the form itself, see [`form.md`](form.md); for how to load data, see [`api.md`](api.md). The runnable overlays are [`form-dialog.tsx`](../../../assets/ui-reference/client/pages/ui-reference/form-dialog.tsx) (create and edit), [`detail-drawer.tsx`](../../../assets/ui-reference/client/pages/ui-reference/detail-drawer.tsx) (a record in a drawer) and [`status-flow.tsx`](../../../assets/ui-reference/client/pages/ui-reference/status-flow.tsx) (confirmations); copy them.

## 1. Choosing an overlay

| Use case                                                                             | Component                      | Where the open state lives |
| ------------------------------------------------------------------------------------ | ------------------------------ | -------------------------- |
| Confirm one action (delete, deactivate, etc.)                                        | `AlertDialog`                  | Component state            |
| Create or edit a record                                                              | `RouteDialog` (child route)    | URL                        |
| A small form that is not a record's create or edit (rename, set one value)           | `Dialog`                       | Component state            |
| Record detail view, inspector, a record's edit while the list stays in view          | `RouteDrawer` (child route)    | URL                        |
| Large read-only content (a transcript, a diff, a file preview)                       | `Dialog`                       | Component state            |
| Child page that covers the content area (non-modal), or a form too long for a dialog | `RouteChildPage` (child route) | URL                        |
| Temporary panel that represents no record or location (explanations, help)           | `Sheet`                        | Component state            |

- **Dialogs and drawers that represent a page, form, editor or detail view are child routes by default**, even when the user does not mention "routing": `RouteDialog` and `RouteDrawer` get a URL, and browser back and forward work. Only a detail page or drawer must have its own URL ([I6 in the rules](../ui-rules.md)); a create or edit dialog need not be shareable or survive a refresh, so for it this is common practice, not a requirement. Follow an explicit user request for a different interaction.
- For these overlays, do not keep an `open` state in the component, do not add an `open` prop to `RouteDialog`/`RouteDrawer`, and do not build a separate route-overlay implementation: the child route's URL opens the overlay, and the parent route's URL closes it.
- **An overlay opens over the view the user is on**: the page, or on a page with tabs, the tab being shown ([section 2.1](#21-declare-the-child-routes)).
- A confirmation is an `AlertDialog`, not a `Dialog` with two buttons (destructive actions: I2 in [the rules](../ui-rules.md)).
- Stacking: a drawer can open dialogs and confirmation dialogs on top of it; a dialog can open only a confirmation dialog. Esc and the backdrop close only the topmost layer; the template's `tests/client/route-overlay.test.tsx` walks drawer → edit dialog → confirmation one layer at a time. A dialog, confirmation or sheet opened inside another overlay must cover the one below with its own backdrop: Base UI leaves a nested backdrop out unless forced, and without it a tap on the Save below the confirmation still saves. The template's `Dialog`, `AlertDialog` and `Sheet` therefore render their overlay with `forceRender`, as `RouteDialog` does; keep it when updating or re-adding those primitives.
- This table replaces the shadcn skill's, which gives record details to `Sheet` ([`shadcn.md`](shadcn.md#nocobase-overrides)).

Component locations: `#components/route-dialog`, `#components/route-drawer`, `#components/use-route-overlay`, `#components/ui/alert-dialog`, `#components/ui/sheet`; the template ships all of them.

### Back on phones

Below 768px the template's `Dialog`, `AlertDialog`, `Sheet` and `Drawer` register with `NavigationGuardProvider` when opened with user activation. Controlled roots, triggers and roots mounted open all work. Back dismisses one layer at a time, including a confirmation above a form. Keep page state a plain object so the same-URL entry can carry it. The provider cleans up manual closes, lets real navigation take precedence and keeps the page's unsaved-changes guard for leaving the page. Do not also push a history entry or call `navigate(-1)` on close.

- Treat an `AlertDialog` close request as Cancel. Set `backDismiss={false}` for a mandatory choice, during submission, or when the URL already controls the layer (`RouteDialog`, `RouteDrawer`, personal settings). Apply the same lock in the business close handler for other dismissal paths. If a lock starts after opening, Back consumes the entry without forcing a forward traversal. Finish the operation and close normally.
- Auto-restored panels, push notifications and asynchronous errors must not add history. Explicitly opt out if they can appear while another interaction still has activation. Desktop, standalone previews without the provider and openings without activation add no entry. Keep popovers, menus, selects, comboboxes and tooltips outside this stack.
- For a logical view within a full-screen panel, call `useOverlayBackDismiss({ open: showingConversation, onDismiss: showList })` from `@nocobase/app-client` once per extra layer. Keep horizontal scrolling and text selection available in the conversation.

### Dragging a panel closed by touch

On a touch screen the template's `Sheet`, `RouteDrawer` and `Drawer` follow a finger out through the edge they slid in from: right for `side='right'`, left for `'left'`, down for `'bottom'`. Past half the panel, or on a quick flick, the drag closes it; otherwise it slides back. Do not write this per page, and do not add it to a centered `Dialog`, an `AlertDialog` or a full page.

- The drag asks to close through the panel's own path (`onOpenChange`, or a route overlay's `close()` with `beforeClose` and the discard question). A panel that is still open afterwards slides back, so keep the submission lock and the discard question there and nowhere else. Closing a `Sheet` by its `open` state from several places without going through one handler leaves the drag unguarded.
- It leaves alone a mouse or trackpad, content that scrolls sideways, sliders, elements with `draggable` or `touch-action: none`, a list scrolled away from its top in a bottom panel, and text being selected. Mark any other control that uses the drag itself with `data-swipe-ignore`.
- For a dialog you dock to an edge on phones, attach it yourself. On `RouteDialog`, pass `swipeSide={docked ? 'bottom' : undefined}`. On a `Dialog`, give `DialogContent` the ref of `useSwipeDismiss({ side: docked ? 'bottom' : undefined, onDismiss: close })` from `@nocobase/app-client`.

## 2. Overlays as child routes

1. Declare the child routes in `client/routes.ts`, each with its `presentation`.
2. Place `<Outlet />` in the parent page and pass the refresh function down through `context`.
3. In the child route's page, wrap the content in `RouteDialog` or `RouteDrawer`.
4. Close the overlay by calling `useRouteOverlay()` in a component inside it.
5. Put the form in a `FeedbackForm` with `values` and `savedValues` and a `type='submit'` save button ([section 2.5](#25-saving-unsaved-changes-and-beforeclose)).

### 2.1 Declare the child routes

Declare overlays in the parent route's `children` in `defineAppRoutes()` in `client/routes.ts`, not in a page component file. The projects list (its top-level fields are in [section 1 of `page.md`](page.md#1-declare-the-route)) declares four overlays: `new` (`/projects/new`, the create dialog), `edit/:projectId` (`/projects/edit/12`, the edit dialog opened from a row's menu), `:projectId` (`/projects/12`, the detail drawer) and, inside it, `edit` (`/projects/12/edit`, the same edit dialog opened from the drawer). Static segments such as `new` and `edit` take precedence over `:projectId`. The drawer and its edit dialog come from a function, because every page that opens a project declares the same pair under itself ([below](#the-same-drawer-over-another-page)):

```ts
/** The project drawer and the edit dialog stacked on it, under a page that opens projects; `owner` keeps the names unique. */
function projectDetailRoutes(owner: string): AppClientRouteDefinition[] {
  return [
    {
      // …/:projectId: detail drawer (RouteDrawer), over the page that declares it
      name: `${owner}-detail`,
      path: ':projectId',
      presentation: { kind: 'drawer', title: 'projects.detail' },
      componentLoader: () => import('./pages/projects/detail/index.js'),
      children: [
        {
          // …/:projectId/edit: edit dialog, stacked on the drawer
          name: `${owner}-detail-edit`,
          path: 'edit',
          authz: actionAccess('projects', 'edit'),
          presentation: { kind: 'dialog', title: 'projects.edit.title' },
          componentLoader: () => import('./pages/projects/detail/edit.js'),
        },
      ],
    },
  ];
}

{
  name: 'projects',
  path: '/projects',
  // … auth, authz, navigation and componentLoader
  children: [
    {
      // /projects/new: create dialog (RouteDialog)
      name: 'project-new',
      path: 'new',
      authz: actionAccess('projects', 'create'),
      presentation: { kind: 'dialog', title: 'projects.create.title' },
      componentLoader: () => import('./pages/projects/new.js'),
    },
    {
      // /projects/edit/:projectId: edit dialog opened from a row's menu, alone over the list
      name: 'project-edit',
      path: 'edit/:projectId',
      authz: actionAccess('projects', 'edit'),
      presentation: { kind: 'dialog', title: 'projects.edit.title' },
      componentLoader: () => import('./pages/projects/detail/edit.js'),
    },
    // /projects/:projectId (project-detail) and /projects/:projectId/edit (project-detail-edit)
    ...projectDetailRoutes('project'),
  ],
},
```

- **An overlay is a child route of the view it opens over, and closing returns to that view.** Create and detail are children of the list route. Edit is declared twice, with the same module: under the list as `edit/:projectId`, so a row's menu opens the dialog alone and closing returns to the list (a row's "Edit" never links to `:id/edit`); and under the detail drawer as `edit`, so the drawer's "Edit" stacks the dialog on the drawer and closing returns to the drawer. The two cannot both be `:projectId/edit`: registration rejects a second route whose path differs only in parameter names.
- On a page with tabs, an overlay the page's header opens is declared under every tab, never once beside the tabs ([`child-routes.md`](child-routes.md#overlays-opened-from-the-header-of-a-page-with-tabs)).
- Child routes declare no `navigation` and no `breadcrumb` (an overlay is not a destination), and follow the `authz` inheritance of [section 4 of `page.md`](page.md#4-authz-page-authorization); the parent route's check always applies first. Every overlay route declares its `presentation` ([section 2.3](#declare-the-presentation)).
- Lay out files by what they show, not by every URL that reaches them: `new.tsx`, `detail/index.tsx` and `detail/edit.tsx`, which both edit routes load ([`child-routes.md`](child-routes.md#2-file-layout)).

#### The same drawer over another page

A page that shows records whose details a drawer already presents — a dashboard's recent projects, a board's cards, a customer's projects tab — opens that drawer over itself; never link to the list's overlay URL from another page. It declares the drawer and its edit dialog under its own route with `projectDetailRoutes(owner)`, the same modules in one line, and renders an `Outlet` with the drawer's context ([section 2.2](#22-place-the-outlet-in-the-parent-page)):

```ts
{
  name: 'project-dashboard',
  path: '/project-dashboard',
  auth: 'required',
  authz: 'skip',
  navigation: { title: 'navigation.projectDashboard', icon: LayoutDashboard },
  componentLoader: () => import('./pages/project-dashboard/index.js'),
  // /project-dashboard/12 and /project-dashboard/12/edit: the project drawer, over the dashboard
  children: projectDetailRoutes('project-dashboard'),
},
```

- The page links to a record with a relative path, `{ pathname: project.id, search: location.search }`, as the list does; the drawer's own "Edit" link, `edit`, then resolves under this page as well. Do not link to `/projects/12` instead: the list replaces the page the user was on, the menu highlight moves, and closing the drawer leaves them on the list.
- Let detail drawers inherit. Add the corresponding `actionAccess` to create and edit dialogs so direct links enforce the operation too.
- The new route names join the route test's grant list ([section 12 of `page.md`](page.md#12-update-the-route-test)). [`dashboard.tsx`](../../../assets/ui-reference/client/pages/ui-reference/dashboard.tsx) opens a record's drawer over the overview this way.
- A detail that needs a page rather than a drawer follows the same rule: ["The same detail page over another page" in `child-routes.md`](child-routes.md#the-same-detail-page-over-another-page).

### 2.2 Place the Outlet in the parent page

`RouteDialog` and `RouteDrawer` do not insert `<Outlet />` automatically. A page that declares `children` must place it itself; the child routes render there.

An overlay reads its context from whichever view it opens over, so every such view passes the same context type, declared in the feature's `types.ts`:

| Context                    | Fields                  | Read by                                 | Passed by                                          |
| -------------------------- | ----------------------- | --------------------------------------- | -------------------------------------------------- |
| `ProjectsOutletContext`    | `reload`, `afterDelete` | The create dialog and the detail drawer | The list, and every other page that opens a drawer |
| `ProjectEditOutletContext` | `onSaved`, `onNotFound` | The edit dialog                         | The detail drawer, and the list for a row's menu   |

The list opens all three overlays, so its context carries both sets of fields; it builds the context with `useMemo` and places `<Outlet context={outletContext} />` at the end of its `PageContainer` ([`table.md`](table.md)).

- Closing an overlay does not remount or reload the parent page: its form contents and scroll position are kept. Lists using `useListLocation` and `useListData` suspend reads while covered and read again on return; a child write announces what it changed, and every view reading it updates ([`api.md`](api.md)).
- Keep the context stable with `useMemo`: the child route's loading effect lists the context functions as dependencies, so an object that changes on every render causes repeated requests.
- A child route reads it with `useOutletContext<ProjectsOutletContext>()`, from the nearest `<Outlet>` above it: the drawer gets the list's or the dashboard's, and the edit dialog gets the drawer's, or the list's when a row's menu opened it. On a page with tabs, each tab places an `Outlet` and passes on the page's context ([`child-routes.md`](child-routes.md#overlays-opened-from-the-header-of-a-page-with-tabs)).
- When an overlay has child routes of its own, place another `<Outlet />` inside the overlay's `children`: the child route stacks on this overlay, and focus returns to this layer after it closes. Placed outside the overlay, the child route opens as a separate layer, which is rarely needed.
- A link that opens an overlay keeps the query parameters: `<Link to={{ pathname: row.original.id, search: location.search }}>`. The list's search and filters live in the URL; if the query parameters are lost, the list behind the overlay changes with them.

### 2.3 Render with RouteDialog or RouteDrawer

Both take the same props:

| Prop          | Type                                | Description                                                                                                                                                                                      |
| ------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `title`       | `ReactNode`, required               | Title at the top, which is also the overlay's accessible name                                                                                                                                    |
| `description` | `ReactNode`                         | Description under the title                                                                                                                                                                      |
| `children`    | `ReactNode`                         | Content area; scrolls internally when its content exceeds the height                                                                                                                             |
| `footer`      | `ReactNode`                         | Fixed bottom area rendered in `DialogFooter`                                                                                                                                                     |
| `closeTo`     | `To`                                | Where to go after closing. Defaults to the parent route `{ pathname: '..', search: location.search, hash: '' }`, resolved by route hierarchy, keeping the query parameters and dropping the hash |
| `beforeClose` | `() => boolean \| Promise<boolean>` | Called before closing; returning `false` keeps the overlay open ([section 2.5](#25-saving-unsaved-changes-and-beforeclose))                                                                      |
| `className`   | `string`                            | Added to the panel to adjust its width: dialogs default to `sm:max-w-2xl`, drawers to `sm:max-w-xl`                                                                                              |

What the components already do:

- **Size and scrolling**: the title area and the footer are fixed and only the content area scrolls; do not add `max-h` or `overflow` to the panel. The content area already has the dialog's padding: do not nest a `PageContainer` inside it or add outer padding of your own.
- **Look**: the regions are the dialog primitives (`DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogFooter` from `#components/ui/dialog`), so a change to the dialog primitive or its theme rules reaches route overlays too. A drawer's title is the exception: `client/styles.css` sets it to `text-base` at weight 500, like a `Sheet`'s, while a dialog's stays `text-lg` at weight 600.
- **Ways to close**: a close button in the top-right corner (named by `routeOverlay.close`), Esc and the backdrop. Each layer has its own backdrop, and only the topmost closes.
- **Closing is navigation**: closing first calls `beforeClose`, then navigates to `closeTo` with `replace`, so the browser's Forward does not reopen the overlay.
- **Focus**: on open, focus moves into the overlay; when the focused element inside disappears (a button replaced by a skeleton after "Retry"), focus returns to the panel; after closing, focus returns to the element that opened it (for a row menu's "Edit", the menu's trigger), or to the parent layer's panel when that element is gone. When `/projects/12/edit` is opened directly, both layers mount at once, and after the dialog closes focus is on the drawer panel. When the element to return to is gone from the page (the list row after a delete), move focus to a stable place yourself, as the list's `afterDelete` does.

#### Declare the presentation

Declare every route whose page renders `RouteDialog` or `RouteDrawer` as its root with a `presentation`, as every route in [section 2.1](#21-declare-the-child-routes) does (`presentation: { kind: 'dialog', title: 'projects.create.title' }`), so the overlay opens on the click and not when the module, the authorization check and the data have all arrived.

- The application opens one panel at once with `title`, a static translation key in the route's package that must not depend on the record. A plugin whose route definitions an application registers under its own package adds `namespace: '<plugin package>'` so the key resolves in the plugin's translations. The authorization check, the module wait, a denial and a load failure render inside it. Retry loads only this module again; a retry that fails too also offers Reload page, because a browser may keep answering a failed module import without fetching it again.
- The page keeps rendering `RouteDialog` or `RouteDrawer` exactly as before. Inside the opened panel it configures that panel instead of opening a second one: its `title`, `description`, `footer`, `closeTo` and `beforeClose` replace the opened panel's. Render it unconditionally as the page's root. Its `className` moves onto the opened panel once the page is ready, so the panel takes the route's default width while it waits.
- Slot elements (`title`, `description`, `footer`) render under the host, outside the page's providers, including its `NamespaceScope`. A plugin slot component uses `useTranslation(PLUGIN_NAMESPACE)` explicitly or wraps its content in `NamespaceScope`; `presentation.namespace` only translates the static waiting title. Pass needed values as props or wrap the slot in the required provider; the shared overlay close context remains available in the host.
- While an authorization recheck hides an allowed page, the panel shows the route's static title and no footer or description, and still applies the page's `beforeClose`.
- `kind` names the container the page renders: `dialog` for `RouteDialog`, `drawer` for `RouteDrawer`. Nothing infers it from the route depth.
- A route without `presentation` builds its own overlay once loaded, and the application renders a page-sized placeholder at the parent's outlet until then — the long blank area under the list a slow module shows. Declare it on every route overlay you add or touch.
- Closing a panel that is still loading goes to the parent route, `..`. A parent route that only forwards to this one, such as an old `:id` link redirecting to `:id/edit`, sends the user back into the overlay; declare the overlay as `:id/edit` beside the forwarding route instead of under it.

#### Asynchronous overlay lifecycle

Through route fallback, module loading, data loading, failure and retry, and ready content, one opening should keep one container. Prefer one stable `RouteDrawer` or `RouteDialog` with state-specific children: keep it outside the conditional that chooses loading, error or detail content, and key only the record-specific child by its id when its draft must reset on a record change. Never key the container by loading state, request count or data version. React preserves identity by component type, position and key: a loading branch returning a drawer and a ready branch returning a component that creates another drawer remount even when they look identical, and a component defined inside render gets a new type on each render. Inspect the rendered hierarchy, not just JSX names.

When route resolution must replace the container, define the handoff across module loading so there is no blank interval, second entrance, duplicate backdrop or competing focus restoration, and close/back behavior and unsaved-change protection are preserved. A normal new opening and a nested edit dialog each keep their own entrance, backdrop, focus and closing lifecycle. Verify the transition with pending requests in the actual application browser ([`testing.md`](testing.md)).

### 2.4 Close with useRouteOverlay

`useRouteOverlay()` returns `{ close, isClosing }`:

- `close(): Promise<void>`: closes the current overlay layer. Calling it again while a close is in progress returns the same Promise.
- `isClosing`: `true` from the `close()` call until navigation finishes (including the wait for `beforeClose`); use it to disable buttons such as "Cancel".

**Call it only in a component inside the overlay**, including a component passed as `footer`. The context comes from `RouteDialog`/`RouteDrawer`, and the page component that renders the overlay is outside it:

```tsx
// Wrong: NewProjectPage renders the RouteDialog, so it is itself outside that RouteDialog.
export default function NewProjectPage(): ReactElement {
  const { close } = useRouteOverlay();
  return (
    <RouteDialog
      title={t('projects.create.title')}
      footer={<Button onClick={() => void close()}>…</Button>}
    >
      {/* … */}
    </RouteDialog>
  );
}
```

- With no overlay outside, it throws `useRouteOverlay must be used inside RouteDialog or RouteDrawer`; inside another overlay, it silently gets that outer overlay's `close` and closes the wrong layer. Context follows the React component tree, regardless of the source file or the DOM node a portal renders into.
- The right way: the page component only renders `RouteDialog`; split the parts that need to close into separate components (`NewProjectBody`, `NewProjectFooter`, the `CancelButton` of `form-dialog.tsx`) and render them as JSX (`<NewProjectFooter />`, not the call `NewProjectFooter()`, or the hook does not run inside the overlay).
- By default, closing goes to the parent route and keeps the query parameters. Pass `closeTo` only when going somewhere else. It is not how an overlay returns to the view it opened from: that view is its parent route, and an overlay that needs `closeTo`, `location.state` or a query parameter to get back there is declared under the wrong route. The one reason to pass it on the way back is an overlay that writes parameters of its own, such as a drawer with a search box: it closes to `{ pathname: '..', search: withoutParams(location.search, [...]) }` with those parameters listed. Do not close with `navigate(-1)`: a child route opened directly may have no previous history entry.
- When `beforeClose` throws, `close()` rejects and the overlay stays open. When it can throw (for example, it sends a request), handle the rejection: `close().catch((error: unknown) => { console.error('Failed to close route overlay', error); })`. Otherwise `void close()` is enough.

### 2.5 Saving, unsaved changes and beforeClose

This section is the behavior; how to write the form (props, footer, success flow) is in [`form.md`](form.md#feedbackform). The form inside a create or edit overlay is a `FeedbackForm` with `values={form.getValues}` (`values={() => values}` for a form kept in `useState`) and `savedValues` (the stored record as the form shows it when editing, the blank values when creating, never a restored draft), and its save button is a real submit button, `type='submit'` with `form={formId}`. With that, the overlay handles saving and leaving by itself; [`form-dialog.tsx`](../../../assets/ui-reference/client/pages/ui-reference/form-dialog.tsx) is the complete pattern.

**While the save runs, the overlay stays open.** From the submit until the `FeedbackForm`'s `onSubmit` settles, `RouteDialog` and `RouteDrawer` ignore Esc, the backdrop, ×, Cancel through `close()` and browser back, so a failed save still finds its input. Write no `beforeClose` and no guard of your own for this; disable Cancel with `submission.submitting` only to show that it is unavailable. A `RouteChildPage` given a `FeedbackForm` holds browser back the same way.

**The save leaves without asking.** A navigation or `close()` made while the `FeedbackForm` is still running its `onSubmit` is the save's own: await the request and navigate inside `onSubmit`, as `form-dialog.tsx` does. After a failed or rejected save, every later way out asks, browser back and reload included.

**An unknown outcome is not a lock.** With [`useSubmission`](../../submission.md), `submission.pending` stays true after a lost response, a 5xx or a timeout so the same key can be retried; the request is over. Nothing reads `pending` to block leaving: every way out asks "Discard changes?" while the values differ from the saved ones, "Keep editing" keeps the input for the retry, and "Discard" closes. The key stays in session storage, so reopening the form offers the same retry. A form that blocks leaving on `pending` locks the person in after every server failure.

**Discard question.** Every `RouteDialog`, `RouteDrawer` and `RouteChildPage` asks by itself, without a prop: while a `FeedbackForm` inside has values that differ from its `savedValues` (or, without them, once the user typed in it), or while the overlay's `dirty` is true, it asks "Discard changes?" ("Keep editing", "Discard") before every way out — ×, Esc, the backdrop, Cancel and `close()` through the close navigation; browser back and forward, the phone's back gesture and any link directly. It holds the navigation while it asks, keeps the input mounted, restores the URL on "Keep editing", and warns before a reload or closing the tab. The confirmation is a layer above the overlay whose backdrop covers it, so only its buttons take a tap.

- **What counts as a change**: the current values are compared with `savedValues` when the user tries to leave, so every field counts the same way: typing, a Select, a date or relation picker, an upload, and a restored draft. Empty text, `null` and `undefined` count as equal, dates compare by time and files by identity, so a value changed and changed back does not ask. A page that restores a draft starts the form from it (`defaultValues: draft ?? saved`) and keeps `savedValues={saved}`, so leaving with the restored draft asks; React Hook Form's `formState.isDirty` cannot say this, because the restored draft is its default. A `FeedbackForm` without `values` counts typing or change events; the overlay's `dirty` adds anything else (once passed, typing in any `<form>` inside counts too), and leaving it out or passing `false` never switches the question off. Nothing depends on a saved draft or a storage flag.
- **What does not ask**: an overlay nobody typed in, a read-only drawer (a search form with `role='search'` is not unsaved input), and the save. A disabled save button, such as while validation fails, does not count as unchanged.
- A plain `<form>` asks once a field differs from how it was before the user first touched it, but cannot tell a restored draft from saved input, nor report its own save, so the overlay still asks after a successful save; create and edit forms use `FeedbackForm`.
- Do not ask in `beforeClose` or in a navigation guard of your own as well, and do not write a `beforeunload` handler or a draft-based `dirty`. `OwnDiscardQuestion` is only for a form whose own guard asks about its unsaved input (the settings forms' `usePageLeave`, the onboarding wizard), so the question is asked once; a kept draft or working storage is not such a question. A form on an ordinary page outside these layers uses `useNavigationGuard` ("Where forms go" in [`form.md`](form.md#where-forms-go)).

**`beforeClose`** remains for checks that belong to closing only, other than the save in flight. It applies to ×, Esc, the backdrop and `close()`, not to browser back and forward; returning `false` (or a Promise resolving to `false`) keeps the overlay open.

`tests/client/route-overlay.test.tsx` in the template covers these paths: Cancel, ×, Esc, the backdrop and browser back each asking, "Keep editing" keeping input and URL, discarding, a `dirty` that says "nothing to lose", a restored draft, a picker-only change, a value changed back, a save button disabled by validation, a read-only drawer, and a save that leaves without asking.

## 3. Delete confirmation (AlertDialog)

A confirmation dialog concerns a single action, so it uses component state. Make it one component shared by the list's row menu and the detail drawer; [`status-flow.tsx`](../../../assets/ui-reference/client/pages/ui-reference/status-flow.tsx) asks before a status change this way, from the detail page and the drawer.

- **Store the open state and the target separately**: closing only sets `open` to `false` and keeps the target. If closing also clears it, the title flashes to an empty name during the exit animation.
- `AlertDialogAction` does not close the confirmation dialog automatically: on success, the parent closes it (the list sets `open` to `false`; the drawer closes the whole drawer). `AlertDialogCancel` does close automatically.
- **While deleting**: `onOpenChange` ignores close requests (Esc; an AlertDialog ignores backdrop clicks anyway), both buttons are disabled, and the confirm button shows its busy state.
- **Failure**: the confirmation dialog stays open and explains the reason inside it with `role='alert'`, by status as [`api.md`](api.md) describes; the confirm button stays enabled only for a failure a retry can fix. A 404 means someone else already deleted the record: say so and treat it as a successful delete.
- **Where focus goes**: the deleted row disappears together with the menu that opened the confirmation, so the list passes a ref (such as `deletedFocusRef={searchRef}`) and focus lands there after the delete. The drawer does not pass it: the drawer closes, and the list's `afterDelete` handles focus.
- Rendered inside the drawer (in its `footer`), Esc closes only the confirmation dialog.

## 4. Temporary panels

Use `Drawer` from `#components/ui/drawer` for touch dragging. The template and `@nocobase/drawer` use `@base-ui/react/drawer`. Pair `swipeDirection="down"` with `<DrawerContent side="bottom" showCloseButton={false}>` for mobile filter drawers: a rounded top with a drag handle, a centered title, scrollable labeled filter controls, and a persistent two-button footer (`Clear filters` disabled when inactive and resetting in place while keeping the drawer open, plus a primary `Done` button that dismisses). Match left and right swipes to the corresponding side; both name the start and end edges, so a right-to-left language mirrors them without a change on the page. The navigation drawer opts out of Back and unmounts before following a link so Safari captures the underlying page. Keep safe-area padding at the bottom and a phone close target of at least 40px. Ordinary dialogs remain centered.

Use `Sheet` (`#components/ui/sheet`, shipped with the template) for side panels that represent no record or location and need no direct link (explanations, help), with the open state in the component; record details use `RouteDrawer`.

```tsx
<Sheet>
  <SheetTrigger render={<Button variant='outline' />}>
    <InfoIcon data-icon='inline-start' />
    {t('projects.statusHelp.action')}
  </SheetTrigger>
  <SheetContent>
    <SheetHeader>
      <SheetTitle>{t('projects.statusHelp.title')}</SheetTitle>
      <SheetDescription>
        {t('projects.statusHelp.description')}
      </SheetDescription>
    </SheetHeader>
    {/* SheetContent does not scroll by itself: the content area fills the remaining height and scrolls on its own. */}
    <div className='flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4'>
      …
    </div>
    <SheetFooter>
      <SheetClose render={<Button variant='outline' />}>
        {t('actions.close')}
      </SheetClose>
    </SheetFooter>
  </SheetContent>
</Sheet>
```

The details below describe `sheet.tsx` as the registry writes it today; the file the CLI wrote is the authority when they differ.

- Use `SheetTrigger render={<Button />}` and `SheetClose render={<Button />}`. To control opening from code, pass `open` and `onOpenChange` to `Sheet`.
- `side` defaults to `'right'`; the other options are `'left'`, `'top'` and `'bottom'`. On the left and right the width is `w-3/4 sm:max-w-sm`. Widen it with the side's prefix, `className='w-full data-[side=right]:sm:max-w-xl'`: the registry writes the default as `data-[side=right]:sm:max-w-sm`, and a bare `sm:max-w-xl` loses to it.
- `SheetContent` is a vertical flex container and does not scroll itself: give the content area `min-h-0 flex-1 overflow-y-auto`. `SheetFooter` sits at the bottom, with its buttons stacked vertically.
- `SheetContent` has a built-in close button (turn it off with `showCloseButton={false}`). The registry names it with the English "Close", which the template's `sheet.tsx` translates; keep that when re-adding it (["English built into primitives" in `shadcn.md`](shadcn.md#english-built-into-primitives)).

## 5. Plain dialogs: sizes and scrolling

A `Dialog` from `#components/ui/dialog` currently defaults to `sm:max-w-lg`, `p-6`, a viewport height cap and `overflow-y-auto` on the whole popup. Inspect the installed source because older or customized copies can differ. For a fixed-footer design, override the popup's scrolling and scroll only its body; changing it to flex alone does not remove its default `overflow-y-auto`:

```tsx
// A small form: the width alone.
<DialogContent className='sm:max-w-md'>…</DialogContent>

// Content that can outgrow the screen: a fixed header and footer around a scrolling body.
<DialogContent className='flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden sm:max-w-2xl'>
  <DialogHeader className='shrink-0'>…</DialogHeader>
  <div className='-mx-6 min-h-0 flex-1 overflow-y-auto px-6'>…</div>
  <DialogFooter className='shrink-0'>…</DialogFooter>
</DialogContent>
```

- `flex flex-col` replaces the content's grid, and `min-h-0 flex-1` lets the body shrink and scroll; `-mx-6 … px-6` matches the content's `p-6` and runs its scrollbar along the dialog's edge. When the body is the form, put the classes on the `form` and keep the submit button in `DialogFooter` with `form='…'`.
- `overflow-hidden` overrides the popup's default scrolling; `shrink-0` keeps the header and footer from being compressed. Use the viewport cap above rather than adding a competing cap, and check the geometry with long content at a short viewport height.
- Large read-only content (a transcript, a diff, a file preview) uses the same structure at `sm:max-w-4xl`, usually with no footer.
- `RouteDialog` and `RouteDrawer` are built this way already; pass them only a width.

### Footer ownership

In a plain `Dialog`, use one `DialogFooter` directly in the content structure. Its `-mx-6 -mb-6` compensates for the current popup's `p-6`; extra padded wrappers or a different popup padding require checking that relationship. In `RouteDialog` or `RouteDrawer`, pass the buttons (or a component returning them as a fragment) to `footer`: the route wrapper already supplies the footer layout. Do not put another `DialogFooter`, `SheetFooter` or outer padded footer in that slot.

The template's unlayered `client/styles.css` owns footer action geometry. It matches direct children by `data-slot='button'`, `dialog-close`, `alert-dialog-action` or `alert-dialog-cancel`, including `Button render={<Link />}`; the HTML tag does not determine size. These actions share a minimum height of ten spacing units, horizontal padding of four units and vertical padding of two units (Compact: 36px / 14.4px / 7.2px; Spacious: 40px / 16px / 8px), which takes precedence over the primitive's `size` utilities and page `h-*`/`px-*` utilities. Labels may wrap and grow; desktop rows stretch to align their top and bottom edges without forcing equal widths. Keep cancel links as links, use `nativeButton={false}` for `Button render={<Link />}`, and avoid page size patches for footer alignment. The same geometry reaches actions inside a layout element of the footer, such as a `div` grouping the buttons beside a validation hint, when they use the `default` or `lg` size; there, `sm`, `xs` and `icon*` buttons keep their own size. A plain hint next to the actions wraps before their labels do. Put the actions directly in the footer unless something shares it with them, and use `sm:mr-auto` on a secondary action that belongs at the start instead of wrapping the others. A trigger that replaces the button's `data-slot`, such as a tooltip's, must be checked separately.

Existing applications own their copied CSS and Registry components: package updates, Skill sync and UI Library publication do not replace those copies. Use the application-local template upgrade Skill to reconcile `client/styles.css` and applicable copied components, remove obsolete alignment patches, and preserve route, pending and focus behavior. `tests/playwright/dialog-footer.test.ts` runs against `APP_URL` and checks real geometry with both presets, narrow screens, long English/Chinese labels and pending actions.

## 6. Permission rechecks and drafts

During a permission recheck the application keeps a previously allowed page's state in a hidden Activity, which disconnects form effects, unsaved-change registrations included, so a preserved `beforeClose` alone cannot protect those forms. While an already mounted page is rechecked, the stable ClientRoute blocks route departures and warns on native document leave, and the overlay host refuses Esc, ×, the backdrop and shared `close()` without consulting the disconnected guards, invalidating pending closes so recovery never resumes an old request. Once allowed again, form effects reconnect and the normal discard question applies; a settled denial unmounts the protected content and releases the block. Cold permission or module loading stays closable. The reload or tab-close confirmation is a native warning, not draft recovery.

When merging copied routing and Registry source, update both `client-route.tsx` and `route-leave-boundary.tsx` with `route-overlay.tsx`. The shell boundary cancels pending leave confirmations when concealed, retains registrations during hiding and prunes them on actual removal. Route overlay frames also conceal their own Portal on effect disconnection so a parent route hiding a DOM wrapper cannot leave a nested panel visible. Nested confirmation portals can live outside the hidden form DOM: their boundary must conceal the portal and cancel its question on effect disconnection, because hidden state updates can wait for recovery. Keep the ordinary `useUnsavedChanges` cleanup: a removed form must stop reporting dirty. Verify a real child form, an already open confirmation, parent rechecks/nested panels, recovery and denial; a synthetic `beforeClose={() => false}` misses dirty registration cleanup.

## 7. Verify

- For the overlays you built as child routes, opening their URL directly with the deployment base path (`/main/projects/12`, `/main/projects/12/edit`, `/main/customers/12/orders/edit`), browser back and forward, and nested overlays all show the correct layers.
- From a view other than the first one a page shows — a tab other than the default, a list with a search or filter applied — every overlay's URL is that view's URL plus its own segments, the view stays rendered behind it, and closing, saving, Esc and Back all return to exactly that URL, with nothing the overlay wrote left in it. The parent page stays mounted and does not reload.
- After a save fails with HTTP 500 or a lost response, the input stays, the error shows, Save retries, and every way out asks before discarding.
- Without permission for the parent route, the child route's URL does not open either.
- The new route names are in the route test's page grant list ([section 12 of `page.md`](page.md#12-update-the-route-test)).
