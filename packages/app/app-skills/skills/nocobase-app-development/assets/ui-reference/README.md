# Running the UI reference

[The UI baseline](../../references/frontend/ui-baseline.md) says which page shows which pattern, and the [index](INDEX.md) which component and where it comes from. This file says how to run the example in an application.

## Files

Copy each directory into the matching application directory: `client/pages/ui-reference/`, `client/components/date-picker.tsx`, `client/lib/date-only.ts`, `client/hooks/use-url-search.ts`, `server/routes/ui-reference.ts`, the three `server/providers/ui-reference*.ts` files, both migrations in `database/main/migrations/`, the three seeds in `database/main/seeds/` (two sample seeds and the installation seed that creates the assignee role), and the tests. Give the migrations and the seeds new, unused names and filenames, in the same order, before their first application. Skip a shared file the application already has (`date-picker.tsx`, `date-only.ts`, `use-url-search.ts`) after checking that it does the same.

## Dependencies

The example brings everything it uses beyond the Default template, except two shadcn primitives the template does not ship. Add them once, fix and format the files they create (the generated `chart.tsx` carries two type assertions the template's `pnpm lint` rejects), and move the packages they install from `dependencies` to `devDependencies`, since client code is bundled:

```bash
yes n | pnpm exec shadcn add calendar chart
pnpm exec oxlint --type-aware --fix client/components/ui/calendar.tsx client/components/ui/chart.tsx
pnpm exec prettier --write client/components/ui/calendar.tsx client/components/ui/chart.tsx
```

- `calendar` (`react-day-picker`, `date-fns`): the `DatePicker` in `client/components/date-picker.tsx` composes it in the template's `Popover`, and `client/lib/date-only.ts` converts its dates to `'yyyy-MM-dd'`.
- `chart` (`recharts`): the overview's charts.

Everything else is in the Default template already: the file components (`client/extensions/nocobase-file-component-ui/`) with the file plugin, `LifecycleDiagram` and `FlowDiagram` with `@xyflow/react` and `elkjs`, `RequiredRoleSetup` and `SetupReadiness`, and the authorization plugin whose `app` role scope holds the assignee role.

## Registration

- Merge `enUS` and `zhCN` from `locales.ts` as `uiReference` into `client/locales/en-US.ts` and `zh-CN.ts`.
- Add `uiReferenceRoutes` and the spread `uiReferenceFileRoutes` (the upload and content routes of the project file collection) to `server/routes/index.ts`, and the default export of `server/providers/ui-reference-exports.ts` to the providers array in `server/providers/index.ts`; the export job needs the application's jobs service. The routes serve two resources, `uiReferenceProjects` and `uiReferenceTasks`.
- The provider registers two switches for the shared example dataset. Grant `uiReference/read` for the four project and task list and detail operations, including eligible Agents. The remaining protected operations require the sensitive `uiReference/manage`, which a key or Agent holds only when it was ticked. Keep record-scoped business data separate from this demonstration.
- Declare the routes below in `client/routes.ts`, and give the overlays without a title of their own a permission title in `client/pages/settings/page-permission-titles.ts`: `ui-reference-new` (`uiReference.create`), `ui-reference-list-edit` and `ui-reference-edit` (`uiReference.edit`), `ui-reference-batch` (`uiReference.batchTitle`), `ui-reference-drawer` and `ui-reference-overview-drawer` (`uiReference.quickView`), `ui-reference-print` (`uiReference.printTitle`), `ui-reference-task-new` (`uiReference.createTask`) and `ui-reference-task-edit` (`uiReference.editTask`).
- The installation seed creates `ui-reference-member` with the shared page grant and both operations. Assign it only to people who may manage the example. If an older copy is installed, preserve administrator changes and explicitly review the new actions before updating existing roles.

```ts
// import { FilePenLine, LayoutDashboard, ListChecks } from 'lucide-react';
// import { actionAccess, pageAccess } from '@nocobase/app-client/plugins';
{
  name: 'ui-reference',
  path: '/ui-reference',
  auth: 'required',
  authz: pageAccess('ui-reference'),
  navigation: { title: 'uiReference.title', icon: FilePenLine },
  componentLoader: () => import('./pages/ui-reference/list.js'),
  children: [
    { name: 'ui-reference-new', authz: actionAccess('uiReference', 'manage'), path: 'new', presentation: { kind: 'dialog', title: 'uiReference.create' }, componentLoader: () => import('./pages/ui-reference/form-dialog.js') },
    // The row menu's Edit: the same dialog alone over the list, so closing it returns to the list.
    { name: 'ui-reference-list-edit', authz: actionAccess('uiReference', 'manage'), path: 'edit/:id', presentation: { kind: 'dialog', title: 'uiReference.edit' }, componentLoader: () => import('./pages/ui-reference/form-dialog.js') },
    { name: 'ui-reference-batch', authz: actionAccess('uiReference', 'manage'), path: 'batch', presentation: { kind: 'dialog', title: 'uiReference.batchTitle' }, componentLoader: () => import('./pages/ui-reference/batch-edit.js') },
    { name: 'ui-reference-wizard', authz: actionAccess('uiReference', 'manage'), path: 'wizard', breadcrumb: { title: 'uiReference.wizardTitle' }, presentation: { kind: 'child-page' }, componentLoader: () => import('./pages/ui-reference/wizard.js') },
    { name: 'ui-reference-settings', authz: actionAccess('uiReference', 'manage'), path: 'settings', breadcrumb: { title: 'uiReference.settingsTitle' }, presentation: { kind: 'child-page' }, componentLoader: () => import('./pages/ui-reference/settings.js') },
    { name: 'ui-reference-drawer', path: ':id/drawer', presentation: { kind: 'drawer', title: 'uiReference.quickView' }, componentLoader: () => import('./pages/ui-reference/detail-drawer.js') },
    {
      name: 'ui-reference-detail', path: ':id', breadcrumb: { title: 'uiReference.detail' }, presentation: { kind: 'child-page' },
      componentLoader: () => import('./pages/ui-reference/detail-page.js'),
      children: [
        // The detail page's Edit: the same dialog over the page, so closing it returns to the page.
        { name: 'ui-reference-edit', authz: actionAccess('uiReference', 'manage'), path: 'edit', presentation: { kind: 'dialog', title: 'uiReference.edit' }, componentLoader: () => import('./pages/ui-reference/form-dialog.js') },
        { name: 'ui-reference-budget', authz: actionAccess('uiReference', 'manage'), path: 'budget', breadcrumb: { title: 'uiReference.budgetTitle' }, presentation: { kind: 'child-page' }, componentLoader: () => import('./pages/ui-reference/master-detail.js') },
      ],
    },
  ],
},
{
  // A page without the shell, declared beside the list; BackButton is its way back.
  name: 'ui-reference-print',
  path: '/ui-reference/:id/print',
  auth: 'required',
  authz: pageAccess('ui-reference'),
  layout: 'none',
  componentLoader: () => import('./pages/ui-reference/print-page.js'),
},
{
  name: 'ui-reference-overview',
  path: '/ui-reference-overview',
  auth: 'required',
  authz: pageAccess('ui-reference'),
  navigation: { title: 'uiReference.overviewTitle', icon: LayoutDashboard },
  componentLoader: () => import('./pages/ui-reference/dashboard.js'),
  children: [
    // The list's project drawer, over the overview.
    { name: 'ui-reference-overview-drawer', path: ':id', presentation: { kind: 'drawer', title: 'uiReference.quickView' }, componentLoader: () => import('./pages/ui-reference/detail-drawer.js') },
  ],
},
{
  name: 'ui-reference-tasks',
  path: '/ui-reference-tasks',
  auth: 'required',
  authz: pageAccess('ui-reference'),
  navigation: { title: 'uiReference.tasksTitle', icon: ListChecks },
  componentLoader: () => import('./pages/ui-reference/queue-split.js'),
  children: [
    { name: 'ui-reference-task-new', authz: actionAccess('uiReference', 'manage'), path: 'new', presentation: { kind: 'dialog', title: 'uiReference.createTask' }, componentLoader: () => import('./pages/ui-reference/relation-picker.js') },
    { name: 'ui-reference-task-edit', authz: actionAccess('uiReference', 'manage'), path: ':taskId/edit', presentation: { kind: 'dialog', title: 'uiReference.editTask' }, componentLoader: () => import('./pages/ui-reference/relation-picker.js') },
  ],
},
```

## Sample data

Start the application with sample data (`APP_SAMPLE_DATA=true pnpm dev`, or `pnpm nocobase db sample`). The sample follows the application's default language, `i18n.defaultLocale`: Chinese text for a `zh` locale, English for any other, with the same records either way: 24 projects (every status including three cancelled, each with its status history, long names and descriptions, empty owners, dates and amounts, three pages in the list, files on six), 30 tasks (every status, long titles and notes, three pages in the queue, eight linked to a second project; all unassigned, since an assignee is a real user holding the role) and budget lines on eight projects. The default owner stays unset, so the list shows its setup hint until it is saved. Then open `/ui-reference` under the printed `Local:` URL.

## Checks

```bash
pnpm exec vitest run tests/client/ui-reference.test.tsx tests/client/date-picker.test.tsx tests/server/ui-reference.test.ts tests/database/ui-reference-migration.test.ts
node .agents/skills/nocobase-app-development/scripts/check-ui-components.mjs client/pages/ui-reference client/components/date-picker.tsx
```

## Component coverage

Every component the Default template ships in `client/components/` (outside `ui/`) and `client/extensions/`, and where this example shows it. The shadcn primitives in `client/components/ui/` are used where a page needs them and are documented by shadcn.

| Component                                                                               | In this example                                                                                                                                                                                                            |
| --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `attachment-list` (`AttachmentList`)                                                    | `project-files.tsx`: files the system attaches (exports)                                                                                                                                                                   |
| `back-button` (`BackButton`)                                                            | `print-page.tsx`, the page without the shell                                                                                                                                                                               |
| `body-portal`                                                                           | Not used directly: the overlays and toolbars render through it                                                                                                                                                             |
| `brand-loading-mark`, `brand-spinner`, `brand-watermark`, `brand-mark-geometry`         | Not used directly: the shell's branding, and `Loading` and `PendingButton` show the mark                                                                                                                                   |
| `breadcrumbs`                                                                           | Not used directly: the shell draws it from `usePageBreadcrumb` (`detail-page.tsx`, `master-detail.tsx`)                                                                                                                    |
| `data-table` (`DataTable`, `DataTableColumnHeader`, `DataTableFilter`)                  | `list.tsx`, `queue-split.tsx`, `dashboard.tsx`                                                                                                                                                                             |
| `data-table` (`DataTableSearch`, conditions, pagination, sort menu, view options)       | Pagination and view options come with `DataTable` (the phone Sort menu only with the optional `renderCard`); the search box is an `InputGroup` with `useUrlSearch`; conditions are for advanced filter builders, not shown |
| `discard-guard` (`DiscardGuard`)                                                        | Comes with `RouteDialog`, `RouteDrawer` and `RouteChildPage` given a `FeedbackForm`                                                                                                                                        |
| `feedback-form` (`FeedbackForm`)                                                        | `form-dialog.tsx`, `settings.tsx`, `wizard.tsx`, `master-detail.tsx`, `batch-edit.tsx`, `relation-picker.tsx`                                                                                                              |
| `flow-diagram` (`FlowDiagram`), `flow-layout`                                           | `settings.tsx`, the Status flow card; `flow-layout` lays it out                                                                                                                                                            |
| `lifecycle-diagram` (`LifecycleDiagram`), `lifecycle-diagram-model`                     | `status-flow.tsx`, on the detail page and in the drawer                                                                                                                                                                    |
| `list-feedback` (`ListFeedback`)                                                        | Through `DataTable`'s `listState`; `project-files.tsx`                                                                                                                                                                     |
| `loading` (`Loading`)                                                                   | The detail page, drawer, dialogs, wizard, budget and pickers                                                                                                                                                               |
| `long-text` (`LongText`)                                                                | `detail-page.tsx`, `queue-split.tsx`                                                                                                                                                                                       |
| `page-container`, `page-header`                                                         | Every page                                                                                                                                                                                                                 |
| `pending-button` (`PendingButton`)                                                      | Every save, the status actions and the queue's next steps                                                                                                                                                                  |
| `record-link` (`RecordLink`)                                                            | `list.tsx`, `queue-split.tsx`, `dashboard.tsx`                                                                                                                                                                             |
| `required-role-setup` (`RequiredRoleSetup`)                                             | `relation-picker.tsx`, above Assignee                                                                                                                                                                                      |
| `role-list` (`RoleList`)                                                                | Not used: it lists a user's roles on user pages, and this example shows no users                                                                                                                                           |
| `route-child-page` (`RouteChildPage`)                                                   | `detail-page.tsx`, `settings.tsx`, `wizard.tsx`, `master-detail.tsx`                                                                                                                                                       |
| `route-dialog` (`RouteDialog`)                                                          | `form-dialog.tsx`, `batch-edit.tsx`, `relation-picker.tsx`                                                                                                                                                                 |
| `route-drawer` (`RouteDrawer`)                                                          | `detail-drawer.tsx`                                                                                                                                                                                                        |
| `route-overlay`, `use-route-overlay`                                                    | `RouteDialog` and `RouteDrawer` are built on it; the dialogs' Cancel calls `useRouteOverlay().close`                                                                                                                       |
| `row-actions` (`RowActions`)                                                            | `list.tsx`                                                                                                                                                                                                                 |
| `setup-readiness` (`SetupReadiness`), `setup-readiness-state` (`useSetupReadiness`)     | `setup-hint.tsx`, on the list                                                                                                                                                                                              |
| `status-badge` (`StatusBadge`)                                                          | `status-badge.tsx`; the overview's Overdue                                                                                                                                                                                 |
| `task-progress` (`TaskProgress`)                                                        | `project-files.tsx`, the latest export                                                                                                                                                                                     |
| `extensions/nocobase-file-component-ui` (`FileUploadField`)                             | `form-dialog.tsx`, Attachments                                                                                                                                                                                             |
| `extensions/nocobase-file-component-ui` (`FileList`, `FilePreviewField`)                | `project-uploads.tsx`, the detail page's Attachments card                                                                                                                                                                  |
| `extensions/nocobase-file-component-ui` (`FileThumbnail`, `FilePreviewDialog`)          | `project-uploads.tsx`, the drawer's thumbnails                                                                                                                                                                             |
| `extensions/nocobase-auth-forms`, `nocobase-auth-methods`, `nocobase-auth-split-layout` | System pages (sign-in, sign-up, password reset); business pages do not use them                                                                                                                                            |
| `extensions/nocobase-device-approval`                                                   | System page (approving a command line's sign-in); business pages do not use it                                                                                                                                             |
| `extensions/nocobase-workflow-management`                                               | System pages (workflow definitions and runs); business pages do not use them. Approvals run there, not in this example                                                                                                     |
