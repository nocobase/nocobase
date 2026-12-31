---
name: nocobase-app-plugin-notification-web-push
description: Integrate encrypted browser push subscriptions and the Web Push notification channel in a NocoBase 3 application.
---

# Web Push integration

Read this package's README before integration. The default application template already installs and registers it, with `pushConfig` under `push`, a `notification.channels.webPush` channel of type `web-push`, the install manifest, the app icon badge and `unsubscribeDevice` before sign-out; it starts without VAPID keys and sends nothing until `WEB_PUSH_PRIVATE_KEY` is set. Elsewhere, register its server plugin after authentication, authorization and notification and its client factory, which adds the devices section to Personal settings › Notifications, and call `unsubscribeDevice` before sign-out without letting its failure stop the sign-out. Set `push.proxyUrl` / `WEB_PUSH_PROXY_URL` for a dedicated HTTP, HTTPS or SOCKS5 proxy when needed. Provide HTTPS, a persistent VAPID key (64 hex or 43 base64url characters), a `mailto:` or `https://` contact other than `example.com`, secrets keys, and application-owned installation metadata using `pushManifest` where installation is needed. `push.maxDevices` (default 20) limits each person's browsers; beyond it a new browser gets `409 PUSH_DEVICE_LIMIT_REACHED`.

Resolve `notificationServiceToken` from `@nocobase/notification` and use `notifications.send({ to: { users }, template, data, target })` for user notifications. When the template enables Web Push, the channel places routes under the public base path and shortens long text to fit. For a device test, use `notifications.sendDirect({ to: { channel: 'webPush' }, message })`. Supply `title/body/url/dedupeKey` with explicit device and user recipients using the existing notification service; its URLs include the application's public base path. Optional `urgency` and `ttl` are gateway controls; the defaults are normal urgency and 300 seconds. Business authorization and foreground takeover belong to the application; use the optional named `beforeSend` hook on every attempt and never put business state into the generic channel. A missing named hook refuses delivery.

The device API is fixed at `/api/webPush`, documented under the `WebPush` tag, and answers with `Cache-Control: no-store`; browser storage and logout use the framework defaults. `defineWebPushPlugin({ title, icon })` accepts application branding, and the worker remains at `<publicBasePath>/push-worker.js`. Register named `afterSubscribe` hooks on the service for application initialization after a device is saved; do not mount aliases or customize browser protocols.

Subscriptions accept application language identifiers; untranslated test notifications fall back to English. Renewing an existing subscription preserves its enabled state. Device JSON bodies are strict: listing includes `meta.total`, PATCH returns the updated device, DELETE returns 204 (404 for missing or unowned devices), and the one-shot device test returns 202 when the gateway accepts it. Native subscription JSON may include a nullable `expirationTime`. Click URLs must be root-relative within the public base path. Direct-send validation rejects the final serialized `title/body/url/dedupeKey` payload above 3993 UTF-8 bytes before queueing, reserving the aes128gcm encryption overhead within 4096 bytes.

## Ejecting pages and API routes

Run `pnpm nocobase plugin eject notification-web-push --list` to see the units this plugin publishes. Copy a unit into your application with `pnpm nocobase plugin eject notification-web-push webPushReadPushKey`. The application loads its copy in place of the original.

This plugin contributes no route pages.

The service worker is served at `<publicBasePath>/push-worker.js`. The personal-settings preference panel is a contributed section.
