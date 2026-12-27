---
'@nocobase/app-plugin-mail': patch
---

The connect account drawer asks before it discards typed credentials and stays open while the server checks them. `MailAccountConnector` takes an optional `onDirtyChange`.
