# Send a notification

Follow [Template registration](template-directory.md) first. Authorize the business action and derive recipients on the server. The example assumes the registered order template and a committed order.

```ts
import { notificationServiceToken } from '@nocobase/notification';

const notifications = app.container.resolve(notificationServiceToken);
const result = await notifications.send({
  to: { users: [order.buyerId] },
  template: 'orders.ready',
  data: { number: order.number },
  idempotencyKey: 'orders.ready:' + order.id,
  target: { type: 'route', path: '/orders/' + encodeURIComponent(order.id) },
});
```

Inspect `result.skipped` even when no deliveries exist. Use a stable key per business event and never reuse it with different input. A template uses recipient policies unless registered for sender selection. For ad hoc user content supply `to: { users, channelTypes }` and `content: { title, body }`. For a native provider message use `to: { channel }` with `message` containing its own recipients. Supply exactly one payload.

For external email or SMS use a configured channel name with separate addresses or E.164 numbers. Keep account mail under the existing mailer setting. Send secrets only with a direct-only template and an authorized recipient.

```ts
const { results } = await notifications.sendDirect({
  to: { channel: 'system-email', recipients: [address], locale: 'en-US' },
  template: 'accounts.confirm',
  data: { link },
});
```

Register the matching template and variable first. Inspect each result without printing the address, link or provider response. Direct sends accept neither source nor idempotency key. An unknown outcome may already have reached the recipient. Use the Verification plugin for one-time code issuance and consumption.
