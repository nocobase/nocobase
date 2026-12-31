# Application Template, Plugin Permissions and UI Styling

Read this before changing the application template, registering a plugin's business permissions, or styling application UI.

## The Application Template

`packages/templates/app-template-default` is the only application template in this repository. `create-app` scaffolds every open-source application from it, and the commercial templates in the private Pro repository are built on it. A change to its framework layer reaches all of them: the runtime composition roots, the client shell, routing, layouts and theme, the server entry points, the `cli/plugins.ts` composition root, the `package.json` scripts, tsconfigs, and the agent-facing documentation — `AGENTS.md`, `CLAUDE.md`, and `README.MD`. Shared application Skills live in `packages/app/app-skills` and synchronize into each application from the `@nocobase/app-skills` dependency. Run the template's `check` after changing it.

An application under `packages/apps/` is built on the template rather than being one, and takes a newer template through its `nocobase-app-upgrade` Skill like any generated application; a framework change it needs is made in the same pull request as the application's change, but the template is not edited to match it.

The commercial templates replace `client/pages/home/edition-capabilities.ts` with their plugins' homepage cards and rewrite two passages of `client/pages/home/capabilities.ts` verbatim to place them, the end of the `Capability` interface and the `CAPABILITIES` export; `tests/scripts/template-framework-alignment.test.mjs` keeps both.

When a template, application runtime, or CLI change affects how an agent develops, configures, builds, deploys, or upgrades an application, review `packages/app/app-skills` and update the relevant Skill or reference in the same change. Keep the guidance concise and actionable; record the current rule rather than implementation history, and link to existing detail instead of duplicating it.

The template's `AGENTS.md` follows the same size rule as this repository's: it stays at most 32 KB and holds only always-on rules and an index, and its detailed guidance lives in the template's own `.agents/rules/`, which ships with the template and is committed in every generated application. A change to the template updates the relevant rules file and its index entry rather than growing `AGENTS.md`, and generic framework guidance belongs in `packages/app/app-skills`, linked rather than copied.

## Product plugin policy

Every package directly under `packages/plugins/` declares `nocobase.pluginPolicy` in its package manifest. Both `nocobase.title` and `nocobase.description` must contain non-empty strings for all twelve supported languages; `pnpm i18n:check --strict` checks them. Use `preinstall-and-enable` for plugins installed and registered by default, `preinstall-only` for installed plugins that require explicit registration, `do-not-preinstall` for plugins installed separately, and `deprecated` for retired plugins. Use the Default template’s dependencies and plugin registration lists when classifying existing plugins. Run `pnpm plugins:check` to verify the declarations against Default’s dependencies and its client, server and CLI registration lists. Enabled plugins belong in `dependencies`, preinstalled-only plugins in `devDependencies`, and separately installed or deprecated plugins in neither.

## Business Permissions of a Plugin

Share stable checks in `shared/access.ts` using `pageAccess('orders')` and `actionAccess('orders', 'view')` from `@nocobase/authorization/core`. Put the page check on the browser entry and action checks on action routes and buttons. Keep pure navigation groups free of `authz`. Use explicit `'skip'` for pages open to everyone signed in.

In a server provider's `boot`, register each resource once with `authz.resources.define({ id: 'orders', title, collection: 'orders', usedOn: ['orders'], actions: { view: { title: viewTitle } } })`. Localize titles in the plugin namespace. Use separate IDs and endpoints for administration (`surface: 'settings'`). Mark an operation that can do harm with `risk: 'sensitive'`, or `risk: 'high'` when it changes who may do what, secrets or anything that cannot be undone, and accept scoped credentials on its route with `auth.required({ scopedKeys: true })`: keys and Agents then take it only where someone ticked it. Only page access (`page:*`) uses `humanOnly`.

After authentication, put `authz.guard(check)` before validation. Use `await ctx.require(check)` for a switch without a collection. For records, use `const policy = await ctx.policy(check)` and `db.repository('orders').withPolicy(policy)` for reads and writes, including inside transactions. For multiple tables declare `collections` and per-action `scopes`, then apply each slot from `await ctx.policies(check)`. Keep page checks in the browser. Run `pnpm nocobase authorization check` before shipping.

## Application Themes and UI Styling

For creating or editing theme presets, read `packages/app/app-skills/skills/nocobase-app-development/references/frontend/references/theme.md` from the repository root.

For application UI styling, including plugin UI rendered in an App, use the shared color, font, size, spacing, radius and shadow contract in `packages/app/app-skills/skills/nocobase-app-development/references/frontend/references/theme.md` from the repository root. Prefer its Tailwind utilities so components respond to theme changes; keep deliberate fixed-size exceptions explicit.

Mark a required field with the `required` prop of `Label` or `FieldLabel`, or with `RequiredMark` from `@nocobase/app-client` where the name is not in one of them; never write the `*` by hand. Every copy of `ui/label.tsx` in this repository carries the prop, so restore it after replacing one with the registry's. The rules of the mark are in [form.md](../../packages/app/app-skills/skills/nocobase-app-development/references/frontend/references/form.md#the-required-mark).
