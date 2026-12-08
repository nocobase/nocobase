# UI reference index

One runnable example with one page per standard page pattern, all on the same business-neutral project model (name, status, owner, date, amount, long text, files). Copy the page whose pattern you need, then rename its model and fields. Pages live in `client/pages/ui-reference/`; each file starts with when to use its pattern and which components it uses. Setup: [README.md](README.md).

## Page patterns

| Page pattern               | File                                                               | Route                                         |
| -------------------------- | ------------------------------------------------------------------ | --------------------------------------------- |
| List                       | [`list.tsx`](client/pages/ui-reference/list.tsx)                   | `/ui-reference`                               |
| Detail, independent page   | [`detail-page.tsx`](client/pages/ui-reference/detail-page.tsx)     | `/ui-reference/:id`                           |
| Detail, drawer             | [`detail-drawer.tsx`](client/pages/ui-reference/detail-drawer.tsx) | `/ui-reference/:id/drawer`                    |
| Create / edit dialog       | [`form-dialog.tsx`](client/pages/ui-reference/form-dialog.tsx)     | `/ui-reference/new`, `/ui-reference/:id/edit` |
| Settings page              | [`settings.tsx`](client/pages/ui-reference/settings.tsx)           | `/ui-reference/settings`                      |
| Standalone page (no shell) | [`print-page.tsx`](client/pages/ui-reference/print-page.tsx)       | `/ui-reference/:id/print`                     |

## Components

| Component                                 | When to use it                                                                                       | Where                                                         |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `PageContainer` + `PageHeader`            | Every page: title, one-sentence description, page actions with at most one primary                   | `list.tsx`, `detail-page.tsx`, `settings.tsx` top             |
| `DataTable`                               | Every list: `listState`, paging, header sort; `search`, `filters`, `getColumnLabel` on one phone row | `list.tsx`, the `DataTable` element                           |
| `DataTable` `renderCard`                  | Phone card: name + small status first, key fields as label–value, then `card.actions`                | `list.tsx`, `renderCard`                                      |
| `DataTable` `filtered` + `onClearFilters` | "Clear filters" whenever a search or filter is applied                                               | `list.tsx`, `onClearFilters`                                  |
| `ListFeedback`                            | Loading, empty, no results, failed, denied; `DataTable` renders it from `listState`                  | `list.tsx` `listState`; `project-files.tsx` around the files  |
| `RecordLink`                              | The first column and the card title, opening the record's page                                       | `list.tsx`, `name` column and card                            |
| `truncate` + `title`                      | Table text too long for its cell: ellipsis, full text on hover                                       | `list.tsx`, `name` and `owner` columns                        |
| Muted "—"                                 | Every empty value, in tables, cards and field lists                                                  | `list.tsx` `Value`; `fields.tsx`                              |
| Right-aligned amount                      | Number columns: right-aligned, tabular figures, thousands separators                                 | `list.tsx`, `amount` column; `model.ts` `useProjectFormat`    |
| `StatusBadge` + `tone`                    | Every enumerated value; one tone per value; never `Badge` or a solid primary fill                    | `status-badge.tsx`; tones in `model.ts`                       |
| `RowActions`                              | A row's actions in one "⋮" menu; `exposed` only for an action a confirmed design shows               | `list.tsx`, `actions` column                                  |
| `Loading`                                 | Waiting for a read inside the region that needs it                                                   | `detail-page.tsx`, `detail-drawer.tsx`, `form-dialog.tsx`     |
| `RouteChildPage`                          | A page covering its list; the shell shows its parent, so no `BackButton`                             | `detail-page.tsx`, `settings.tsx`                             |
| `RouteDrawer`                             | A record with few fields, read without leaving the list                                              | `detail-drawer.tsx`                                           |
| `BackButton`                              | Only on a page without the shell (`layout: 'none'`)                                                  | `print-page.tsx` top                                          |
| Label–value list                          | A record's fields: two columns from `sm` up, sections as Cards on a long page                        | `fields.tsx`; `detail-page.tsx` Overview                      |
| `LongText`                                | A long text where there is room: a few lines, unfolding on a click                                   | `detail-page.tsx`, description                                |
| `AttachmentList`                          | Files on a record, read-only, with downloads                                                         | `project-files.tsx`                                           |
| `TaskProgress`                            | A server task from its record: queued, running with real counts, failed                              | `project-files.tsx`, the latest export                        |
| `PendingButton`                           | A button whose action waits on the server                                                            | `form-dialog.tsx` footer, `project-files.tsx`, `settings.tsx` |
| `RouteDialog` + `FeedbackForm`            | Create and edit: `values` + `savedValues`, `Controller` + `Field` + `FieldError` per field           | `form-dialog.tsx`                                             |
| Discard question (`DiscardGuard`)         | Comes with route overlays and `RouteChildPage` given a `FeedbackForm`; never render one yourself     | `form-dialog.tsx`, `settings.tsx`                             |
| `DatePicker`                              | Every date field; the form keeps `'yyyy-MM-dd'`                                                      | `form-dialog.tsx`, `dueDate`                                  |
| `Card` per topic                          | Settings: each Card has a title, a description, its own form and its own Save                        | `settings.tsx`, `SettingsCard`                                |
| `#components/ui/*`                        | Every other control; never native `<button>`, `<input>`, `<select>`, `<textarea>`                    | `form-dialog.tsx` (`Input`, `Select`, `Textarea`)             |
