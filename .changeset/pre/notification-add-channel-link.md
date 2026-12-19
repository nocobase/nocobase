---
'@nocobase/app-plugin-notification': patch
'@nocobase/app-plugin-notification-providers': patch
---

System settings › Notifications opens the dialog adding a channel at a given type from a link, such as `?add=email` from Authentication when no mailer sends its emails. An email channel's mail server sign-in needs both a user name and a password, or neither, and the dialog says which one is missing before saving. When the server refuses the configuration, its reasons show under the fields they name, and any other reason is listed in the dialog's alert instead of only saying that saving failed. An email channel's dialog names required email verification among what uses its mailer, and the channel cannot be deleted while it does. A stored email channel whose mailer password equals the mailer's name, such as `test`, is no longer shown as read only, defined by code and without its settings: the channel's mailer and the default mailer are read as the names they are, not as hidden secrets.
