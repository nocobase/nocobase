# Executable list and edit example

For parent/child transactions, scoped reference selection, exact amounts and a designated reviewer, see the [business example catalogue](../../business-examples.md). Keep this shared-dataset list/edit example's permission policy distinct from those business record scopes.

Start here for the tested core list/detail/create/edit interaction. The source is a `/skill-projects` application page. These [published source files](../../../assets/list-edit-example/client/pages/skill-projects/index.tsx) are complete tested source, not Markdown snippets. Adapt the business names, permission resource, schema and copy to your requirement; the example's page grant allows management of one shared learning dataset, not a production authorization policy.

## Source

- [List page](../../../assets/list-edit-example/client/pages/skill-projects/index.tsx): the real DataTable, URL search, a status filter with Clear filters, name sorting, a status column drawn with `StatusBadge` ([`status-badge.tsx`](../../../assets/list-edit-example/client/pages/skill-projects/status-badge.tsx)), long names truncated with their full text on hover, a total-projects card, preserved parent list, active request guard, cancellable 300 ms feedback, a permanently reserved feedback slot, and phone cards through `renderCard` showing the status and whose Edit is the row's own actions cell, with search, filters and sort on one toolbar row ([M3 of the phone experience](../mobile.md#m3-lists-cards-and-tables)). The list and the card declare the [data scopes](data-changes.md) in [`scopes.ts`](../../../assets/list-edit-example/client/pages/skill-projects/scopes.ts); the list merges confirmed results before its verification read.
- [Independent detail page](../../../assets/list-edit-example/client/pages/skill-projects/detail.tsx): the record name and status, a stable list parent before loading succeeds and after failed/missing record reads, an edit dialog whose Cancel returns to this detail, and a keyed delete confirmation that returns to the source list and re-reads after an unknown result without resubmitting. The shell supplies desktop breadcrumbs and the mobile parent arrow; no duplicate page back link.
- [Create/edit dialog](../../../assets/list-edit-example/client/pages/skill-projects/edit.tsx): fresh record read, FeedbackForm with a name and a status `Select`, validation inside the submission lock, corrected-field revalidation, retry, original-input recovery after reload, and successful return to its owning list or detail. Saves announce the response, so the open detail shows it without a request.
- [English and Chinese copy](../../../assets/list-edit-example/client/pages/skill-projects/locales.ts).
- [Authenticated API](../../../assets/list-edit-example/server/routes/skill-projects.ts), [database service](../../../assets/list-edit-example/server/providers/skill-projects.ts) and migrations — [create the table](../../../assets/list-edit-example/database/main/migrations/202611030001_create_skill_projects.ts), then [add the status](../../../assets/list-edit-example/database/main/migrations/202612080001_add_skill_projects_status.ts) as its own migration so an application that already applied the first one gains the column, existing projects starting at `planning`: server validation, explicit page permission, transaction-bound writes and idempotency receipts. An existing App must already have the submission receipt migration and authentication/authorization providers; do not silently expose these routes without them. Give a copied migration a new, unused name and filename before its first application; once applied, never edit it, and add a new migration for every later change, as the status one does.
- [Client regression tests](../../../assets/list-edit-example/tests/client/skill-projects.test.tsx), [cross-view update tests](../../../assets/list-edit-example/tests/client/skill-projects-changes.test.tsx), [actual application/API tests](../../../assets/list-edit-example/tests/server/skill-projects.test.ts) and [migration tests](../../../assets/list-edit-example/tests/database/skill-projects-migration.test.ts) that apply, roll back and reapply both migrations, the status one over an existing project.

## Run and adapt

Once the example is integrated as described below, follow the application's normal configuration, database apply and `pnpm dev` instructions, then sign in and open `skill-projects` under the printed application entry URL. Use the existing root administrator or explicitly assign its page permission; never broaden all members' access just to run an example. No extra database service is required for the default SQLite configuration.

In an existing application, copy the required source files into the matching application-owned directories, merge `enUS`/`zhCN` from the example's `locales.ts` as `skillProjects` in your locale resources, and register `skillProjectsRoutes` in `server/routes/index.ts`. Register a parent page named `skill-projects` at `/skill-projects`, requiring authentication and `{ resource: { type: 'page', id: 'skill-projects' }, action: 'access' }`, loading `client/pages/skill-projects/index.tsx`. Its `new` and `:projectId/edit` child routes both load `edit.tsx`. Add the `:projectId/details` child loading `detail.tsx`, with `breadcrumb: { title: 'skillProjects.detail' }`, and its `edit` child loading `edit.tsx`. The detail inherits the parent page grant; its edit is a dialog and declares no breadcrumb. Give the parent navigation the `skillProjects.title` key, and give the overlay permission titles the `skillProjects.create` and `skillProjects.edit` keys, including the detail's edit child. Use your own feature's identifiers when adapting it. The source imports template components through `#components` and hooks through `#hooks`; it is application code, not a standalone React package. The client tests use the template's authenticated rendering helper and locale resources; adapt those imports to your application's test harness.

```ts
// Children of the protected skill-projects list route.
children: [
  {
    name: 'skill-projects-new',
    path: 'new',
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
    componentLoader: () => import('./pages/skill-projects/edit.js'),
  },
];
```

The list's record link opens `:projectId/details`; the detail supplies the edit dialog's refresh/save outlet context. Its breadcrumb returns to the list's recorded query, including a safe empty default on direct entry or reload. Keep these routes together when copying the published files. For an independent edit page instead of this dialog, follow the [detail → edit navigation pattern](navigation.md).

From the application, run the behavior and database checks with:

```bash
pnpm exec vitest run tests/client/skill-projects.test.tsx tests/server/skill-projects.test.ts tests/database/skill-projects-migration.test.ts
pnpm typecheck
pnpm build
```

Client tests use the real application client and controlled HTTP responses to exercise fast/slow requests, covered lists, cancellation, form errors and recovery. Server tests start the actual application on disposable databases, sign in through native authentication and assert persisted rows and receipt replay. Neither is a substitute for browser layout inspection. The example caps its dataset at 100 records and explicitly reports that cap; use the [server table pattern](example/server-table.md) when the business needs larger datasets.

## Maintain the contract

These published resources are the maintained source of the example. Change the implementation and its tests together; do not remove a failing assertion to make documentation drift pass.

The [expanded worked example](example.md) covers further patterns such as detail drawers, delete recovery and server pagination. Those additional Markdown examples are not included in this first executable contract.

## Recovery boundaries

Only the operation key and input digest survive a reload; this example does not persist project names. A restored uncertain form permits entering the original name exactly (including whitespace) and status, rejects a mismatch before sending a request, and retries with the original key. Within the same mount, the original snapshot remains locked.

A missing row alone does not prove whether an earlier update committed. The update endpoint resolves its same-key receipt first: it either confirms the earlier save and reports that the row was subsequently removed, or commits a terminal no-update receipt under the unique claim before reporting that nothing was applied. The client acknowledges only these explicit outcomes. A generic recovery 404 keeps the operation retryable. These terminal receipts rely on this example having one database update and no external side effects; retain application-specific reconciliation when adapting the example.
