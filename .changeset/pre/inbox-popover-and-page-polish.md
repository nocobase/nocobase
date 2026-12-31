---
'@nocobase/app-plugin-notification-in-app': minor
---

Refine the header's inbox popover and the inbox page. Opening a message from the popover, or by an `?item=` link, now marks it read; the message shown by default is not. The popover lists the six latest messages without a scrollbar where the screen allows, "Mark all as read" reads as an action, and the header button shows when the popover is open or the inbox page is current. The page puts the type filter at the end of the tab row, shows each message as a two-line card with its time at the end, and loads more messages when the list's end comes near.

An entry renderer's `text` may return `subject`, the name of the record a message is about: the detail pane links it and shows the title as plain text. The type filter leaves out Decisions while no source gives them; a source may name what it gives with `noticeKinds`, and a category what it needs with `noticeKind`. `InboxDetailHeader` accepts `subject`, and `inboxKeys` has `mark`.
