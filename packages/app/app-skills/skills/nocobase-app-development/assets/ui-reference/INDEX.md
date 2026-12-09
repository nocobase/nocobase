# UI reference index

One runnable example with one page per standard page pattern, all on the same business-neutral project model (name, status, owner, date, amount, long text, files) and its tasks and budget lines. Copy the page whose pattern you need, then rename its model and fields. Pages live in `client/pages/ui-reference/`; each file starts with when to use its pattern and which components it uses. Every page works by tap at 390 and 375 px, and its search, filters, sort, page, selection and open dialog, drawer, preview or status question are in the URL, so a reload, a shared link and the browser's back and forward bring them back. Setup and the coverage of every template component: [README.md](README.md).

## Page patterns

| Page pattern                        | File                                                                                          | Route                                             |
| ----------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| List                                | [`list.tsx`](client/pages/ui-reference/list.tsx)                                              | `/ui-reference`                                   |
| Detail, independent page            | [`detail-page.tsx`](client/pages/ui-reference/detail-page.tsx)                                | `/ui-reference/:id`                               |
| Detail, drawer                      | [`detail-drawer.tsx`](client/pages/ui-reference/detail-drawer.tsx)                            | `/ui-reference/:id/drawer`                        |
| Create / edit dialog                | [`form-dialog.tsx`](client/pages/ui-reference/form-dialog.tsx)                                | `…/new`, `…/edit/:id` (row), `…/:id/edit` (page)  |
| Settings page                       | [`settings.tsx`](client/pages/ui-reference/settings.tsx)                                      | `/ui-reference/settings`                          |
| Standalone page (no shell)          | [`print-page.tsx`](client/pages/ui-reference/print-page.tsx)                                  | `/ui-reference/:id/print`                         |
| Multi-step wizard with a draft      | [`wizard.tsx`](client/pages/ui-reference/wizard.tsx)                                          | `/ui-reference/wizard`                            |
| Master–detail (lines with a total)  | [`master-detail.tsx`](client/pages/ui-reference/master-detail.tsx)                            | `/ui-reference/:id/budget`                        |
| Relation picker (search and choose) | [`relation-picker.tsx`](client/pages/ui-reference/relation-picker.tsx)                        | `/ui-reference-tasks/new`, `…/:taskId/edit`       |
| Batch edit of selected rows         | [`batch-edit.tsx`](client/pages/ui-reference/batch-edit.tsx)                                  | `/ui-reference/batch?ids=…`, the list's selection |
| Queue + detail split                | [`queue-split.tsx`](client/pages/ui-reference/queue-split.tsx)                                | `/ui-reference-tasks`                             |
| Overview (dashboard)                | [`dashboard.tsx`](client/pages/ui-reference/dashboard.tsx)                                    | `/ui-reference-overview`                          |
| Record with a status flow           | [`status-flow.tsx`](client/pages/ui-reference/status-flow.tsx), in the detail page and drawer | `/ui-reference/:id`, `/ui-reference/:id/drawer`   |

## Components

| Component                                 | When to use it                                                                                       | Where                                                         |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `PageContainer` + `PageHeader`            | Every page: title, one-sentence description, page actions with at most one primary                   | `list.tsx`, `detail-page.tsx`, `settings.tsx` top             |
| `DataTable`                               | Every list: `listState`, paging, header sort; `search`, `filters`, `getColumnLabel` on one phone row | `list.tsx`, `queue-split.tsx`; a short one in `dashboard.tsx` |
| `DataTable` `renderCard`                  | Phone card: name + small status first, key fields as label–value, then `card.actions`                | `list.tsx`, `renderCard`                                      |
| `DataTable` `filtered` + `onClearFilters` | "Clear filters" whenever a search or filter is applied                                               | `list.tsx`, `onClearFilters`                                  |
| `Checkbox` column + `toolbar`             | Batch actions: a `select` column, then the count and the action only while rows are selected         | `list.tsx`; the action is `batch-edit.tsx`                    |
| `ListFeedback`                            | Loading, empty, no results, failed, denied; `DataTable` renders it from `listState`                  | `list.tsx` `listState`; `project-files.tsx` around the files  |
| `RecordLink`                              | The first column and the card title, opening the record's page                                       | `list.tsx`, `name` column and card                            |
| `truncate` + `title`                      | Table text too long for its cell: ellipsis, full text on hover                                       | `list.tsx`, `name` and `owner` columns                        |
| Muted "—"                                 | Every empty value, in tables, cards and field lists                                                  | `list.tsx` `Value`; `fields.tsx`                              |
| Right-aligned amount                      | Number columns: right-aligned, tabular figures, thousands separators                                 | `list.tsx`, `amount` column; `model.ts` `useProjectFormat`    |
| `StatusBadge` + `tone`                    | Every enumerated value; one tone per value; never `Badge` or a solid primary fill                    | `status-badge.tsx`; tones in `model.ts`                       |
| `RowActions`                              | All of a row's actions in its "⋮" menu, Quick view included                                          | `list.tsx`, `actions` column                                  |
| `Loading`                                 | Waiting for a read inside the region that needs it                                                   | `detail-page.tsx`, `detail-drawer.tsx`, `form-dialog.tsx`     |
| `RouteChildPage`                          | A page covering its list; the shell shows its parent, so no `BackButton`                             | `detail-page.tsx`, `settings.tsx`, `wizard.tsx`               |
| `RouteDrawer`                             | A record with few fields, read without leaving the list or the overview                              | `detail-drawer.tsx`                                           |
| `BackButton`                              | Only on a page without the shell (`layout: 'none'`)                                                  | `print-page.tsx` top                                          |
| Label–value list                          | A record's fields: two columns from `sm` up, sections as Cards on a long page                        | `fields.tsx`; `detail-page.tsx` Overview                      |
| `LongText`                                | A long text where there is room: a few lines, unfolding on a click                                   | `detail-page.tsx`, description                                |
| `AttachmentList`                          | Files on a record, read-only, with downloads                                                         | `project-files.tsx`                                           |
| `TaskProgress`                            | A server task from its record: queued, running with real counts, failed                              | `project-files.tsx`, the latest export                        |
| `PendingButton`                           | A button whose action waits on the server                                                            | `form-dialog.tsx` footer, `queue-split.tsx` next steps        |
| `RouteDialog` + `FeedbackForm`            | Create and edit: `values` + `savedValues`, `Controller` + `Field` + `FieldError` per field           | `form-dialog.tsx`, `batch-edit.tsx`                           |
| Discard question (`DiscardGuard`)         | Comes with route overlays and `RouteChildPage` given a `FeedbackForm`; never render one yourself     | `form-dialog.tsx`, `settings.tsx`, `wizard.tsx`               |
| Step indicator + draft                    | Steps checked one at a time, Back and one primary (Next, then Create), Save draft, restore           | `wizard.tsx`                                                  |
| `useFieldArray` lines                     | Lines of one record: a header row from `sm` up, labels per line on a phone, live line and total sums | `master-detail.tsx`                                           |
| `Combobox`                                | Choosing a related record by searching the server; keep `{ id, name }` so the name shows at once     | `relation-picker.tsx`, `ProjectPicker`                        |
| Split layout                              | A queue beside the selected record from `lg`; narrower, one at a time with a way back                | `queue-split.tsx`                                             |
| Metric `Card`, `Chart`, `Skeleton`        | Overview: label above a large value, a chart per Card, `Bar` with `maxBarSize`, card skeletons       | `dashboard.tsx`                                               |
| `Empty`                                   | A card or region with no data yet says so inside it                                                  | `dashboard.tsx`, `queue-split.tsx`                            |
| `DatePicker`                              | Every date field; the form keeps `'yyyy-MM-dd'`                                                      | `client/components/date-picker.tsx`; `form-dialog.tsx`        |
| `Card` per topic                          | Settings: each Card has a title, a description, its own form and its own Save                        | `settings.tsx`, `SettingsCard`                                |
| Status actions + `AlertDialog`            | Only the transitions the current status offers, apart from Edit; ask before one that ends the work   | `status-flow.tsx`, `ProjectStatusActions`                     |
| Status history                            | Each change as a timeline entry: from → to, who, when                                                | `status-flow.tsx`, `StatusHistory`                            |
| `LifecycleDiagram`                        | One record's lifecycle with its current status highlighted; approvals stay in the workflow plugin    | `status-flow.tsx`; the flow in `model.ts`                     |
| `FlowDiagram`                             | Any other graph you build yourself, such as the allowed status changes                               | `settings.tsx`, `StatusFlowCard`                              |
| `Combobox` multiple + chips               | Several related records in one field; chosen ones are chips inside the control                       | `relation-picker.tsx`, `ProjectsPicker`                       |
| `RequiredRoleSetup`                       | A field or feature needs people holding a role nobody holds yet; links to assigning it               | `relation-picker.tsx`, above Assignee                         |
| `SetupReadiness` + `useSetupReadiness`    | A setting the page depends on is missing; says what it affects and links to it                       | `setup-hint.tsx`, on the list                                 |
| `FileUploadField`                         | Files uploaded in a form; uploads finish before Save, which links them by id                         | `form-dialog.tsx`, Attachments                                |
| `FileList`, `FilePreviewField`            | Uploaded files on a detail page: every file with preview and download, images as thumbnails          | `project-uploads.tsx`, `ProjectUploads`                       |
| `FileThumbnail` + `FilePreviewDialog`     | A compact row of thumbnails, each opening the preview; `AttachmentList` is for files the system adds | `project-uploads.tsx` (drawer); `project-files.tsx`           |
| `#components/ui/*`                        | Every other control; never native `<button>`, `<input>`, `<select>`, `<textarea>`                    | `form-dialog.tsx` (`Input`, `Select`, `Textarea`)             |

`RowActions` also takes `exposed`, which shows chosen actions beside the menu. Use it only when a confirmed design explicitly shows an action there; this example does not.
