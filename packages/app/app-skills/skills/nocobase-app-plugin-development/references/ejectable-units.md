# Ejectable pages and API routes

An application changes a plugin's page or endpoint by copying its source file with `nocobase plugin eject` and editing the copy, which then takes the place of the plugin's. Write a plugin so that this works: `@nocobase/app-plugin-users` is the reference.

## Rules

- **One endpoint, one file.** Each file under `server/routes/` default-exports `defineApiRoutes(({ container }) => new Hono()…)` registering one endpoint: its full path below `/api`, all of its middleware inline with sign-in and permission first (none on a route that is public on purpose), no `use()` and no wildcard. A router-level `onError` is fine. `server/routes/index.ts` only lists the files in mounting order, a fixed segment before a `/:id` sibling.
- **A page file is composition.** Loading, state and saving live in exported hooks and components; the page file wires them together and default-exports the page. Let the hooks carry what an application adds, as `useUserForm({ extraFields, validate })` does.
- **Import by package name.** A page or route file has no relative import. It imports the plugin's own code from the plugin's public entries by package name, such as `@nocobase/app-plugin-users/client` and `@nocobase/app-plugin-users/server/route-kit`, and a page takes generic UI from `#components/*`, `#hooks/*` and `#lib/*`. Export whatever such a file needs from a public entry, with a doc comment, and export schemas as Zod objects an application can `.extend()`.
- **A page that renders text of its own names its namespace**: `useTranslation('<package name>')`, written out. A page that only composes components or redirects needs no `useTranslation`, because the components it renders translate their own text.
- **List every endpoint, and every page an application may change**, in `package.json`, a page by its route name and an endpoint by its `operationId`:

  ```json
  "nocobase": {
    "ejectable": {
      "client": { "settingsUsers": "client/pages/users/users.tsx" },
      "server": { "usersListUsers": "server/routes/users/list.ts" }
    }
  }
  ```

- **Publish the source.** `files` includes `client` and `server`. Each `./client…` entry of `publishConfig.exports` keeps `types` in `dist` and points `import` at the `.ts` source, with `dist/client/**/*.js` left out of `files`; server entries stay compiled.

## Test

`validateEjectableManifest(packageDirectory)` from `@nocobase/app-testing/cli` returns what breaks these rules; expect it to be empty. Mount each route file on its own and assert its anonymous response: a refusal, or the normal answer for a public route such as the invitation lookup, as `tests/routes.test.ts` of the users plugin does.

A unit's name, a route's method and path and the exports a listed file uses are public contract: changing one breaks the applications that ejected it.
