# Components and styling

The UI is composed of shadcn/ui primitives (the Base UI version) and styled with Tailwind utility classes and the theme's semantic tokens. What a page is judged by is in [the rules](../ui-rules.md); the token reference and theme presets are in [`theme.md`](theme.md).

## 1. Look up components

How to use a primitive comes from the shadcn/ui skill. Read [`shadcn.md`](shadcn.md) first: it lists the primitives the template ships and how to add the others, says which of the skill's files to open, and where this application departs from the skill. For one primitive's API and examples, run `pnpm exec shadcn docs <name>` and fetch the URLs it prints; they point at the Base UI version. Do not infer an API from memory or from Radix-based examples on the web.

This document adds what the skill does not cover: the Base UI details it leaves out, the compositions this template ships and the theme's styling contracts. For how a whole page fits together, copy the matching page of the UI reference ([`INDEX.md`](../../../assets/ui-reference/INDEX.md)).

## 2. Components are built on Base UI, not Radix

The `style` in `components.json` is `base-nova`, so every component in `client/components/ui/` is built on Base UI. Most shadcn examples on the web are the Radix version, which is written differently; the skill's [`rules/base-vs-radix.md`](../shadcn/rules/base-vs-radix.md) lists the differences: `render` instead of `asChild`, `nativeButton={false}`, `Select` with `items`, `ToggleGroup`, `Slider` and `Accordion`. It leaves out:

- There is no `asChild`; passing it is a type error. Give the element passed to `render` **no children**; write the children between the component's opening and closing tags, and the props are merged automatically.
- A `Button` rendered as a link with `nativeButton={false}` keeps its `href` but is announced as a button (`role='button'`). That is right for an action that happens to be a route, such as "New project", "Edit" or "Import projects", which open a dialog or a child page. Navigation between places (tabs, menus, the back button, breadcrumbs) stays a link: style a `Link` or `NavLink` with `buttonVariants(…)` instead ([`child-routes.md`](child-routes.md)). Tests query the former by the `button` role.

| Pattern                                                                                               | Notes                                                                                                                                                                                                                                                |
| ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Select`'s `onValueChange` can pass `null`                                                            | Check before storing it. The same applies to `Combobox`                                                                                                                                                                                              |
| The value passed by `onValueChange` of `RadioGroup` and `DropdownMenuRadioGroup` has no specific type | Validate that it is an allowed value before using it; in a form field, `z.enum` in the schema does this, so `field.onChange` can take it directly ([`form.md`](form.md))                                                                             |
| Open on hover: set `openOnHover` and `delay={0}` on the trigger                                       | Component options of `DropdownMenu` and `Popover`; do not write your own mouse event handlers. For when to use it, see [section 2 of `shell.md`](shell.md#2-header-icon-buttons); a cut-off table cell uses `title` instead ([`table.md`](table.md)) |
| Close on selection: add `closeOnClick` to radio items and checkbox items                              | By default, a radio item does not close the menu when selected; the language items of the account menu (`client/layouts/components/language-switcher.tsx`) set it                                                                                    |
| A `DropdownMenuLabel` outside a `DropdownMenuGroup` or `DropdownMenuRadioGroup`                       | Throws `MenuGroupContext is missing` at runtime. The skill's rule of putting every item and label inside its group avoids it                                                                                                                         |

A `Select` passes its options as `items`, so the `SelectValue` in the trigger shows the selected label rather than the raw value; build them in a `useMemo` that depends on `t` (["Derived values that use `t`" in `i18n.md`](i18n.md#derived-values-that-use-t)). The status filter in [`list.tsx`](../../../assets/ui-reference/client/pages/ui-reference/list.tsx) is a complete one, including the `SelectContent` classes that let long options wrap. For the "More" menu in table rows, see [`table.md`](table.md).

## 3. Use shadcn

The order is the one at the top of [the UI baseline](../ui-baseline.md): the template's components and the UI Library first, then shadcn primitives, never a hand-written control or another UI library. This section is how to do each step.

`components.json` configures the `@nocobase` registry, the NocoBase UI Library: business components and blocks — page layout, route overlays, authentication pages, boards, issue and project pages, permission editors, comments, attachments — many of them wired to a plugin's API. `yes n | pnpm exec shadcn add @nocobase/<item>` writes a single component to `client/components/` and a complete feature to `client/extensions/nocobase-<item>/`.

- **Look for an `@nocobase` item first.** Before building a business component or page section yourself, search the UI Library: through the shadcn MCP server when your editor runs it (its search and example tools), otherwise with `pnpm exec shadcn search @nocobase -q <word>`. Read an item's usage example before using it: `pnpm exec shadcn view @nocobase/<item>-demo`, or the MCP server's example lookup. Follow the `docs` the CLI prints after installing; an item that needs wiring, such as `device-approval`, lists every step there.
- **Offline, read the catalog.** When `https://ui.nocobase.com` cannot be reached, [`ui-library.md`](ui-library.md) lists every item with its kind, install command and location, description, plugin dependencies and example, as of this release.
- **The MCP server is configured, not installed.** The application ships `.mcp.json` (Claude Code), `.cursor/mcp.json` (Cursor) and `.vscode/mcp.json` (VS Code), each running the project's own CLI with `pnpm exec shadcn mcp`. Each editor asks the user to approve a project server the first time; until it is approved, use the CLI. Codex reads no project configuration: the user adds `[mcp_servers.shadcn]` with `command = "pnpm"` and `args = ["exec", "shadcn", "mcp"]` to `~/.codex/config.toml` themselves. Do not run `shadcn mcp init`, which writes `npx shadcn@latest` into these files.

For flowcharts and process diagrams, reuse UI Library `@nocobase/flow-diagram` (React Flow + ELK); for `@nocobase/lifecycle` descriptions use `@nocobase/lifecycle-diagram`. Both inherit the application theme, including its primary color. See [diagram setup and execution highlights](../../lifecycle.md) and the [offline catalog](ui-library.md) before writing a custom canvas.

When neither the template nor the UI Library has the component: first check whether `client/components/ui/` has the primitive you need; add a missing one as [section 1 of `shadcn.md`](shadcn.md#1-what-the-template-ships-and-how-to-add-the-rest) describes. Do not hand-write a button, dialog or select that shadcn already provides, and do not copy one from another project. `pnpm exec shadcn search @shadcn -q <word>` finds an item by keyword (it takes a registry name and a query, not a component name); the other commands are in the skill's [`cli.md`](../shadcn/cli.md).

New files under `client/` need no Tailwind registration: `client/styles.css` scans the application and its primitives, and `tailwind.config.mjs` adds the installed `@nocobase/app-client` package and the client directories of the installed `@nocobase/app-plugin-*` packages.

## 4. Customize template and registry components

When a component provided by the template or a registry (for example `nocobase-auth-forms` or `nocobase-file-component-ui` under `client/extensions/`) needs different behavior or a different appearance, choose in this order:

1. **Use existing capabilities first**: props, slots, page composition.
2. **If that is not enough, write the application's own component**: put it in `client/components/` (or the feature's own directory, not under `client/extensions/`), compose it from the existing primitives and public hooks, then switch the pages that use the original over to the new component. Keep the original extension files for reuse and upgrades.
   - The new component must genuinely control the behavior you need (hiding a hard-coded link with CSS or DOM manipulation is not customization), and it keeps theme tokens, accessibility, validation, and loading and error handling; do not reimplement the underlying service.
3. **Change the original component only as a last resort**: modify a template-provided component only when the user explicitly asks for it or composition genuinely cannot do the job; keep the change as small as possible and explain why. The application owns this code, but editing `client/extensions/` is not the default way to customize.

Keep the primitives in `client/components/ui/` as the CLI writes them ([section 1 of `shadcn.md`](shadcn.md#1-what-the-template-ships-and-how-to-add-the-rest)); for a different look use props such as `variant` and `size`, or change the theme ([`theme.md`](theme.md)). When changing a shared composed component under `client/components/`, only add optional props and keep the default behavior unchanged ([`table.md`](table.md)).

## 5. Compose upward

`client/components/ui/` holds the primitives. Build your own components by composing them: components shared across the application go in `client/components/`, and components only one page uses go in that page's directory, until several pages use them.

`client/components/` already has a few composed components. Use them first instead of writing from scratch. Most come from the NocoBase UI Library, preinstalled so that a new page can use them at once; like the rest of the source, they belong to the application:

| Item                                                                             | Components                                     | Purpose                                                                                                                     |
| -------------------------------------------------------------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `@nocobase/page-container`, `@nocobase/page-header`                              | `PageContainer`, `PageHeader`                  | Page frame: padding, title, description, actions area                                                                       |
| `@nocobase/route-dialog`, `@nocobase/route-drawer`, `@nocobase/route-child-page` | `RouteDialog`, `RouteDrawer`, `RouteChildPage` | Dialogs, drawers, and covering child pages opened by URL ([`overlay.md`](overlay.md), [`child-routes.md`](child-routes.md)) |

Three are the template's own: `Breadcrumbs` and `BackButton`, whose use is in [section 7 of `page.md`](page.md#7-breadcrumbs-back-navigation-and-detail-pages), and `Loading` ([section 13](#13-loading-empty-and-error-states)).

A date field is the application's own `DatePicker` (`client/components/date-picker.tsx`), composed from `Popover` plus `Calendar` as shadcn's Date Picker guide does ([`form.md`](form.md)). The template does not ship one: copy it from the [UI reference](../../../assets/ui-reference/client/components/date-picker.tsx), whose `form-dialog.tsx` uses it.

A composition uses the full structure of the primitives it is built from, such as `CardHeader`, `CardTitle`, `CardAction` and `CardContent` for a card (the skill's [`rules/composition.md`](../shadcn/rules/composition.md)). Do not reimplement a primitive's focus, keyboard interaction or ARIA attributes.

### Charts

Charts use `recharts` through the `chart` primitive, which the template does not ship: add it as [section 1 of `shadcn.md`](shadcn.md#1-what-the-template-ships-and-how-to-add-the-rest) describes. `pnpm exec shadcn docs chart` has the API and every chart type; [`dashboard.tsx`](../../../assets/ui-reference/client/pages/ui-reference/dashboard.tsx) is a complete one. In this application:

- Colors come from the theme's chart tokens: `color: 'var(--chart-1)'` through `var(--chart-5)` in the `ChartConfig`, whose keys match the `dataKey`s. `ChartContainer` writes each key's color to `--color-<key>`, so set the shapes' `fill` and `stroke` to `var(--color-<key>)`. The chart library does not pick theme colors on its own; referenced this way, the colors follow light, dark and every preset.
- The `label` of each `ChartConfig` key, which the tooltip and the legend show, and the category names in the data go through `t` like any other copy.
- Every `Bar`, vertical or horizontal, sets `maxBarSize`: Recharts shares the width evenly between categories, so a few categories in a wide card draw very wide bars. [`dashboard.tsx`](../../../assets/ui-reference/client/pages/ui-reference/dashboard.tsx) caps them at 48 px, as its row in the [UI reference index](../../../assets/ui-reference/INDEX.md) says.
- `ChartContainer` is `aspect-video` by default; for a fixed height, write `className='aspect-auto h-64 w-full'`. A pie chart's radius is in pixels, so give the container a definite height, as `h-64` does.

## 6. Toasts

Get the toaster with `const toaster = useToaster()` from `@nocobase/app-client` at the top of the component, and call `toaster.show({ type, title })` in event handlers; plugin pages use the same `useToaster()`.

| `type`      | Use                                                                                                                                                |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `'success'` | The action succeeded                                                                                                                               |
| `'info'`    | Information, for example that the record to delete has already been deleted by someone else                                                        |
| `'error'`   | A single-click action without a dialog, or a background operation, failed                                                                          |
| `'warning'` | Something succeeded with a caveat the user should know about                                                                                       |
| `'loading'` | A background operation is running and never closes by itself: `show` returns an id, and a second `show` with that `id` replaces it with the result |

- `description` adds a second line, `action: { label, onClick }` a button that runs its `onClick` and leaves the toast open, and `duration` how long the toast stays in milliseconds (`0` keeps it open). `show` returns the toast's id, and `toaster.close(id)` closes it.
- Copy goes through translation, for example `t('projects.complete.success', { name: project.name })`. Failures inside a form or dialog show there, not in a toast. What a write shows on success and failure is in ["Write operations" in `api.md`](api.md#write-operations).
- The call says what happened, not how it is presented. That is decided once, in `client/lib/toaster.ts`, for the application's toasts and the plugins' alike: it forwards to the Base UI `toast` manager and announces an error written as plain text to screen readers at once. Any other error — one with an action, or whose title or description is an element rather than text — keeps the default priority, because it may hold a control, and Base UI hides a high-priority toast's controls from assistive technology until its viewport is focused. Call the `toast` manager in `#components/ui/toast` directly only for what `show` cannot express, such as `toast.promise`.

What the shell provides, and must keep providing:

- `client/service-provider.ts` registers the toaster service, and the `toaster` entry in `client/react-providers.ts` mounts the one `Toaster` component that renders it, in the `application` layer. Keep both when you customize these files: without the registration nothing throws, but every toast is only logged to the browser console. Do not mount another `Toaster`: both would listen to the same `toast` manager and render every toast twice.
- Toasts appear in the bottom-right corner and take their colors from `--popover`, `--popover-foreground` and `--border`, so they follow the theme.
- Toasts stay above dialogs, sheets and popovers because a `[data-slot='toast-viewport']` rule at the end of `client/styles.css` lifts the viewport to `z-index: 100`. Every overlay in `client/components/ui/` uses `z-50`, and the toaster, mounted first, would otherwise paint under a dialog opened later. Keep that rule, and leave the generated component's `z-50` alone.

## 7. Semantic tokens

The full token reference (names, meanings, defaults, units) is in [`theme.md`](theme.md). Colors come only from semantic tokens, and sizes from the theme's scales (F1–F4 in [the rules](../ui-rules.md)); write the class names below.

### Colors

| Purpose                   | Use                                                                    | Not                              |
| ------------------------- | ---------------------------------------------------------------------- | -------------------------------- |
| Page background           | `bg-background`                                                        | `bg-white`, `bg-gray-50`         |
| Cards, panels             | `bg-card text-card-foreground`                                         | `bg-white`                       |
| Overlays (dialogs, menus) | `bg-popover text-popover-foreground` (built into the components)       |                                  |
| Muted areas               | `bg-muted`                                                             | `bg-gray-100`                    |
| Body text                 | `text-foreground`                                                      | `text-black`, `text-gray-900`    |
| Secondary text            | `text-muted-foreground`                                                | `text-gray-500`, `text-gray-600` |
| Borders                   | `border` (its color is `border-border` by default)                     | `border-gray-200`                |
| Input borders             | `border-input`                                                         |                                  |
| Focus                     | `ring-ring`                                                            |                                  |
| Primary                   | `bg-primary text-primary-foreground`, `text-primary`                   | `bg-blue-600`, `text-white`      |
| Danger                    | `text-destructive`, `bg-destructive/10`                                | `bg-red-500`                     |
| Chart series              | `fill-chart-1` … `fill-chart-5`, `stroke-chart-2`, or `var(--chart-1)` | Hex colors                       |
| Sidebar                   | `bg-sidebar text-sidebar-foreground` and the other `sidebar-*` classes |                                  |

Each surface token is a layer, not a shade: `bg-background` is the page, `bg-card` a panel on it, `bg-popover` a surface floating above (dialog, drawer, menu). Form controls name no surface and inherit the one they sit on (the shared `Input` and `Textarea` are `bg-transparent`). An opaque sticky header or footer names the surface of the scroll area it sits in, not the page's: `bg-card` in a panel, `bg-popover` in a dialog. A `bg-background` inside a panel is invisible under a preset where page and card colors nearly match, and obvious under one where they differ.

### Fonts and scales

- Fonts: `body`, `h1`–`h6` and `code`, `pre`, `kbd`, `samp` already take the theme's fonts ([Fonts in `theme.md`](theme.md#fonts)). A heading rendered with another element adds `font-heading`; bold text and button text keep the body font.
- Scales: font sizes `text-xs`, `text-sm`, `text-base`, … (components come with `text-sm`; page body text matches them), spacing `gap-*` and `p-*` (between stacked blocks `gap-*` in a `flex flex-col`, never `space-y-*`; `PageContainer` already spaces a page's blocks), sizes `h-8`, `size-4`, `w-64` ([Spacing in `theme.md`](theme.md#spacing)), radius and shadows usually the component defaults. Arbitrary values such as `text-[13px]` or `mt-[7px]` bypass the theme (F2–F4); when a value must stay fixed, follow [Fixed-size exceptions in `theme.md`](theme.md#fixed-size-exceptions).

### Common layouts

| Scenario                               | Classes                                                                                              |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Toolbar                                | `flex flex-wrap items-center gap-2`                                                                  |
| Stat card grid                         | `grid grid-cols-2 gap-4 xl:grid-cols-4`                                                              |
| "Label — value" pairs in a detail view | `grid gap-1 text-sm sm:grid-cols-[8rem_1fr] sm:gap-x-4 sm:gap-y-3`                                   |
| Main column with a side column         | `grid gap-6 md:grid-cols-[minmax(0,1fr)_20rem]`, side content after the main content in source order |
| Tabs or links in one sideways row      | `flex overflow-x-auto` with `shrink-0` items                                                         |
| Limiting form width                    | `max-w-2xl`                                                                                          |

A list's search and filters go in `DataTable`'s `search` and `filters`, which lay them out on desktop and phone ([`list.tsx`](../../../assets/ui-reference/client/pages/ui-reference/list.tsx)).

**Table in a card.** Put a `DataTable` in the card's `CardContent` as it is. There it drops its own frame and reaches the card's edges, and its first and last cells take the card's `--card-spacing` (`size='sm'` makes it smaller), so the text lines up with the card's title while the row lines and the hover color span the whole card. Do not give that `CardContent` `px-0` or write the table from `Table` by hand; [`dashboard.tsx`](../../../assets/ui-reference/client/pages/ui-reference/dashboard.tsx) has one.

Merge class names with `cn()` from the `cn` package (`import { cn } from 'cn'`), for example `cn('flex gap-2', className)`.

## 8. Buttons

`Button` (`#components/ui/button`); `pnpm exec shadcn docs button` lists its variants and sizes. Which variant a button takes:

| `variant`     | Purpose                                                |
| ------------- | ------------------------------------------------------ |
| `default`     | Primary action (see L2 in [the rules](../ui-rules.md)) |
| `outline`     | Secondary actions, cancel                              |
| `secondary`   | Secondary actions (with a background fill)             |
| `ghost`       | Lightweight actions in toolbars                        |
| `destructive` | Destructive actions                                    |
| `link`        | A button that looks like a link                        |

- An icon-only button uses one of the `icon` sizes (`icon`, `icon-xs`, `icon-sm`, `icon-lg`) and an `aria-label`. To give it a tooltip, pass the `Button` as the `TooltipTrigger`'s `render` and the icon as the trigger's children ([`shell.md`](shell.md) has a sample). A `Tooltip` in a page works without a Provider and appears after 600ms by default; to show it at once, as the header does, wrap it in `TooltipProvider` (`#components/ui/tooltip`; this application's wrapper sets `delay` to 0).
- A disabled button does not respond to mouse events, so a tooltip explaining why it is disabled goes on a `span` around it:

```tsx
// client/pages/projects/delete-project-button.tsx
import { useTranslation } from '@nocobase/i18n/client';
import { Trash2Icon } from 'lucide-react';
import type { ReactElement } from 'react';

import { Button } from '#components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';

/** A delete the user may not run yet; `reason` is the translated explanation. */
export function DeleteProjectButton({
  reason,
}: {
  readonly reason: string;
}): ReactElement {
  const { t } = useTranslation();
  return (
    <Tooltip>
      {/* The disabled button ignores the pointer, so the span around it is the trigger. */}
      <TooltipTrigger render={<span className='inline-block w-fit' />}>
        <Button variant='outline' disabled>
          <Trash2Icon data-icon='inline-start' />
          {t('projects.actions.delete')}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{reason}</TooltipContent>
    </Tooltip>
  );
}
```

## 9. Badge

Enumerated values, such as a status or a type, use `StatusBadge` from `#components/status-badge` with a `tone` (`neutral`, `info`, `warning` or `success`), never `Badge` directly and never a solid primary fill (T1.4 in [the rules](../ui-rules.md)). Make each enum one component on top of `StatusBadge` with one tone per value, shared by every page, as [`status-badge.tsx`](../../../assets/ui-reference/client/pages/ui-reference/status-badge.tsx) does. `Badge` (`#components/ui/badge`) stays for labels that are not enumerated values, such as a count; icons in it take `data-icon`, and `render={<Link … />}` makes it a link.

Every badge has one compact size, close to shadcn's own, which `client/styles.css` draws for every `Badge`, the plugins' included: in a table's column, among a record's particulars, beside a title or on a card. Do not pass a size (`size='sm'` on `StatusBadge`, `data-size='sm'` on `Badge`): earlier versions drew it smaller, and it is still accepted but draws the same badge. Do not size a badge with `h-*`, `px-*` or `text-[11px]`, which the stylesheet overrides. `StatusBadge` draws a light ground and colored text without an outline.

## 10. Icons

- Icons come from `lucide-react` (`import { PlusIcon } from 'lucide-react'`). Inside a component, the component sizes the icon (the skill's [`rules/icons.md`](../shadcn/rules/icons.md)); a standalone icon takes a scale class such as `size-4`, so it follows the text beside it.
- An icon inside a control that has text needs no attribute: an `<svg>` without a title adds nothing to the accessible name. An icon-only button gets its name from `aria-label`; a decorative icon outside a control may take `aria-hidden='true'`.

## 11. What `client/styles.css` provides

A different look is changed globally, in the tokens of `client/theme/themes/*.css` ([`theme.md`](theme.md)) or in the shared component, never on one page. The stylesheet already gives every page, the plugins' included:

- **The pointer cursor** on buttons, links, menu items, options, tabs, checkboxes, radios, switches, comboboxes, `summary`, `select`, `label[for]` and native checkbox, radio and file inputs, unless disabled. Something clickable that is none of them, such as a card with a click handler on a `div`, adds `cursor-pointer` itself.
- **Hover**: every `table` row that keeps the primitive's own hover takes the `--hover` grey; a list item you build takes `hover:bg-hover`. A card that opens something lifts: `transition-[translate,box-shadow,background-color] duration-200 ease-out hover:-translate-y-0.5 hover:bg-hover hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0` (the `group-hover:` forms when the card sits inside the clickable element), and an icon tile inside it takes `ring-1 ring-transparent group-hover:ring-border`. A card that only shows content does not react.
- **One focus style** for fields (the `input`, `textarea`, `select-trigger` and `input-group` slots), buttons, links, tabs, menu items, checkboxes, switches and radios: a half-strength `--ring` border and a 2px halo at a fifth of `--ring`, in place of the primitives' 3px ring; an invalid field keeps its red and a destructive button its own color. The rule is unlayered and wins over a control's `focus-visible:` utilities, so do not restyle one control's focus with `focus-visible:ring-*` or `focus-visible:border-*`; change the shared rule, or `--ring` in the theme for another color.

## 12. Dark mode

The user picks the color mode (light, dark or the system's) and the density preset (Compact, the default, or Spacious) in the account menu's Theme submenu ([`theme.md`](theme.md)). Every token has a light and a dark value, so a page using tokens needs no `dark:` prefix; use it only for what tokens cannot express. Check both modes, and both presets when spacing, type, radius or shadow changed.

## 13. Loading, empty, and error states

- List feedback states are in [`table.md`](table.md), a single record's loading and errors in [`api.md`](api.md).
- Components: `Loading` (`#components/loading`, the shared loading indicator) and `Spinner` (a small loading indicator in a button or toolbar) ship with the template; so do `Skeleton` (a skeleton screen that preserves the layout), `Empty` (empty state) and `Alert` (error message).
- Put loading feedback inside the surface that is loading. A page-level loading indicator rendered for a dialog's content appears behind the dialog, not inside it.
