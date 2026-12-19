---
'@nocobase/app-plugin-mail': patch
---

Fix inline images in Team mailboxes, a crash when clearing the initial sync date, and forwarding or retrying messages whose body was not downloaded; keep the composer's inline attachments, draft status and scheduled time consistent; keep the workspace page and open conversation after archiving or deleting. Mail settings show each Provider's configuration key, label every Gmail push address with its Provider, recover from a configuration conflict without losing the form, and validate lengths, credentials in URLs and return pages. Translate leftover copy, add singular count forms, drop unused locale keys, load `MailWorkspacePage` and `MailAccountsPage` lazily from the client entry, declare `#components`, `#lib` and `#hooks` imports, remove the unused `@sinclair/typebox` dependency, and correct the README and Skill.
