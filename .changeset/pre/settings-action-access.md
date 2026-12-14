---
"@nocobase/app-plugin-api-keys": patch
"@nocobase/app-plugin-authentication": patch
"@nocobase/app-plugin-authorization": patch
"@nocobase/app-plugin-config": patch
"@nocobase/app-plugin-database-explorer": patch
"@nocobase/app-plugin-demo-mode": patch
"@nocobase/app-plugin-file": patch
"@nocobase/app-plugin-foundation": patch
"@nocobase/app-plugin-knowledge": patch
"@nocobase/app-plugin-notification": patch
"@nocobase/app-plugin-notification-web-push": patch
"@nocobase/app-plugin-scheduler": patch
"@nocobase/app-plugin-table-views": patch
"@nocobase/app-template-default": patch
"@nocobase/app-plugin-verification": patch
---

Separate settings page access from API operations, migrate saved grants, and restrict sensitive operations to signed-in people. Agent run tokens can read Knowledge documents and propose changes when authorized. They can no longer edit documents directly, manage permissions, or accept or reject proposals, even when acting for the initiator.

Stop all replicas before applying the authorization migration and restart them together.
