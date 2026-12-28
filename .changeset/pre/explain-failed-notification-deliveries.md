---
'@nocobase/app-plugin-notification': minor
'@nocobase/app-plugin-notification-providers': minor
'@nocobase/app-plugin-notification-web-push': minor
---

Failed notification deliveries now say what went wrong and how to fix it, in the delivery log, the delivery details and the result of a test send. A test send waits for its first attempt, so a failed test no longer shows as sent. A channel type explains its own error codes with an optional static `describeError({ code, category })`; SMS, email, group bot and browser push channels provide it in all 12 languages. Failed browser pushes now carry stable `PUSH_*` codes.
