---
name: nocobase-app-plugin-foundation
description: Use when an application should show which plugins it uses (System settings › System › Plugins), when someone asks why a plugin shows as not enabled, development only or needing attention there or as custom or third-party, when granting who may see that page, or when replacing it. Not for enabling a plugin itself, which is `pnpm nocobase plugin register`.
---

# Plugins page

`@nocobase/app-plugin-foundation` adds System settings › System › Plugins: every plugin the application declares or registers, its installed version and its state, with the commands that enable, update or disable it. The page changes nothing itself and has no detail pages. In Community (`ce`) applications, it also adds System settings › System › Edition and support (`/settings/edition`, gated by `page:settings.edition/access`), with optional partner referral attribution via `NOCOBASE_PARTNER_CODE` (`foundation.partner.code`).

## Register it

```ts
// client/plugins.ts
import foundation from '@nocobase/app-plugin-foundation/client';
// …
foundation(),

// server/plugins.ts
import foundation from '@nocobase/app-plugin-foundation/server';
// …
foundation,
```

It needs the authentication and authorization plugins. When called without options, `foundation()` reads the application edition published by the server (`public.app.edition`) to decide whether to register Edition and support; pass `{ edition }` when an application resolves its edition statically. Earlier `/settings/foundation` and `/settings/capabilities` addresses open the plugins page.

## Who may see it

The settings item «Plugins · View» (`foundation.plugins`, action `read`, in the permission workspace's System subsection) opens the page and its `GET /api/foundation/plugins`. Root has it; grant it to another role like any settings item. Without it a user sees no menu entry, and the API answers 403.

## What a state means

The page classifies each plugin the way `pnpm nocobase plugin inspect <name>` does; both call `classifyPluginRegistration` from `@nocobase/app-server/plugins`.

| Page                       | `plugin inspect`                             | Meaning                                                                                                                                                |
| -------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Enabled                    | `registered`                                 | Registered and deployed with the application.                                                                                                          |
| Enabled · Skills only      | `registered`, `skillsOnly`                   | Ships only Agent Skills; being in `dependencies` enables it.                                                                                           |
| Not enabled                | `unregistered`                               | In `dependencies`, not registered.                                                                                                                     |
| Not enabled · Preinstalled | `preinstalled`                               | In `devDependencies`; a deployed application does not have it.                                                                                         |
| Enabled · Needs attention  | `inconsistent` (`PARTIALLY_REGISTERED`)      | Registered in some of `client/plugins.ts`, `server/plugins.ts` and `cli/plugins.ts` it has an entry for, not all; the page says which part is missing. |
| Enabled · Needs attention  | `inconsistent` (`REGISTERED_DEV_DEPENDENCY`) | Registered but declared in `devDependencies`, so a deployment would miss it.                                                                           |
| Enabled · Needs attention  | `inconsistent` (`DEPENDENCY_MISSING`)        | Registered but not declared in `package.json`.                                                                                                         |
| Enabled · Needs attention  | `registered`, with missing requirements      | A plugin it requires (an `app-plugin-*` dependency or non-optional peer) is not enabled.                                                               |

A plugin's requirements are the `app-plugin-*` and `app-portal-*` packages among its `dependencies` and non-optional `peerDependencies`; `pnpm nocobase plugin register` refuses to enable it before them unless the same command names them. Its optional peers only add features: the enable command leaves them out and the dialog lists them apart. A Commercial plugin shows the edition it needs (`nocobase.edition`), and a retired one (`nocobase.pluginPolicy: deprecated`) is marked deprecated.

Every situation needing attention is fixed by running `pnpm nocobase plugin register` again for the plugin, together with the plugins it requires: `pnpm nocobase plugin register agents knowledge`. Restart `pnpm dev` afterwards; a deployment is rebuilt with `pnpm build --tar` and upgraded with the installer. The commands start with the application's package manager (`pnpm nocobase`, `yarn nocobase` or `npm run nocobase --`), and each has its own copy button.

The disable command is withheld, with the reason, while an enabled plugin still requires the plugin (directly or through another, listed in the order to disable them), while the application's own code imports it (anything but the default entry import that registers it in a composition root; a deployment reads this from what `pnpm build` recorded), or while its `package.json` declaration is missing — the cases in which `plugin unregister` and `plugin remove` refuse.

A deployed application (its `package.json` records `nocobase.builtAt`) lists development plugins from the metadata recorded by the build in `nocobase.developmentPlugins`. To enable one, register it in the source project and redeploy. Older builds require a rebuild to list these plugins.

## Where a plugin comes from

A «Custom» badge marks a plugin whose source is in the application itself, usually under `packages/`, even when its name starts with `@nocobase/`: the project maintains and upgrades it. A «Third-party» badge marks a package from any other scope than `@nocobase`. An official plugin has no badge and follows the platform's upgrades. The source filter shows only when the application has a custom or third-party plugin, and combines with the state filter and the search.

The API's `source` and `plugin.source` in `pnpm nocobase plugin inspect <name> --json` give the same answer (`official`, `custom`, `third-party` or `unknown`), decided by `resolvePluginSource` from `@nocobase/app-server/plugins`; a plugin declares nothing for it. `pnpm build` records it in `nocobase.pluginSources` of `dist/package.json`. `unknown` means the deployment's build predates that record: rebuild and redeploy.

## Name and description

The page shows a plugin by the `title` and `description` its `package.json` declares under `nocobase`, one string or one per locale, falling back to the short package name. See the plugin development Skill's package contracts for the field.

## Replace the page

Override the route id `@nocobase/app-plugin-foundation:plugins` with `routeComponentOverrides` in `client/runtime.ts`; `usePlugins()` from `@nocobase/app-plugin-foundation/client` reads the same data.

## Use it on another page

`usePluginRows({ enabled, staleTime })` and `CommandDialog` from `@nocobase/app-plugin-foundation/client/page-kit` give another page the page's rows, the package manager and whether the application is deployed, and the same enable and command dialogs, without the page's filters or its address parameters. Pass `enabled: false` to a viewer without «Plugins · View» so they never get a 403, and a `staleTime` when the page only needs the list in passing, since a source checkout reads every plugin's manifest and the application's source to answer. Give the dialog `deployed`: in a deployment it says the plugin is enabled in the source project and redeployed. The Default template's homepage uses them for the cards of plugins installed but not enabled.

## Ejecting pages and API routes

Run `pnpm nocobase plugin eject foundation --list` to see the units this plugin publishes. Copy a unit into your application with `pnpm nocobase plugin eject foundation plugins foundationListPlugins`. The application loads its copy in place of the original.

Pages: `plugins`, `edition`, `legacyFoundation`, `legacyCapabilities`, `legacyCapabilityDetail`.
