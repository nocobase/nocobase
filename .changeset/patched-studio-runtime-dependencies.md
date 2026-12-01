---
'@nocobase/i18n': patch
'@nocobase/app-client': patch
'@nocobase/app-cli': patch
'@nocobase/session': patch
'@nocobase/agent-runner': patch
'@nocobase/create-app': patch
'@nocobase/app-template-default': patch
'@nocobase/app-template-examples': patch
---

Update i18next and unstorage with security fixes. Keep empty translations and use compatible React bindings. Update the runner and new applications to pnpm 11.28.5 for lockfile validation. Build template workspace dependencies from the workspace root so staged reference applications can be packaged with pnpm 11.28.5.
