# Web Push

A browser notification channel for NocoBase 3 applications. Owns VAPID validation, encrypted device subscriptions, the notification worker and reusable device preferences. Delivery, deadlines and retries use `@nocobase/app-plugin-notification`; this plugin adds no scheduler or polling.

## Install in an application

Install this package and register its default server plugin after authentication, authorization and notification. Register the default client factory from `@nocobase/app-plugin-notification-web-push/client` so its localized messages are loaded. The application needs the usual database, secrets, logging and job executor providers; these already ship in the application templates.

Add the exported `pushConfig` factory to the application's `defaultAppConfigs({ push: pushConfig, ... })`. Preserve `push.privateKey` / `WEB_PUSH_PRIVATE_KEY` and `push.contact` / `WEB_PUSH_CONTACT`. The private key is a persistent P-256 32-byte hex or base64url value, never a per-start random key. Changing it requires browsers to subscribe again. Keep `SECRETS_KEYS` available: subscription encryption uses `web-push/subscription` with `[deviceId,userId]` binding and participates in the host secrets rotation store.

Optionally configure `push.proxyUrl` / `WEB_PUSH_PROXY_URL` with an HTTP, HTTPS or SOCKS5 proxy URL. The configured proxy is used only for outbound Web Push, including tests. HTTP(S) proxies must allow CONNECT to the HTTPS push service, and SOCKS5 resolves the destination through the proxy. Percent-encode any credentials and keep the URL in secret configuration. With the setting absent, the transport uses a direct HTTPS connection.

Configure `notification.channels.webPush: { type: 'web-push' }`. `push.channel` can select a different configured channel for device test messages. Mount `<PushPreferences />` from the client export inside an authenticated application page with the host API client, locale, toaster and query providers. Each device can subscribe, pause, resume, test or remove itself. Removal of another owned device is also supported. The application should call `unsubscribeDevice(api, base, userId)` during sign-out and stop sign-out if that operation fails.

Use HTTPS (localhost is supported for development). The worker is served at `<publicBasePath>/push-worker.js` without authentication and uses the application's existing scope. There is no fetch handler or offline cache. Applications supply their own installation branding: `pushManifest(base, { name, shortName, icons, ... })` builds minimal same-scope installation metadata; serve it as a manifest and link it in the application HTML. `defineWebPushPlugin({ title, icon, badge })` sets the worker's notification defaults; `icon` and `badge` are paths relative to the application scope. Make `badge` a white image on a transparent background, about 96×96: Android draws only its alpha channel as the status bar and notification header icon, and shows the browser's icon there when it is absent. On iOS/iPadOS the person must install the application on the home screen before subscribing.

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

Only trusted server code sends notifications. Resolve devices through `webPushServiceToken.subscriptions.forUser(userId)`. URLs are application paths including the public base path; external origins and paths outside the application are rejected, and the worker validates again on click. `dedupeKey` becomes the browser notification tag, replacing a still-visible notification with the same key. The worker also stores the key in a bounded `events` store of the `nocobase:push:<scope pathname>` IndexedDB database so an application foreground coordinator can recognize delivered events. Include user/application identity in keys when sharing an origin. The channel does not replace application event idempotency or a foreground reminder coordinator.

Optional `urgency` is a Web Push urgency value and defaults to `normal`. Optional `ttl` is the gateway retention time in seconds (0–2419200, default 300). These options control transport headers and are kept out of the browser payload.

Applications that need permission rechecks or foreground takeover register `webPushServiceToken.beforeSend(name, hook)` during provider registration and send `beforeSend: { name, context }`. This context is private queue data and never sent to the browser. The hook executes for each attempt after reading the current enabled device; returning `false` accepts the delivery without submitting push. It can localize the generic fields. A missing hook fails closed. Hooks must recheck business authorization and respect the queue abort signal.

Applications that need initialization after a successful subscription register `webPushServiceToken.afterSubscribe(name, hook)` during provider registration. The hook receives the authenticated user ID and the saved public device summary. It runs after persistence (including reidentification of an existing endpoint), and errors fail the request so the caller can retry. The returned function unregisters the hook. Server callers use `service.subscribe(userId, input)` to invoke the same hooks. Direct `service.subscriptions.save()` is storage-only.

Messages are rejected during channel validation, before queueing, if the final serialized `title/body/url/dedupeKey` JSON exceeds **3993 UTF-8 bytes**. This reserves 103 bytes of aes128gcm encryption overhead within a 4096-byte push-service body; multibyte text and JSON escaping count toward the limit. Content is never silently truncated. Click URLs must be root-relative paths inside the application's public base path; external origins, traversal outside that path, backslashes and control characters are rejected at the same stage. Queue-only recipients and hook context are not sent to the browser and do not count toward the payload. Hooks that change fields are checked again before transport; invalid results fail permanently without network submission.

## Device API

All endpoints under `/api/webPush` require native application authentication; owner identity is read from the session. API keys and other authentication types follow the host's authentication policy. Responses never contain endpoints, subscription keys or ciphertext.

| Method | Path                      | Result                                                                              |
| ------ | ------------------------- | ----------------------------------------------------------------------------------- |
| GET    | `/key`                    | Public VAPID key, or null when unavailable                                          |
| GET    | `/subscriptions`          | Caller-owned device summaries and `meta.total`                                      |
| POST   | `/subscriptions`          | Save a browser subscription with a name and locale                                  |
| PATCH  | `/subscriptions/:id`      | Change `{enabled}` and return the updated device                                    |
| DELETE | `/subscriptions/:id`      | Remove an owned device (`204`, or `404` if missing/not owned)                       |
| POST   | `/subscriptions/:id/test` | Gateway accepted a one-shot test (`202`), limited to once per person per 30 seconds |

Any nonempty language identifier up to 100 characters is accepted. Device test messages use the subscribed language when supported and fall back to English. The API distinguishes a paused or expired device, missing setup, network or proxy failure, rejected gateway credentials and gateway throttling. Endpoints accept HTTPS services of Google, Mozilla, Apple and Windows only. Transport follows no redirects, encrypts the payload with the browser's keys and uses VAPID authentication. HTTP 404/410 removes the subscription; rate limits and server errors use the notification runtime's finite retries. Repeating a subscription preserves the device ID and enabled/disabled state. JSON request bodies reject unknown fields. The subscription accepts the browser's optional nullable `expirationTime` in addition to `endpoint` and `keys`, and stores only the endpoint and keys. Subscription ownership cannot be reassigned by registering an existing endpoint under another user.

## Cost and validation

No work is added to ordinary requests, polls, runner claims or heartbeats. Device list is one read; registration looks up the endpoint hash and writes one device; enable and removal each write only the caller-owned row. Delivery reads one device before optional application authorization. Expiry adds one delete. Test throttling is bounded, process-local memory. A device test uses the configured channel for one bounded attempt, with the outcome returned to the caller.

Tests apply and reverse the schema on the selected test database, start a standalone application with native sign-up/sign-in and exercise subscription, device management and test delivery through the real notification channel. The HTTPS gateway is substituted in this fixture; real browser vendor delivery and physical Android/iOS devices require separate release verification.

To update an installed app's icon badge with a push, send the count in `badge` and its application-owned durable revision in `badgeVersion`. Use the same account scope in `badgeScope` and in the page's `setAppBadge(base, count, version, scope)` call. A late push can still show a notification after its badge revision has been superseded. A push without a valid revision leaves the icon badge alone.

## Ejecting pages and API routes

Run `pnpm nocobase plugin eject notification-web-push --list` to see the units this plugin publishes. Copy a unit into your application with `pnpm nocobase plugin eject notification-web-push webPushReadPushKey`. The application loads its copy in place of the original.

This plugin contributes no route pages.

The service worker is served at the application root. The personal-settings preference panel is a contributed section.
