# Executable list and edit example

For parent/child transactions, scoped reference selection, exact amounts and a designated reviewer, see the [business example catalogue](../../business-examples.md). Keep this shared-dataset list/edit example's permission policy distinct from those business record scopes.

Start here for the tested core list/detail/create/edit interaction. The source is a `/skill-projects` application page. These [published source files](../../../assets/list-edit-example/client/pages/skill-projects/index.tsx) are complete tested source, not Markdown snippets. Adapt the business names, permission resource, schema and copy to your requirement; the example's page grant allows management of one shared learning dataset, not a production authorization policy.

## Source

The example is organized by page pattern, each with one standard way to use the template components; [the UI baseline's component index](../ui-baseline.md#component-index) maps every component to its place here.

- [List page](../../../assets/list-edit-example/client/pages/skill-projects/index.tsx): `PageHeader` with Settings and the one primary Create; a DataTable whose body takes every state from `resolveListState` through `listState` (loading, "No data yet", "No results" with Clear filters, failed with Retry, denied), URL search, a status filter, Clear filters while anything is applied, sortable name and due-date headers, a status column drawn with `StatusBadge` ([`status-badge.tsx`](../../../assets/list-edit-example/client/pages/skill-projects/status-badge.tsx), values and tones in [`status.ts`](../../../assets/list-edit-example/client/pages/skill-projects/status.ts)), long names truncated with their full text on hover, a due date in the reader's language or a muted "—", each row's Quick view and Edit in its `RowActions` menu, a total-projects card, the preserved parent list, and phone cards through `renderCard` with search, filter and sort on one toolbar row ([M3 of the phone experience](../mobile.md#m3-lists-cards-and-tables)). The list declares the [data scopes](data-changes.md) in [`scopes.ts`](../../../assets/list-edit-example/client/pages/skill-projects/scopes.ts) and merges confirmed results before its verification read.
- [Independent detail page](../../../assets/list-edit-example/client/pages/skill-projects/detail.tsx): a covering `RouteChildPage` with a stable list parent before loading succeeds and after failed or missing reads, `Loading` while it reads, the record's fields from [`project-fields.tsx`](../../../assets/list-edit-example/client/pages/skill-projects/project-fields.tsx) (two label–value columns, "—" for an empty value, `LongText` for the description), an edit dialog whose Cancel returns here, a keyed delete confirmation, and the project's [exports](../../../assets/list-edit-example/client/pages/skill-projects/exports.tsx): a `PendingButton` that starts a background export, `TaskProgress` from the export's record while it runs, the completed files in a read-only `AttachmentList`, and `ListFeedback` for that list's own states. The shell supplies desktop breadcrumbs and the mobile parent arrow, so the page renders no `BackButton`.
- [Quick-view drawer](../../../assets/list-edit-example/client/pages/skill-projects/preview.tsx): a `RouteDrawer` child route showing the same fields, with a link to the independent page; for a record with few fields, read without leaving the list.
- [Create/edit dialog](../../../assets/list-edit-example/client/pages/skill-projects/edit.tsx): fresh record read, `FeedbackForm` with `values` and `savedValues`, one `Controller` + `Field` + `FieldError` per field (name, status `Select`, due date with the application's `DatePicker`, description `Textarea`), a new project's status from the settings, validation inside the submission lock with messages in the reader's language, a `PendingButton` submit, retry, original-input recovery after reload, and return to its owning list or detail. Saves announce the response, so the open detail shows it without a request.
- [Settings page](../../../assets/list-edit-example/client/pages/skill-projects/settings.tsx): a covering `RouteChildPage` with one Card per topic, each its own `FeedbackForm` sending only its own fields under its own operation key, saved by its own primary `PendingButton` at the Card's bottom right.
- [English and Chinese copy](../../../assets/list-edit-example/client/pages/skill-projects/locales.ts).
- [Authenticated API](../../../assets/list-edit-example/server/routes/skill-projects.ts), [database service](../../../assets/list-edit-example/server/providers/skill-projects.ts), [export job provider](../../../assets/list-edit-example/server/providers/skill-project-exports.ts) and migrations: [create the table](../../../assets/list-edit-example/database/main/migrations/202611030001_create_skill_projects.ts), [add the status](../../../assets/list-edit-example/database/main/migrations/202612080001_add_skill_projects_status.ts), then [add the due date, description, exports and settings](../../../assets/list-edit-example/database/main/migrations/202612080002_add_skill_project_details.ts); each later one is its own migration, so an application that already applied the earlier ones gains the new columns and tables, existing projects starting at `planning` with no due date or description. Server validation, explicit page permission, transaction-bound writes and idempotency receipts throughout; the export job runs through the application's `JobExecutor` and writes its progress to the export record. An existing App must already have the submission receipt migration, the jobs service and authentication/authorization providers; do not silently expose these routes without them. Give a copied migration a new, unused name and filename before its first application; once applied, never edit it, and add a new migration for every later change, as the later ones do.
- [Client regression tests](../../../assets/list-edit-example/tests/client/skill-projects.test.tsx) (the four page patterns, list states, phone cards, the drawer, exports and settings), [cross-view update tests](../../../assets/list-edit-example/tests/client/skill-projects-changes.test.tsx), [actual application/API tests](../../../assets/list-edit-example/tests/server/skill-projects.test.ts) (including settings and a background export to its downloaded file) and [migration tests](../../../assets/list-edit-example/tests/database/skill-projects-migration.test.ts) that apply, roll back and reapply each migration, the later ones over an existing project.

## Run and adapt

Once the example is integrated as described below, follow the application's normal configuration, database apply and `pnpm dev` instructions, then sign in and open `skill-projects` under the printed application entry URL. Use the existing root administrator or explicitly assign its page permission; never broaden all members' access just to run an example. No extra database service is required for the default SQLite configuration.

The pages need three shared pieces an application adds once: the [`DatePicker`](../../../assets/date-picker-example/client/components/date-picker.tsx) and its [`date-only` helpers](../../../assets/date-picker-example/client/lib/date-only.ts) from the date picker example (copy them to `client/components/date-picker.tsx` and `client/lib/date-only.ts` unless the application already composes its own, as [Dates](form.md#dates) describes), and `client/hooks/use-url-search.ts` from [`example/url-search.md`](example/url-search.md).

In an existing application, copy the source files into the matching application-owned directories, merge `enUS`/`zhCN` from the example's `locales.ts` as `skillProjects` in your locale resources, register `skillProjectsRoutes` in `server/routes/index.ts`, and add `SkillProjectExportsProvider` (the default export of `server/providers/skill-project-exports.ts`) to the providers array in `server/providers/index.ts`. Register a parent page named `skill-projects` at `/skill-projects`, requiring authentication and `{ resource: { type: 'page', id: 'skill-projects' }, action: 'access' }`, loading `client/pages/skill-projects/index.tsx`, with the children below. The children inherit the parent page grant. Give the parent navigation the `skillProjects.title` key, and add the overlay routes to `client/pages/settings/page-permission-titles.ts`: `skill-projects-new` as `skillProjects.create`, `skill-projects-edit` and `skill-projects-detail-edit` as `skillProjects.edit`, and `skill-projects-preview` as `skillProjects.quickView`; the detail and settings pages are named by their breadcrumbs. Use your own feature's identifiers when adapting it. The source imports template components through `#components`, hooks through `#hooks` and helpers through `#lib`; it is application code, not a standalone React package. The client tests use the template's authenticated rendering helper and locale resources; adapt those imports to your application's test harness.

```ts
// Children of the protected skill-projects list route.
children: [
  {
    name: 'skill-projects-new',
    path: 'new',
    presentation: { kind: 'dialog', title: 'skillProjects.create' },
    componentLoader: () => import('./pages/skill-projects/edit.js'),
  },
  {
    name: 'skill-projects-detail',
    path: ':projectId/details',
    breadcrumb: { title: 'skillProjects.detail' },
    componentLoader: () => import('./pages/skill-projects/detail.js'),
    children: [
      {
        name: 'skill-projects-detail-edit',
        path: 'edit',
        componentLoader: () => import('./pages/skill-projects/edit.js'),
      },
    ],
  },
  {
    name: 'skill-projects-edit',
    path: ':projectId/edit',
    presentation: { kind: 'dialog', title: 'skillProjects.edit' },
    componentLoader: () => import('./pages/skill-projects/edit.js'),
  },
  {
    name: 'skill-projects-preview',
    path: ':projectId/preview',
    presentation: { kind: 'drawer', title: 'skillProjects.quickView' },
    componentLoader: () => import('./pages/skill-projects/preview.js'),
  },
  {
    name: 'skill-projects-settings',
    path: 'settings',
    breadcrumb: { title: 'skillProjects.settingsTitle' },
    presentation: { kind: 'child-page' },
    componentLoader: () => import('./pages/skill-projects/settings.js'),
  },
];
```

The list's record link opens `:projectId/details`; the detail supplies the edit dialog's refresh/save outlet context. Its breadcrumb returns to the list's recorded query, including a safe empty default on direct entry or reload. Keep these routes together when copying the published files. For an independent edit page instead of this dialog, follow the [detail → edit navigation pattern](navigation.md).

From the application, run the behavior and database checks with:

```bash
pnpm exec vitest run tests/client/skill-projects.test.tsx tests/client/skill-projects-changes.test.tsx tests/server/skill-projects.test.ts tests/database/skill-projects-migration.test.ts
pnpm typecheck
pnpm build
```

Client tests use the real application client and controlled HTTP responses to exercise fast/slow requests, covered lists, cancellation, form errors and recovery. Server tests start the actual application on disposable databases, sign in through native authentication and assert persisted rows, receipt replay and a background export. Neither is a substitute for browser layout inspection. The example caps its dataset at 100 records and explicitly reports that cap; use the [server table pattern](example/server-table.md) when the business needs larger datasets.

## Maintain the contract

These published resources are the maintained source of the example. Change the implementation and its tests together; do not remove a failing assertion to make documentation drift pass.

The [expanded worked example](example.md) covers further patterns such as deleting from a detail drawer and server pagination. Those additional Markdown examples are not part of this executable contract.

## Recovery boundaries

Only the operation key and input digest survive a reload; this example does not persist the form's values. A restored uncertain form permits entering the original values exactly (including whitespace), rejects a mismatch before sending a request, and retries with the original key. Within the same mount, the original snapshot remains locked.

A missing row alone does not prove whether an earlier update committed. The update endpoint resolves its same-key receipt first: it either confirms the earlier save and reports that the row was subsequently removed, or commits a terminal no-update receipt under the unique claim before reporting that nothing was applied. The client acknowledges only these explicit outcomes. A generic recovery 404 keeps the operation retryable. These terminal receipts rely on this example having one database update and no external side effects; retain application-specific reconciliation when adapting the example.
