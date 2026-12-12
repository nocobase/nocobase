---
'@nocobase/app-plugin-notification': minor
---

Harden the notification engine. The delivery log masks email and phone recipients (`ch***@example.com`, `+86138****8000`) while search still matches the full value, and stored delivery errors drop URLs, credentials and addresses and are cut to 1,000 characters. Testing a channel, retrying a delivery, previewing a kind and saving preferences are limited per user (10, 10, 60 and 60 a minute by default, configurable with `notification.rateLimits`) and answer 429 `RATE_LIMITED` with `Retry-After`. Retry audits record who asked (`requestedBy`), and saving a kind's text passes the signed-in user to `applicationTemplate.save()`.

A worker that loses a delivery's lease stops before sending or aborts the send in progress. Reconciliation no longer queues waiting deliveries again on every pass and recovers expired leases in batches; with every channel disabled, deliveries left waiting end as failed. An application without a `notification` section, or with a disabled channel that names no type, starts normally. A channel that cannot start answers 400 to a test and 409 to a retry instead of 500, a malformed `pageToken` answers 400, a kind whose content expects numbers or dates previews, and a send fails when any of its required channel types is unavailable. `send()` idempotency now tells sends apart by kind and by dates.

The notification log reads a page's deliveries, attempts and retry audits in a fixed number of queries, and a new migration adds indexes for the delivery log's filters, the lease scan and preference lookups.

`createNotificationRouter()` now requires `authenticate` and `authorize` middleware, the manager no longer exposes an unauthenticated `router`, and a custom `NotificationStore` implements `listDeliveriesOf()`, `listAttemptsOf()` and `listRetryAuditsOf()`.
