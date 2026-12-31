---
"@nocobase/app-host": patch
"@nocobase/app-websocket": patch
"@nocobase/lifecycle": patch
"@nocobase/app-plugin-concurrency": patch
"@nocobase/app-plugin-message-broker": patch
---

Avoid retaining completed HTTP requests, close aborted WebSocket upgrades safely, report scheduled transition failures after sweeping healthy records, describe the built-in concurrency backend and reject overflowing relay intervals.
