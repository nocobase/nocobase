# Running the UI reference

The [index](INDEX.md) says which page shows which pattern and component. This file says how to run the example in an application.

## Files

Copy each directory into the matching application directory: `client/pages/ui-reference/`, `client/components/date-picker.tsx`, `client/lib/date-only.ts`, `client/hooks/use-url-search.ts`, `server/routes/ui-reference.ts`, the three `server/providers/ui-reference*.ts` files, both migrations in `database/main/migrations/`, both sample seeds in `database/main/seeds/`, and the tests. Give the migrations and the seeds new, unused names and filenames, in the same order, before their first application. Skip a shared file the application already has (`date-picker.tsx`, `date-only.ts`, `use-url-search.ts`) after checking that it does the same.

## Dependencies

The example brings everything it uses beyond the Default template, except two shadcn primitives the template does not ship. Add them once, format the files they create, and move the packages they install from `dependencies` to `devDependencies`, since client code is bundled:

```bash
yes n | pnpm exec shadcn add calendar chart
```

- `calendar` (`react-day-picker`, `date-fns`): the `DatePicker` in `client/components/date-picker.tsx` composes it in the template's `Popover`, and `client/lib/date-only.ts` converts its dates to `'yyyy-MM-dd'`.
- `chart` (`recharts`): the overview's charts.

## Registration

- Merge `enUS` and `zhCN` from `locales.ts` as `uiReference` into `client/locales/en-US.ts` and `zh-CN.ts`.
- Add `uiReferenceRoutes` to `server/routes/index.ts`, and the default export of `server/providers/ui-reference-exports.ts` to the providers array in `server/providers/index.ts`; the export job needs the application's jobs service. The routes serve two resources, `uiReferenceProjects` and `uiReferenceTasks`.
- Declare the routes below in `client/routes.ts`, and give the overlays without a title of their own a permission title in `client/pages/settings/page-permission-titles.ts`: `ui-reference-new` (`uiReference.create`), `ui-reference-edit` (`uiReference.edit`), `ui-reference-batch` (`uiReference.batchTitle`), `ui-reference-drawer` and `ui-reference-overview-drawer` (`uiReference.quickView`), `ui-reference-print` (`uiReference.printTitle`), `ui-reference-task-new` (`uiReference.createTask`) and `ui-reference-task-edit` (`uiReference.editTask`).
- Grant the `ui-reference` page, which covers all three menu entries, to the people who should see it; never to every member just to run the example.

```ts
// import { FilePenLine, LayoutDashboard, ListChecks } from 'lucide-react';
{
  name: 'ui-reference',
  path: '/ui-reference',
  auth: 'required',
  authz: { resource: { type: 'page', id: 'ui-reference' }, action: 'access' },
  navigation: { title: 'uiReference.title', icon: FilePenLine },
  componentLoader: () => import('./pages/ui-reference/list.js'),
  children: [
    { name: 'ui-reference-new', path: 'new', presentation: { kind: 'dialog', title: 'uiReference.create' }, componentLoader: () => import('./pages/ui-reference/form-dialog.js') },
    { name: 'ui-reference-batch', path: 'batch', presentation: { kind: 'dialog', title: 'uiReference.batchTitle' }, componentLoader: () => import('./pages/ui-reference/batch-edit.js') },
    { name: 'ui-reference-wizard', path: 'wizard', breadcrumb: { title: 'uiReference.wizardTitle' }, presentation: { kind: 'child-page' }, componentLoader: () => import('./pages/ui-reference/wizard.js') },
    { name: 'ui-reference-settings', path: 'settings', breadcrumb: { title: 'uiReference.settingsTitle' }, presentation: { kind: 'child-page' }, componentLoader: () => import('./pages/ui-reference/settings.js') },
    { name: 'ui-reference-drawer', path: ':id/drawer', presentation: { kind: 'drawer', title: 'uiReference.quickView' }, componentLoader: () => import('./pages/ui-reference/detail-drawer.js') },
    {
      name: 'ui-reference-detail', path: ':id', breadcrumb: { title: 'uiReference.detail' }, presentation: { kind: 'child-page' },
      componentLoader: () => import('./pages/ui-reference/detail-page.js'),
      children: [
        { name: 'ui-reference-edit', path: 'edit', presentation: { kind: 'dialog', title: 'uiReference.edit' }, componentLoader: () => import('./pages/ui-reference/form-dialog.js') },
        { name: 'ui-reference-budget', path: 'budget', breadcrumb: { title: 'uiReference.budgetTitle' }, presentation: { kind: 'child-page' }, componentLoader: () => import('./pages/ui-reference/master-detail.js') },
      ],
    },
  ],
},
{
  // A page without the shell, declared beside the list; BackButton is its way back.
  name: 'ui-reference-print',
  path: '/ui-reference/:id/print',
  auth: 'required',
  authz: { resource: { type: 'page', id: 'ui-reference' }, action: 'access' },
  layout: 'none',
  componentLoader: () => import('./pages/ui-reference/print-page.js'),
},
{
  name: 'ui-reference-overview',
  path: '/ui-reference-overview',
  auth: 'required',
  authz: { resource: { type: 'page', id: 'ui-reference' }, action: 'access' },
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
  authz: { resource: { type: 'page', id: 'ui-reference' }, action: 'access' },
  navigation: { title: 'uiReference.tasksTitle', icon: ListChecks },
  componentLoader: () => import('./pages/ui-reference/queue-split.js'),
  children: [
    { name: 'ui-reference-task-new', path: 'new', presentation: { kind: 'dialog', title: 'uiReference.createTask' }, componentLoader: () => import('./pages/ui-reference/relation-picker.js') },
    { name: 'ui-reference-task-edit', path: ':taskId/edit', presentation: { kind: 'dialog', title: 'uiReference.editTask' }, componentLoader: () => import('./pages/ui-reference/relation-picker.js') },
  ],
},
```

## Sample data

Start the application with sample data (`APP_SAMPLE_DATA=true pnpm dev`, or `pnpm nocobase db sample`). The sample follows the application's default language, `i18n.defaultLocale`: Chinese text for a `zh` locale, English for any other, with the same records either way: 24 projects (long names and descriptions, empty owners, dates and amounts, three pages in the list, files on six), 30 tasks (every status, long titles and notes, three pages in the queue) and budget lines on eight projects. Then open `/ui-reference` under the printed `Local:` URL.

## Checks

```bash
pnpm exec vitest run tests/client/ui-reference.test.tsx tests/client/date-picker.test.tsx tests/server/ui-reference.test.ts tests/database/ui-reference-migration.test.ts
node .agents/skills/nocobase-app-development/scripts/check-ui-components.mjs client/pages/ui-reference client/components/date-picker.tsx
```
