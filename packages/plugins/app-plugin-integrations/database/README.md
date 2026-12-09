# Database

`migrations/` creates the plugin's three tables: `connections`, `connectionRuns` and `connectionWebhookEvents`. The plugin has no seeds: every connection is created by an administrator or by an application's own migration of the data it held before.

Migration names start with `connections` so they stay unique across the installing application. A merged migration is never edited; a later change is a new migration.
