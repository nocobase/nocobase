# @onetwosmall/plugin-verification-email

Email OTP verification type for NocoBase. Sends verification codes over SMTP and exposes them to any consumer of `@nocobase/plugin-verification` (authenticators, 2FA, user-center binding).

## Features

- **`email-otp` verification type** — code length / type (numeric, alphabetic, alphanumeric), expiry and resend interval are configurable per verifier
- **SMTP provider** — host, port, SSL, credentials and email subject/HTML templates, with a live HTML preview
- **Email templates** — `[code]` and `[expires]` placeholders are replaced at send time
- **Resources** — `emailOTP` (send a code) and `emailOTPProviders` (list providers), used by both client runtimes
- **V1 & V2 client support** — verifier admin settings, verification form and bind form for the legacy SchemaComponent runtime and the FlowEngine v2 runtime

## Installation

```bash
yarn add @onetwosmall/plugin-verification-email
```

## Configuration

1. Enable `@nocobase/plugin-verification` and this plugin.
2. Go to **Verification** > **Verifiers** > **Add new**, choose **Email OTP**.
3. Configure the code settings and the **Provider** (SMTP) settings — host, port, secure, username, password, from address, subject and HTML template.

## Security notes

- **Per-IP send budget** — the anonymous `emailOTP:publicCreate` endpoint is throttled per client IP (default 60 sends / 60 s, one per second on average) in addition to the per-receiver `resendInterval`, so rotating recipients cannot turn the endpoint into an SMTP relay. Only codes that are actually sent consume the budget: retries rejected by `resendInterval` do not. Tune with `EMAIL_OTP_SEND_LIMIT_MAX` (`0` disables the per-IP budget entirely) and `EMAIL_OTP_SEND_LIMIT_WINDOW_SECONDS`. All clients behind one NAT (office, VPN, provider) share this budget.
- **Reverse proxies** — `ctx.ip` is the proxy address unless the app trusts it, which would turn the budget into a global one. Set `EMAIL_OTP_TRUST_PROXY=1` when (and only when) the app really sits behind a proxy; `EMAIL_OTP_TRUST_PROXY_HOPS` (default 1) limits how many hops from the right are trusted, so a forged `X-Forwarded-For` cannot buy itself a fresh bucket.
- **Secrets in environment variables** — verifier settings are rendered through `environment.renderJsonTemplate`, so SMTP credentials can be referenced as `{{$env.SMTP_PASS}}` instead of being stored in plain text in `verifiers.options`.
- **Verification codes** — generated with `crypto.randomInt`, stored hashed-free in `otpRecords` (admin-only collection), never returned by the send endpoint, single-use, and failed attempts are capped.

## Consumers

`@onetwosmall/plugin-auth-email` uses this verifier for email sign-in: it registers the `auth:signIn:email` action and lets the administrator pick an email verifier on the authenticator.

## License

AGPL-3.0
