---
'@nocobase/app-plugin-notification': patch
---

When a channel outage prevents all required deliveries, `notify()` throws `NOTIFICATION_TRANSPORT_UNAVAILABLE` before saving the notification. Retry with the same idempotency key after the channel recovers to deliver the notification once.
