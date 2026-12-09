# The application command line

This page is how to use the application's CLI: which command a task needs, and the rules its `--help` does not state. For a command's flags and arguments, run `pnpm nocobase <topic> <command> --help` rather than guessing; for the whole tree, `pnpm nocobase commands --json`, which lists every command registered here — built-in, the application's and each plugin's — with its source, arguments, flags, examples, and whether it takes `--json`, `--dry-run` and `--force`.

Preinstalled plugins belong in devDependencies and provide Skills. Run `pnpm nocobase plugin register <name>` to enable one. Run `plugin unregister <name>` to retain it for development or `plugin remove <name>` to uninstall it together with its synchronized Skills.

## How to invoke it

`pnpm nocobase <topic> <command>` runs the `nocobase` bin of `@nocobase/app-cli`, which this application depends on. It finds the application from the nearest `package.json` and loads `cli/plugins.ts` and `cli/commands/` itself.

Only `pnpm dev`, `pnpm build`, `pnpm start` and the quality scripts (`pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm check`, …) are scripts. Every other command is reached through `pnpm nocobase`; there is no `pnpm db:apply` or `pnpm config:init`. Older documentation that names a script alias, or an id under the `app` topic such as `nocobase app db apply`, is describing a removed layout.

Write `pnpm nocobase`, not a bare `nocobase`: a machine may have an unrelated global `nocobase` on its `PATH`, while `pnpm` resolves this application's own bin first.

## Find the command by task

| Task                                                                  | Command                                                                                               |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Create `config.yml` for a new checkout                                | `pnpm nocobase config init` (`--dialect <name>` when several drivers are installed)                   |
| Change a configuration value, or read a secret from the environment   | `pnpm nocobase config set key=value`, `--from-env` for secrets                                        |
| Read effective configuration values and their sources                 | `pnpm nocobase config get [path...]`                                                                  |
| Remove YAML configuration values                                      | `pnpm nocobase config unset path` (add `--entry` for a whole map)                                     |
| Change a running application's configuration                          | `pnpm nocobase config set key=value --target store`                                                   |
| Return a runtime-changed value to its default                         | `pnpm nocobase config unset path --target store`                                                      |
| See every instance's configuration state, also with no server running | `pnpm nocobase config status`                                                                         |
| Explain which layer decides a value, list runtime changes             | `pnpm nocobase config get path --explain`, `pnpm nocobase config list --status customized`            |
| Move runtime changes between environments                             | `pnpm nocobase config store export --file f.json`, `config store clear`, `config store import f.json` |
| Confirm the configuration before starting                             | `pnpm nocobase config check`                                                                          |
| See which environment variables the application reads                 | `pnpm nocobase config env`                                                                            |
| Describe every variable for a deployment (`dist/variables.json`)      | `pnpm nocobase config variables`, `--out <file>` to write it                                          |
| Describe section rules and path types (`dist/config-manifest.json`)   | `pnpm nocobase config manifest`, `--out <file>` to write it                                           |
| Apply new migrations and seeds                                        | `pnpm nocobase db apply`                                                                              |
| Undo or rerun the latest migration batch while its branch is open     | `pnpm nocobase db rollback`, `pnpm nocobase db redo`                                                  |
| Start the schema over from empty                                      | `pnpm nocobase db reset` — destructive, see below                                                     |
| Clear a checksum warning after a deliberate, schema-neutral edit      | `pnpm nocobase db repair --dry-run`, then without `--dry-run`                                         |
| Release a migration lock a killed run left behind                     | `pnpm nocobase db unlock`                                                                             |
| Load outstanding sample data in development                           | `pnpm nocobase db sample`                                                                             |
| Read the current data model                                           | the files under `database/<connection>/collections/`, see below                                       |
| Find Collection metadata that disagrees with its table                | `pnpm nocobase collections doctor`                                                                    |
| Check the route declarations and schemas after an API change          | `pnpm nocobase openapi check` (`--all` includes plugin and framework routes)                          |
| Read the OpenAPI document without a running server                    | `pnpm nocobase openapi export --output openapi.json`                                                  |
| Check that client and server declare the same languages               | `pnpm nocobase locales check`                                                                         |
| Add, remove or update a plugin                                        | `pnpm nocobase plugin register`, `plugin unregister`, `plugin remove`, `plugin update`                |
| Check a plugin's registration without changing anything               | `pnpm nocobase plugin inspect <name> --json`                                                          |
| Remove a direct NocoBase package that is not a plugin                 | `pnpm nocobase package remove <package>`                                                              |
| Change a page or an API route a plugin provides                       | `pnpm nocobase plugin eject`; see [plugin overrides](plugin-overrides.md)                             |
| Check the overrides, also after a plugin upgrade                      | `pnpm nocobase plugin eject --check`, `plugin eject --status`                                         |
| Refresh `.agents/skills/` after an install or upgrade                 | `pnpm nocobase skills sync`                                                                           |
| Build for another platform, or re-check an existing `dist/`           | `pnpm build --target <platform>`; `pnpm nocobase dist retarget`, `dist check`                         |
| Give the application a command line of its own, for people and agents | declare `nocobase.cli` in `package.json`, then `pnpm nocobase cli link`; see below                    |
| Pack that CLI, or the agent runner, for the application to serve      | `pnpm nocobase cli build`, `pnpm nocobase cli build --runner`, `--universal`                          |

Every command listed takes `--connection <name>` or `--all` where connections apply; without either it acts on the default connection.

`plugin eject` takes the short plugin name (`users`) like `plugin register` and never runs plugin code. Its modes are `--list`, `<package> <unit...>`, `--remove`, `--status`, `--merged`, `--check` and `--sync`, with `--dry-run` to preview a change; `pnpm nocobase plugin eject --help` describes each.

## Conventions an agent relies on

- **Verify the browser-facing origin before handing over a running application.** Set `app.publicOrigin` to the protocol, host and port the user actually opens, without the application's base path. On a remote development machine, inspect its LAN address or use the established domain instead of assuming `localhost`. An explicit `APP_PUBLIC_ORIGIN` overrides the file, including values in `.env` and `.env.local`; `pnpm dev` must not supply a fallback that overrides the configured origin. Verify an authentication request with the intended browser Origin as well as the page and health endpoint: those two GET requests alone cannot reveal a rejected login origin. `403 INVALID_ORIGIN` means the access address is not trusted; correct the origin configuration rather than disabling origin checks or trusting every host.
- **`--json`** prints one JSON document on stdout, success or failure, the same shape for every command: `{ schemaVersion, ok, command, status, result | error, warnings }`. `status` is `success`, `success-noop` (nothing needed changing: a dry run, or a run that found nothing to do), `partial-success` or `failure`. Read `result` on success; on failure read `error.code`, `error.suggestions` — each a `message` and, where the next step is a command, a `run` with its `command` and `args`, which names `node <dist>/cli/index.js` rather than `pnpm nocobase` in a built `dist/` — and `error.details`. Read `warnings` too, and check the exit code rather than parsing text. `NOCOBASE_CONTENT_TYPE=json` turns `--json` on for every command in a session. What the application logs while a command runs, and a command's progress, go to stderr, also under `--json`. When a command fails for a reason its message does not explain, rerun it with `NOCOBASE_CLI_DEBUG=1` to print the error behind it, redacted, on stderr; do not paste that output anywhere public without reading it.
- **Invalid usage** — a flag or argument the command rejects, or a command that does not exist — fails with `error.code` `INVALID_USAGE`, and its suggestions name the flag or command that was probably meant. Check that suggestion against the task before running it. The message names flags, arguments and allowed values but never repeats a value that was typed, since a mistyped line can carry a secret; compare it with the line you ran.
- **Exit codes** are `0` for success, `1` for a runtime failure and `2` for invalid usage. Keep a non-zero exit visible in your report; do not rerun until it passes by changing flags.
- **Paths** given in a flag resolve from the current directory, as with any command line. The exception is `config init --config`, which resolves against the application root, the same way as `APP_CONFIG_FILE`. A default path a command names in its `--help` is inside the application.
- **Preview first.** `db apply`, `db rollback`, `db redo`, `db reset`, `db repair`, `plugin register`, `plugin unregister`, `plugin remove`, `plugin update`, `package remove` and `skills sync` take `--dry-run`: it changes nothing — it does not even create a SQLite file that does not exist yet — answers `status: "success-noop"`, and returns the plan in `result` — for the `db` commands `result.plan`, one entry per connection and kind with its `action` and the task names. Use it before any change whose effect you have not already confirmed with the user.
- **Destructive commands need `--force` outside a terminal.** `db reset`, `db rollback`, `db redo` and `db repair` ask for confirmation interactively and refuse without `--force` in CI or any non-interactive shell, which is how an agent runs them: `error.code` is `FORCE_REQUIRED` (exit 2), `error.details.plan` is exactly what the command would do, and `error.suggestions` carry the `--force` and `--dry-run` forms. Do not add `--force` on your own initiative to get past that refusal: `db reset` drops every managed table. Show the user the plan, ask, and never run it against a database whose data matters. `db unlock --force` releases a lock that is still sending heartbeats, which lets a second run start beside a live one — only do it when the user confirms the other run is gone. A command that finds the lock held fails with `DATABASE_LOCKED`; `error.details` names the holder (`lockedBy`, `heartbeatAt`, whether it `expired`), and the suggestions say whether unlocking needs `--force`. Waiting and retrying is the usual answer.
- **Do not start the application to run a command.** CLI commands work on files and the database directly; none of them needs `pnpm dev` running.

## Reading and editing application configuration

The commands load the application configuration without starting the server. `config get [path...]` shows effective leaf values and their sources. Omit the paths to list everything, or select a map to expand its leaves. `config set <key=value...>` writes YAML scalars in one batch. Use `--from-env` with the environment variable name for secrets. A set can create child keys beneath an empty YAML value such as `mailers:`. Setting a leaf to `null` writes a null value. `config unset <path...>` removes keys in one batch and keeps empty parent maps. Add `--entry` to remove a whole map. Edit JSON and TOML files directly.

Read these fields under `result.data` when using `--json`.

| Command        | Fields                                                                                                                                                                                                                                                                                      |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `config get`   | `revision`, `items: [{ path, value, source, variable?, secret? }]` and `missing`. Sources are `defaults`, `file` or `env`. Secret values appear as `[redacted]`, including whole maps marked as secret. A custom environment source added in `config/index.ts` currently appears as `file`. |
| `config set`   | `configFile`, `revision`, `changed`, `created`, `unchanged`, `unknownToDefaults`, `shadowed: [{ path, variable? }]` and `unconfirmed`. The original `result.configFile` and `result.changed` fields are also available.                                                                     |
| `config unset` | `configFile`, `revision`, `removed`, `missing`, `fallback`, `shadowed: [{ path, variable? }]` and `unconfirmed`. The `fallback` object maps removed paths to `default`, `env` or `none`.                                                                                                    |

Connection URLs with an embedded password are masked in full. Sensitive URL query parameters and connection string properties are masked in place. Other fields that contain the exact same secret value are also masked.

Both write commands accept `--dry-run` and `--if-revision <revision>`. A dry run adds `planned: [{ path, op, created }]` and returns the current file revision. A write returns the resulting file revision. A successful `config get --json` returns `status: "success"`. Earlier versions returned `"success-noop"` for reads. The write commands return `"success-noop"` for previews, identical assignments and removals of missing paths. A stale revision yields `REVISION_CONFLICT` with `error.details.currentRevision`. `shadowed` identifies paths still supplied by another source, and `unconfirmed` names paths whose effective value could not be confirmed.

For an agent-driven edit, run `pnpm nocobase config get --json` → preview the write with `--dry-run --json` → write with `--if-revision <revision> --json` using the revision from the read → check `shadowed` and, for removals, `fallback`.

### The runtime configuration store

`config.yml` holds the deployment defaults and every setting that cannot change at runtime (bootstrap sections and paths not declared writable). The runtime configuration store, on by default (`config.store.type: database`), holds the current value of writable settings changed while the application runs. Environment variables override both; a value they set is locked while they are set. Pick the layer by the effect you want:

| Effect                                          | Command                                                       | Layer        |
| ----------------------------------------------- | ------------------------------------------------------------- | ------------ |
| Change the default every instance starts from   | `config set key=value`                                        | `config.yml` |
| Change a running application without a redeploy | `config set key=value --target store`, or `PATCH /api/config` | store        |
| Return a runtime change to the default          | `config unset key --target store`                             | store        |
| Force a value nothing at runtime can change     | set its environment variable                                  | environment  |

`--target store` loads the application without starting a server, writes through the same rules as `PATCH /api/config`, and announces the write to running instances; instances without a shared notifier apply it at their next poll (30 seconds by default). It accepts `--from-env`, `--dry-run` and `--if-revision <store revision>`, not `--entry`. Its JSON result is `{ target: "store", revision, changed, applied, pendingRestart, pendingRestartAll, shadowed, warnings, dryRun, takesEffect, hint, announced }`. `takesEffect` is `now`, `restart`, `restartAll` or `shadowed`; report a change as in effect only when it is `now`, and follow `hint` otherwise (it names the environment variable that shadows a value, or the restart needed). Writing the current stored value changes nothing and keeps the revision (`success-noop`); writing the default keeps the entry and warns `CONFIG_STORE_EQUALS_BASE`, so use `unset --target store` to follow the default. Without a store, the command fails with `CONFIG_STORE_DISABLED` and suggests `--target file`. Errors carry a stable `code` and a suggestion; input errors exit 2 and runtime errors exit 1.

`config get --json` items also carry `baseValue` and `baseSource` (the value without the store), `storeValue` and `shadowedBy` when a higher layer hides a stored value, and `status`: `default`, `customized`, `pendingRestart`, `lockedByEnv` or `readonly`. `config status` reads the store revision and the `configNodes` table directly: each instance's revision, online state, pending restarts and errors, and whether instances read different deployment files or environments. `config store export` keeps sensitive values sealed with the application's secrets keys; `import` writes them back in one revision with the same checks as a write.

For an agent changing a running application through the API, follow: `GET /api/config` (read each item's `status` and `actions`; only an item whose `actions` include `set` can be written) → `PATCH /api/config` with `dryRun: true` → `PATCH /api/config` with `expectedRevision` set to `meta.revision.store` → check `takesEffect` → `GET /api/config/status` to see that every instance applied it. The routes need the «Application configuration · View / Change» permission (`settings:config.application`, `read` / `update`); the built-in Agent's run credential is not accepted.

When switching a database connection's `dialect` or `driver`, use `config init` to generate a fresh connection definition. Use `--config` to write it to a separate file if you need to retain the rest of your configuration. Changing individual fields with `config set` can leave fields from the old variant, such as SQLite's `filename` in a MySQL connection.

## Reading the data model

`database/<connection>/collections/` holds what the database currently resolves each Collection to — `collection.json`, `metadata.json` and `schema.json` per Collection, plus `_manifest.json` — written by `pnpm nocobase collections generate`. Read these files, and search across them, rather than inferring the model from migrations. Edit metadata through migrations or the Collection Metadata Service and regenerate, never by hand.

The directory is a local cache for every connection, external ones included: gitignored, safe to delete, and never read back. `db apply`, `db redo`, `db rollback` and `db reset` refresh it for each connection whose migrations they change, and `pnpm dev` does the same after its startup migrations; a built `dist/` never writes it. Run `pnpm nocobase collections generate` yourself only when a command ran with `--no-collections` or warned that the refresh failed, after editing an external connection's `metadata/`, or after another system changed an external connection's schema. `--check` exits non-zero when the files are out of date. Never edit them by hand or import them from a migration.

An external connection's metadata — titles, descriptions and relations its schema cannot express — is written by hand in `database/<connection>/metadata/<name>.json`, one metadata document per Collection, and committed. Edit those files, then regenerate so the cache reflects them; the command reports a document whose Collection the database no longer has as unused metadata.

## A command line of the application's own

Besides `pnpm nocobase`, an application may give the people and agents who use it a CLI of its own, such as `acme`: `@nocobase/app-cli-client` under the application's name, which signs in to the running application and runs the business commands its API publishes (`GET /api/cli/manifest`). Default leaves this optional. To add it, put `"nocobase": { "cli": { "bin": "<command>", "displayName": "<Name>" } }` in `package.json` (the fields are in `@nocobase/app-cli`'s README: the state directory, the environment prefix, the device sign-in client id, the Skill directories it ships to runners, …) and add `@nocobase/app-cli-client` to `devDependencies`. `pnpm nocobase cli link` makes it a command in `node_modules/.bin`; `pnpm nocobase cli build` packs it into standalone tarballs that bundle Node.js, one per platform (`--targets`), in `storage/runners/dist`, which the agents plugin serves to its install script and to runners, and `cli build --runner` packs the runner (`nocobase-runner`, from `@nocobase/agent-runner`) beside it. `--universal` packs one more tarball, `<product>-v<version>-universal.tar.gz`, which carries no Node.js and runs on the machine's own Node.js 24 or newer; alone, without `--targets`, it packs only that one and downloads no Node. It is served to every platform without a tarball of its own, and the install script checks for Node.js 24 before installing it. An application can also serve no tarball at all and name the exact npm versions of its CLI package and `@nocobase/agent-runner` instead (`agents.dist.npm`), which machines install with their own Node.js 24 and npm; the agents plugin's Skill covers both. In production a CI job builds them and mounts them into that storage; do not commit them or bake them into an image.

## The application's own commands

An application's own commands answer under the `app` topic, one file per command under `cli/commands/`. To add or change one, read [adding an application command](commands.md).

## In a built dist/

`pnpm build` writes `dist/cli/index.js`. A deployment runs `node dist/cli/index.js <topic> <command>` from any directory, or `pnpm nocobase <topic> <command>` inside `dist/`. Only runtime commands are registered there — `config`, `db`, `collections`, `locales`, `info`, the application's own commands and plugins' runtime commands. `dev`, `build`, `start`, `dist`, `plugin`, `package` and `skills` exist only in the source checkout. See the `nocobase-deployment` Skill for production procedure.
