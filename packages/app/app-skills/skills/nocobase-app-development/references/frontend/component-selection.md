# Component selection and source review

Apply this order to application and plugin UI before writing interaction code:

1. Reuse an existing business component or supported NocoBase composition that already provides the behavior, such as `DataTable`, `DatePicker` or a route overlay. Inspect its source and reuse its underlying shadcn primitives. A plugin uses its own components or public exports, never private host imports.
2. Reuse the owning package's installed shadcn primitive. Inspect its actual API and variants instead of rebuilding the interaction to match a screenshot.
3. If the primitive is missing, add it from the configured registry using the owning Skill's commands. Missing installation is not a reason to hand-write a substitute. Follow [the shadcn adapter](references/shadcn.md); plugins use their component generation instructions.
4. Compose a business-specific component from those primitives when needed. Implement a custom primitive only when existing components and composition cannot provide the required behavior, or an explicit user instruction requires it. Record the gap, alternatives considered, owner, scope and behavior to verify. Keep reasonable semantic HTML for document structure; a `main`, `form`, `label`, navigation link or layout container does not need a shadcn replacement.

A UI reference authorizes its visual requirements, not an automatic replacement of the component foundation. For example, implement a blue rounded action with `Button` tokens/variants; do not create a second button interaction. A custom wrapper's name does not prove reuse: follow its imports to the primitive. Preserve a confirmed native/specialized interaction when justified; do not force an unrelated shadcn widget onto it.

## Record and verify the source

In the design's component list, record the business component/primitive, its actual source file or public import, whether it is reused/added/composed/custom, and any custom justification. Cover the changed interactive elements, including those hidden inside local wrappers. For a quick change, keep this evidence in the delivery report instead of creating a design dossier.

Before delivery, compare that list with the implementation. Check the buttons, inputs, selection controls, overlays and other interactions that changed; inspect newly added wrappers too. Unjustified duplicates break N1 in [the rules](ui-rules.md) even if they look correct. For a custom/native exception, verify the claimed gap, its scope, keyboard/focus behavior, disabled/pending states and theme integration as applicable. A comment explains an exception; it does not approve it or prove accessibility.

## Run the targeted check

Run the packaged [component checker](../../scripts/check-ui-components.mjs) on changed application/plugin client source before delivery, alongside lint and the existing tests. It uses the syntax parser installed with the Skills package and reads client files without changing them. From an installed App root:

```bash
# Paths after --root are relative to that package, not the shell's current directory.
node .agents/skills/nocobase-app-development/scripts/check-ui-components.mjs --root . client/pages/customers.tsx client/components/customer-form.tsx
node .agents/skills/nocobase-app-development/scripts/check-ui-components.mjs --root packages/my-plugin client/pages/customers.tsx
```

Without file arguments it scans that package's `client/`. In a NocoBase source checkout, use `packages/app/app-skills/skills/nocobase-app-development/scripts/check-ui-components.mjs` and set `--root` to the owning template or plugin. Scan each changed package separately; do not pass a workspace root as if it were an App. Pass existing files or directories, not globs or deleted files. Recheck a composed component's implementation when only its call site changed and its source has not yet been reviewed.

The checker finds native buttons, visible inputs, selects, textareas, dialogs, summaries, literal widget roles, and selected clickable non-interactive elements. It skips the standard package-local `client/components/ui/` primitive implementation, test/story/fixture files, generated/vendor/output directories and symlinks. It permits hidden inputs, ordinary semantic layout and a native element passed directly to `render` on an imported local shadcn primitive. Compositions outside the primitive directory are still scanned; merely importing `Button` does not exempt other raw buttons in that file. It also guards unsaved input (T3.9 in [the rules](ui-rules.md)). It reports a plain `<form>` in a file that uses React Hook Form, a route overlay or `RouteChildPage` (except `role='search'`); a `FeedbackForm` without `values` and `savedValues` in a route overlay or `RouteChildPage` file, or with React Hook Form elsewhere; a `RouteDialog` or `RouteDrawer` whose `dirty` reads a draft, storage or saved flag; and an `OwnDiscardQuestion` in a file with no `useNavigationGuard` from `@nocobase/app-client` reading an unsaved state (`dirty`, `unsaved`, `changed`; a guard that only blocks while a save runs does not count). A tool form on a page of its own is left alone, and so is a form whose file asks its own question: a guard reading its unsaved state, the application's `use…Leave` hook, or a `beforeClose` reading it. A question covers only the forms of the component that asks it, of a component in the same file rendering it, or of a component calling a same-file hook that asks. The checker judges a guard by the code identifiers it reads in the same file, never comments or strings, and has no types: a guard reading an identifier named like `dirty` passes even when it never asks, props spread from an object it cannot see are reported as unconfirmed, and a question shared across files through context, props or another module is not seen. No exception marker waives these.

It also reports a native date interaction: an `<input>` or an imported local shadcn `Input`/`InputGroupInput` (including an alias such as `Input as TextInput` and a namespace such as `UI.Input`) whose `type` is the string `date` or `datetime-local`, written as an attribute string or a string expression, even when passed to a primitive's `render`. Its advice is the application's `DatePicker` ([Dates in `form.md`](references/form.md#dates)); for `datetime-local` it keeps the time with an `Input type='time'` beside it. A `Calendar` in a `Popover`, the official input-style variant, `Input type='time'`, `month` and `week` are not reported, and neither is a component merely named `DatePicker`: review its source for the `Calendar` composition. A `type` computed at runtime (`type={kind}`), passed by spread, or set inside another wrapper is outside the static check and left to the source review.

It also checks every table actions column, a column definition with `id: 'actions'` (T1.5 in [the rules](ui-rules.md)): a `header` without `sr-only` is visible header text; `sticky`, `fixed`, `right-0` or `pinned` in the column pins it; and every `Button`, link or `DropdownMenu` the cell renders outside `RowActions`, directly or through a component or function of the same file, is reported with `RowActions` as its replacement, also when it stands beside a `RowActions` menu. A `RowAction`'s `render` (such as `<Link />`) and the buttons of a dialog the action opens are part of the action, not reported. A cell built only from components of other files is not inspected. Showing an action outside the menu goes through `RowActions`' `exposed`, not past the checker; a pinned column of a wide table takes an exception marker naming why its actions are otherwise out of reach.

For a necessary native adapter, place a specific `ui-component-exception:` comment on the line immediately before **one** flagged opening element. Explain the unmet behavior and refer to a durable decision when needed. For example, after confirming that the installed component cannot expose the required browser capability:

```tsx
{
  /* ui-component-exception: Browser directory picker adapter; see docs/ui/pages/import.md */
}
<input type='file' />;
```

Inside a JavaScript expression, use a `// ui-component-exception: ...` comment instead. This is a marker example, not a complete directory-picker implementation. Only whitespace may separate the comment (or its JSX expression's closing brace) from the opening element on the next line; an intervening component, wrapper or expression makes the marker stale. Comment-like text rendered in JSX is not an exception marker. The script prints accepted exceptions for review and rejects stale, empty or placeholder markers. Do not add markers just to clear findings or move business controls into `components/ui/` to hide them.

Exit codes are `0` for no unhandled findings, `1` for findings requiring correction or a justified exception, and `2` for an incomplete scan (missing dependency/path, invalid arguments or parse failure). Record the command, scanned scope, findings, exceptions and review outcome in the delivery report. A zero-file scan is not evidence for business code; a failed or unavailable scan is Not verified.

This is a targeted check, not a proof that every interaction uses shadcn. It does not resolve arbitrary aliases/re-export chains, dynamic component factories, spread-provided roles/handlers or another UI library hidden behind an uppercase component. The source review covers these cases and nonstandard primitive locations. It does not validate component APIs, visual fidelity or browser behavior, and it does not replace those checks. The Skill requires this command during delivery; it does not silently install a CI gate in existing applications.
