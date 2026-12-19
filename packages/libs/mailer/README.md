# @nocobase/mailer

Submit email through SMTP or Resend without an application, notification database, authentication plugin or queue. Transport configuration, messages and submission results are typed; application configuration and templates belong to the caller.

```ts
import { createMailTransport } from '@nocobase/mailer';

const transport = createMailTransport({
  provider: 'smtp',
  host: '127.0.0.1',
  port: 2525,
  from: 'sender@example.test',
});
try {
  const result = await transport.send({
    to: 'recipient@example.test',
    subject: 'Example',
    text: 'Example message',
  });
  // Inspect result.status before deciding whether a non-sensitive message may be retried.
} finally {
  await transport.close();
}
```

`accepted` means the transport accepted the submission, not that a mailbox received it. `failed` includes a safe error category and retry disposition. `submission_unknown` must not be retried automatically; cancellation after SMTP DATA or a lost HTTP response cannot prove the service rejected the message. Resend supports an optional `idempotencyKey`. Errors contain fixed messages rather than provider-supplied text, addresses or credentials.

Each transport runs at most four original operations at once; further submissions wait in a bounded queue of 1000 for up to 60 seconds. Pass `{ concurrency, timeoutMs, queueSize, queueTimeoutMs }` as the second argument of `createMailTransport()`, `createSmtpTransport()` or `createResendTransport()` to change these limits. A submission refused by a full or expired queue, abandoned through its caller's signal while waiting, or arriving while the transport closes was never started, so it fails with `disposition: 'same_provider'` and a `MAIL_QUEUE_FULL`, `MAIL_QUEUE_TIMEOUT`, `MAIL_QUEUE_ABORTED` or `MAIL_TRANSPORT_CLOSED` code. `MailExecutions` used directly has no queue unless its third argument gives one. The 20-second deadline requests cancellation; capacity is released only when the original operation settles. SMTP keeps one pool of connections per transport, at most one per concurrent operation, and reuses them across operations; implicit TLS and STARTTLS are negotiated per connection. Each operation passes its own signal to the pool: cancelling it removes a waiting message or closes only the connection delivering it, and a message is never resubmitted after its connection breaks, because the server may already have accepted it. `close()` closes the remaining idle connections once every operation has ended. A caller whose own deadline is near passes `startBy` (epoch milliseconds) in the send options: a submission still waiting for a slot by then fails with `MAIL_QUEUE_TIMEOUT` and is never started later. Resend uses an abortable fetch through the SDK's request boundary without its development error-body logging; it does not follow redirects, passes `Retry-After` on as `retryAfterMs`, and classifies an error answer without a Resend body by its HTTP status. `close()` stops admission, requests cancellation and waits for every original operation to settle. It has no local shutdown timeout; the application shutdown boundary owns that budget. The caller that creates a transport owns its shutdown.

`MailConfigError` preserves the validators' fixed messages and adds a relative `field` path so a caller can report a safe configuration error under its own section.

`MailExecutions` supplies the same small admission/completion contract for wrappers around email callbacks. `stop()` synchronously rejects new work and aborts active signals; `wait()` observes original completion without releasing capacity early. It does not store business payloads, retry work or schedule tasks. Callers must keep `completion` connected to the original callback rather than to a timeout result. The former `close(waitMs)` and `drain()` methods have been removed.
