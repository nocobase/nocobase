---
'@nocobase/app-plugin-notification': minor
'@nocobase/app-plugin-notification-providers': minor
'@nocobase/app-plugin-notification-web-push': minor
'@nocobase/app-server': patch
---

Configure notification channels and runtime settings on System settings › Notifications, with the look and behaviour of Mail.

- Channels are a table with search, type and status filters and pagination. Each row shows the channel's name, type, status (Normal or Needs attention) and deliveries in the last 24 hours, and offers Test, Edit and Delete. A channel's problems and how to fix them appear in its edit dialog.
- Channels can be added, changed, turned off and deleted on the page, and the change applies at once, without a restart: the next delivery starts a new channel or rebuilds a changed one, sends already running finish on the instance they started with, and a turned-off or deleted channel takes no new deliveries. The values are saved to `notification.channels` through the application configuration, with a revision: when someone else saved first, the page says so and loads the latest values. Each channel type declares its own fields, and secrets are masked and left unchanged when empty.
- A new Runtime settings tab edits retries, rate limits and browser push (`push.privateKey`, which can be generated, and `push.contact`) in one form with a save bar that appears once something changed. Only changed values are sent, and leaving with unsaved changes asks first. It also shows the job queue backend deliveries run on, which the deployment chooses through `notification.jobs` and `jobs.default`. Retries, rate limits and the browser push key and contact apply as soon as they are saved, without a restart: browsers subscribed with an earlier key are no longer pushed to and subscribe again when they next open the application.
- When the configuration store is disabled, a value is set by an environment variable or the user may not configure notifications, values are read-only and the page says where they come from; the guide to changing `config.yml` remains for that case.
- Tabs no longer show counts, "Notification types" is called "Notification templates" in the interface, and the delivery log's status filter is a segmented control. The API and the `kind` field are unchanged.
- The page no longer hints at `SECRETS_KEYS`, and an unready key store no longer marks the browser push channel as needing attention.
- New routes: `POST /api/notifications/channels`, `PATCH` and `DELETE /api/notifications/channels/{name}`, `GET` and `PATCH /api/notifications/runtimeSettings`.
- `@nocobase/app-server`: a stored notification channel can be deleted even though the configuration derives a `provider` alias for it.
