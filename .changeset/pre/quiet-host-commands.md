---
"@nocobase/app-cli": patch
"@nocobase/app-cli-client": patch
"@nocobase/app-host": patch
"@nocobase/app-host-docker": patch
---

Remove circular imports in the CLI and app host, share CLI response error handling, and remove unused Docker archive readers.
