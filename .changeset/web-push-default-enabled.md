---
'@nocobase/app-plugin-notification-web-push': minor
'@nocobase/app-plugin-notification-in-app': patch
'@nocobase/app-template-default': minor
'@nocobase/app-skills': patch
---

Browser push is now installed and enabled in the default template, with its `push` configuration, a `webPush` channel, an install manifest at `<publicBasePath>/manifest.webmanifest`, the in-app unread count on the installed app's icon and the browser's push device removed before sign-out. Without `WEB_PUSH_PRIVATE_KEY` the application starts normally and the devices section says push is not configured.

Notifications sent with `notify()` now open their route under a non-root base path such as `/main` instead of failing, and a long title or body is shortened to fit the push payload without splitting emoji. Pushes reuse kept-alive connections and proxy pools, and a push that never reached the push service is retried instead of being reported as unconfirmed. System settings › Notifications explains a missing VAPID key, which also turns the channel test off, and a contact that still names `example.com`. Configuration rejects malformed VAPID private keys and empty `mailto:`/`https://` contacts, and startup warns while the contact still names `example.com`. Each person may subscribe up to 20 browsers (`push.maxDevices`); another one is refused with `409 PUSH_DEVICE_LIMIT_REACHED`. Two saves of the same browser at once no longer fail, devices list oldest first, and every `/api/webPush` response carries `Cache-Control: no-store`. Device tests use the configured `web-push` channel, share their cooldown through the application cache and no longer spend it when they fail.

In the browser, a subscription made for an earlier VAPID key is replaced, a browser whose subscription belongs to the previous account subscribes afresh, removing a device always cleans up the browser even when the server no longer has it, and the worker re-saves a subscription the browser renewed on its own, clears the icon badge at sign-out and opens the application home for a malformed click URL. `notificationInApp({ appBadge })` receives the unread count for the app icon.
