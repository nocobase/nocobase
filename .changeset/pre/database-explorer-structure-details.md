---
'@nocobase/app-plugin-database-explorer': minor
'@nocobase/app-template-default': patch
---

Database Explorer reads more of a database's structure and fails more precisely. The settings page shows a table's comment, each field's description, default value and attributes, its indexes, constraints and a view's SQL, and an on-demand physical structure view with columns, foreign keys and indexes; a Refresh button rereads the list and the open table without a restart. Its field table switches to a compact list by the width the panel actually has, so headings no longer collide when the sidebar or assistant panel is open, and permanent errors such as a denied schema read no longer offer a pointless retry.

On the server, connection summaries report `database` and `schema` for any dialect, including commercial ones such as KingbaseES, Dameng and OceanBase, without revealing hosts or credentials. A Collection that does not resolve answers `400 COLLECTION_UNRESOLVABLE` instead of a misleading `503 CONNECTION_UNREACHABLE`, a blank Collection name is refused as invalid input, a connection that does not answer within 30 seconds gets `504 INSPECTION_TIMEOUT`, `refresh=true` drops cached definitions before reading, every response is `Cache-Control: private, no-store`, and a listing page may hold up to 500 Collections. The response schemas are exported as object schemas so ejected routes can extend them.
