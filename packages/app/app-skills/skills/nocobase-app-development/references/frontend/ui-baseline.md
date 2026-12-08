# UI baseline (every frontend page must meet it)

Read this file before starting any page, then open the example named below. Before delivering, check every item here and run the commands at the end.

## Start from the example

Copy the page of the [UI reference](../../assets/ui-reference/INDEX.md) whose pattern you need, then change its model and fields; do not write a page from scratch. Its index lists one page per pattern (list, detail page, detail drawer, create/edit dialog, settings page, standalone page, multi-step wizard, master–detail, relation picker, batch edit, queue + detail split, overview, record with a status flow) and, for every template component, when to use it and where the example shows it. In an application it is under `.agents/skills/nocobase-app-development/assets/ui-reference/`; its [README](../../assets/ui-reference/README.md) says how to run it and which shared pieces it brings along, such as the `DatePicker`.

## Template components you must use

The [component index](../../assets/ui-reference/INDEX.md#components) is the full list. These are never replaced by your own:

| Purpose        | Component                                                                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Page           | `PageContainer` + `PageHeader`: title, one-sentence description, page actions on the right                                                                         |
| List           | `DataTable` with `listState` (states through `ListFeedback`); on phones `renderCard`, with search, filters and sort on one row; no hand-made list                  |
| Row actions    | `RowActions`: every row action in one "⋮" menu at the end of the row, never text links or a row of buttons                                                         |
| Status / enums | `StatusBadge` with a `tone` (`neutral`, `info`, `warning`, `success`); never `Badge` directly, never a solid primary fill                                          |
| Create / edit  | `FeedbackForm` inside `RouteDialog` or `RouteDrawer`, given `values` and `savedValues`; `PendingButton` to submit                                                  |
| Related record | `Combobox` searching the server: one labelled control per field, chips for several, the reason when nothing can be chosen                                          |
| Files          | `FileUploadField` in forms; `FileList`, `FilePreviewField` on details; `AttachmentList` for files the system adds                                                  |
| Other controls | Only `#components/ui/*` and the `DatePicker` (the UI reference's `client/components/date-picker.tsx`); no native `<button>`, `<input>`, `<select>` or `<textarea>` |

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
