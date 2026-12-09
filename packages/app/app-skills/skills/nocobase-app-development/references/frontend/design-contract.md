# Shared UI design contract

Use this contract for NocoBase 3 application UI and plugin UI embedded in an application when the user supplies designs, prototypes, screenshots or other UI references, or when a decision should outlive the task. It governs design intent and the records that keep it, not package ownership or runtime APIs. Pages are still built from [the UI baseline](ui-baseline.md) and the [UI reference](../../assets/ui-reference/INDEX.md), following [the workflow](ui-workflow.md), and judged by [the rules](ui-rules.md). Do not install another design Skill or copy this guidance into each plugin.

## Read the product's decisions first

Read the user's reference and existing design documentation before choosing a page pattern or composing components. Reuse the project's established documentation locations. If none exist, use these application-owned, Git-tracked paths, creating only the files the task needs:

| File                         | Owns                                                                                                     |
| ---------------------------- | -------------------------------------------------------------------------------------------------------- |
| `docs/ui/design-system.md`   | System-wide design direction, business terminology, navigation, tokens and repeated interaction patterns |
| `docs/ui/pages/<feature>.md` | Page-specific requirements, reference mapping, approved departures and durable acceptance criteria       |
| `docs/ui/references/`        | Reference assets the project keeps, with their source and intended use                                   |
| `docs/ui/decisions.md`       | Decisions whose reasons are not apparent from the implementation; omit it when the page record is enough |

Use the applicable parts of [the system template](templates/system-design.md) for system-wide decisions, and the reference and departure sections of [the page design template](templates/design.md) when a page has decisions worth keeping. A routine page that follows the UI reference, or a copy edit, needs no design record. If a repository already has `DESIGN.md` or another design record, extend it rather than introduce a competing source of truth.

These records belong to the application, not `.agents/skills/`, `.claude/skills/`, `node_modules` or temporary `storage/`. Skills synchronization and package upgrades may replace package-owned guidance; they must not overwrite the application's design decisions. Update the record when an agreed decision changes; do not keep a description of every component or the whole conversation.

## Decide what the reference means

For each image, prototype, existing page or written specification, record its path or URL, the relevant version or screen, and one mode:

- **Faithful reproduction**: preserve the specified structure, hierarchy, visual treatment and interactions at the reference viewport. Record which details must match and how the design adapts at other sizes; this does not mean fixed pixels at every viewport.
- **Structure reference**: preserve information grouping, placement, navigation and interaction containers; use the host's theme and primitives for visual treatment.
- **Style reference**: preserve the selected visual qualities, such as density, typography and surface treatment; derive page structure from the business task.

Use the user's wording and existing approvals to select the mode. When it remains unclear and changes the outcome materially, ask one focused question and continue independent work. Do not silently label an unreadable reference "style only", invent missing details or claim a visual comparison without seeing the reference. Record inaccessible material as an open question or "Not verified". If no reference was provided, use the existing system design and then the UI reference; do not require one.

Give the must-preserve details stable IDs (`REF1`, `REF2`, …; not `V1`, which is a rule id) and map each to a component or layout decision and an acceptance criterion. Record the comparison viewport, states and allowed differences. An image cannot specify permissions, saving, keyboard behavior or failure handling by itself: design those explicitly.

## Resolve precedence

For visual and interaction choices, apply the most specific authorized decision:

1. The user's explicit requirements and subsequent corrections.
2. The confirmed feature design and its explicit page-level exceptions.
3. The application's global design contract, including the host's contract for embedded plugin UI.
4. [The rules](ui-rules.md) and the UI reference, then upstream component examples.

An unexplained difference between two confirmed records is a conflict, not permission to pick the convenient one: resolve it and update the affected record. A newly supplied mood image does not automatically replace an established product contract. Instructions to complete the work without another confirmation still apply: record the chosen interpretation and report material differences instead of adding an approval gate.

A user's request or a confirmed design may replace a visual default, even a Must rule; usability and correctness outcomes (keyboard and focus, reachable actions, readable text, server permission checks, validation and failure recovery, no duplicate writes, accurate data, host theme integration) are kept however the page looks. Changing a detail view from a drawer to a page does not waive returning to the originating view. Express reference colors and sizes through the existing theme and component mechanisms rather than overriding every call site or changing unrelated host globals; an aesthetic exception is not a new runtime API, feature flag or reason to rewrite the shell.

Record a departure as: rule id, old default, replacement, affected pages or components, reason, authorization (user instruction or confirmed design), and acceptance criterion. A proposed exception stays visibly unresolved until decided; an unrecorded deviation is still an issue.

## Design across modules

For a new application or a feature spanning frontend and backend, establish the business context before implementing either side, limited to what the change needs: the roles, their tasks, the record lifecycle and what each role can do and see, with names and status labels consistent across modules; the changed journey across modules (entry points, context carried in links, return paths, which views refresh after a write); and the information structure before the component: boards, calendars or specialized workflows need an explicit structure, not a forced table. A small page change reads existing decisions and updates only what it changes.

## From design to components

Follow [component selection](component-selection.md) for the reuse order, custom exceptions and the automated check; a visual exception does not waive component reuse. Inspect the installed component source and `components.json` before relying on widths, spacing, responsive order, close behavior or footer layout; a wrapper's `footer` slot may already supply layout ([`references/overlay.md`](references/overlay.md)). Keep [the shadcn integration guide](references/shadcn.md) as the implementation entry, and map reference colors, type, density and radius into the existing [theme](references/theme.md). For plugin-owned code, use the plugin Skill's component ownership, generation, theme and testing instructions instead of the application's import paths or commands.

When establishing or changing a system-wide theme or component pattern, use an existing component showcase or a scoped development fixture to show the affected variants and states together (normal, focus, disabled, pending, error, long content, light and dark) plus one realistic composition. Do not generate a new showcase application or install every primitive for a small change.

## Keep the decisions

Before deleting temporary task notes, transfer confirmed reference mappings, exceptions and reusable decisions to the application-owned records. Keep outstanding questions visibly unresolved. Preserve original user references and existing design files; screenshots alone are not a durable record of why a design was chosen.

The integration sources and update boundaries are documented in [sources and maintenance](design-sources.md).
