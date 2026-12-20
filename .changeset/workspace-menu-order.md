---
'@nocobase/app-plugin-approvals': patch
'@nocobase/app-plugin-mail': patch
'@nocobase/app-plugin-knowledge': patch
---

Assign explicit default main-menu `navigation.order` values (`Approvals`: 100, `Mailboxes`: 110, `Knowledge`: 120) so built-in collaboration workspaces appear in a consistent order below application business pages (`0`) and platform entry pages (`10`/`20`).
