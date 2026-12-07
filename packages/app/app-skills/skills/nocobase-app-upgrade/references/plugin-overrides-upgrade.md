# Plugin overrides: adopting them and upgrading ejected copies

An application takes over a plugin's page or API route with `pnpm nocobase plugin eject`, which keeps copies in `client/overrides/` and `server/overrides/` and generates an `index.ts` in each. Read this when TARGET adds those directories, and whenever an upgrade changes a plugin the application has ejected units of.

## Adopting overrides

A TARGET that ships `client/overrides/index.ts` and `server/overrides/index.ts` passes them to the runtimes. Upgrade `@nocobase/app-client`, `@nocobase/app-server` and `@nocobase/app-cli` first, then:

1. Take the TARGET lines of `client/runtime.ts` and `server/runtime.ts` that import `./overrides/index.js` and pass it to `defineAppRuntime()`: `routeComponentOverrides` on the client and `apiRouteOverrides` on the server. Keep every other option the application has.
2. Run `pnpm nocobase plugin eject --sync`. It creates both modules, empty, or regenerates them from copies already on disk; do not copy TARGET's `index.ts` files by hand.
3. If the application already passes its own `routeComponentOverrides` (a hand-written `client/route-overrides.ts`), pass both lists: `routeComponentOverrides: [...ejectedOverrides, ...routeComponentOverrides]`, importing the generated module as `ejectedOverrides`. A hand-written replacement of a page the plugin now makes ejectable can stay; convert it to an ejected copy only when the user wants the plugin's page with changes rather than a page of their own.
4. Take TARGET's `tests/server/plugin-route-overrides.test.ts` (every override answers an anonymous request `401`), `tests/project/plugin-overrides.test.ts` (the copies and the index files agree) and `tests/helpers/reduced-runtime.ts`. A test of the application's own that starts the server runtime with a reduced plugin list builds it with that helper's `runtimeWithoutPlugins()`, which leaves the overrides out with the plugins; one that spreads `appRuntime` itself fails to start as soon as a server unit is ejected, with `API route override ... could not build its router`.
5. TARGET's `.agents/rules/plugin-overrides.md` and its entry in `AGENTS.md` are template guidance: take them with the rest of the rules files.
6. `pnpm nocobase plugin eject --check` answers `0 ejected copies, registrations consistent.` or the count of copies, and `pnpm typecheck` passes.

## After upgrading a plugin with ejected copies

A copy does not follow the plugin; what it imports from the plugin does. After the dependency update, before starting the application:

1. `pnpm nocobase plugin eject --status` lists every copy with its recorded and installed versions, and says whether the plugin's file changed since the copy was made (it compares the hash in the copy's header with the installed file).
2. For each copy whose upstream changed, compare it with the installed source. The header names the path: `// Ejected from <package>@<version>: <path> (sha256:...) units: ...` corresponds to `node_modules/<package>/<path>`, such as `node_modules/@nocobase/app-plugin-users/server/routes/users/update.ts`. Read the plugin's CHANGELOG for that range, then merge the plugin's change into the copy, keeping the application's additions. The application's Git history of the copy shows what the application added.
3. Record the merge: `pnpm nocobase plugin eject <package> <unit...> --merged` writes the installed version and hash into the header.
4. `pnpm nocobase plugin eject --check` must pass: it fails when the installed plugin no longer declares a unit the application ejected, when a copy has no valid header, or when the index files and the copies disagree (`--sync` repairs the index files).
5. Typecheck, run the tests that cover the copies, and start the application. A start that fails with `API route override ... overrides nothing: no plugin registers <METHOD> <path>` means the plugin renamed or removed the endpoint the copy replaces: eject the new unit and move the application's additions into it, or remove the copy with `--remove` when the plugin now covers the need.

A copy whose upstream did not change needs nothing. Never resolve a conflict by re-ejecting over a copy with local changes without carrying those changes over; `--remove` reports when a removed copy had local changes.
