---
"@nocobase/config": minor
"@nocobase/app-cli": minor
"@nocobase/app-skills": patch
---

Add a comment-preserving YAML editor at `@nocobase/config/yaml-editor` and expose `ConfigChange` from `@nocobase/config`.

Add `config get` to inspect effective values with redacted secrets and `config unset` to remove YAML keys. Both write commands now support `--dry-run` and `--if-revision`. Under `--json`, the shared envelope is unchanged and configuration commands report their structured fields under `result.data`. For compatibility, `config set` also retains `result.configFile` and `result.changed`. Its data adds `revision`, `created`, `unchanged`, `unknownToDefaults`, `shadowed` and `unconfirmed`. The new unset data carries `configFile`, `revision`, `removed`, `missing`, `fallback`, `shadowed` and `unconfirmed`. Both writes add `planned` on a dry run. Get returns `revision`, `items` and `missing`. A dry run or a command that changes no file reports `success-noop`.

`config get` redacts URLs with passwords, including those inside lists. A write blocked by an existing lock reports `CONFIG_FILE_LOCKED` with `error.details.lockPath`.

Document configuration inspection, previews, revision checks and fallbacks in the application development and deployment Skills.
