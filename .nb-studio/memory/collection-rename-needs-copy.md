---
name: Renaming a collection or column in a migration means copying it
description: builder.renameCollection refuses any collection that has metadata and there is no field rename, so a migration renames by creating the new table or column, copying values and dropping the old one.
type: project
modified: 2026-12-20
---

`builder.renameCollection()` throws `CollectionRenameAtomicityError` for every collection created through `builder.createCollection`, because those always have a metadata document, and `@nocobase/db` has no field rename operation at all. `query.updateTable().set()` takes values, not another column, so a column copy cannot be one `SET new = old` statement either.

**Why:** the job title rename in `app-plugin-department` (`202612200001_department_job_titles`) first used `renameCollection` and failed on every dialect in `describeMigration()`.

**How to apply:** create the new collection or field with its own constraint and index names, copy rows with `query` (for a column, one update per distinct value when the values are few), then drop the old one; drop an index in its own `alterCollection` before dropping its field, or SQLite reports the index missing. Guard each step on `builder.getCollection()` so a retry after a partial run on MySQL finishes.
