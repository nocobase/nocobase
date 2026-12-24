# @nocobase/db-oracle

## 3.0.0-beta.3

### Patch Changes

- 4f91786: Share driver option validation and connection object filtering across database dialects.
- Updated dependencies [8964dc1]
- Updated dependencies [4e47726]
- Updated dependencies [4e47726]
- Updated dependencies [4f91786]
  - @nocobase/db@3.0.0-beta.4

## 3.0.0-beta.2

### Patch Changes

- c3c9b2a: Fix Oracle comparisons, SQL Server foreign keys, PostgreSQL backup errors, installer checks, shared package scaffolding and authorization plugin peer dependencies.
- Updated dependencies [3900b4a]
  - @nocobase/db@3.0.0-beta.2

## 3.0.0-beta.1

### Patch Changes

- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.
- Updated dependencies [85b372e]
- Updated dependencies [cf23bfe]
  - @nocobase/db@3.0.0-beta.1

## 3.0.0-beta.0

## 0.1.0-beta.8

### Patch Changes

- e7729f6: Support membership filters in repository queries and access policies so large identifier sets can be matched without a separate equality check for every identifier.
- Updated dependencies [e7729f6]
- Updated dependencies [fca1cdf]
  - @nocobase/db@1.0.0-beta.35

## 0.1.0-beta.7

### Minor Changes

- 6ae54eb: Declare which configuration paths are writable, how changes apply, which paths are secret, and which fields each driver accepts. Export those declarations and path types in a value-free build manifest, and report fields that do not belong to the selected variant.

### Patch Changes

- Updated dependencies [6ae54eb]
  - @nocobase/db@1.0.0-beta.33

## 0.1.0-beta.6

### Patch Changes

- d42346c: Retire the Examples application template. `@nocobase/app-template-examples` is no longer published, and `create-app` drops the `examples` template alias, so `--template examples` no longer names a template; `default` is the open-source template. The Default template, the Skills shipped with the application, library and plugin packages, and the comments in the server, CLI and database driver packages no longer refer to the Examples template.

## 0.1.0-beta.5

### Patch Changes

- 0037dd2: Preserve primary-key deferrability, index validity, partial-index restrictions, and index comparison compatibility during schema inspection and resolution. Keep optimistic single-row updates on the cardinality-checking path for generated or cascading locating keys, deferred or invalid constraints, unsafe partial or invalid indexes, and incompatible or unknown index equality semantics, including operator classes. Exclude PostgreSQL traditional inheritance parents whose unique keys do not cover child rows, while retaining eligible declaratively partitioned tables. Keep the preferred record identity instead of substituting a secondary unique key that a trigger could reassign, and diagnose unsuccessful writes using current rows even inside repeatable-read transactions. Roll back unsuccessful conditional writes, including statement-trigger effects from zero-row updates, before reporting the original missing-record or version-conflict error. Preserve earlier caller work and roll back writes that unexpectedly affect multiple rows or cannot reload their result. Keep Oracle character identities with session-dependent or unknown comparison semantics on the cardinality-checking path, without caching NLS settings or changing session behavior; numeric and explicitly binary character keys remain eligible. Associate constraints with their named backing indexes so comparison and validity metadata survive reordered or additional index keys, with order-independent column matching for unnamed references. Preserve all constraint references and deduplicate index keys when Oracle constraints share a backing index, so each constraint inherits its comparison and validity restrictions. Preserve usable Oracle local, global and composite partitioned unique indexes by checking partition and subpartition usability instead of treating their aggregate N/A status as invalid. Preserve SQL Server nullable unique identities whose index predicates only exclude null keys, and keep restricted unique indexes droppable through the Builder.
- Updated dependencies [98b3862]
- Updated dependencies [b22d999]
- Updated dependencies [0037dd2]
- Updated dependencies [14b7aec]
- Updated dependencies [0037dd2]
  - @nocobase/db@1.0.0-beta.21

## 0.1.0-beta.4

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.
- Updated dependencies [cf23bfe]
  - @nocobase/db@1.0.0-beta.19

## 0.1.0-beta.3

### Minor Changes

- 463a7a8: `@nocobase/db-testing` can run tests on every server dialect. `@nocobase/db-kingbase`, `@nocobase/db-oceanbase`, `@nocobase/db-mssql`, `@nocobase/db-oracle` and `@nocobase/db-dameng` each export a `testDatabaseProvisioner` from a new `./testing` entry, with defaults matching the services in the examples application's `docker-compose.yml`: KingbaseES isolates a test database in a schema, OceanBase and SQL Server in a database, and Oracle and Dameng in a user of its own, since both inspect the connected user's objects. `@nocobase/db-testing` declares the five as optional peers. `createSqlTestDatabaseProvisioner()` from `@nocobase/db/testing` accepts a list of statements for a step, binds every `??` and `?` in them to the database's identifier, and takes an `identifier` option for a server that folds unquoted names to upper case; when a later create statement fails, it drops what the earlier ones created. The Oracle provisioner drops a test user on every supported version rather than only on 23ai, and grants it the materialized view and synonym privileges a migration may need. `@nocobase/db-testkit` exports `describeTestDatabaseProvisioner()`, the suite each dialect's integration tests run against its provisioner.

### Patch Changes

- be0fbbd: Each dialect's Compose service for its integration suite is declared in `scripts/integration-service.ts`, which the suite's runner and the repository's `pnpm test:db` both read. Nothing these packages ship changes.
- Updated dependencies [21d274c]
- Updated dependencies [7f9450e]
- Updated dependencies [4403687]
- Updated dependencies [be0fbbd]
- Updated dependencies [463a7a8]
- Updated dependencies [be0fbbd]
- Updated dependencies [7dbc54b]
- Updated dependencies [463a7a8]
- Updated dependencies [be0fbbd]
- Updated dependencies [463a7a8]
- Updated dependencies [7dbc54b]
- Updated dependencies [0b933b3]
- Updated dependencies [21d274c]
  - @nocobase/db@1.0.0-beta.17

## 0.1.0-beta.2

### Patch Changes

- e0c4b3d: Add a transaction-safe physical row upsert API and use it through a unified Queue adapter accepting DatabaseConnection, with the upstream Knex client bridge kept private. Fix scheduler startup across database dialects while preserving schedule execution history.

  Preserve the outer Oracle transaction when a nested savepoint completes, allowing inserted rows to roll back with their owning transaction.

  Retry deadlocks with bounded backoff when a physical row upsert owns its transaction; preserve caller-owned transaction boundaries and propagate failures requiring the caller to retry.

  Recognize Dameng unique-key conflicts during concurrent upserts and preserve the outer transaction when knex-dm finishes a nested savepoint.

  Declare Knex as a Dameng runtime dependency so nested transaction support also works in registry installations.

- Updated dependencies [e0c4b3d]
  - @nocobase/db@1.0.0-beta.10

## 0.1.0-beta.1

### Minor Changes

- 63db898: Move concrete database connection types into their owning dialect packages and keep the core connection contract independent of installed dialects. Import `SqliteConnectionConfig`, `PostgresConnectionConfig`, `MysqlConnectionConfig`, `OracleConnectionConfig`, and `MssqlConnectionConfig` from the corresponding `@nocobase/db-<dialect>` package instead of `@nocobase/db`.

  `ConnectionConfig` and the default `DatabaseConfig` and `AppDatabaseConfig` now describe the common runtime contract. For strict configuration checking, supply a concrete connection type or use `DatabaseConfigFromDrivers` and `AppDatabaseConfigFromDrivers`. The core also exports `DriverConnectionConfig` and `ConnectionConfigFromDrivers` for reusable driver inference. Preserve mutually exclusive host and socket targets in MySQL and OceanBase configuration and factory options.

### Patch Changes

- 63db898: Let a driver declare the connection shape its hooks receive.

  Splitting the dialects into packages left the driver descriptor's hooks disagreeing about how to say "a connection": seven took `unknown` and `resolveConnection` took the closed `ConnectionConfig` union. Neither is a type a contributed dialect can work with, so each package asserted its way back to its own — `@nocobase/db-dameng` through `source as unknown as DamengConnectionConfig`, a double assertion, which is what two types with no overlap require.

  `DatabaseDriverDefinition<TDialect, TConfig>` now carries the connection type, and every hook receives it. All eight dialect packages name theirs and the assertions are gone; the lint rule that reports a redundant assertion is what removed the last of them.

  The hooks are declared as methods rather than function properties. TypeScript checks method parameters bivariantly, which is what lets a driver narrowed to one dialect sit in the `drivers` map holding drivers for all of them. The pairing that gives up on is one the runtime enforces anyway: a driver is looked up by the connection's own dialect, so it is only ever handed a config of the dialect it declares.

  `DatabaseConfig` is now an alias of `ExtensibleDatabaseConfig<ConnectionConfig>` rather than a second interface. The two were written out separately and stayed field-for-field identical, which left every consumer choosing between two names for one shape — `@nocobase/app-server` chose the closed one, which is why an application could not configure a contributed dialect at all.

  Also: `AnyConnectionConfig` is exported as the constraint to write connection-generic code against; `BaseConnectionConfig.pool` is `Knex.PoolConfig` instead of `unknown`, which is what `configurePool` already said it was; and `@nocobase/db-oceanbase` declares `OceanbaseConnectionConfig` instead of reusing `MysqlConnectionConfig`, whose dialect literal is `'mysql'`.

  This is a step toward inferring a database's connections from its registered `drivers`, which would turn `Database dialect "..." is not registered.` from a startup error into a compile error. That inference needs the driver to own its connection type first.

- Updated dependencies [63db898]
- Updated dependencies [63db898]
- Updated dependencies [a60decd]
- Updated dependencies [1c70f60]
- Updated dependencies [63db898]
  - @nocobase/db@1.0.0-beta.7

## 0.1.0-beta.0

### Minor Changes

- ceb356b: Add dialect factories and driver descriptors for MySQL, SQLite, MSSQL, and Oracle.

### Patch Changes

- ceb356b: Move all concrete dialect connection resolution, schema inspectors, native
  driver loading, pool hooks, precise integer codecs, and capability profiles into
  the corresponding dialect packages. `@nocobase/db` now requires an explicitly
  registered dialect driver and no longer exports concrete dialect inspectors or
  native-driver fallbacks.
- ceb356b: Expose the dialect runtime strategy contract used by database connections and
  the Knex-backed query, repository, schema, and application composition
  adapters. Dialect packages now own connection defaults, ownership identity, and
  local storage preparation, while the database configuration API accepts
  additional dialect identifiers without core changes.
- ceb356b: Add the destructive `pnpm migrate --fresh --force` workflow for managed
  connections. It clears dialect-owned schema objects, reruns visible migrations,
  requires confirmation in interactive terminals, and rejects external
  connections.
- 590861e: Decode JSON columns according to a result form the dialect declares instead of guessing from the value.

  A driver either parses a JSON column before returning the row or hands back the stored text, and the returned value carries no evidence of which. Decoding by attempting to parse any string therefore corrupted a JSON string whose content is itself JSON: writing `'{"a":1}'` and reading it back produced the object `{ a: 1 }` on PostgreSQL, Kingbase, MySQL, and OceanBase, whose drivers parse JSON themselves. Each dialect now declares `jsonResults`, and a value that a text driver cannot parse is reported as `INVALID_STORED_VALUE` rather than returned as the raw string.

  Where the driver can be told to behave the other way, the declaration is derived from the resolved connection rather than fixed: mysql2 returns a json column as text under `jsonStrings`, which reaches it through `driverOptions`, and the Dameng driver decodes the column under `parseJson`. A fixed declaration would be wrong for exactly those connections, which is the failure this change exists to remove.

  Query and Repository also no longer disagree about a column holding the JSON literal `null`: Query fell back to the raw value whenever a decoder legitimately returned `null`, so the stored text leaked back to the caller.

  Altering a JSON column on Oracle no longer fails with `ORA-40664`. Knex compiles a JSON column to `varchar2(4000) check (col is json)`, and repeating that definition on a MODIFY asks Oracle for a second IS JSON check constraint on the same column. A dialect now learns whether a column is being created or redefined, and Oracle omits the constraint while altering; the MODIFY leaves the constraint the original definition created in place.

  A dialect that builds a JSON column as something other than Knex's `json()` also loses the JSON default handling that comes with it, and an object default would reach the column as `[object Object]` — on Oracle that is text its own IS JSON constraint then rejects. Such a dialect now asks for the default as encoded text, while MySQL keeps receiving the value because that is what makes it compile the expression form its engine requires. A JSON default consequently works on Dameng, where the column is a plain clob and the default was silently stored as something that could not be read back.

- 35f9722: Give every dialect package a `check` script.

  `db-sqlite`, `db-mysql`, `db-oracle`, `db-mssql` and
  `db-testkit` gain the `check` script the other dialect packages already had;
  `db-testkit` also typechecks its unit and integration trees there, which its
  base `typecheck` does not cover.

- ceb356b: Use Oracle identity columns for auto-increment fields instead of Knex's legacy sequence and trigger implementation.
- ceb356b: Make dialect integration tests own their disposable Docker Compose environments
  with random host ports and automatic cleanup.
- ceb356b: Remove the Dameng/DMDB driver from the examples application so its default development configuration uses SQLite without requiring a local DMDB service, and provide a development Docker Compose file for the supported server-backed database dialects. Improve Oracle schema normalization so repeated nullable column changes are skipped across all column types, map integers with enough precision for the full 32-bit range, and accept the application's ISO timestamp seed format.
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [590861e]
- Updated dependencies [e11b855]
- Updated dependencies [72ed008]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [e11b855]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [590861e]
- Updated dependencies [ceb356b]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
  - @nocobase/db@1.0.0-beta.5

## 0.0.1

### Minor Changes

- Add the Oracle dialect factory, driver descriptor, schema inspector, session pool hooks, and Knex client integration for `@nocobase/db`.
