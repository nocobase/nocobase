---
'@nocobase/app-plugin-agents': patch
'@nocobase/app-plugin-approvals': patch
'@nocobase/app-plugin-mail': patch
'@nocobase/app-plugin-notification-in-app': patch
---

Download less JavaScript before the first page. The Mail client, the inbox popover's contents and the approval form rules are downloaded when they are first used, and the Agent usage page shows its figures before it downloads the charts, with a retry when they cannot be loaded. The client behind `mailClientToken` and `useMailClient()` keeps its methods but is no longer `instanceof MailClient`.
