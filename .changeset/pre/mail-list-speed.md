---
'@nocobase/app-plugin-mail': minor
---

Open large mailboxes faster: the conversation list reads messages in order only until the page is full, and the Inbox, Drafts and Unread counts no longer load messages. `GET /api/mail/messages/count` and `mail.countMessages()` answer how many messages match the list filters. `GET /api/mail/messages` and `GET /api/mail/conversations` answer `meta.total` with the first page only, so keep it while following `pageToken`. A migration adds two indexes to the mail messages table.
