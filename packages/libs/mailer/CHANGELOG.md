# @nocobase/mailer

## 3.0.0-beta.3

### Patch Changes

- 9932395: Update LDAP, mail and agent dependencies to address security advisories and preserve token reporting for agents using earlier ACP responses.

## 3.0.0-beta.2

### Patch Changes

- eac8722: Release resources after failed startup or delivery, validate persisted job ownership, and handle long timer delays safely.
- 2bab457: Update archive diagnostics for tar 8 and patch database, email, document extraction, WebSocket and web push dependencies.

  MySQL 8 connections and backups using `caching_sha2_password` without TLS can fail on first login or after a server restart. Enable verified TLS before upgrading. Only on a trusted network, if TLS is unavailable, explicitly set `driverOptions.allowPublicKeyRetrieval: true` on the connection to allow retrieval of the server public key.

## 3.0.0-beta.1

### Patch Changes

- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.

## 3.0.0-beta.0

## 1.0.0-beta.4

### Patch Changes

- 1d0fb8d: Email transports no longer drop messages when more than four are sent at once. Submissions beyond the concurrency limit now wait in a bounded queue (1000 submissions for up to 60 seconds by default, both adjustable through the new optional `limits` argument of `createMailTransport()`, `createSmtpTransport()` and `createResendTransport()`), and a full or expired queue, a caller that gives up while waiting, or a closing transport returns a failure that may be retried with the same provider instead of a permanent one. A new `startBy` send option refuses a submission that has not started by then, checked again at the moment it would start, and notification email channels set it shortly before each delivery's deadline, so a message that never left the queue is retried instead of being recorded as an unknown result. `MailExecutions` keeps its previous behavior unless it is given a queue. SMTP transports now require Nodemailer 10.5.0 or later and keep a pool of reusable connections, one per concurrent submission; cancelling one submission closes only its own connection, and a message is never resubmitted after its connection breaks. Resend requests no longer follow redirects, honor `Retry-After`, classify error answers that are not JSON, such as a proxy's 403, 429 or 502 page, by their HTTP status instead of reporting an unknown submission, and send an HTML-only message without an empty text part. SMTP failures keep the server's reply code as `responseCode`, and TLS and DNS failures count as network errors. Failures that can only happen while a connection is set up, before any message data is sent, are retried with the same provider: a refused or unreachable connection, a DNS failure, a failed TLS or STARTTLS upgrade that Nodemailer reports as `ETLS`, and an untrusted, expired or mismatched certificate, including when Nodemailer reports them as `ESOCKET` with the system error kept as `originalCode`. Any other socket or TLS failure, such as a corrupted TLS record carrying the reply to the message's data, reports an unknown submission and is never sent again, and a cancelled SMTP submission is reported as a timeout. Application mail senders pass `startBy` through to their transport, and configuration values are no longer hidden merely because a secret pattern could match below their path: a known value is judged by the secret paths that name it and by its actual children, so lists and ordinary objects under a pattern such as `channels.*.**.secret` stay visible while the credentials inside them stay hidden. A Resend success answer that is not a JSON object, such as `null`, reports an unknown submission.

  Notification channel credentials are redacted under any channel name, including names with a dot: webhook URLs, signing secrets, SMTP passwords, Resend API keys and Alibaba Cloud and Tencent Cloud SMS keys read `[redacted]` in `GET /api/config`, `nocobase config get` and exports. Feishu and DingTalk rejections no longer pass the provider's own message on, since it can quote a webhook token, a signature, a URL with a password or another credential: the result keeps the provider's error code and category with a fixed message, `IM Provider rate-limited the message.`, `IM Provider authentication failed.` or `IM Provider rejected the message.` Feishu and DingTalk network failures and unreadable answers report their error code with a fixed message instead of the underlying error's text, and a request cancelled while its answer is read reports an unknown submission. Feishu and DingTalk channels send `format: 'markdown'` messages as Markdown, DingTalk's rate limit `130101` is retried, a webhook that redirects is reported as a configuration problem, and provider answers larger than 64 KB are not read. Configuration checks now reject a Feishu or DingTalk channel with a missing or foreign webhook URL, a custom port or a non-text secret, and an SMS endpoint that is not a bare host name. SMS messages missing a variable their template needs are refused before they are queued, channel summaries describe SMS services other packages register, TLS failures before submission are retried, a request cancelled before or while its answer arrives reports `SMS_ABORTED`, a redirecting SMS endpoint reports the new `SMS_ENDPOINT_INVALID`, Alibaba Cloud's region refusals map to `SMS_REGION_NOT_ALLOWED`, Tencent Cloud secrets must be text and positional template variables are always sent in their numbered order. Email addresses may carry a display name, such as `Jane Doe <jane@example.com>`, but each must name exactly one mailbox, so a list or group can no longer reach several recipients through one address. The `email`, `smtp` and `resend` channels file such an address under its bare mailbox in the delivery log, so it is found by searching `jane@example.com` and shown as `ja***@example.com` without the display name, while the message itself still carries the display name. Message handling kept for legacy email Providers still accepts bare addresses only. The email channel type has a label, and Resend keeps its brand name in every language.

## 1.0.0-beta.3

### Patch Changes

- dd0a34f: Upgrade SMTP sending to Nodemailer 10 with its bundled declarations and security fixes. The framework's Node.js 24 requirement already satisfies Nodemailer 10's Node.js 20 minimum.

  Align Notification Providers' SMTP test dependency with the shared transport so its mocks intercept the runtime version.

## 1.0.0-beta.2

### Major Changes

- cf23bfe: **Breaking:** Remove the deprecated `@nocobase/app-server/mailer` entry and its `Mailer`, `mailerToken`, `createMailer`, `MailerProvider`, and notification configuration exports. Replace `MailExecutions.close(waitMs)` and `drain()` with `stop()` and `wait()`; transport `close()` now cancels supported network work and waits for its original completion without a nested timeout. Application owners must apply the outer shutdown budget. Create exclusive senders with `@nocobase/app-server/mailers` and declare notification config with `@nocobase/app-plugin-notification-providers/config`. Existing inline SMTP/Resend YAML, environment mappings, and provider/channel APIs remain supported.

  Default and Examples now show `mailers.default: system` and explicitly map `MAILERS_SYSTEM_*`; the example configuration remains empty at runtime. The previous `MAILERS_TRANSACTIONAL_*` sample prefix was not published. Applications may still choose any valid mailer name and custom environment prefix.

### Patch Changes

- 4411984: Configure named application mailers once for password reset, user invitations and email notifications. App-server validates `mailers`, adds explicit environment mappings and a private startup snapshot, and registers a `MailSenderFactory` from which Authentication, Users and each email notification channel create their own exclusive sender and close it after stopping their own work, so closing one never affects another. Legacy inline senders, channel selection and standalone Auth, Provider factories and hand-composed hosts keep working without new arguments. New applications can send reset and invitation emails without installing Notification. Restart after changing email configuration; configuration reload does not hot-switch active senders.

## 0.1.0-beta.1

### Minor Changes

- b6934ad: Add an independent SMTP or Resend sender for password recovery with private environment configuration, bounded execution and legacy channel compatibility.
- b6934ad: Expose notification email configuration helpers from `@nocobase/app-plugin-notification-providers/config` and mailer contracts and validation from `@nocobase/mailer/config`, without loading sending runtimes. Preserve notification validation, optional private environment mappings and application overrides. Migrate application templates and configuration examples to the new import. Freeze and deprecate the published `@nocobase/app-server/mailer` API while retaining existing behavior for applications that still depend on it.

## 0.1.0-beta.0

### Minor Changes

- 9e99702: Add a lightweight SMTP/Resend mailer and host email service using the existing notification channel configuration. Built-in notification email Providers delegate to the shared transport implementation while retaining their registration and submission-result contracts. Email diagnostics now use fixed messages that cannot expose provider bodies or credentials.

  Add explicitly enabled automatic password recovery through the host mailer, with bounded background submission, account-independent rate limiting, account-state checks. Existing custom senders remain available when no password reset switch is declared; explicit disablement or disabling password sign-in closes all reset endpoints. Only automatic recovery defaults to revoking existing sessions, and explicit session configuration wins.

  Register the host mailer in both templates and Studio, add bilingual reset success and retry feedback, and show opt-in recovery in Studio's example configuration. Operators must explicitly enable recovery and configure an enabled SMTP/Resend channel in their deployment; existing deployments are not modified.

  Automatic credential links require an explicitly configured public origin (`app.publicOrigin` / `APP_PUBLIC_ORIGIN`), or a direct Better Auth consumer's restricted host configuration, so a client-controlled Host cannot choose the reset-link destination. Custom sender configuration remains compatible.

  Reject malformed SMTP authentication settings when validating email channel availability.

  Keep default SMTP password and Resend API key environment mappings optional and secret in deployment manifests. Applications may explicitly require selected credentials, while enabled email channels still validate their configuration.

  Space recovery links on reset error pages in both templates and Studio, allowing them to wrap on narrow screens.

  Request-logging middleware remains unchanged. Default email links first reach a token-bearing API path, which request path/message logs may record. Default output sanitizes token query values in Referer strings, while raw/custom outputs may still retain them; deployment and request-log protection need separate follow-up before exposing this flow.

## 0.0.1

Initial release.
