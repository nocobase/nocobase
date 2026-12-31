---
'@nocobase/app-plugin-approvals': patch
'@nocobase/app-plugin-mail': patch
'@nocobase/app-template-default': patch
'@nocobase/app-skills': patch
---

Show Approvals (`/approvals`) and Mail (`/mail`) in the main sidebar menu by default once registered, and mark their top-right header buttons (`approval-flows-todo` and `mail`) as `visibility: 'optional'` so they stay out of the header unless explicitly enabled via `client/config/header-menu.ts` (or `mail({ headerAction: true })`). Shorten the Approvals main menu label from "Approval center" to "Approvals" (and label its sidebar footer link to System settings as "Approval administration").
