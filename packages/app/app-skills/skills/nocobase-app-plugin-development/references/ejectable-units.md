# Ejectable pages and API routes

An application changes a plugin's page or API endpoint by ejecting it: `nocobase plugin eject <package> <unit>` copies the unit's one source file into the application (`client/overrides/<package>/...` or `server/overrides/<package>/...`), where the copy replaces the plugin's and everything else stays the plugin's. A plugin opts in per unit. `@nocobase/app-plugin-users` is the reference implementation: its `package.json`, `client/pages/users/`, `server/routes/users/` and `server/route-kit.ts`.

Make a unit ejectable when applications plausibly need to add to it, such as a column or a field on a record the plugin manages. Keep everything else private.

## The manifest

List the units under `nocobase.ejectable` in `package.json`, paths relative to the package root:

```json
"nocobase": {
  "ejectable": {
    "client": {
      "settingsUsers": "client/pages/users/users.tsx",
      "settingsUserCreate": "client/pages/users/user-form.tsx",
      "settingsUserEdit": "client/pages/users/user-form.tsx"
    },
    "server": {
      "usersListUsers": "server/routes/users/list.ts",
      "usersUpdateUser": "server/routes/users/update.ts"
    }
  }
}
```

A client unit is named by its client route name (the part after the colon of the route id `<package>:<name>`); a server unit by its OpenAPI `operationId`. Names are unique across both sides. Two client units may share a file, as the create and edit routes share one form page.

## Writing an ejectable file

The copy must compile unchanged inside an application and stay thin, so the file holds composition only and the behavior lives in exports that keep following the plugin's upgrades.

- Import only package names and, on the client, `#` package-import aliases; no relative imports. Import the plugin's own building blocks from its public entries by package name (a self-reference such as `import { useUsersList } from '@nocobase/app-plugin-users/client'` inside the users plugin). Export from those entries every hook, component, helper and schema the file uses, each with a doc comment.
- A client page default-exports the page component and uses `#components/*`, `#hooks/*` and `#lib/*` for generic UI: the plugin declares them in `package.json#imports` for its own copies, and in an application the same specifiers resolve to the application's. It translates with `useTranslation('<package name>')` written out, because a copy is read outside the plugin.
- A server route file default-exports `defineApiRoutes(({ container }) => new Hono()...)` from `@nocobase/app-server/router` that registers exactly one endpoint with its full path below `/api`, all middleware inline on that route and authentication and authorization first, before audit and validators. No `use()`, no wildcard, no second path; a router-level `onError` is allowed. Only authenticated endpoints are made ejectable.
- Give the server side one public entry the route files are built from, like `@nocobase/app-plugin-users/server/route-kit`: the guards, the audit description, the transactional submit helper (with an option that hands the callback the transaction connection, so a copy writes its additions in the same transaction), the error handler, and the request and response schemas as Zod objects an application can `.extend()` (strict objects for input, so unknown fields stay rejected).
- Let the client hooks carry what an application adds: the users form takes `extraFields` and `validate`, and the list hook is generic in the row type.

## Publishing

- `files` includes `client` and `server` next to `dist`, so the command finds the source in an installed package.
- Client entries are published as source with declarations: in `publishConfig.exports`, each `./client...` entry keeps `types` on `./dist/client/....d.ts` and points `import` at `./client/....ts`, and `files` excludes `dist/client/**/*.js`. The application's Vite compiles the client source; typechecking goes through the declarations.
- Server entries stay compiled (`dist/server/...js`); the `server/` source ships only to be copied and read. The repository's `pack:check` accepts a published `server/` only for a package with `nocobase.ejectable`, and `database/` source is never published.

## Test the manifest

`validateEjectableManifest(packageDirectory)` from `@nocobase/app-testing/cli` (also `@nocobase/app-cli/testing`) checks the manifest statically, without running plugin code: every listed file exists, no listed file has a relative import other than one of the package's own public entry files, and no server file calls `use()`. It returns the problems as a list:

```ts
// tests/plugin.test.ts of @nocobase/app-plugin-users
import path from 'node:path';

import { validateEjectableManifest } from '@nocobase/app-testing/cli';
import { describe, expect, it } from 'vitest';

describe('@nocobase/app-plugin-users', () => {
  // `nocobase plugin eject` reads `nocobase.ejectable`: every listed file exists and a copy of it compiles in an
  // application unchanged (no relative imports, a server route with no use()).
  it('declares a manifest of ejectable units the eject command accepts', async () => {
    expect(
      await validateEjectableManifest(path.resolve(import.meta.dirname, '..')),
    ).toEqual([]);
  });
});
```

Also test an ejected copy the way an application changes it: the users plugin keeps a copy of each page and of four routes with a `phone` added in `tests/fixtures/ejected-phone/` and `tests/fixtures/phone-app/`, rendered and mounted by its tests, which is what proves the public surface is enough. Document the units, what each file is and a worked example in the plugin's Skill.

Renaming or removing an ejectable unit, its route or its endpoint breaks every application that ejected it: `--check` reports a unit the plugin no longer declares, and the server refuses to start with an override that `overrides nothing`. Treat the manifest, the file's exports in use and the endpoint's method and path as public contract.
