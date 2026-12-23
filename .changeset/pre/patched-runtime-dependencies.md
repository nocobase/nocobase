---
"@nocobase/app-cli-client": patch
"@nocobase/app-server": patch
"@nocobase/app-skills": patch
"@nocobase/app-plugin-mail": patch
"@nocobase/app-plugin-notification-providers": patch
"@nocobase/app-plugin-notification-web-push": patch
"@nocobase/app-websocket": patch
"@nocobase/backup": patch
"@nocobase/db-mssql": patch
"@nocobase/db-mysql": patch
"@nocobase/document-extractor": patch
"@nocobase/mailer": patch
---

Update archive diagnostics for tar 8 and patch database, email, document extraction, WebSocket and web push dependencies.

MySQL 8 connections and backups using `caching_sha2_password` without TLS can fail on first login or after a server restart. Enable verified TLS before upgrading. Only on a trusted network, if TLS is unavailable, explicitly set `driverOptions.allowPublicKeyRetrieval: true` on the connection to allow retrieval of the server public key.
