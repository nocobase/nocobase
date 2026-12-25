# UI baseline (every frontend page must meet it)

1. **Page**: copy the [UI reference](../../assets/ui-reference/INDEX.md) page of the same type and learn its composition: routes, data, failure handling, phones. Choose **List** for any page showing multiple business records, including rankings, leaderboards, libraries, radars and search results. Give each route its own page component and avoid switching modules by URL inside one component.

   | Page pattern                        | File                                                                                                                    | Route                                             |
   | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
   | List                                | [`list.tsx`](../../assets/ui-reference/client/pages/ui-reference/list.tsx)                                              | `/ui-reference`                                   |
   | Detail, independent page            | [`detail-page.tsx`](../../assets/ui-reference/client/pages/ui-reference/detail-page.tsx)                                | `/ui-reference/:id`                               |
   | Detail, drawer                      | [`detail-drawer.tsx`](../../assets/ui-reference/client/pages/ui-reference/detail-drawer.tsx)                            | `/ui-reference/:id/drawer`                        |
   | Create / edit dialog                | [`form-dialog.tsx`](../../assets/ui-reference/client/pages/ui-reference/form-dialog.tsx)                                | `…/new`, `…/edit/:id` (row), `…/:id/edit` (page)  |
   | Settings page                       | [`settings.tsx`](../../assets/ui-reference/client/pages/ui-reference/settings.tsx)                                      | `/ui-reference/settings`                          |
   | Standalone page (no shell)          | [`print-page.tsx`](../../assets/ui-reference/client/pages/ui-reference/print-page.tsx)                                  | `/ui-reference/:id/print`                         |
   | Multi-step wizard with a draft      | [`wizard.tsx`](../../assets/ui-reference/client/pages/ui-reference/wizard.tsx)                                          | `/ui-reference/wizard`                            |
   | Master–detail (lines with a total)  | [`master-detail.tsx`](../../assets/ui-reference/client/pages/ui-reference/master-detail.tsx)                            | `/ui-reference/:id/budget`                        |
   | Relation picker (search and choose) | [`relation-picker.tsx`](../../assets/ui-reference/client/pages/ui-reference/relation-picker.tsx)                        | `/ui-reference-tasks/new`, `…/:taskId/edit`       |
   | Batch edit of selected rows         | [`batch-edit.tsx`](../../assets/ui-reference/client/pages/ui-reference/batch-edit.tsx)                                  | `/ui-reference/batch?ids=…`, the list's selection |
   | Queue + detail split                | [`queue-split.tsx`](../../assets/ui-reference/client/pages/ui-reference/queue-split.tsx)                                | `/ui-reference-tasks`                             |
   | Overview (dashboard)                | [`dashboard.tsx`](../../assets/ui-reference/client/pages/ui-reference/dashboard.tsx)                                    | `/ui-reference-overview`                          |
   | Record with a status flow           | [`status-flow.tsx`](../../assets/ui-reference/client/pages/ui-reference/status-flow.tsx), in the detail page and drawer | `/ui-reference/:id`, `/ui-reference/:id/drawer`   |

2. **Components**: take each one from the template's `client/components/` or the UI Library first: `pnpm exec shadcn search @nocobase -q <word>` (offline, [`ui-library.md`](references/ui-library.md)), read its `-demo`, then `yes n | pnpm exec shadcn add @nocobase/<item>`.

   ## Template components you must use

   | Purpose        | Component                                                                                                                                                                                                   |
   | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | Page           | `PageContainer` + `PageHeader`: title, one-sentence description, page actions                                                                                                                               |
   | List           | `DataTable` with `listState` (states through `ListFeedback`); on phones the same table scrolls sideways in its own frame, with search and filters on one row (filters fold into a sheet); no hand-made list |
   | Row actions    | `RowActions`: every row action in one "⋮" menu at the end of the row, never text links or a row of buttons                                                                                                  |
   | Status / enums | `StatusBadge` with a `tone` (`neutral`, `info`, `warning`, `success`); never `Badge` directly, never a solid primary fill                                                                                   |
   | Create / edit  | `FeedbackForm` inside `RouteDialog` or `RouteDrawer`, given `values` and `savedValues`; `PendingButton` to submit                                                                                           |
   | Related record | `Combobox` searching the server: one labelled control per field, chips for several, the reason when nothing can be chosen                                                                                   |
   | Files          | `FileUploadField` in forms; `FileList`, `FilePreviewField` on details; `AttachmentList` for files the system adds                                                                                           |
   | Other controls | Only `#components/ui/*` and the `DatePicker`; no native `<button>`, `<input>`, `<select>` or `<textarea>`                                                                                                   |

3. **Neither has it**: compose the shadcn primitives in `client/components/ui/`, adding a missing primitive with the CLI ([`shadcn.md`](references/shadcn.md#1-what-the-template-ships-and-how-to-add-the-rest)).
4. **Never hand-write** a native control or bring in another UI library ([`styling.md`](references/styling.md#3-use-shadcn) has the details).

Copy the file for your page type, changing only the model and fields; never write a page from scratch. Lists, forms and details have more below; the [index](../../assets/ui-reference/INDEX.md) lists every component and where it is shown. In an application the example is under `.agents/skills/nocobase-app-development/assets/ui-reference/`. Every visible word goes through `t()`, in both languages: column titles, empty states, toasts, button labels and validation messages. The application's copy lives in `client/locales/en-US.ts` and `zh-CN.ts`; the example keeps its own in `locales.ts`, so when you copy a page, add every key it uses to those two files ([frontend copy](references/i18n.md)).

## Lists: open `list.tsx`

- `SORT_COLUMNS` and `useTableUrlState({ sortColumns: SORT_COLUMNS })` at the top of the page: header sort on every width, kept in the URL.
- `DataTableColumnHeader` as the `header` of each sortable column (`name`, `dueDate`, `amount`).
- No `renderCard`: phones keep the table, which scrolls sideways inside its own frame while the page itself does not. Pass `renderCard` only when the business explicitly needs a card list ([phone cards](references/table.md#3-phone-layout-and-optional-cards)).
- `getColumnLabel`: the translated column names for `DataTableViewOptions`, or, with `renderCard`, for the phone Sort menu.
- `search`, `filters`, `filtered` and `onClearFilters` on `DataTable`; never lay them out yourself.
- The `actions` column: `RowActions`, every row action in its "⋮" menu.

## Create and edit forms: open `form-dialog.tsx`

- A required field: `<FieldLabel required>` (or `<Label required>`), which puts the `*` after the label text, and `aria-required='true'` on the control (the `name` field). Never write the `*` by hand ([the required mark](references/form.md#the-required-mark)).
- Each rule in `Controller`'s `rules.validate`, returning a translated message; `<FieldError errors={[fieldState.error]} />` under the control. Never a native `required` or `pattern`: the browser's message would not follow the interface language.
- `RouteDialog`'s `footer`: `CancelButton` (outline, `useRouteOverlay().close`) and a `PendingButton type='submit' form={formId}`. The footer stays visible above the phone keyboard.
- `FeedbackForm` with `values`, `savedValues`, `error`, `validationErrors` and `submitting` (Discard question, kept input on failure).
- After a successful save: `announceDataChange`, then `toaster.show({ type: 'success' })`, then `navigate` back.
- No `beforeClose`: while the save runs, the overlay already stays open on Esc, the backdrop, × and back.
- Related records: `relation-picker.tsx`. Dates: the `DatePicker` in `client/components/date-picker.tsx`.

## Details: open `detail-page.tsx` (drawer: `detail-drawer.tsx`)

- `PageHeader` with the record's name as title and its actions (one primary, the rest outline); on phones they wrap below the title.
- Fields through `FieldList` (`fields.tsx`): label–value, a muted "—" for an empty value. Use `LongText` for long values such as descriptions.
- `RouteChildPage` and `usePageBreadcrumb` for the way back; no `BackButton`.

## Baseline rules

1. Colors come only from semantic tokens: no `#xxx`, `rgb(` or fixed palette classes such as `bg-red-100`.
2. Icons come only from `lucide-react`.
3. A page, dialog or drawer has at most one primary button; each settings Card counts as its own.
4. "Create" sits only in the `PageHeader`; an empty list does not repeat it.
5. While a search or a filter is applied, "Clear filters" shows (`DataTable`'s `filtered` and `onClearFilters`).
6. Text too long for its table cell ends in an ellipsis and shows in full on hover (`truncate` plus `title`).
7. At 375 and 390 px wide the page never scrolls sideways, and every action a desktop offers works by touch.

## Run before delivering

```bash
pnpm lint
node .agents/skills/nocobase-app-development/scripts/check-ui-components.mjs client
```

Run the whole `pnpm lint` once before delivering a frontend page, even though [other checks](frontend-dev.md#scoped-checks) are scoped to the changed files: it runs oxlint and then the component check on business pages under `client/pages/` and local packages under `packages/*/client/`. The second command checks the whole of `client/`. Fix every finding, then go through the three page sections above for each page you built. Before delivering, check every page against the Must rules in [the frontend rules](ui-rules.md), which is how the delivery is judged; name any rule the user asked you to depart from.
