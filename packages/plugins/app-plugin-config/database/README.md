# Configuration store schema

The plugin migrates its tables on the application's default database connection. Keep merged migrations immutable.

`configEntries` and `configMeta` hold the stored values and the store revision; `configNodes` holds one row per running instance, written only by that instance. `configAppearanceAssets` holds one row per uploaded brand image with the disk that stores it; the first start after an upgrade adds the rows of images uploaded before. The integration tests seed the tables and use `tests/fixtures/quality-seed.json` to identify their records and declare their access surface. The tables are internal. Plugins access settings through `app.config` and operators inspect values and node status with the local `nocobase config` commands.
