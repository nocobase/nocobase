# Plugin pages and API routes this application took over

Read this before changing a page or an API route a plugin provides, or anything under `client/overrides/` or `server/overrides/`. How to eject, adapt a copy and merge a plugin upgrade into it is in [plugins](../skills/nocobase-app-development/references/plugins.md#customizing-a-page-a-plugin-owns); this file holds what this application requires.

## Only through `nocobase plugin eject`

Beyond the options a plugin takes in `client/plugins.ts` or `server/plugins.ts`, a plugin's page or API route is changed only by ejecting it: `pnpm nocobase plugin eject <package> --list` names the units a plugin offers, and `pnpm nocobase plugin eject <package> <unit...>` copies each unit's file into this application and registers the copy in place of the plugin's. Everything not ejected stays the plugin's and follows its upgrades. Never redeclare a plugin's route, copy its source by hand, or edit anything under `node_modules`.

## Where copies live

| Path                                | What it holds                                                                                       |
| ----------------------------------- | --------------------------------------------------------------------------------------------------- |
| `client/overrides/<package>/<path>` | A copy of the plugin's `client/<path>` page; its first line records the package, version and hash   |
| `server/overrides/<package>/<path>` | A copy of the plugin's `server/<path>` route; one endpoint, its middleware inline                   |
| `client/overrides/index.ts`         | Generated: the copies as `routeComponentOverrides`, which `client/runtime.ts` passes to the runtime |
| `server/overrides/index.ts`         | Generated: the copies as `apiRouteOverrides`, which `server/runtime.ts` passes to the runtime       |

Nothing else goes in these directories. Edit a copy in place and keep its first line. Never edit either `index.ts`: `pnpm nocobase plugin eject <package> <unit...> --remove` removes a copy and `pnpm nocobase plugin eject --sync` regenerates both modules from the copies on disk. Keep the two runtime files passing them.

## A copy keeps the plugin's contract

- A server copy authenticates and authorizes before anything else and registers exactly its one endpoint, with no `use()`; the plugin's route kit (`<package>/server/route-kit` where the plugin has one) carries the middleware, schemas and helpers to extend. `tests/server/plugin-route-overrides.test.ts` asserts that every override answers an anonymous request with `401`.
- A page copy keeps `useTranslation('<package>')` for the plugin's keys. A string the application adds to its copy is a key of the application's own, written in `client/locales/en-US.ts` and `zh-CN.ts` and called as `t('userManagement.phone', { ns: APP_NS })`, with `APP_NS` from `@nocobase/i18n/client`. `tests/client/app-locale-coverage.test.ts` checks those keys in a copy and leaves the plugin's to the plugin. A page test renders a copy with `namespace` set to the plugin's package name and `application: { namespace: packageMetadata.name, resources: locales }` in `renderWithApp()`, so `APP_NS` reaches the application's translations.

## Checks

`pnpm nocobase plugin eject --check` must pass; `tests/project/plugin-overrides.test.ts` runs the same check. After upgrading a plugin, `pnpm nocobase plugin eject --status` lists the copies whose upstream file changed; merge each change by hand, then record it with `pnpm nocobase plugin eject <package> <unit...> --merged`.
