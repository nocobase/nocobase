# Plugin overrides in an upgrade

Read this when TARGET adds `client/overrides/` and `server/overrides/`, and when an upgrade moves a plugin the application has ejected copies of. How overrides work is in the `nocobase-app-development` Skill's `references/plugin-overrides.md`.

## Adopting the directories

1. Take the TARGET lines of `client/runtime.ts` and `server/runtime.ts` that import `./overrides/index.js` and pass it to `defineAppRuntime()` as `routeComponentOverrides` and `apiRouteOverrides`, keeping the application's other options. An application that already passes its own `routeComponentOverrides` passes both lists.
2. Run `pnpm nocobase plugin eject --sync`, which creates both `index.ts` modules; do not copy TARGET's.
3. Take TARGET's `tests/server/plugin-route-overrides.test.ts`, `tests/project/plugin-overrides.test.ts` and `tests/helpers/reduced-runtime.ts`. A test of the application's own that starts the server with a reduced plugin list builds its runtime with `runtimeWithoutPlugins()`.

## After upgrading a plugin with ejected copies

A copy does not follow the plugin; what it imports from the plugin does. Before starting the application:

1. `pnpm nocobase plugin eject --status` lists the copies whose plugin file changed since they were made.
2. For each, compare the copy with `node_modules/<package>/<path>`, which its first line names, and merge the plugin's change into the copy, keeping what the application added.
3. `pnpm nocobase plugin eject <package> <unit...> --merged` records the merge.
4. `pnpm nocobase plugin eject --check` passes; then typecheck and run the tests.

A start that fails with `overrides nothing` means the plugin renamed or removed the route: eject the new unit and carry the application's changes over, or remove the copy with `--remove`.
