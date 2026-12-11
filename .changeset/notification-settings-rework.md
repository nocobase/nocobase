---
'@nocobase/app-plugin-notification': minor
'@nocobase/app-plugin-notification-providers': minor
---

Rebuild System settings › Notifications. Channels are read only: each shows its type name, whether it reaches users, the problems its configuration has (such as a DingTalk robot without a signing secret, or SMS without a source of phone numbers, which also turns its test off) and opens its settings, with secrets only as set or not set, and a `config.yml` guide for the channel types the installed plugins provide. Notification kinds show one column per message family, and a kind's editable text gets a live preview, a confirmation before unsaved text is lost, a way back to the built-in text and a saved message. The delivery log pages by number with a total, names the users of in-app deliveries, and refreshes its counts after a test or a retry. Channel types may now report problems with `diagnose()` and mark settings `status: 'set' | 'unset'` in `summarize()`; `GET /api/notifications/deliveries` accepts `page` beside `pageToken`, and the kind preview accepts an unsaved `draft`.
