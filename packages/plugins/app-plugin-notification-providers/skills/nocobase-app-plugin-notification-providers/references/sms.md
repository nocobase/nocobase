# SMS channel

## Configure

```yaml
# server/config/notification.ts defaults, or config.yml
notification:
  channels:
    system-sms:
      type: sms
      service: aliyun # aliyun | tencent | a service you register
      signName: Example # the approved signature, without brackets
      aliyun:
        endpoint: dysmsapi.aliyuncs.com # optional; host must end in aliyuncs.com
        regionId: cn-hangzhou # optional
      templates:
        code: { templateId: SMS_123456789, params: { code: code } }
        notification:
          { templateId: SMS_987654321, params: { title: title, body: body } }
```

Tencent Cloud:

```yaml
system-sms:
  type: sms
  service: tencent
  signName: Example
  tencent:
    sdkAppId: '1400000001'
    region: ap-guangzhou # optional
  templates:
    code: { templateId: '123456', params: { code: code } }
```

- `provider` is the old alias of `type`, so the service is named `service`.
- The service's settings live under its own name (`aliyun`, `tencent`, or the registered name).
- Each `templates` entry is a purpose: `templateId` is the provider's template code, and `params` maps the provider's variable name to the message variable name (`{ <provider variable>: <message variable> }`). Without `params` the message variables pass through under their own names. Tencent Cloud fills variables by position, so list them in the template's order.
- `code` is the purpose a verification code uses. `notification` is the purpose `send()` uses, with the variables `title` (at most 60 characters) and `body` (at most 200).
- Secrets come from the environment through `defineMailChannelsConfig`, which maps onto the channel named `system-sms`: `SMS_ALIYUN_ACCESS_KEY_ID`, `SMS_ALIYUN_ACCESS_KEY_SECRET`, `SMS_TENCENT_SECRET_ID`, `SMS_TENCENT_SECRET_KEY` (private) and `SMS_SIGN_NAME`. Name the channel `system-sms` to use them. They are never public configuration, and the settings page shows only whether each is set.
- Startup validation rejects a channel without a `service`, `signName`, a template with a `templateId`, or a built-in service's required settings. Enabled channels are checked; `enabled: false` is skipped.

## Send

```ts
import { notificationServiceToken } from '@nocobase/notification';

const notification = app.container.resolve(notificationServiceToken);

// An ordinary SMS is logged, retried and deduplicated.
await notification.send({
  idempotencyKey: 'order-42-shipped',
  to: { channel: 'system-sms' },
  message: {
    to: '+8613800138000',
    template: 'notification',
    params: { title: 'Shipped', body: 'Order 42 is on its way.' },
  },
});

// Send a one-time code in memory only.
const {
  results: [result],
} = await notification.sendDirect({
  to: { channel: 'system-sms' },
  message: { to: phone, template: 'code', params: { code } },
});
```

A message needs numbers in E.164 form (`+` and the country code). A `template` the channel does not configure is refused before anything is sent.

Never send a one-time code with `send()`: it would be stored in the delivery history. `sendDirect()` replaces the provider's text with a generic error and keeps only the category (`rate_limit`, `configuration`, `recipient`, `authentication`, `provider`), so a caller that needs the exact reason reads the test send or its own logs, never the code itself.

## Notification rules

A notification template selects SMS in its `channels` (policies): `channels: { sms: 'on' }`. `notification.send({ template, to: { users: userIds }, data })` then sends to each user's verified number, found through `userPhoneDirectoryToken` (`find(userIds)` returns `Map<userId, e164Phone>`; the verification plugin provides it). A user without a number, or an application without the directory, is skipped with `no_recipient`. The channel needs a `notification` template to reach users.

## Errors

| Code                       | Meaning and remedy                                                                                      | Retried                   |
| -------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------- |
| `SMS_SIGNATURE_INVALID`    | The signature does not exist or is not approved. Check `signName` and its review.                       | No                        |
| `SMS_TEMPLATE_INVALID`     | The template does not exist, is not approved, or does not fit. Check `templateId`.                      | No                        |
| `SMS_PARAMS_INVALID`       | A template variable is missing or rejected. Check the template's `params`.                              | No                        |
| `SMS_INVALID_PHONE`        | The number is not accepted, or is blocked.                                                              | No                        |
| `SMS_AUTH_FAILED`          | The credentials are wrong or may not send SMS. Check the access key and its role.                       | No                        |
| `SMS_REGION_NOT_ALLOWED`   | The account may not send to this country or region. Change the allowed regions in the provider console. | No                        |
| `SMS_INSUFFICIENT_BALANCE` | The account has no balance or SMS package. Top it up.                                                   | No                        |
| `SMS_RATE_LIMITED`         | The provider limited the frequency for this number or account.                                          | Yes                       |
| `SMS_PROVIDER_UNAVAILABLE` | The provider did not answer. The message may have been sent.                                            | No (`submission_unknown`) |
| `SMS_REJECTED`             | Any other refusal.                                                                                      | No                        |

An error's message is written by this package, never copied from the provider, because a provider's text can echo the template variables and so a verification code. It ends with the provider's own code and request id when they are plain identifiers (letters, digits and `. _ : -`, at most 64 characters), which the provider's support asks for. A known provider business code decides the stable code; the HTTP status decides only when the answer has no business code or one this package does not know (429 is retried, 401 and 403 are credentials, 5xx is `SMS_PROVIDER_UNAVAILABLE`).

## Register another service

```ts
class AcmeProvider extends ServiceProvider {
  override register(): void {}
  override async boot(): Promise<void> {
    this.app.container.resolve(smsProviderRegistryToken).register({
      service: 'acme',
      validate(options) {
        if (!options.apiKey) throw new Error('acme.apiKey is required.');
      },
      summarize: (options) => [
        { label: 'acme.apiKey', value: maskedSecret(options.apiKey) },
      ],
      create: (options) => ({
        async send({ phone, templateId, params, signName, signal }) {
          // Call the service. Throw SmsProviderError(code, { providerCode, requestId }) for any refusal.
          return { messageId: '…' };
        },
      }),
    });
  }
}
```

Register before the channel is first used, and select it with `service: acme` and an `acme:` settings object. A service must never log or throw `params`, and must show a secret only as set or not set in `summarize()`. Import the helpers from `@nocobase/app-plugin-notification-providers/sms`.

## Verify

Run the channel's test send, then confirm the message arrived on the administrator's phone. The test goes through the normal delivery log, so a failure shows the stable code, its cause and how to fix it, both in the test dialog and there. Unit tests use a stubbed `fetch`; only a person with a provider account can confirm a real delivery.
