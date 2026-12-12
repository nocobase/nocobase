# Web Push

A browser notification channel for NocoBase 3 applications. Owns VAPID validation, encrypted device subscriptions, the notification worker and reusable device preferences. Delivery, deadlines and retries use `@nocobase/app-plugin-notification`; this plugin adds no scheduler or polling.

## Install in an application

The default application template installs and registers this plugin, its `push` configuration and a `notification.channels.webPush` channel. Without `WEB_PUSH_PRIVATE_KEY` the application starts normally, sends no push and the devices section says push is not configured. Elsewhere, install this package and register its default server plugin after authentication, authorization and notification, and the default client factory from `@nocobase/app-plugin-notification-web-push/client` so its localized messages load. The application needs the usual database, secrets, caching, logging and job executor providers; these already ship in the application templates.

Add the exported `pushConfig` factory to the application's `defaultAppConfigs({ push: pushConfig, ... })`. Preserve `push.privateKey` / `WEB_PUSH_PRIVATE_KEY` and `push.contact` / `WEB_PUSH_CONTACT`. The private key is a persistent P-256 32-byte value written as 64 hex characters or 43 base64url characters, never a per-start random key; configuration checks reject any other spelling. The contact must be a `mailto:` address or an `https://` URL with a host; the application warns at startup while it still names `example.com`. `push.maxDevices` / `WEB_PUSH_MAX_DEVICES` limits how many browsers one person may subscribe (20 by default). Changing it requires browsers to subscribe again. Keep `SECRETS_KEYS` available: subscription encryption uses `web-push/subscription` with `[deviceId,userId]` binding and participates in the host secrets rotation store.

Optionally configure `push.proxyUrl` / `WEB_PUSH_PROXY_URL` with an HTTP, HTTPS or SOCKS5 proxy URL. The configured proxy is used only for outbound Web Push, including tests. HTTP(S) proxies must allow CONNECT to the HTTPS push service, and SOCKS5 resolves the destination through the proxy. Percent-encode any credentials and keep the URL in secret configuration. With the setting absent, the transport uses a direct HTTPS connection. Either way connections are kept alive and reused between pushes. A push that fails before reaching the push service (name resolution, a refused connection or proxy tunnel, a connect timeout or a TLS failure) is reported as retryable, so the notification runtime tries it again when `notification.retry.maxAttempts` is above 1 (it is 1 by default, which sends each push once); a failure after the request may have been sent is reported as unconfirmed and never retried. Device tests always send once. The `web-push` logger records the error code and proxy host of each failure, never credentials or content.

Configure `notification.channels.webPush: { type: 'web-push' }`. Device tests use `push.channel` when set, otherwise the first enabled channel of type `web-push`. On System settings › Notifications the channel summarizes whether the VAPID key and subscription encryption are set, the contact with the mailbox name masked and the proxy's host; it reports a missing VAPID key and an unready secrets store separately, each turning the test off, and warns while the contact still names `example.com`. The client plugin adds the devices section to Personal settings › Notifications; `<PushPreferences />` can also be mounted inside an authenticated page with the host API client, locale, toaster and query providers. Each device can subscribe, pause, resume, test or remove itself. Removal of another owned device is also supported. Subscribing reuses the browser's subscription only when it was made for the server's current key. When a person whose browser is already on opens the devices section, it checks the browser's subscription against the server's key and renews the device in place when the key changed or the subscription is gone; when another account already owns the browser's subscription (`PUSH_OWNED`), the browser subscribes afresh for the current person. Call `unsubscribeDevice(api, base, userId)` before sign-out, as the default template does: it deletes the device, waiting at most 5 seconds, then always unsubscribes the browser, closes its notifications, clears the icon badge and forgets the device, each step independently of the others; a device the server no longer has (`404`/`410`) counts as removed, and other server failures are rethrown only after that cleanup, so sign-out can ignore them.

Use HTTPS (localhost is supported for development). The worker is served at `<publicBasePath>/push-worker.js` without authentication and uses the application's existing scope. There is no fetch handler or offline cache. When the browser renews a subscription on its own (`pushsubscriptionchange`), the worker subscribes again and moves the remembered device to the new endpoint with `replaces`, using the browser's session. The server accepts that only from the device's own person, so after an account switch, or once the device was removed, the worker drops the new subscription and forgets the device instead of registering the browser for whoever is signed in. Its click handling opens the application home for a malformed URL. The client plugin listens for the worker's messages from startup, so a notification clicked while a page is open navigates it. Applications supply their own installation branding: `pushManifest(base, { name, shortName, icons, ... })` builds minimal same-scope installation metadata; serve it as a manifest and link it in the application HTML. `defineWebPushPlugin({ title, icon, badge })` sets the worker's notification defaults; `icon` and `badge` are paths relative to the application scope. Make `badge` a white image on a transparent background, about 96×96: Android draws only its alpha channel as the status bar and notification header icon, and shows the browser's icon there when it is absent. On iOS/iPadOS the person must install the application on the home screen before subscribing.

## Send

```ts
await notifications.send({
  idempotencyKey: 'approval:123',
  messages: {
    webPush: {
      to: [{ id: deviceId, userId }],
      title: 'Approval requested',
      body: 'Review the purchase request.',
      url: '/main/approvals/123',
      dedupeKey: 'approval:123',
      urgency: 'high',
      ttl: 3600,
    },
  },
});
```

Only trusted server code sends notifications. Prefer `notify()`: the channel resolves each person's enabled devices, places the notification's route under the public base path (an external link opens the application home) and shortens a long title or body to fit the payload limit, cutting between characters so emoji stay whole and ending with an ellipsis. For a direct send, resolve devices through `webPushServiceToken.subscriptions.forUser(userId)`. URLs of a direct send are application paths including the public base path; external origins and paths outside the application are rejected, and the worker validates again on click. `dedupeKey` becomes the browser notification tag, replacing a still-visible notification with the same key. The worker also stores the key in a bounded `events` store of the `nocobase:push:<scope pathname>` IndexedDB database so an application foreground coordinator can recognize delivered events. Include user/application identity in keys when sharing an origin. The channel does not replace application event idempotency or a foreground reminder coordinator.

Optional `urgency` is a Web Push urgency value and defaults to `normal`. Optional `ttl` is the gateway retention time in seconds (0–2419200, default 300). These options control transport headers and are kept out of the browser payload.

Applications that need permission rechecks or foreground takeover register `webPushServiceToken.beforeSend(name, hook)` during provider registration and send `beforeSend: { name, context }`. This context is private queue data and never sent to the browser. The hook executes for each attempt after reading the current enabled device; returning `false` accepts the delivery without submitting push. It can localize the generic fields. A missing hook fails closed. Hooks must recheck business authorization and respect the queue abort signal.

Applications that need initialization after a successful subscription register `webPushServiceToken.afterSubscribe(name, hook)` during provider registration. The hook receives the authenticated user ID and the saved public device summary. It runs after persistence (including reidentification of an existing endpoint), and errors fail the request so the caller can retry. The returned function unregisters the hook. Server callers use `service.subscribe(userId, input)` to invoke the same hooks. Direct `service.subscriptions.save()` is storage-only.

Direct sends are rejected during channel validation, before queueing, if the final serialized `title/body/url/dedupeKey` JSON exceeds **3993 UTF-8 bytes**. This reserves 103 bytes of aes128gcm encryption overhead within a 4096-byte push-service body; multibyte text and JSON escaping count toward the limit. Only content composed by `notify()` is shortened; a direct send is never silently truncated. Click URLs must be root-relative paths inside the application's public base path; external origins, traversal outside that path, backslashes and control characters are rejected at the same stage. Queue-only recipients and hook context are not sent to the browser and do not count toward the payload. Hooks that change fields are checked again before transport; invalid results fail permanently without network submission.

## Device API

All endpoints under `/api/webPush` require native application authentication; owner identity is read from the session. API keys and other authentication types follow the host's authentication policy. Responses never contain endpoints, subscription keys or ciphertext, and every response, `401` and `403` included, carries `Cache-Control: no-store`. The API document lists them under the `WebPush` tag.

| Method | Path                      | Result                                                                              |
| ------ | ------------------------- | ----------------------------------------------------------------------------------- |
| GET    | `/key`                    | Public VAPID key, or null when unavailable                                          |
| GET    | `/subscriptions`          | Caller-owned device summaries, oldest first, and `meta.total`                       |
| POST   | `/subscriptions`          | Save a browser subscription with a name and locale (`409` at the device limit)      |
| PATCH  | `/subscriptions/:id`      | Change `{enabled}` and return the updated device                                    |
| DELETE | `/subscriptions/:id`      | Remove an owned device (`204`, or `404` if missing/not owned)                       |
| POST   | `/subscriptions/:id/test` | Gateway accepted a one-shot test (`202`), limited to once per person per 30 seconds |

Any nonempty language identifier up to 100 characters is accepted. Device test messages use the subscribed language when supported and fall back to English. The API distinguishes a paused or expired device, missing setup, network or proxy failure, rejected gateway credentials and gateway throttling. Endpoints accept HTTPS services of Google, Mozilla, Apple and Windows only. Transport follows no redirects, encrypts the payload with the browser's keys and uses VAPID authentication. HTTP 404/410 removes the subscription, and the device is reported expired even if that removal fails; rate limits, server errors and failures to reach the push service are retryable and follow `notification.retry.maxAttempts`. Repeating a subscription preserves the device ID and enabled/disabled state, also when two requests save the same browser at once. A new browser beyond the person's device limit is refused with `409 PUSH_DEVICE_LIMIT_REACHED`, and no device is removed automatically; renewing a browser already subscribed still works at the limit. The count and the insert run under a per-person lock from the concurrency plugin, which holds across instances when its backend is shared (such as Redis) and within one process otherwise. A save may name `replaces`, the ID of one of the caller's devices: the device then takes the new endpoint and keeps its ID, name and paused state, without counting as a new device. A device that is gone or belongs to someone else answers `404 PUSH_MISSING`. JSON request bodies reject unknown fields. The subscription accepts the browser's optional nullable `expirationTime` in addition to `endpoint` and `keys`, and stores only the endpoint and keys. Subscription ownership cannot be reassigned by registering an existing endpoint under another user.

## Cost and validation

No work is added to ordinary requests, polls, runner claims or heartbeats. Device list is one read; registration looks up the endpoint hash and writes one device; enable and removal each write only the caller-owned row. Delivery reads one device before optional application authorization. Registration of a new browser also counts the person's devices. Expiry adds one delete. Test throttling uses one counter per person in the application cache, so it holds across instances when the cache is shared; without a cache it is bounded, least-recently-used process memory. A test that fails does not spend the person's 30 seconds. A device test uses the configured channel for one bounded attempt, with the outcome returned to the caller.

Tests apply and reverse the schema on the selected test database, start a standalone application with native sign-up/sign-in and exercise subscription, device management and test delivery through the real notification channel. The HTTPS gateway is substituted in this fixture; real browser vendor delivery and physical Android/iOS devices require separate release verification.

The default template passes the in-app unread count to `setAppBadge(base, count)` through `notificationInApp({ appBadge })`, links `<publicBasePath>/manifest.webmanifest` built with `pushManifest()` from its `index.html`, and calls `unsubscribeDevice()` before sign-out.

To update an installed app's icon badge with a push, send the count in `badge` and its application-owned durable revision in `badgeVersion`. Use the same account scope in `badgeScope` and in the page's `setAppBadge(base, count, version, scope)` call. A late push can still show a notification after its badge revision has been superseded. A push without a valid revision leaves the icon badge alone.

## Ejecting pages and API routes

Run `pnpm nocobase plugin eject notification-web-push --list` to see the units this plugin publishes. Copy a unit into your application with `pnpm nocobase plugin eject notification-web-push webPushReadPushKey`. The application loads its copy in place of the original.

This plugin contributes no route pages.

The service worker is served at `<publicBasePath>/push-worker.js`. The personal-settings preference panel is a contributed section.
