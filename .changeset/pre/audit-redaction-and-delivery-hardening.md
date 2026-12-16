---
'@nocobase/audit': minor
'@nocobase/secrets': patch
'@nocobase/app-template-default': patch
---

Harden request and configuration auditing. Configuration updates and restarts are now recorded through the same redaction rules as requests, with an `operationNameI18n` under `audit.operations.config`, and only while audit has an active destination; with audit disabled or without destinations they keep their default application log entry. Routes served through a forwarded router, such as a portal's, record the roles their own context authorized instead of an empty list, and with `autoDetect` a route hidden from the API document by a function is audited when that function returns `false`.

Redaction no longer hides business fields such as `statusCode`, `countryCode`, `orderCode`, `postalCode`, `statement` or a business `state`, and now hides `privateKey`, `passphrase`, `pin`, `cvv`, `cvc`, `ssn` and `jwt`; the request log keeps hiding an OAuth callback's `code` and `state` query parameters. Custom `redact.fields` and `redact.paths` ignore case. String values are masked in fixed formats only: a value containing `Bearer` or `Basic` followed by any non-space text, or a JSON Web Token, is replaced whole, and each URL loses its user information, query, fragment and webhook token. An oversized snapshot is now marked `{ "$auditTruncated": true }`, with `size` when known, instead of `{ "truncated": true }`.

Several `describeAudit()` declarations on one route combine, with settings a later one provides winning, settings it leaves out kept and `redact` rules adding up, and a dynamic declaration that throws is reported without turning auditing off. With body capture on, a failed response keeps only the `code`, `status`, `reason` and `domain` of a valid standard error body, still subject to the redaction rules and size limit, and a request rejected before its body was read no longer waits a second for it. Failed writes and dropped events are reported per destination at most once a minute with their count, the remainder at the end of the minute or at shutdown, and only a machine-shaped error code (otherwise `UNKNOWN`), and the file driver's streams belong to one application, so another application in the same process no longer shares their size limit or retention.

The default template's `config.example.yml` now states that only one application instance may write to an audit file path.
