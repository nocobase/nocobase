# Forms and validation

Forms use react-hook-form, zod 4 and `@hookform/resolvers/zod`, the `Field` family from `#components/ui/field` for structure, and the input components in `#components/ui/` for controls. The template ships `field`, `input`, `textarea`, `select`, `checkbox`, `switch`, `radio-group`, `combobox` and the other common controls; check `client/components/ui/` and add a missing one, such as `calendar`, as [`shadcn.md`](shadcn.md#1-what-the-template-ships-and-how-to-add-the-rest) describes. The layout of these components is in the skill's [`rules/forms.md`](../shadcn/rules/forms.md); this document covers binding them to react-hook-form and zod. The create and edit dialog to copy is [`form-dialog.tsx`](../../../assets/ui-reference/client/pages/ui-reference/form-dialog.tsx) in the UI reference; what a form is judged by is in [the rules](../ui-rules.md).

- A form component handles only fields, validation and submission; the title, the buttons, and opening and closing belong to the container (`RouteDialog`, a page, a settings card). Creating and editing share one form component.
- Put the form component in the feature folder (`client/pages/<feature>/<feature>-form.tsx`); move it to `client/components/` only when several features use it.
- `client/components/ui/` does not have shadcn's old `form` component (`FormField`, `FormItem`, `FormMessage`). Do not add it; use the `Field` family throughout.

## Submission lock and retry identity

All submission entries use one `useSubmission` controller from `@nocobase/app-client`, and validation runs inside `submission.run`, so a second click waits for it. Pass its key to the standard Repository mutation or to a custom action that implements the transaction receipt adapter (as the `Idempotency-Key` header in `form-dialog.tsx`). Keep uncertain operations across retries and distinguish a deliberate new operation after success. Follow [submission protection](../../submission.md) for the complete protocol and upgrade boundary; disabling the button or `isSubmitting` alone do not provide this contract.

## FeedbackForm

Use `FeedbackForm` from `#components/feedback-form` in place of a native `<form>`. The Default template preinstalls this UI Library source and merges its English and Chinese resources; another application installing it adds the translation keys listed in the registry item's docs and component README. It keeps the caller's input and upload state, renders safe field and form errors, and scrolls to and focuses the first editable error in layout order. [`form-dialog.tsx`](../../../assets/ui-reference/client/pages/ui-reference/form-dialog.tsx) is the whole pattern: create and edit as child routes rendering the form in a `RouteDialog` ([`overlay.md`](overlay.md#1-choosing-an-overlay) says when).

- **Props**: `id={formId}` (from `useId()`, unique even when an edit dialog stacks on a drawer, and the prefix of field ids), `values` (the current values, `form.getValues`) and `savedValues` (what is saved: the stored record as the form shows it, or the blank values; keep it in `useState` for the mount), `submitting={submission.submitting}`, `error`, `errorContent`, `validationErrors` and an async `onSubmit` that calls `event.preventDefault()` and awaits the save. With `values` and `savedValues`, every way out of a route overlay or `RouteChildPage` asks "Discard changes?" by itself and the overlay stays open while the save runs: render no `DiscardGuard` and write no `beforeClose` ([section 2.5 of `overlay.md`](overlay.md#25-saving-unsaved-changes-and-beforeclose) is the behavior).
- With React Hook Form, set `shouldFocusError: false` in `useForm` and pass `validationErrors={form.formState.errors}`; keep the resolver or rules, `Controller`, messages and default values. `formFeedbackErrors()` adapts nested errors for a custom headless consumer.
- Native controls declare the exact submitted `name`; custom triggers declare `data-field-path`. Keep field refs on the real focusable control, and keep the editor mounted on failure; `form-dialog.tsx` wraps the fields in `<fieldset disabled={submission.submitting}>`.
- Return the submission promise to the boundary, or pass the caught request error through `error` (clear it on the next submission). Put trusted status-specific copy and a session-expired sign-in action in `errorContent` (each kind of error: [`api.md`](api.md)); `form-dialog.tsx` puts its "save uncertain" copy there while `submission.pending` is true. There is no separate submission alert. Never pass raw server content there or render an `Error.message`, a server violation description or a stack as user copy.
- Map business errors to their field: `form.setError('name', { message })`, or throw the structured failure to `FeedbackForm`. `fieldMessage(violation, error)` maps a known `reason`/`domain` to trusted translated copy; unknown violations use safe generic copy. Unknown and inaccessible paths keep safe form-level copy; give group entries an accessible name with `aria-labelledby`.
- **Footer**: in a `RouteDialog`, the submit button sits in the dialog's `footer`, outside the `<form>`: a `PendingButton` with `type='submit' form={formId}`, `busy={submission.submitting}` and a `pendingLabel` (disabled too while an upload runs), beside a `CancelButton disabled={submission.submitting}` (outline, calling `useRouteOverlay().close`). Enter in an input still submits; while the button is disabled, it does not.
- **On success**, announce the write with the returned record (`announceDataChange({ scopes, results })`, see [`api.md`](api.md)) so an open detail shows the new values and lists read again, show a success toast naming the record, then `navigate({ pathname: '..', search: location.search })` inside `onSubmit`.
- **On failure** the dialog stays open with the input kept (T3.6 in [the rules](../ui-rules.md)).
- An edit form renders only after the latest record arrives ([below](#default-values-are-read-only-on-mount)), with `Loading` in the same `RouteDialog` until then; a 404 means the record was deleted, so the container replaces the form with a notice and only "Close".

### Errors in regions that are not mounted

For unmounted tabs, nested collapses, virtualized or repeated rows and extension components, create one `FormFeedback` controller per mounted form and pass it as `feedback`. Register descriptors from an always-mounted layout owner, outside conditionally mounted editors. A descriptor supplies a stable `id`, the current submitted `path()`, `value()`, a persistent layout `anchor()`, the real focusable `control()`, and optional trusted `label()`, `accessible()` and `editable()`. `accessible` expresses current permission and business visibility, independently of collapsed layout. `reveal()` opens enclosing regions from outside in and resolves only after the editor mounts; the controller then checks access again and focuses once. A field with no usable focus target falls back to the keyboard-accessible form message.

```tsx
const [feedback] = useState(() => new FormFeedback({ messages }));
// Register from the layout owner; refs/getters read the latest committed row and access.
useEffect(
  () =>
    feedback.register({
      id: rowKey,
      path: () =>
        `items.${rowsRef.current.findIndex((row) => row.key === rowKey)}.name`,
      value: () => rowsRef.current.find((row) => row.key === rowKey)?.name,
      label: () => t('equipment.name'),
      anchor: () => rowAnchor.current,
      control: () => nameInput.current,
      accessible: () =>
        accessRef.current.canEditEquipment && !visibilityRef.current.hidden,
      editable: () => !pendingRef.current,
      reveal: async () => {
        await openTab();
        await openSectionAndWaitForMount();
      },
    }),
  [feedback, rowKey, t],
);
```

Keep descriptors stable while requests are pending; getters read live data. Use a stable row key, never the array index, as identity. `FeedbackForm` captures a submission attempt by itself; a headless form calls `begin()` immediately before validation and the request, passes that attempt to `invalid()` or `failure()`, then `focus(messageRef.current)` (the optional third `focus` callback can mount a fallback message). Paths are normalized and mapped through the submitted snapshot, so reordering does not move an error to another row; deleted rows, replaced descriptors, changed values and superseded responses receive no old errors. Call `clear(fieldId)` on custom value changes (bubbled input and change events clear a registered control) and `clear()` after success if the form stays open. The controller never resets values, uploads, navigation or business rules. Do not register permission-hidden fields as accessible; native discovery excludes hidden DOM and does not guess which tab or permission to open. Existing applications follow the [source upgrade checklist](../../../../nocobase-app-upgrade/references/form-feedback-upgrade.md); dependency updates do not rewrite their copied forms.

## Key points

### Schema inside the component

Validation messages are translated, and `t` is only available inside a component, so create the schema with `useMemo(() => z.object({ ... }), [t])`; it is rebuilt when the language changes. Do not put the schema at module top level or hard-code text in it. Without zod, each rule goes in `Controller`'s `rules.validate`, returning a translated message or `true`, as `form-dialog.tsx` does. Never a native `required` or `pattern` on an input: the browser's message does not follow the interface language (V1 in [the rules](../ui-rules.md)).

### Do not pass generics to useForm

- Write `useForm({ resolver: zodResolver(schema), defaultValues: { ... } })`; the types are inferred from the resolver and the default values.
- With `default()`, `transform()`, `coerce` or similar, the input and output types differ and `useForm<z.infer<typeof schema>>` fails to compile. When you need explicit types, write `useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>`.
- The values `handleSubmit` passes have the output type (trimmed, defaults filled in, transformed).
- An array literal default is inferred as `string[]`, which does not match `z.array(z.enum(...))`; keep the literal type with `satisfies`: `['email'] satisfies NotifyChannel[]`.
- The input type of `z.literal(true)` is `true`, so a `false` default is an error; write "must be checked" as `z.boolean().refine((value) => value, t('...'))`.

### Field structure

- `Controller` wraps the field; `render` receives `field` (`value`, `onChange`, `onBlur`, `ref`, `name`) and `fieldState` (`invalid`, `error`).
- `Field` gets `data-invalid={fieldState.invalid}` and the control `aria-invalid={fieldState.invalid}`.
- `FieldLabel`'s `htmlFor` matches the control's `id`, prefixed with `formId` (`${formId}-name`). A required field sets `required` on `FieldLabel`, which adds [the required mark](#the-required-mark), and `aria-required='true'` on the control.
- Help text is a `FieldDescription` below the control. `<FieldError errors={[fieldState.error]} />` renders nothing without an error and has `role='alert'`.
- `field.ref` goes to a focusable element: `Input` and `Textarea` get it from `{...field}`; `SelectTrigger`, `Checkbox` and `Switch` need `ref={field.ref}`.

### The required mark

Every required field shows the same mark (T3.2), and only the shared component draws it; never write a `*` by hand.

| Property      | Rule                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------ |
| Position      | Always after the label text, vertically centered with it                                   |
| Symbol        | An ASCII `*`                                                                               |
| Color         | `text-destructive`                                                                         |
| Size, weight  | `text-xs` (12px), `font-normal` (400)                                                      |
| Gap           | `gap-1`, or `ms-1` after inline text: 3.6px in the Compact preset, 4px in the Spacious one |
| Accessibility | The mark is `aria-hidden='true'`; the control carries `aria-required='true'`               |
| Optional      | No mark                                                                                    |

- By default, set `required` on the label: `<FieldLabel htmlFor={id} required>{t('…')}</FieldLabel>`, or `<Label required>`. It sets the position and the gap, and it does not make the control required: validation and `aria-required` stay on the control.
- Where the field's name is not in a `Label` or `FieldLabel`, use `RequiredMark` from `@nocobase/app-client` after it, in a `flex items-center gap-1` row, or with `className='ms-1'` after inline text.
- An application created before `Label` had `required`, or one whose `label.tsx` was replaced by the registry's, does not compile with the prop: copy it from the template's `client/components/ui/label.tsx`, or put `RequiredMark` inside the label with `className='gap-1'` on the label.

### Optional text

Use `z.string().trim()` with an empty-string default (`project?.owner ?? ''`), not `undefined` or `null`, or the input switches between controlled and uncontrolled. On submit, send `values.owner || null`.

### Submitting

- `form.handleSubmit` validates every field and calls the callback only if they pass.
- A native `<form>` needs `noValidate` and `onSubmit={(event) => void onSubmit(event)}` (ESLint requires the `void`); `FeedbackForm` takes an async `onSubmit` directly.

### Default values are read only on mount

`defaultValues` is read only on the first render; later prop changes are ignored.

- Render an edit form only after the data arrives; do not render empty values first and `reset` later.
- To switch the same spot to another record, give the form `key={record.id}`; do not call `reset` in an effect.
- A `RouteDialog` unmounts its child route on close, so the next open starts fresh.

## Field types

| Control                        | Schema and default                                       | Binding                                                                                    | `aria-invalid` goes on | Structure                                                                                              |
| ------------------------------ | -------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------------------- | ------------------------------------------------------------------------------------------------------ |
| `Input`                        | `z.string()…`, `''`                                      | Spread `{...field}`                                                                        | `Input`                | `Field`                                                                                                |
| `Textarea`                     | `z.string()…`, `''`                                      | Spread `{...field}`                                                                        | `Textarea`             | `Field`                                                                                                |
| `Select`                       | `z.enum(OPTIONS)`, one of the options                    | `items`, `value`, `onValueChange` (check for `null`); `ref` and `onBlur` on the trigger    | `SelectTrigger`        | `Field`                                                                                                |
| Single `Checkbox`              | `z.boolean()`, `false`                                   | `checked`, `onCheckedChange`, `ref`, `onBlur`                                              | `Checkbox`             | `Field orientation='horizontal'`, control before the label                                             |
| `Checkbox` group               | `z.array(z.enum(OPTIONS)).min(1, …)`, an array           | Each item `checked={field.value.includes(item)}`; `onCheckedChange` computes the new array | Each `Checkbox`        | `FieldSet` + `FieldLegend variant='label'` + `FieldGroup data-slot='checkbox-group'`                   |
| `RadioGroup`                   | `z.enum(OPTIONS)`, one of the options                    | `value`, `onValueChange`, `onBlur` on `RadioGroup`                                         | Each `RadioGroupItem`  | `FieldSet` + `FieldLegend variant='label'`                                                             |
| `Switch`                       | `z.boolean()`, `false`                                   | `checked`, `onCheckedChange`, `ref`, `onBlur`                                              | `Switch`               | `Field orientation='horizontal'`; `FieldContent` holds the label and description, control on the right |
| Number (`Input type='number'`) | `z.string().trim()` with a `refine` that parses it, `''` | Spread `{...field}`; convert with `Number(…)` on submit                                    | `Input`                | `Field`; see "Numbers"                                                                                 |
| Related record (`Combobox`)    | `z.string()`, the id as a string, `''`                   | `value`, `onChange`, `onBlur` passed to a picker component                                 | The picker's input     | `Field`; see "Choosing a related record"                                                               |
| Date (`DatePicker`)            | see "Dates"                                              | `value`, `onChange`, `id`                                                                  | None                   | `Field`; `FieldError` below                                                                            |
| Files (`FileUploadField`)      | uploaded `FileRecord[]`, `[]`                            | `repository`, `value`, `onChange`; upload state through `onStatusChange`                   | None                   | `Field`; see "File uploads and attachments"                                                            |

### Input and Textarea

- Spread `{...field}`, then add `id` and `aria-invalid`; write input attributes as usual (`type='email'`, `autoComplete='off'`).
- A character count in `FieldDescription` comes from `field.value.length`.
- Prefixes and suffixes (icons, units, buttons) use `InputGroup`, `InputGroupInput`, `InputGroupTextarea` and `InputGroupAddon` from `#components/ui/input-group`; the control spreads `{...field}` the same way.

### Select

- Pass `items` (`{ value, label }[]`) so `SelectValue` shows the label, not the raw value, and render the `SelectItem`s inside a `SelectGroup`.
- `onValueChange` can pass `null`; check before calling `field.onChange`.
- `ref`, `onBlur`, `id` and `aria-invalid` go on `SelectTrigger`, which is `w-fit` by default; add `className='w-full'` in a form.

### Checkbox and Switch

- They are built on Base UI: the controlled prop is `checked`, and the callback is `onCheckedChange(checked, eventDetails)`; write `(checked) => field.onChange(checked)`.
- They render a `span` with `role='checkbox'` (or `switch`) plus a hidden `input` that receives the `id`, so `FieldLabel htmlFor` works and clicking the label toggles the control.
- `ref={field.ref}` goes on the component and `onBlur={field.onBlur}` marks the field touched.
- A switch that takes effect as soon as it is toggled is not part of a form: call the endpoint in `onCheckedChange`, show the value being saved and disable it while the request runs, confirm with a toast, and on failure show the error and return to the saved value.

### Checkbox group

- The value is an array; each option's `onCheckedChange` rebuilds it in option order (`OPTIONS.filter(...)`), so there are no duplicates or reordering.
- `FieldGroup data-slot='checkbox-group'` tightens the spacing; the outer `FieldSet`'s `FieldLegend` labels the group.
- The error belongs to the group: `data-invalid` on every `Field`, `aria-invalid` on every `Checkbox`, `FieldError` below the group, and `field.ref` on the first option only.

### RadioGroup

- `value` and `onValueChange` go on `RadioGroup`; each `RadioGroupItem` gets `value` and `id`, with a `FieldLabel htmlFor` beside it.
- `onValueChange` receives the item's `value` (typed `any`); with options from an `as const` array, pass `field.onChange` directly. Provide a default option.

### Numbers

Keep the form value a string, exactly what the input holds, and convert on submit: `z.coerce.number()` turns an empty input into `0`, and a `number` value cannot hold half-typed text.

- Schema: `z.string().trim().refine((value) => value === '' || Number.isFinite(Number(value)), t('…'))` for an optional number; add `.min(1, t('…'))` before the `refine` for a required one, and further `refine` calls for a range.
- Default: `record?.budget == null ? '' : String(record.budget)`.
- Control: `<Input {...field} type='number' inputMode='decimal' step='0.01' />`.
- Submit: `budget: values.budget === '' ? null : Number(values.budget)`.
- Display uses `Intl.NumberFormat` ([`i18n.md`](i18n.md)); table alignment is in [`table.md`](table.md).

### Choosing a related record

A field pointing at another record stores its id and shows its name; [`relation-picker.tsx`](../../../assets/ui-reference/client/pages/ui-reference/relation-picker.tsx) (`ProjectPicker`, and `ProjectsPicker` for several records as chips) is the pattern:

- The picker loads its options itself (see [`api.md`](api.md)) and maps them to `{ value: id, label: name }` items. A larger collection sends the typed text to the endpoint, debounced by about 300ms, and keeps the selected record (`{ id, name }`) in the items so an edit form shows its name at once. A list endpoint returns at most 100 records per page.
- It binds the id, not the item: `Combobox` receives the item the id names, and `onValueChange` hands `item?.value ?? ''` to the form; `itemToStringLabel` shows the name, `isItemEqualToValue` compares by id.
- While options load, the input is disabled with a loading placeholder; a failed load shows an inline error and "Retry" (none for 403).
- In the form: `z.string().min(1, t('…'))` for a required relation (plain `z.string()` for an optional one), default `record?.customerId ?? ''`, and `customerId: values.customerId === '' ? null : values.customerId` on submit.
- A small fixed set (fewer than about 15 records) can use `Select` with the same loaded `items`.

### File uploads and attachments

A file field is the preinstalled `file-component-ui` block under `client/extensions/nocobase-file-component-ui/`, not a native `<input type='file'>` or a hand-composed control. [`ui-library.md`](ui-library.md) lists the block and the alternatives (`attachment-list` for files outside a form). `FileUploadField` handles choosing, dropping, progress, retry, cancel, remove and the type and size limits; `FileList`, `FilePreviewField`, `FilePreviewDialog` and `FileThumbnail` show stored files. Read [`styling.md`](styling.md) before changing any of them; `form-dialog.tsx` (Attachments) and `project-uploads.tsx` show them in use.

- The block uploads through a `ClientFileRepository`: `const fileManager = useService(clientFileRepositoryManagerToken)` (`useService` from `@nocobase/app-client`, the token from `@nocobase/app-plugin-file/client`), then `useMemo(() => fileManager.repository('<resource>'), [fileManager])`, where `<resource>` is the business endpoint exposing `uploadOne` (for example `expenseAttachments` for `/api/expenseAttachments/uploadOne`). The application registers the file plugin in `client/plugins.ts`; a test rendering the field passes `plugins: [file()]`.
- Keep the uploaded records in form state and submit their ids: `<FileUploadField repository={repository} value={files} onChange={setFiles} multiple maxFiles={10} maxSize={10 * 1024 * 1024} accept={['application/pdf', 'image/png', 'image/jpeg']} />`. `accept` takes MIME types or extensions; follow the server's own limits.
- Uploads happen before submission. `onStatusChange={(status) => setUploadBlocked(status !== 'idle')}` blocks submission until uploads finish and failed items are retried or removed; the block reports `error` when any item fails, even while others upload. Uploading or removing an attachment changes the unsaved form; clear its dirty state only after the form saves or the user discards.
- Pass the server-returned `contentUrl` to preview components; a raw storage key is not a URL. If a detail endpoint omits it, build it in the data access layer from the file exposure's configured `accessPath`, the encoded record id, an optional extension and the application base path; do not assume `/uploads/<collection>/`. The file plugin's content route is public to anyone holding the URL and not protected by the resource Policy; content needing authentication needs its own route. Without `contentUrl`, the item cannot preview.
- Upload and preview errors arrive through `onError`; show them as the form's own localized message. The block's own words come from `labels` and the merged locale resources.

### Dates

A date field is the application's own `DatePicker` from `#components/date-picker`. shadcn has no `DatePicker` to install: its [Date Picker](https://ui.shadcn.com/docs/components/base/date-picker) is a `Popover` opened by a `Button` holding a `Calendar`, composed once by the application. A native `<input type='date'>` or `<Input type='date'>` is not a date picker, and `check-ui-components.mjs` reports both.

1. **Read the official example first.** Read `client/components/date-picker.tsx` if it exists, the installed `calendar`, `popover` and `button` sources, and `pnpm exec shadcn docs calendar popover button` for the project's base (`style` in `components.json`: `base-*` is Base UI, otherwise Radix), and the Date Picker page for that base, [Base UI](https://ui.shadcn.com/docs/components/base/date-picker) or [Radix](https://ui.shadcn.com/docs/components/radix/date-picker) (`shadcn docs date-picker` reports "not found": it is a composition). Base UI opens the popover with `<PopoverTrigger render={<Button … />}>`, Radix with `<PopoverTrigger asChild>`; do not mix them or write from memory.
2. **Reuse or compose it once.** If `client/components/date-picker.tsx` exists, check that it really composes `Calendar` in a `Popover` and reuse it. Otherwise add `calendar` (the template ships `popover` and `button`) as [`shadcn.md`](shadcn.md#1-what-the-template-ships-and-how-to-add-the-rest) describes, and copy the [tested composition](../../../assets/ui-reference/client/components/date-picker.tsx) to `client/components/date-picker.tsx`, checking its imports against the installed primitives. Never hand-write a calendar grid or popover positioning, import another package's private date picker, or fall back to a native date input.
3. **Reuse it on every page.** A page renders `<DatePicker id value onChange />` and converts at its boundary; it never composes `Calendar` and `Popover` again.
4. **Check it.** Run the component checker ([`component-selection.md`](../component-selection.md)) on the changed files and test as the [reference tests](../../../assets/ui-reference/tests/client/date-picker.test.tsx) do: picking, a loaded value, clearing, disabled, both languages, keyboard and focus return, and the submitted value in a time zone west and east of UTC.

The reference `DatePicker` takes `value: Date | undefined`, `onChange(date)`, `id` for the label, `disabled`, `placeholder`, `clearable` (a Clear action under the calendar) and an optional `date-fns` `locale`, defaulting to the interface language; extend its language mapping when you add a language. It accepts neither `ref` nor `aria-invalid`, so `FieldError` below it carries the error. The registry's `CalendarDayButton` does not attach its focus ref, so the composition passes a day button that does; without it, the arrow keys move the highlight while focus stays behind. A wrapper fixing a field's placeholder or locale stays thin.

- **A calendar date** (a due date, a birthday) travels as `'yyyy-MM-dd'`; the form can keep that string, as `form-dialog.tsx` does, and convert at the `DatePicker` boundary. Convert with `date-fns` `format(date, 'yyyy-MM-dd')` and `parseISO(value)` (local midnight); the reference's [`date-only.ts`](../../../assets/ui-reference/client/lib/date-only.ts) wraps them as `formatDateOnly` and `parseDateOnly`, which also read an empty or invalid value as no date. `new Date('2026-01-02')` reads UTC midnight, which shows as January 1 west of UTC, and `toISOString()` turns local midnight into the previous day east of UTC. A form holding a `Date` uses `z.date(t('…'))` for a required date or `z.date().optional()` with an `undefined` default.
- **A point in time** (`updatedAt`, a meeting start) travels as an ISO 8601 string with its offset: send `date.toISOString()`, parse with `new Date(value)`, display with `Intl.DateTimeFormat` ([`i18n.md`](i18n.md)).
- A date and time puts the `DatePicker` beside a shadcn `<Input type='time'>`, as the Date Picker page's Time Picker example does, combined into one value in the field's component. A month or week keeps its genuine input.

### Grouping and layout

`FieldGroup` spaces the fields and nests, `FieldSet` with `FieldLegend variant='label'` groups related controls and labels a Checkbox group or RadioGroup, `FieldSeparator` divides groups, `FieldContent` stacks the label, description and error beside a horizontal control, and `FieldTitle` is title text tied to no control; [`rules/forms.md`](../shadcn/rules/forms.md) and `pnpm exec shadcn docs field` show each. Ordinary fields use the default `vertical` orientation everywhere, settings pages included; only Checkbox, Switch and radio options use `horizontal`.

### Other controls

- The registry also has `NativeSelect`, `Slider`, `InputOTP`, `ToggleGroup` and more; the skill's forms rules say when each fits. Before wiring one into `Controller`, confirm the controlled prop and callback arguments with `pnpm exec shadcn docs <name>` and the written source: Base UI prop names often differ from Radix.
- A component missing from `client/components/ui/` is added as [`shadcn.md`](shadcn.md#1-what-the-template-ships-and-how-to-add-the-rest) describes, never written by hand.

## Validation timing, arrays, dependent fields and resetting

### Validation timing

Leave `mode` out of `useForm`: the default `'onSubmit'` validates only on submit, and after the first submission a field revalidates on every change (`reValidateMode: 'onChange'`), so a corrected error disappears at once. `'onTouched'`, `'onBlur'` and `'all'` validate on blur, and closing a dialog blurs its field, so an error flashes while the dialog closes; `'onChange'` shows an error before the user finishes typing.

### Array fields

[`master-detail.tsx`](../../../assets/ui-reference/client/pages/ui-reference/master-detail.tsx) edits lines with `useFieldArray`.

- `useFieldArray({ control: form.control, name: 'members' })` returns `fields`, `append`, `remove` and more. It manages only arrays of objects: wrap a string array as `{ email }` items and convert back on submit.
- Use `item.id` as the `key`, not `index`; otherwise removing a middle item shifts the inputs and errors after it.
- Each item has its own `Controller` named `` `members.${index}.email` ``. Inputs without a visible label get an `aria-label` naming the item ("Member 1 email").
- `append({ email: '' })` adds an item and focuses it; `remove(index)` removes one. An icon-only remove button needs an `aria-label`.
- Rules on the whole array (count, no duplicates) go on `z.array(...)`; the error is in `form.formState.errors.members?.root`, shown below the list.

### Dependent fields and steps

- **A field that depends on another** reads it with `useWatch({ control: form.control, name })` and renders only while it applies. Put the condition in the schema as a `refine` on the whole object with `path` naming the dependent field, so the error sits on it: `.refine((values) => !values.remind || z.email().safeParse(values.email).success, { error: t('…'), path: ['email'] })`. A hidden field keeps its value; drop it on submit when it does not apply.
- **Steps** keep one `useForm` for all steps, so Back loses nothing; render only the current step, validate it with `await form.trigger(['name', 'owner'])` before moving on, and submit once from the last step. [`wizard.tsx`](../../../assets/ui-reference/client/pages/ui-reference/wizard.tsx) adds a draft.

### Resetting the form

- `form.reset()` returns to the defaults and clears errors and the dirty state ("Discard changes", disabled while `formState.isDirty` is `false`).
- `form.reset(values)` makes the values the new defaults; use it when the form stays on the page after saving (settings cards, standalone pages).
- A dialog that closes after saving needs no reset. Do not reset in an effect based on props; remount with `key`.

## Common zod 4 patterns

| Need                       | Code                                                                                                                                        |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Required text              | `z.string().trim().min(1, t('...'))`                                                                                                        |
| Maximum length             | `.max(100, t('...', { max: 100 }))`                                                                                                         |
| Optional text              | `z.string().trim()`, default `''`, `value \|\| null` on submit                                                                              |
| Format                     | `z.string().regex(/^1\d{10}$/u, t('...'))`                                                                                                  |
| Required email             | `z.email(t('...'))`                                                                                                                         |
| Optional email             | `z.email(t('...')).or(z.literal(''))`                                                                                                       |
| Enum (Select, radio)       | `z.enum(STATUSES)`, with `STATUSES` declared `as const`                                                                                     |
| Optional number            | `z.string().trim().refine((v) => v === '' \|\| Number.isFinite(Number(v)), t('...'))`, default `''`, `Number(v)` on submit                  |
| Boolean (Checkbox, Switch) | `z.boolean()`                                                                                                                               |
| Must be checked            | `z.boolean().refine((value) => value, t('...'))`; not `z.literal(true)` (a `false` default is a type error)                                 |
| Multi-select, at least one | `z.array(z.enum(OPTIONS)).min(1, t('...'))`                                                                                                 |
| Array of objects           | `z.array(z.object({ email: z.email(t('...')) })).max(10, t('...', { max: 10 }))`                                                            |
| Rule on the whole array    | `z.array(...).refine((list) => ..., t('...'))`; the error is in `errors.<field>.root`                                                       |
| Comparing two fields       | `z.object({ ... }).refine((v) => v.password === v.confirm, { error: t('...'), path: ['confirm'] })`; the error shows on the `confirm` field |

- Pass the message as the argument (a string), or as `error` in the params object.
- Do not use v3 patterns: `required_error` and `invalid_type_error` are removed; `z.string().email()` is deprecated in favor of `z.email()`; `message` in the params object is deprecated in favor of `error`.

## Where forms go

- A short create or edit form is usually a `RouteDialog` child route ([`overlay.md`](overlay.md#1-choosing-an-overlay), `form-dialog.tsx`).
- A longer form, with groups or steps, is its own page: a covering `RouteChildPage` ([`child-routes.md`](child-routes.md)) when opened from a page the user returns to, otherwise a standalone page ([`page.md`](page.md)). A form page declared as a child route without `RouteChildPage` renders below the parent's content. A form page opened from several pages is declared under each through one function taking an owner, as a record's page is in [`child-routes.md`](child-routes.md), and returns `RouteChildPage` under each. On success, announce the write, then `navigate(…, { replace: true })` back to the list or on to the record; Cancel navigates back with `replace` too.
- Unsaved changes on an ordinary page, outside a route overlay or `RouteChildPage` (which ask by themselves) and outside `FeedbackForm`'s `savedValues`: the router is a declarative `BrowserRouter`, so React Router's `useBlocker` is unavailable; register the leave decision with `useNavigationGuard` from `@nocobase/app-client` (provided by `AppClientProviders`), answering synchronously or with a Promise resolved after an in-page confirmation, and keep a `beforeunload` listener only while dirty or submitting. Closing an overlay is navigation, so ×, Esc, the backdrop, Cancel and back all reach the guard.
- A settings page gives each Card its own form and Save; see [`settings.tsx`](../../../assets/ui-reference/client/pages/ui-reference/settings.tsx).
