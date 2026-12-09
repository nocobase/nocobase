# Configuration store schema

The plugin migrates its tables on the application's default database connection. Keep merged migrations immutable.

The isolated store integration test seeds the two tables and uses `tests/fixtures/quality-seed.json` to identify its records and declare their access surface. Neither table has an HTTP operation or application permission in this plugin version.
