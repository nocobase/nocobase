---
'@nocobase/db': patch
---

Fix PostgreSQL table creation and alteration when a primary key or unique constraint shares its default index name with a belongsTo or explicit index.
