# Component selection and source review

Apply the order at the top of [the UI baseline](ui-baseline.md) to application and plugin UI before writing interaction code; [section 3 of `styling.md`](references/styling.md#3-use-shadcn) has the commands. What each step means for the source you write:

1. Reuse an existing business component or supported NocoBase composition that already provides the behavior, such as `DataTable`, `DatePicker` or a route overlay, or install the UI Library item that does. Inspect its source and reuse its underlying shadcn primitives. A plugin uses its own components or public exports, never private host imports.
2. Otherwise reuse the owning package's installed shadcn primitive. Inspect its actual API and variants instead of rebuilding the interaction to match a screenshot.
3. If the primitive is missing, add it from the configured registry: missing installation is not a reason to hand-write a substitute ([section 1 of `shadcn.md`](references/shadcn.md#1-what-the-template-ships-and-how-to-add-the-rest); plugins use their component generation instructions).
4. Compose a business-specific component from those primitives when needed. Implement a custom primitive only when existing components and composition cannot provide the required behavior, or an explicit user instruction requires it. Record the gap, alternatives considered, owner, scope and behavior to verify. Keep reasonable semantic HTML for document structure; a `main`, `form`, `label`, navigation link or layout container does not need a shadcn replacement.

A UI reference authorizes its visual requirements, not an automatic replacement of the component foundation. For example, implement a blue rounded action with `Button` tokens/variants; do not create a second button interaction. A custom wrapper's name does not prove reuse: follow its imports to the primitive. Preserve a confirmed native/specialized interaction when justified; do not force an unrelated shadcn widget onto it.

## Record and verify the source

In the design's component list, record the business component/primitive, its actual source file or public import, whether it is reused/added/composed/custom, and any custom justification. Cover the changed interactive elements, including those hidden inside local wrappers. For a quick change, keep this evidence in the delivery report instead of creating a design dossier.

Before delivery, compare that list with the implementation. Check the buttons, inputs, selection controls, overlays and other interactions that changed; inspect newly added wrappers too. Unjustified duplicates break N1 in [the rules](ui-rules.md) even if they look correct. For a custom/native exception, verify the claimed gap, its scope, keyboard/focus behavior, disabled/pending states and theme integration as applicable. A comment explains an exception; it does not approve it or prove accessibility.

## Run the targeted check

Run the packaged [component checker](../../scripts/check-ui-components.mjs) on changed application/plugin client source before delivery, alongside the [scoped checks](frontend-dev.md#scoped-checks). In an application created from the Default template, `pnpm lint` already runs it on the business pages under `client/pages/` and local packages under `packages/*/client/`. Newly generated plugins with client code also run it through their own `pnpm lint` and `pnpm check`. Run it by hand for other files, such as shared components under `client/components/`. From an installed App root:

```bash
# Paths after --root are relative to that package, not the shell's current directory.
node .agents/skills/nocobase-app-development/scripts/check-ui-components.mjs --root . client/pages/customers.tsx client/components/customer-form.tsx
node .agents/skills/nocobase-app-development/scripts/check-ui-components.mjs --root packages/my-plugin client/pages/customers.tsx
```

Without file arguments it scans that package's `client/`, apart from the `client/components/ui/` primitives and test, story and generated files. In a NocoBase source checkout, use `packages/app/app-skills/skills/nocobase-app-development/scripts/check-ui-components.mjs` and set `--root` to the owning template or plugin. Scan each changed package separately; do not pass a workspace root as if it were an App. Pass existing files or directories, not globs or deleted files. Recheck a composed component's implementation when only its call site changed and its source has not yet been reviewed.

It reports, by rule id in [the rules](ui-rules.md):

- **N1**: native buttons, visible inputs, selects, textareas, dialogs, summaries, literal widget roles and clickable non-interactive elements, wherever they are written outside the primitive directory. The checker also flags repeated records rendered without `DataTable` and hand-written forms outside `FeedbackForm`.
- **F1–F5**: hard-coded colors, arbitrary font size, spacing, radius and shadow values, and icons from a library other than `lucide-react`.
- **T1.4**: the `Badge` primitive used directly on a business page under `pages/` and compact status labels styled with color classes. Use `StatusBadge`.
- **V1**: a native `required` or `pattern` on an input.
- **I10**: a native `date` or `datetime-local` input, including an `Input` or `InputGroupInput` given that `type`; use the application's `DatePicker` ([Dates in `form.md`](references/form.md#dates)), keeping the time of a `datetime-local` with an `Input type='time'` beside it. A component merely named `DatePicker` passes: review its source for the `Calendar` composition.
- **T1.5**: an actions column (`id: 'actions'`) with a visible header, pinned, or rendering a `Button`, link or `DropdownMenu` outside `RowActions`. Show an action outside the menu through `RowActions`' `exposed`, not past the checker.
- **T3.9**: a form that can be left with unsaved input without asking: a plain `<form>` where React Hook Form, a route overlay or `RouteChildPage` is used, a `FeedbackForm` without `values` and `savedValues`, a route overlay whose `dirty` reads a draft or saved flag, or an `OwnDiscardQuestion` without a `useNavigationGuard` reading the unsaved state.

[How the UI component check decides](../../scripts/check-ui-components.md) gives the exact conditions, what each check permits and what it cannot see.

For a necessary native adapter, place a specific `ui-component-exception:` comment on the line immediately before **one** flagged opening element. Explain the unmet behavior and refer to a durable decision when needed. For example, after confirming that the installed component cannot expose the required browser capability:

```tsx
{
  /* ui-component-exception: Browser directory picker adapter; see docs/ui/pages/import.md */
}
<input type='file' />;
```

Inside a JavaScript expression, use a `// ui-component-exception: ...` comment instead. This is a marker example, not a complete directory-picker implementation. Only whitespace may separate the comment (or its JSX expression's closing brace) from the opening element on the next line; an intervening component, wrapper or expression makes the marker stale. Comment-like text rendered in JSX is not an exception marker. The script prints accepted exceptions for review and rejects stale, empty or placeholder markers. A pinned actions column of a wide table takes a marker naming why its actions are otherwise out of reach. No marker waives the T3.9 findings. Do not add markers just to clear findings or move business controls into `components/ui/` to hide them.

Exit codes are `0` for no unhandled findings, `1` for findings requiring correction or a justified exception, and `2` for an incomplete scan (missing dependency/path, invalid arguments or parse failure). Record the command, scanned scope, findings, exceptions and review outcome in the delivery report. A zero-file scan is not evidence for business code; a failed or unavailable scan is Not verified.

This is a targeted check, not a proof that every interaction uses shadcn: aliases, re-export chains, dynamic components and spread props are left to the source review, and it does not validate component APIs, visual fidelity or browser behavior.
