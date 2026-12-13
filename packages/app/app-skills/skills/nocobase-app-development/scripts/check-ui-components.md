# How the UI component check decides

This page is for maintainers of [`check-ui-components.mjs`](check-ui-components.mjs). How to run the check, what it reports and how to waive a finding with an exception marker are in [component selection](../references/frontend/component-selection.md#run-the-targeted-check); the rules it enforces are in [the frontend rules](../references/frontend/ui-rules.md).

## What is scanned

The check uses the syntax parser installed with the Skills package and reads client files without changing them. It skips the standard package-local `client/components/ui/` primitive implementation, test/story/fixture files, generated/vendor/output directories and symlinks. Compositions outside the primitive directory are still scanned; merely importing `Button` does not exempt other raw buttons in that file.

With `--packages`, the application adds each local `packages/*/client/` to the requested paths. Each package owns its primitive directory and relative imports. If packages exist but there are no JSX or TSX sources outside shared `client/components/` directories, the application warns even when the packages contain plain TypeScript.

## Lists, status labels and forms

- A JSX row, card or container returned by an inline `.map` callback that reads record fields calls for `DataTable` unless the file renders one. Navigation, choices, tags, field definitions, timelines, trees and editable detail lines have different structures. A conversation thread can interleave events and authored messages. The registry's table, attachments, file fields, flow diagram and setup checklist render their own parts.
- A compact `span` or `div` with background and text colors that shows a status or enum calls for `StatusBadge`. The checker matches whole words in camel-case identifiers such as `paymentStatus`. It ignores strings, translation keys, hint names and empty-state helpers. It skips neutral surfaces, full-width or generously padded panels and fixed-size counters and avatars. It sees literal classes, including those in conditional expressions. It cannot infer the contents of a class returned by another module.
- A plain `form`, or a controlled field paired with a submit button in the same function outside a form, calls for `FeedbackForm`. An explicit submit uses `type="submit"` or `SubmitButton`. The checker also recognizes direct save, submit and finish handlers, `mutation.mutate` and exact button captions (`Save`, `Submit`, `Finish`, `Create`, `提交`, `保存`, `完成`, `创建`). Opening and confirmation actions do not count as submissions. Standalone switches, search queries and table selects require an explicit submit. Search regions, the table condition filter and the implementation of `FeedbackForm` are exempt. Indirect callbacks and actions in separate components can hide the pair.

## Native controls (N1)

It finds native buttons, visible inputs, selects, textareas, dialogs, summaries, literal widget roles, and selected clickable non-interactive elements. It permits:

- hidden inputs, and a `type='file'` input kept out of sight (`hidden` or a static `sr-only` class) for a Button to open;
- ordinary semantic layout;
- a native element passed to `render` on an imported local shadcn primitive, directly or as either branch of a conditional;
- a click handler that only calls `stopPropagation()` on its event, inline or a function of the same file;
- pointer dragging on a `role='separator'` handle;
- an `onKeyDown` alone on an element with neither `tabIndex` nor `role`, which only receives keys from its focusable descendants (a diagram canvas delegating Enter and Space to its nodes).

## Native date inputs (I10)

It reports an `<input>` or an imported local shadcn `Input`/`InputGroupInput` (including an alias such as `Input as TextInput` and a namespace such as `UI.Input`) whose `type` is the string `date` or `datetime-local`, written as an attribute string or a string expression, even when passed to a primitive's `render`. A `Calendar` in a `Popover`, the official input-style variant, `Input type='time'`, `month` and `week` are not reported, and neither is a component merely named `DatePicker`. A `type` computed at runtime (`type={kind}`), passed by spread, or set inside another wrapper is outside the static check and left to the source review.

## Table actions columns (T1.5)

A column definition with `id: 'actions'` is checked: a `header` without `sr-only` is visible header text; `sticky`, `fixed`, `right-0` or `pinned` in the column pins it; and every `Button`, link or `DropdownMenu` the cell renders outside `RowActions`, directly or through a component or function of the same file, is reported, also when it stands beside a `RowActions` menu. A `RowAction`'s `render` (such as `<Link />`) and the buttons of a dialog the action opens are part of the action, not reported. A cell built only from components of other files is not inspected.

## Unsaved input (T3.9)

It reports:

- a plain `<form>` in a file that uses React Hook Form, a route overlay or `RouteChildPage`, except one with `role='search'`;
- a `FeedbackForm` without `values` and `savedValues` in a route overlay or `RouteChildPage` file, whether its state is React Hook Form or `useState`, or with React Hook Form elsewhere. A tool form on a page of its own is left alone, and so is a form whose file asks its own question: a guard reading its unsaved state, the application's `use…Leave` hook, or a `beforeClose` reading it. Props spread from an object it cannot see in the same file, such as a parameter or a hook's result, are reported as unconfirmed rather than passed;
- a `RouteDialog` or `RouteDrawer` whose `dirty` reads a draft, storage or saved flag;
- an `OwnDiscardQuestion` in a file with no `useNavigationGuard` from `@nocobase/app-client` whose guard reads an unsaved state (`dirty`, `unsaved`, `changed`); a guard that only blocks while a save runs does not count.

A question counts only for the forms of the component that asks it, of a component in the same file that renders that component, or of a component calling a hook in the same file that asks; another form's question elsewhere in the file does not cover it.

What a guard or `beforeClose` reads is judged from its code identifiers, never from comments or strings. A name passed to the guard is read through its declaration in the same file, resolved from the call outward through its enclosing scopes, so another component's same-named guard does not count. A parameter or destructured name is read as the name itself. A property such as `controller.guard` is read through its object when the same file shows that object (an object literal, an instance of a class declared there, or what a function declared there returns); otherwise, such as for a parameter, a destructured name or an imported hook's result, it stands for every method or property of that name in the file, since the checker has no types to tell which object it is. An object reassigned or built conditionally is read through its first declaration only.

The checker sees the call and the names its guard reads, not whether every path reaches it or what those names hold: a guard reading an identifier named like `dirty` passes even when it never asks, a question shared across files through context, props or another module is not seen, and a guard whose declaration lives in another file is judged by its name alone.

## Limits

It does not resolve arbitrary aliases/re-export chains, dynamic component factories, spread-provided roles/handlers or another UI library hidden behind an uppercase component; the source review covers these cases and nonstandard primitive locations. It does not validate component APIs, visual fidelity or browser behavior. The Skill requires the command during delivery; it does not silently install a CI gate in existing applications.
