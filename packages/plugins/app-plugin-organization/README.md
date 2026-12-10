# Organization

An optional server plugin for managing departments, department heads, and memberships of existing NocoBase users. Register `@nocobase/app-plugin-organization/server` in the app's server plugins after Authentication and Authorization, then run the application's migrations. Grant `organization:read` for organization queries and `organization:manage` for changes in the permission workspace. The OpenAPI document lists the endpoints under `/api/organization`.

The `@nocobase/app-plugin-organization/shared` entry exports the model, its indexes, and mutation rules. Extensions should register with `organizationServiceToken` during provider boot. The organization service wraps writes in a transaction, compares snapshots, and calls live commit hooks before committing. Register another storage and call `createRoutes` from a route registration to reuse the HTTP operations with a different settings item and storage. The storage supplies its transaction boundary and serializes edits to its own model. Keep identifiers and assignment creation timestamps when carrying draft records into live storage. The database task lock coordinates live writes across server instances.

## Test fixtures

From the repository root, run `APP_TEST_DATA=perf node --import tsx packages/plugins/app-plugin-organization/tests/fixtures/quality-seed.ts` to measure a transaction that renames one department with 2,000 departments, 4,000 positions, 20,000 users, and 20,000 assignments. The measurement includes the lock, the model read, rules, validation, comparison, and persistence.

For permission and API checks, set `APP_TEST_DATA=quality` and supply a synthetic `ORGANIZATION_QUALITY_PASSWORD` of at least 12 characters. Run the same file with `--serve`. It starts an isolated SQLite application on a loopback port and prints the API URL and manifest path. The manifest includes the sample identity grants, protected records, and parameter bindings. Use the same password to sign in to the fixture accounts. Stop the fixture process when finished.
