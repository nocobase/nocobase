# Frontend workflow

Every change under `client/` takes these steps. Paths are relative to this file.

1. **Read [the UI baseline](ui-baseline.md).** It names, for lists, forms and detail pages, the UI reference file to open and the parts to copy.
2. **Copy the example, then take components from the UI Library.** Start each page from the UI reference page of the same type, which [the page types table](ui-baseline.md) names, and change only its model, fields and copy. For a component the page needs, look in `client/components/` and the UI Library before composing one: `pnpm exec shadcn search @nocobase -q <word>` (offline, [`ui-library.md`](references/ui-library.md)), `pnpm exec shadcn view @nocobase/<item>-demo`, then `yes n | pnpm exec shadcn add @nocobase/<item>`; only when neither has it, compose `client/components/ui/` primitives ([the order](ui-baseline.md)). When the user supplied designs or original UI references, read [the design contract](design-contract.md) first: what a reference controls and which exceptions the user authorized. The [frontend handbook](frontend-dev.md) says where the how-to for a task lives (API calls, routes, forms, tables, overlays, themes, tests).
3. **Run the checks.** The whole `pnpm lint`, which includes the [component checker](component-selection.md#run-the-targeted-check), the type check, and the tests of the pages you changed, as [scoped checks](frontend-dev.md#scoped-checks) lists; a page you added or changed gets a test, including one at phone width. Fix every finding.
4. **Look at it.** Open each page you built in the running application at 1440 and 390 px wide and walk its main task, both interface languages, a phone by touch. [Development screenshots](../screenshots.md) and [`scripts/capture.md`](scripts/capture.md) capture pages for the report. Say so plainly when a check could not run.
5. **Review against [the rules](ui-rules.md).** Go through the Must rules for every page you built. A rule the user asked you to depart from is named in the delivery notes, with the reason.

Report what you built, the checks and tests with their results, what you looked at in the browser, and any departure from a rule.

## Theme change

A change to theme tokens or presets (the primary color, fonts, density, radius, shadows, a preset added or removed) follows [themes and tokens](references/theme.md): [change a preset](references/theme.md#4-change-or-remove-a-preset) or [add one](references/theme.md#3-add-a-preset), then [verify](references/theme.md#7-verify) with its theme tests and a browser check in light and dark.
