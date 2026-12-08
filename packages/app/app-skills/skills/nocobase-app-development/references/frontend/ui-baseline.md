# UI baseline (every frontend page must meet it)

Read this file before starting any page, then open the example named below. Before delivering, check every item here and run the commands at the end.

## Start from the example

For a list, detail, create or edit page, copy this example and change its fields; do not write one from scratch: [`assets/list-edit-example/client/pages/skill-projects/`](../../assets/list-edit-example/client/pages/skill-projects/index.tsx) (`index.tsx` list, `detail.tsx` detail, `edit.tsx` create/edit dialog, `status-badge.tsx` status, `locales.ts` copy). In an application it is under `.agents/skills/nocobase-app-development/assets/list-edit-example/`; [the executable example guide](references/executable-list-edit.md) lists its routes, API and tests.

## Template components you must use

| Purpose        | Component                                                                                                                                                | Where the example uses it      |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Page           | `PageContainer` + `PageHeader`: title, one-sentence description, page-level actions on the right                                                         | `index.tsx`, `detail.tsx`      |
| List           | `DataTable`; on phones `renderCard`, with search, filters and sort on one row through its `search`, `filters` and `getColumnLabel`; no hand-written list | `index.tsx`                    |
| Row actions    | `RowActions`: one "⋮" menu at the end of each row, never text links or a row of buttons                                                                  | `index.tsx`                    |
| Status / enums | `StatusBadge` with a `tone` (`neutral`, `info`, `warning`, `success`); never `Badge` directly, never a solid primary fill                                | `status-badge.tsx`             |
| Create / edit  | `FeedbackForm` inside `RouteDialog` or `RouteDrawer`, given `values` and `savedValues`                                                                   | `edit.tsx`                     |
| Other controls | Only `#components/ui/*`; no native `<button>`, `<input>`, `<select>` or `<textarea>`                                                                     | `edit.tsx` (`Input`, `Select`) |

## Baseline rules

1. Colors come only from semantic tokens: no `#xxx`, `rgb(` or fixed palette classes such as `bg-red-100`.
2. Icons come only from `lucide-react`.
3. A page, dialog or drawer has at most one primary button.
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
