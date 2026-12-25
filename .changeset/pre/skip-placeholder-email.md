---
'@nocobase/app-plugin-users': patch
'@nocobase/app-plugin-notification-providers': patch
---

Stop sending invitations and email notifications to placeholder addresses ending in `.invalid`, which accounts created by an authenticator without an email address carry.
