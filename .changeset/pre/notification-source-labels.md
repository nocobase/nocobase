---
"@nocobase/app-plugin-notification": minor
"@nocobase/app-plugin-notification-example": patch
---

Let senders name the record a notification is about. `notify()` and `send()` accept an optional `source.label`, such as an order number, and `source.path`, a route of the application; the delivery log shows the label in the list and the drawer, links it to the record's page, and finds deliveries by it. Sends without a label, including earlier ones, still show the source type and ID.
