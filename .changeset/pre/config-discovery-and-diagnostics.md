---
"@nocobase/app-cli": patch
"@nocobase/app-server": patch
"@nocobase/app-skills": patch
"@nocobase/app-template-default": patch
"@nocobase/app-plugin-config": patch
---

Show configuration write targets and revisions in one CLI lookup, discover settings by section, and report validation details and store-specific repair guidance.

Configuration discovery keeps `editable` consistent across the CLI and API and exposes `storeWritable` in the CLI. The Default template uses `APP_LOG_LEVEL` for the log level override.
