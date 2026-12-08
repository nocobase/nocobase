# Running the UI reference

The [index](INDEX.md) says which page shows which pattern and component. This file says how to run the example in an application.

## Files

Copy each directory into the matching application directory: `client/pages/ui-reference/`, `server/routes/ui-reference.ts`, `server/providers/ui-reference.ts` and `ui-reference-exports.ts`, `database/main/migrations/202612080001_create_ui_reference.ts`, the sample seed in `database/main/seeds/`, and the tests. Give the migration and the seed a new, unused name and filename before their first application.

The pages also use three shared pieces an application adds once: the [`DatePicker`](../date-picker-example/client/components/date-picker.tsx) and its [`date-only` helpers](../date-picker-example/client/lib/date-only.ts) (copy them to `client/components/date-picker.tsx` and `client/lib/date-only.ts` unless the application already composes its own), and `client/hooks/use-url-search.ts` from [`url-search.md`](../../references/frontend/references/example/url-search.md).

## Registration

- Merge `enUS` and `zhCN` from `locales.ts` as `uiReference` into `client/locales/en-US.ts` and `zh-CN.ts`.
- Add `uiReferenceRoutes` to `server/routes/index.ts`, and the default export of `server/providers/ui-reference-exports.ts` to the providers array in `server/providers/index.ts`; the export job needs the application's jobs service.
- Declare the routes below in `client/routes.ts`, and add `ui-reference-new` and `ui-reference-edit` (`uiReference.create`, `uiReference.edit`), `ui-reference-drawer` (`uiReference.quickView`) and `ui-reference-print` (`uiReference.printTitle`) to `client/pages/settings/page-permission-titles.ts`.
- Grant the `ui-reference` page to the people who should see it; never to every member just to run the example.

```ts
{
  name: 'ui-reference',
  path: '/ui-reference',
  auth: 'required',
  authz: { resource: { type: 'page', id: 'ui-reference' }, action: 'access' },
  navigation: { title: 'uiReference.title', icon: FilePenLine },
  componentLoader: () => import('./pages/ui-reference/list.js'),
  children: [
    { name: 'ui-reference-new', path: 'new', presentation: { kind: 'dialog', title: 'uiReference.create' }, componentLoader: () => import('./pages/ui-reference/form-dialog.js') },
    { name: 'ui-reference-settings', path: 'settings', breadcrumb: { title: 'uiReference.settingsTitle' }, presentation: { kind: 'child-page' }, componentLoader: () => import('./pages/ui-reference/settings.js') },
    { name: 'ui-reference-drawer', path: ':id/drawer', presentation: { kind: 'drawer', title: 'uiReference.quickView' }, componentLoader: () => import('./pages/ui-reference/detail-drawer.js') },
    {
      name: 'ui-reference-detail', path: ':id', breadcrumb: { title: 'uiReference.detail' }, presentation: { kind: 'child-page' },
      componentLoader: () => import('./pages/ui-reference/detail-page.js'),
      children: [{ name: 'ui-reference-edit', path: 'edit', presentation: { kind: 'dialog', title: 'uiReference.edit' }, componentLoader: () => import('./pages/ui-reference/form-dialog.js') }],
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
```

## Run and check

Start the application with sample data (`APP_SAMPLE_DATA=true pnpm dev`, or `pnpm nocobase db sample`) to get 24 projects covering long text, empty values and three pages of results, then open `/ui-reference` under the printed `Local:` URL. Run its checks with:

```bash
pnpm exec vitest run tests/client/ui-reference.test.tsx tests/server/ui-reference.test.ts tests/database/ui-reference-migration.test.ts
node .agents/skills/nocobase-app-development/scripts/check-ui-components.mjs client/pages/ui-reference
```
