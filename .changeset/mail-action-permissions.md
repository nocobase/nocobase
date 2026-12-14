---
'@nocobase/app-plugin-mail': patch
'@nocobase/app-template-default': patch
---

Allow signed-in users to manage their own mailbox connections under /api/me/mail independently of page access. Separate sending, team processing and administration permissions and migrate existing grants.
