---
"@nocobase/app-cli": patch
"@nocobase/app-server": patch
"@nocobase/config": patch
"@nocobase/db": patch
"@nocobase/app-skills": patch
"@nocobase/app-template-default": patch
---

Route configuration edits automatically, report shadowed writes, and support validated JSON batches. Scripts that relied on the implicit file target for writable settings should pass `--target file`.
