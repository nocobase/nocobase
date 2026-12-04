# @onetwosmall/plugin-auth-email

Email sign-in plugin for NocoBase: users sign in with an email address plus a one-time code delivered by the email verifier.

## Features

- **Email OTP sign-in** — the `Email` auth type resolves the verifier selected on the authenticator and validates the code through `@nocobase/plugin-verification`
- **Auto signup** — optionally create the user on first successful sign-in
- **Verifier selection** — the administrator picks an existing email verifier (scene `auth-email`) on the authenticator
- **V1 & V2 client support** — sign-in form and authenticator settings for the legacy SchemaComponent runtime and the FlowEngine v2 runtime

## Installation

```bash
yarn add @onetwosmall/plugin-auth-email
```

## Configuration

1. Install and enable `@nocobase/plugin-verification` and `@onetwosmall/plugin-verification-email`, and create an **Email OTP** verifier (this is where the SMTP settings live).
2. Enable this plugin.
3. Go to **Authentication** > **Authenticators** > **Add new** > **Email**.
4. Select the email verifier, optionally enable **"Sign up automatically when the user does not exist"**.

## Dependencies

- `@nocobase/plugin-auth` — core authentication plugin
- `@nocobase/plugin-verification` — verification infrastructure
- `@onetwosmall/plugin-verification-email` — provides the `email-otp` verification type, the SMTP provider and the `emailOTP` resource (required at runtime)

## License

AGPL-3.0
