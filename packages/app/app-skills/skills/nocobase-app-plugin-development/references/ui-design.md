# Shared UI design

Plugin UI and application UI follow one design contract and one set of rules. This Skill and `nocobase-app-development` ship together in `@nocobase/app-skills`; there is no extra design Skill to install and no second copy of the shared rules to maintain.

## Find the shared documents

In an installed App, read `.agents/skills/nocobase-app-development/references/frontend/ui-baseline.md` (the UI reference to copy and its checks), `ui-workflow.md` (the steps) and `ui-rules.md` (how a delivery is judged) in that directory, and `design-contract.md` there when the user supplied designs or references. Plugin pages and overlays meet the same rules, phone widths included, inside the host's shell. In a NocoBase source checkout, read them at `packages/app/app-skills/skills/nocobase-app-development/references/frontend/` from the repository root; that App-only Skill is not linked into the repository's Agent directories. These are documentation paths, never runtime imports.

For an installed App whose synchronized copy is missing, inspect the installed `@nocobase/app-skills` package and synchronize through the App's existing `pnpm nocobase skills sync` command. If that package predates these documents, keep its compatible guidance and report the missing shared contract instead of downloading latest guidance with potentially different APIs. An App does not need a source checkout. In a source checkout, use its package source directly.

## Use the host's design, keep plugin ownership

Read the target App's existing design records and original references, normally `docs/ui/design-system.md` and `docs/ui/pages/<feature>.md`. A plugin inherits the host's tokens, density, navigation context and repeated interaction patterns. A plugin-specific reference defines only its intended surface; it does not authorize changing host globals, replacing the shell, or restyling unrelated plugins.

When developing a reusable plugin without a particular product host, use a representative supported fixture and NocoBase defaults. Keep portable decisions in the plugin's own `docs/ui/` only when needed. Separate generic plugin requirements from one host's page overrides; do not bake that host's brand or business terminology into every consumer. Record which host configurations were verified.

Use the design contract's reference modes, precedence and departure records. User-approved visual choices can replace default layout choices while preserving usability, authorization, correct data and host integration.

## Adapt the workflow, not its implementation

Follow the shared workflow with the plugin's own files and the selected host. For a host theme change, work in the App's theme mechanism; the plugin itself consumes the tokens.

- For components, installation and public imports, follow [Client components](client-components.md) and [theme tokens](theme-tokens.md). Use plugin-owned source or documented public exports, not private host components. Consult the embedded shadcn rules through the shared integration guide; the plugin's local generation and ownership instructions take precedence over App-specific commands there.
- For pages, menus, Tabs, overlays and return paths, follow [Client routing](client-routing.md), [page structure](client-pages-and-routes.md) and [child routes](client-child-routes.md). The UI reference's patterns do not permit new runtime APIs or App-only imports.
- For settings, keep [system settings](system-settings.md) ownership and authorization boundaries; a UI reference does not create a plugin settings-page route API.
- For copy, use [plugin internationalization](i18n.md), including all supported plugin languages, rather than assuming the host's locale keys exist.
- For implementation checks, use [testing and delivery](testing.md). Do not run the App's application-only commands in the plugin or rewrite host routes to imitate an App example.

## Verify component reuse

Read `component-selection.md` beside the shared documents. Use its selection order, component-source table, narrow native-exception rules and checker. From an installed App root, run `node .agents/skills/nocobase-app-development/scripts/check-ui-components.mjs --root packages/<plugin> <changed-client-paths-relative-to-plugin>`. In a source checkout, the script is `packages/app/app-skills/skills/nocobase-app-development/scripts/check-ui-components.mjs` and `--root` is the plugin directory. Resolve these paths before execution; a standalone plugin may use the synchronized script from its fixture App. Run against plugin-owned source, not just a host page that mounts it, and review every printed exception and the cases the checker cannot detect.

## Verify in the host

Check the plugin's pages inside the host against the rules: theme and density changes do not break the plugin, and plugin styles do not alter surrounding host UI. Keep focused browser regression coverage when changing a shared overlay. Record unavailable host or browser evidence as Not verified, not a pass inferred from a package build.

Persist reusable decisions in the appropriate App or plugin documentation before removing temporary task notes. Never put product decisions in synchronized Skills or erase a host's records during plugin upgrades.
