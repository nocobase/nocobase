---
'@nocobase/app-plugin-users': patch
---

Invitation emails choose their mailer at each invitation, so the first mailer added on System settings › Notifications, or a changed default, is used without a restart. `users.invitations.mailer` can be changed at runtime (it is writable and applies live), so System settings › Authentication can choose the invitation mailer.
