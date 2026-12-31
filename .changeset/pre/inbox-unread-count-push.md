---
'@nocobase/app-client': patch
'@nocobase/app-plugin-notification-in-app': patch
---

Realtime refreshes no longer read again whenever a tab becomes visible: a visible page reads only the changes that arrived while it was hidden, and coming back online still reads once. `watchReadiness` reports the HTTP fallback through `onFallback`. The in-app inbox no longer refreshes on window focus, its realtime events carry the recipient's unread count so the badge updates without a request, and while the realtime connection is unavailable a page becoming visible reads stale inbox queries again. `subscribeToInboxInvalidations` ignores its focus target.
