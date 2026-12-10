---
"@nocobase/app-cli": patch
"@nocobase/app-skills": patch
"@nocobase/config": patch
---

Mask sensitive URL query parameters and key-value connection string properties in `config get`, and redact exact copies of known secret values. Allow `config set` to create children beneath null YAML values while preserving comments.

`config get --json` now returns `status: "success"` where it previously returned `"success-noop"`. For configuration commands, dry runs and writes that leave the file unchanged still return `"success-noop"`.
