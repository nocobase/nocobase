---
"@nocobase/app-server": patch
"@nocobase/app-plugin-config": patch
---

Wire `AppScope.restartOrchestrator` into `restartOrchestratorToken` during runtime application creation so single-host in-process applications can handle `POST /api/config/restart`, refresh `configNodes` after external `app.config.reload()` calls (such as Host configuration publishes), and redact secret-looking mapping keys in `AppConfig.preview()` shadowed paths.
