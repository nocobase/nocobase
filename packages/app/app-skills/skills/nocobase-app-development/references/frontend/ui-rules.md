# Frontend rules: what a delivered page is judged by

This is the one list of frontend rules, for self-review before delivery, code review and quality checks. Build pages from [the UI baseline](ui-baseline.md) and the [UI reference](../../assets/ui-reference/INDEX.md); this file says how the result is judged. Rule ids are stable: reviews and reports name them.

**The user's request comes first.** These rules are the default and the review standard, not a lock. When the user explicitly asks for something different ("no page header on this page"), do what they ask and name the rule you departed from, and why, in the delivery notes. A departure the user asked for is an authorized exception, not a failure.

What the template components and the UI reference already do is not repeated here as a rule: use them and it holds. A dialog or drawer, for example, stays open while its form is saving (the components see to it, T3.5), and lists keep their search, filters, sort and page in the URL (`DataTable` with `useTableUrlState`).

## Must (25)

A failed Must fails the delivery. "Lint" and "checker" are checked by `pnpm lint` and `scripts/check-ui-components.mjs`; "browser" means checking the running page at 1440 and 390 px wide; "review" means reading the code.

| Id    | Rule                                                                                                                                                                                    | Checked by       | Shown in                                    |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ------------------------------------------- |
| F1    | Colors come only from semantic tokens: no `#xxx`, `rgb(`/`hsl(` or fixed palette classes such as `bg-red-100`                                                                           | checker          | every page                                  |
| F5    | Icons come only from `lucide-react`                                                                                                                                                     | checker          | every page                                  |
| L1    | A business page is `PageContainer` with a `PageHeader` (title, a one-sentence description, page actions)                                                                                | review           | `list.tsx`, `detail-page.tsx`               |
| L2    | A page, dialog or drawer has at most one primary button; each settings Card counts as its own view                                                                                      | review           | `form-dialog.tsx`, `settings.tsx`           |
| L7    | "Create" sits only in the `PageHeader`; an empty list does not repeat it                                                                                                                | browser          | `list.tsx`                                  |
| T1.2  | While a search or filter is applied, the applied condition is visible and can be cleared; several conditions clear in one step ("Clear filters")                                        | browser          | `list.tsx` (`filtered`, `onClearFilters`)   |
| T1.3  | A list's first column is the record's name or number and opens its detail (`RecordLink`)                                                                                                | browser          | `list.tsx`                                  |
| T1.4  | Enumerated values (status, type) show as text in a `StatusBadge` with a tone; never `Badge` directly, never color alone                                                                 | checker          | `status-badge.tsx`                          |
| T1.5  | A row's actions sit in one "⋮" menu at the end of the row (`RowActions`); the first column opening the record is not a row action                                                       | checker          | `list.tsx`                                  |
| T1.6  | Dates and times are formatted for the interface language; numbers are right-aligned with thousands separators                                                                           | browser          | `list.tsx`, `model.ts`                      |
| T1.9  | A list shows its loading, empty, no-results and failed states (`DataTable`'s `listState`, `ListFeedback`)                                                                               | browser          | `list.tsx`                                  |
| T1.11 | Table text too long for its cell ends in an ellipsis and shows in full on hover                                                                                                         | browser          | `list.tsx` (`truncate` + `title`)           |
| T2.4  | An empty field value shows a muted "—"                                                                                                                                                  | browser          | `fields.tsx`                                |
| T3.2  | Labels sit above inputs; a required field has a `*` after its label, drawn by `<FieldLabel required>` or `RequiredMark`, never by hand                                                  | browser          | `form-dialog.tsx`                           |
| T3.6  | Field errors, the server's included, show under their fields; other failures show above the form, which stays open with the input kept                                                  | browser          | `form-dialog.tsx` (`FeedbackForm`)          |
| T3.9  | Leaving a form with unsaved changes asks first, by every way out (Cancel, ×, Esc, backdrop, back, links)                                                                                | browser          | `form-dialog.tsx` (`values`, `savedValues`) |
| I2    | Deleting, disabling, revoking and other destructive actions ask in an `AlertDialog` first                                                                                               | browser          | `status-flow.tsx`                           |
| I10   | Dates are picked with the `DatePicker`, never a native `type='date'` input                                                                                                              | checker          | `form-dialog.tsx`                           |
| C1    | Every visible word has a translation in every language the application offers                                                                                                           | lint, test       | `locales.ts`                                |
| A5    | Text contrast against its background is at least 3:1 in every theme (4.5:1, WCAG AA, is recommended)                                                                                    | browser          | semantic tokens                             |
| M1.2  | No page scrolls sideways at 375 and 390 px                                                                                                                                              | browser          | every page                                  |
| N1    | Business pages use template and `#components/ui/*` controls, never native `button`, `input`, `select`, `textarea`, `dialog`, `summary` or a clickable `div`                             | checker          | every page                                  |
| V1    | Validation messages follow the interface language and show under their field; never the browser's own message (no native `required` or `pattern` on inputs)                             | checker, browser | `form-dialog.tsx`                           |
| M3.2  | Everything the desktop page does works on a phone by touch: search, filters, sort, paging, create, edit, row and status actions; nothing needs hover, double-click, right-click or drag | browser          | `list.tsx` (header sort, Filters sheet)     |
| M6.5  | A form can be filled and submitted on a phone: its submit button stays reachable and the keyboard covers neither the current field nor the footer                                       | browser          | `form-dialog.tsx` (`RouteDialog` footer)    |

N1 also means: a component the UI Library already has is installed and used, not written again (checked in review; [the UI baseline](ui-baseline.md) gives the order). A module page's tabs, for example, are the standard line tabs: `<Tabs>` with `<TabsList variant='line'>` and `<TabsTrigger>`, inside `<div className='-mx-1 max-w-full overflow-x-auto px-1'>` so they scroll sideways on a phone, never a hand-made link bar with `border-b-2 border-primary`.

Also enforced by the checker, without being Must rules: no arbitrary font size, spacing, radius or shadow values such as `text-[13px]`, `p-[7px]` or `rounded-[5px]` (F2, F3, F4).

## Should: checked by the quality module (26)

A failed Should is reported as a suggestion, not a failure.

- **L5** Page actions on the right of the `PageHeader`, a record's actions with that record, bulk actions only once records are selected.
- **T1.7** A list's search, filters, sort and page are in the URL and survive a refresh and going back.
- **T1.10** A list that shows only part of the matching records says so.
- **T2.2** A drawer or detail page shows the record's name at the top, with its actions in one fixed place.
- **T2.3** A detail opens directly from its URL, and a refresh shows the same record.
- **T3.7** After a successful save the dialog closes, the related data updates and a toast states the result.
- **T3.8** An edit form loads the record's latest data before filling its fields.
- **T5.4** A dashboard shows loading skeletons, an error with Retry and, per card, a "no data yet" state.
- **I6** A detail page or detail drawer has its own URL (create and edit dialogs need not).
- **I7** Actions the user may not take are hidden; actions unavailable for now are disabled with the reason.
- **R1** Edits and deletes work from the record's latest data, never from a stale copy.
- **R2** After a successful write the current view shows the returned data at once, then related views refresh.
- **R3** A record deleted meanwhile is reported as such, with a way back, and no Retry.
- **S7** Loading, failure, retry and route changes do not shift the layout, drop navigation or lose input.
- **A6** When the focused element goes away, focus moves to a sensible place.
- **A7** Text inputs handle input methods (Chinese IME), typing character by character and editing in the middle.
- **M1.1** On a phone the first screen shows the start of the main content. `PageHeader` keeps page actions on the right of the title on every viewport (with the description full-width underneath below `sm`); header action buttons collapse to 32×32 icon-only buttons (`max-sm:sr-only` label) below `sm` so they never wrap beneath the description.
- **M1.3** One vertical scroll per view on a phone.
- **M1.6** Text keeps its size; long words, emails and URLs wrap. A narrow screen changes the layout, not the type: buttons, list items, tree nodes, menus and picker triggers stay `text-sm`, with no `text-base`, `max-md:text-base` or `max-sm:text-base` on them (the `Input` and `Textarea` primitives already use `text-base md:text-sm` against iOS zoom).
- **M1.8** Rotating or resizing keeps the route, scroll, selection, open overlay and input.
- **M2.4** Returning from a detail restores the list's scroll position.
- **M6.2** Inputs ask for the right keyboard (`type='email'`, `inputMode='decimal'`, …).
- **M6.3** After a failed submit the first invalid field is focused and in view above the keyboard.
- **M8.1** Tap targets are at least 24×24 px with room around them (WCAG 2.5.8). The standard controls already meet it at their default sizes, in the default and the compact theme: do not enlarge `Button`, `Input`, `InputGroup`, `ToggleGroup` or a pager to `h-10`, `h-11` or `h-14` (or `size-11`, `min-h-11`) on a phone; give list rows `min-h-8` or `min-h-9`. Only the close button the `Dialog` and `Sheet` primitives draw keeps its larger phone size.
- **M8.3** Gestures do not fight page scrolling or the browser's back gesture.
- **M8.6** Chinese and English copy both fit without cutting words.

## Should: suggestions (21)

- **L3** The page title matches its menu name and is a noun.
- **L8** A count beside a menu entry is what waits on the viewer, never a total.
- **T1.1** The search box's placeholder says which fields it searches.
- **T1.8** Date, number and name columns can be sorted.
- **T1.13** Phone lists (`< 768px`) keep search and filters on one single row: the search input (or primary time-range selector when there is no search) fills the remaining width (`min-w-0 flex-1`), followed by one outline icon Filters button (`size='icon'`, `FilterIcon` with a circular primary badge showing the active filter count) that opens a bottom `Sheet`/`Drawer` holding labeled full-width filter controls and the Clear filters button inside the sheet (never wrapping filter controls or an inline Clear button onto extra toolbar rows while results show). Keep the `DataTable` scrolling sideways inside its own frame; pass `renderCard` only when the business explicitly needs a card layout.
- **T2.5** A record's particulars can be edited in place.
- **T3.3** Validate on submit, not while typing; after a failed submit, re-check as fields change.
- **I5** Search runs as typing pauses (about 300 ms), without Enter.
- **R4** Application business pages omit a pure re-read Refresh button; non-form System settings pages (lists, directories, logs, dashboards and diagnostics) place one standard outline icon Refresh button (`size='icon'`, `RefreshCw`, `TooltipContent side='bottom'`, `focusableWhenDisabled`) at the far right of `PageHeader` actions, never in a filter toolbar or on unsaved-draft configuration forms.
- **C2** One word for one concept across the application.
- **C3** Button labels are short verbs naming what happens ("Save", "Delete customer").
- **C5** A description is one sentence; a toast is about 12 English words (20 Chinese characters) besides the record name.
- **C6** Copy about a record names it (`Deleted customer “Zhang San”`).
- **C7** Dialog titles are "verb + object", the same verb as the button that opens them.
- **A1** Icon buttons have an accessible name, and a tooltip when they act on their own.
- **A8** Informational messages do not use alert semantics.
- **M1.5** No extra horizontal padding inside full-width regions on phones.
- **M1.7** Sticky regions together take at most about a quarter of the phone screen.
- **M7.2** On a phone, at most one overlay plus one confirmation on top of a page.
- **M9.1** Phone lists stay paginated.
- **M9.3** List images are fixed-ratio thumbnails.
