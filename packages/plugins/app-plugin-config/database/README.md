# Configuration store schema

The plugin migrates its tables on the application's default database connection. Keep merged migrations immutable.

`configEntries` and `configMeta` hold the stored values and the store revision; `configNodes` holds one row per running instance, written only by that instance. The integration tests seed the tables and use `tests/fixtures/quality-seed.json` to identify their records and declare their access surface. None of the tables is exposed as records: the configuration routes report their content as configuration items and node status, behind the `config.application` settings item.
