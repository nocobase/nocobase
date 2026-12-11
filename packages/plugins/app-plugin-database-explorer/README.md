# @nocobase/app-plugin-database-explorer

Read-only endpoints for browsing an application's database connections, the collections on each one, and their fields, with a typed client (`DatabaseExplorerClient`) for an application that builds its own page on them. The plugin contributes no pages, owns no tables, contributes no migrations, and exposes no endpoint that writes anything.

## Register the plugin

```ts
// server/plugins.ts
databaseExplorer;

// client/plugins.ts
databaseExplorer();
```

Register Authentication and Authorization before it on both runtimes; the routes resolve both.

## Access

Every endpoint requires authentication and then `page:database-explorer/access`. The client entry exports it as `DATABASE_EXPLORER_ACCESS`; an application that builds a page on these endpoints declares its route with the same grant, so one grant governs its menu entry and a direct API call alike and the entry can never be visible to someone the API refuses.

The seeded System Administrator permission set grants `page:*/access`, so an administrator reaches the endpoints with no further configuration. Any other role needs an explicit grant:

```json
{
  "resource": { "type": "page", "id": "database-explorer" },
  "actions": [{ "action": "access" }]
}
```

## Endpoints

| Method and path                                                                            | Returns                                                                                                                                 |
| ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/databaseExplorer/connections`                                                    | `{ data: [...], meta: { total } }`: every configured connection; the default one has `isDefault: true`                                  |
| `GET /api/databaseExplorer/connections/:connection/collections`                            | One page of collections, `{ data: [...], meta: { nextPageToken? } }`; accepts `pageSize` (1–500, default 20), `pageToken` and `refresh` |
| `GET /api/databaseExplorer/connections/:connection/collections/:collection`                | The resolved definition, its fields, and any resolution warnings                                                                        |
| `GET /api/databaseExplorer/connections/:connection/collections/:collection/physicalSchema` | The physical columns, indexes, keys, and constraints behind it                                                                          |

Successful responses are `{ data }`, and lists `{ data, meta }`. Failures use the standard `/api` error body with `domain` `databaseExplorer` and a stable `reason`: `DATABASE_EXPLORER_FORBIDDEN` (403), `CONNECTION_NOT_FOUND` and `COLLECTION_NOT_FOUND` (404), `INVALID_CURSOR` and `INVALID_LIST_OPTIONS` (400, when the database refuses a page token or page size), `COLLECTION_UNRESOLVABLE` (400 `FAILED_PRECONDITION`, when a Collection's stored metadata and its table disagree or its name collides with another table; `error.metadata.issues` lists the resolution issue codes), `DATABASE_UNAVAILABLE`, `CONNECTION_UNAVAILABLE`, `CONNECTION_UNREACHABLE` and `SCHEMA_READ_DENIED` (503 `UNAVAILABLE`), and `INSPECTION_TIMEOUT` (504, when the connection does not answer within 30 seconds). A malformed `pageSize`, `pageToken` or `refresh`, or a blank or padded Collection name, is refused before any database is read with `400 INVALID_ARGUMENT`, reason `INVALID_INPUT`, domain `app`.

Every response carries `Cache-Control: private, no-store`. The collection list (on its first page), a definition and a physical schema accept `refresh=true`, which drops what the connection has cached about its Collections before reading, so a change made outside the application shows without a restart.

The running application's API document lists these endpoints under the `DatabaseExplorer` tag with their parameters, response schemas and errors: open `/api/swagger/docs` while signed in, or read the JSON at `/api/swagger`.

A collection's definition and its physical schema are separate requests because each one costs a full schema inspection. Bundling them would pay for two round trips against a possibly remote database every time someone clicks a collection, for a view most never open.

The definition and physical responses use the same document shapes as the collection artifact files under `database/<connection>/collections/<name>/`, so a response and a committed artifact can be compared field by field.

## What a connection reports

Listing connections reads configuration and opens no database. That is what keeps one unreachable external database from failing the whole listing, and it is a property of not making the call rather than of catching an error.

Each connection reports its `name`, whether it is the default, its `dialect` and `driver`, whether its schema is `managed` or `external`, the logical `databaseName` and `schemas` it targets, its `naming` options, and its declared `internalTables`. SQLite reports no database name, Oracle reports its `serviceName`, and every other dialect — including commercial ones this plugin does not name, such as KingbaseES, Dameng and OceanBase — reports its `database` and `schema` settings when they are plain strings.

It never reports `password`, `username`, `host`, `port`, `socketPath`, a SQLite `filename`, `ssl` material, `driverOptions`, or `pool`. The password is obvious. The rest are excluded because these endpoints are for reading schemas: the account name is half a credential, and the host and file path locate the database for anyone who reaches them, while neither helps a viewer understand a table.

That exclusion is enforced as an allow-list rather than a redaction pass, in `server/connection-summary.ts`. The dialect list is open, so a dialect package added later can introduce a field of its own — an API token, say. An allow-list keeps that field inside without anyone revisiting the file; a deny-list would publish it the day it was added.

## What read-only means here, exactly

The Explorer issues no write of its own: there is no write endpoint, no migration, and no schema operation in its code. One qualifier is needed to make that honest rather than merely reassuring.

Reading a collection initializes the collection registry. On a managed connection, the metadata store creates `__nocobase_collection_metadata` and its companion cache-version table when missing, and initializes the version row. **Business collections, their rows, and existing metadata documents remain unchanged.** This initialization can happen on a first Explorer read, including after an upgrade adds bookkeeping. External connections use a directory-backed metadata store and do not create these tables.

`tests/read-only.test.ts` verifies this boundary against a database created with raw SQL: the first read adds only the two metadata bookkeeping tables and leaves the business table untouched. Once initialization is complete, subsequent reads preserve the physical schema and every row, including the bookkeeping rows.

## Pagination

`DatabaseExplorerClient.allCollections()` follows the server's page tokens to the end, for a page that filters by name in the browser: stopping at the first page would hide collections a connection has and let a search come back empty for one of them. The walk is bounded, and a connection that exceeds the bound reports `truncated: true` rather than truncating silently.

## Localization

The plugin ships no server locale resources. Failures answer with a stable `reason` and a fixed English message, and a page built on the endpoints renders the wording for that reason in the viewer's language. Declaring server locales that nothing consults would read as translated API errors without producing any.

## Ejecting pages and API routes

Run `pnpm nocobase plugin eject database-explorer --list` to see the units this plugin publishes. Copy a unit into your application with `pnpm nocobase plugin eject database-explorer databaseExplorerListConnections`. The application loads its copy in place of the original.

This plugin contributes no route pages.

The Default template supplies its own Database Explorer page. Edit that page in the application.
