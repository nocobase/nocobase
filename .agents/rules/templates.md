# Application Template, Plugin Permissions and UI Styling

Read this before changing the application template, registering a plugin's business permissions, or styling application UI.

## The Application Template

`packages/templates/app-template-default` is the only application template in this repository. `create-app` scaffolds every open-source application from it, and the commercial templates in the private Pro repository are built on it. A change to its framework layer reaches all of them: the runtime composition roots, the client shell, routing, layouts and theme, the server entry points, the `cli/plugins.ts` composition root, the `package.json` scripts, tsconfigs, and the agent-facing documentation — `AGENTS.md`, `CLAUDE.md`, and `README.MD`. Shared application Skills live in `packages/app/app-skills` and synchronize into each application from the `@nocobase/app-skills` dependency. Run the template's `check` after changing it.

An application under `packages/apps/` is built on the template rather than being one, and takes a newer template through its `nocobase-app-upgrade` Skill like any generated application; a framework change it needs is made in the same pull request as the application's change, but the template is not edited to match it.

When a template, application runtime, or CLI change affects how an agent develops, configures, builds, deploys, or upgrades an application, review `packages/app/app-skills` and update the relevant Skill or reference in the same change. Keep the guidance concise and actionable; record the current rule rather than implementation history, and link to existing detail instead of duplicating it.

The template's `AGENTS.md` follows the same size rule as this repository's: it stays at most 32 KB and holds only always-on rules and an index, and its detailed guidance lives in the template's own `.agents/rules/`, which ships with the template and is committed in every generated application. A change to the template updates the relevant rules file and its index entry rather than growing `AGENTS.md`, and generic framework guidance belongs in `packages/app/app-skills`, linked rather than copied.

## Product plugin policy

Every package directly under `packages/plugins/` declares `nocobase.pluginPolicy` in its package manifest. Both `nocobase.title` and `nocobase.description` must contain non-empty strings for `en-US` and `zh-CN`. Use `preinstall-and-enable` for plugins installed and registered by default, `preinstall-only` for installed plugins that require explicit registration, `do-not-preinstall` for plugins installed separately, and `deprecated` for retired plugins. Use the Default template’s dependencies and plugin registration lists when classifying existing plugins. Run `pnpm plugins:check` to verify the declarations against Default’s dependencies and its client, server and CLI registration lists. Enabled plugins belong in `dependencies`, preinstalled-only plugins in `devDependencies`, and separately installed or deprecated plugins in neither.

## Business Permissions of a Plugin

A plugin registers its own businesses with the authorization plugin from its `shared/access.ts`: a resource type of its own named by the business ids' prefix (`pm` for `pm.issues`), titles and one-line descriptions in its namespace, each level of an action its own action (`edit.related`, `edit.all`; an action without related records as itself), placed in the permission workspace. An action no credential or agent may take declares `humanOnly` with the reason; one every agent may take for a person who holds it declares `agentDefault: true` (never both). A business placed under Business is listed in the role editor without the application selecting it. An application reads what is registered at runtime rather than keeping a union of the plugins' constants. `packages/tools/create-plugin/template/AGENTS.md` carries the rule for generated plugins; change both together.

## Application Themes and UI Styling

For creating or editing theme presets, read `packages/app/app-skills/skills/nocobase-app-development/references/frontend/references/theme.md` from the repository root.

For application UI styling, including plugin UI rendered in an App, use the shared color, font, size, spacing, radius and shadow contract in `packages/app/app-skills/skills/nocobase-app-development/references/frontend/references/theme.md` from the repository root. Prefer its Tailwind utilities so components respond to theme changes; keep deliberate fixed-size exceptions explicit.
