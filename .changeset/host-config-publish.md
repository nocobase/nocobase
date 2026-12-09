---
"@nocobase/app-host": minor
"@nocobase/app-server": minor
"@nocobase/app-host-docker": patch
"@nocobase/app-skills": patch
---

Publish a running App's configuration safely: `publishAppConfig(appId, content, { revision, mode })` has the App check the configuration first and refuses invalid content, older revisions or, in `live-only` mode, changes that need a restart, all without changing the file or the App. It then replaces the file in place with the last three versions kept as backups, puts the previous file back when the reload fails, and answers a result with the applied, pending and overridden paths instead of the reload result (which stays as `changedNamespaces`). A deployment of the same revision, such as after a Host restart, keeps the published configuration. `getAppConfigStatus(appId)` reports where an App's configuration stands without values, `restartApp(appId, { reason })` logs why, and an in-process App can ask its Host to restart it through `scope.restartOrchestrator`. `describeHost()` reports the `configPublish: 2`, `configStatus` and `appRestart` capabilities, and each backend reports `liveConfigReload` (Docker: false). The App configuration's `preview()` now also answers which paths would apply at once, wait for a restart or are overridden.
