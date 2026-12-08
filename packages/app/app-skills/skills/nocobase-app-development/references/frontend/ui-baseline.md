# UI baseline (every frontend page must meet it)

Read this file before starting any page, then open the example named below. Before delivering, check every item here and run the commands at the end.

## Start from the example

Copy the page pattern you need and change its fields; do not write one from scratch. The standard page patterns live in [`assets/list-edit-example/client/pages/skill-projects/`](../../assets/list-edit-example/client/pages/skill-projects/index.tsx), each showing one standard way:

| Page pattern  | Files                                                                                                                                                                                                                                                                                                                       |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| List          | [`index.tsx`](../../assets/list-edit-example/client/pages/skill-projects/index.tsx)                                                                                                                                                                                                                                         |
| Detail        | Independent page [`detail.tsx`](../../assets/list-edit-example/client/pages/skill-projects/detail.tsx), drawer [`preview.tsx`](../../assets/list-edit-example/client/pages/skill-projects/preview.tsx), shared fields [`project-fields.tsx`](../../assets/list-edit-example/client/pages/skill-projects/project-fields.tsx) |
| Create / edit | [`edit.tsx`](../../assets/list-edit-example/client/pages/skill-projects/edit.tsx)                                                                                                                                                                                                                                           |
| Settings      | [`settings.tsx`](../../assets/list-edit-example/client/pages/skill-projects/settings.tsx)                                                                                                                                                                                                                                   |

In an application the example is under `.agents/skills/nocobase-app-development/assets/list-edit-example/`; [the executable example guide](references/executable-list-edit.md) lists its routes, API, migrations and tests.

## Component index

Use these template components for these jobs, the way the example does; the location names the file and the code to copy.

| Component                                 | When to use it                                                                                                                         | Example                                                 |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `PageContainer` + `PageHeader`            | Every page: title, one-sentence description, page actions on the right with at most one primary                                        | `index.tsx`, `detail.tsx`, `settings.tsx`               |
| `DataTable`                               | Every list: `listState`, paging, header sort; `search`, `filters` (`DataTableFilter`) and `getColumnLabel` share one row on phones     | `index.tsx`, the `DataTable` element                    |
| `DataTable` `renderCard`                  | The phone card of each row: name, small status, key field, then `card.actions`                                                         | `index.tsx`, `renderCard`                               |
| `DataTable` `filtered` + `onClearFilters` | "Clear filters" whenever a search or filter is applied                                                                                 | `index.tsx`, `clearFilters`                             |
| `RecordLink`                              | The first column and the card title, opening the record's page                                                                         | `index.tsx`, the `name` column                          |
| `truncate` + `title`                      | A table cell's text too long for it: ellipsis, full text on hover                                                                      | `index.tsx`, the `name` column                          |
| `LongText`                                | A long text where there is room, such as a description: a few lines, unfolding on a click                                              | `project-fields.tsx`, description                       |
| `StatusBadge` + `tone`                    | Every enumerated value; one component per enum, one tone per value; never `Badge` directly or a solid primary fill                     | `status-badge.tsx`, `status.ts`                         |
| `RowActions`                              | Each row's actions in one "⋮" menu; `exposed` only for an action a confirmed design shows outside it                                   | `index.tsx`, the `actions` column                       |
| `ListFeedback`                            | A list's loading, empty, no-results, failed and denied states; `DataTable` renders it from `listState`, other lists render it directly | `index.tsx` `listState`; `exports.tsx`                  |
| `Loading`                                 | Waiting for a read inside the region that needs it: a page body, dialog or drawer                                                      | `detail.tsx`, `preview.tsx`, `edit.tsx`, `settings.tsx` |
| `RouteChildPage`                          | A page covering its list: the record's own page, a settings page; the shell shows its parent                                           | `detail.tsx`, `settings.tsx`                            |
| `RouteDrawer`                             | A quick view of a record with few fields, opened from the list without leaving it                                                      | `preview.tsx`                                           |
| `BackButton`                              | Only on a page without the shell header (`layout: 'none'`); under the shell the breadcrumb is the way back, so the example has none    | `detail.tsx`, header comment                            |
| Label–value list, "—"                     | A record's fields: two columns from `sm` up, an empty value as a muted "—"                                                             | `project-fields.tsx`                                    |
| `AttachmentList`                          | Files on a record, read-only: names, sizes, downloads                                                                                  | `exports.tsx`                                           |
| `TaskProgress`                            | A server task from its record: queued, running with real counts, failed                                                                | `exports.tsx`                                           |
| `PendingButton`                           | A button whose action waits on the server: the form's submit, a page action                                                            | `edit.tsx` footer, `exports.tsx`, `settings.tsx`        |
| `RouteDialog` + `FeedbackForm`            | Create and edit: `values` and `savedValues`, `Controller` + `Field` + `FieldError` per field                                           | `edit.tsx`                                              |
| Discard question (`DiscardGuard`)         | Comes with `RouteDialog`, `RouteDrawer` and `RouteChildPage` given a `FeedbackForm`; never render one yourself                         | `edit.tsx`, `settings.tsx`                              |
| `DatePicker`                              | Every date field; the form keeps `'yyyy-MM-dd'` and converts at the picker                                                             | `edit.tsx`, `dueDate`                                   |
| `Card` per topic                          | A settings page: each Card has a title, a description, its own `FeedbackForm` and its own Save                                         | `settings.tsx`, `SettingsCard`                          |
| `#components/ui/*`                        | Every other control; no native `<button>`, `<input>`, `<select>` or `<textarea>`                                                       | `edit.tsx` (`Input`, `Select`, `Textarea`)              |

## Baseline rules

1. Colors come only from semantic tokens: no `#xxx`, `rgb(` or fixed palette classes such as `bg-red-100`.
2. Icons come only from `lucide-react`.
3. A page, dialog or drawer has at most one primary button; each settings Card counts as its own.
4. "Create" sits only in the `PageHeader`; an empty list does not repeat it.
5. While a search or a filter is applied, "Clear filters" shows (`DataTable`'s `filtered` and `onClearFilters`).
6. Text too long for its table cell ends in an ellipsis and shows in full on hover (`truncate` plus `title`).
7. At 375 and 390 px wide the page never scrolls sideways.

## Run before delivering

```bash
pnpm lint
node .agents/skills/nocobase-app-development/scripts/check-ui-components.mjs client
```

Fix every finding before delivering. The full rules behind this list are in [`ui-guidelines.md`](ui-guidelines.md) and [`mobile.md`](mobile.md); read the section a finding names.
