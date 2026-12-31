# @nocobase/secrets

## 3.0.0-beta.1

### Patch Changes

- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.

## 3.0.0-beta.0

## 0.1.0-beta.3

### Patch Changes

- ead00ec: Harden request and configuration auditing. Configuration updates and restarts are now recorded through the same redaction rules as requests, with an `operationNameI18n` under `audit.operations.config`, and only while audit has an active destination; with audit disabled or without destinations they keep their default application log entry. Routes served through a forwarded router, such as a portal's, record the roles their own context authorized instead of an empty list, and with `autoDetect` a route hidden from the API document by a function is audited when that function returns `false`.

  Redaction no longer hides business fields such as `statusCode`, `countryCode`, `orderCode`, `postalCode`, `statement` or a business `state`, and now hides `privateKey`, `passphrase`, `pin`, `cvv`, `cvc`, `ssn` and `jwt`; the request log keeps hiding an OAuth callback's `code` and `state` query parameters. Custom `redact.fields` and `redact.paths` ignore case. String values are masked in fixed formats only: a value containing `Bearer` or `Basic` followed by any non-space text, or a JSON Web Token, is replaced whole, and each URL loses its user information, query, fragment and webhook token. An oversized snapshot is now marked `{ "$auditTruncated": true }`, with `size` when known, instead of `{ "truncated": true }`.

  Several `describeAudit()` declarations on one route combine, with settings a later one provides winning, settings it leaves out kept and `redact` rules adding up, and a dynamic declaration that throws is reported without turning auditing off. With body capture on, a failed response keeps only the `code`, `status`, `reason` and `domain` of a valid standard error body, still subject to the redaction rules and size limit, and a request rejected before its body was read no longer waits a second for it. Failed writes and dropped events are reported per destination at most once a minute with their count, the remainder at the end of the minute or at shutdown, and only a machine-shaped error code (otherwise `UNKNOWN`), and the file driver's streams belong to one application, so another application in the same process no longer shares their size limit or retention.

  The default template's `config.example.yml` now states that only one application instance may write to an audit file path.

## 0.1.0-beta.2

### Patch Changes

- 52d0b0d: Configure audit capture for application operations and send events to multiple named destinations, including JSON Lines files. Configuring a destination enables explicitly declared audit operations by default. Audit uses the application authentication settings for its trusted proxies and forwarded IP headers.

  The official templates assemble auditing with `AuditProvider` and ship the file driver. Custom application composition roots can add the provider and the audit configuration factory when they use audit routes or transports. Applications using only `@nocobase/app-server` can start without the audit package.

  Built-in audit operations store English default names and translation keys. The official templates load Repository labels in the viewer's language, and JSON Lines keeps the original event names. Separate labels identify assigning and removing permission sets and enabling and disabling users and keys.

## 0.1.0-beta.1

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.

## 0.1.0-beta.0

### Minor Changes

- 37c8d20: Add `@nocobase/secrets`, a library for encrypting stored secrets: a keyring over versioned master keys (the first is current), HKDF-SHA256 key derivation per purpose, and an AES-256-GCM envelope `nbs1.<version>.<iv>.<tag>.<ciphertext>` whose additional data binds the purpose and any record context. `createKeyring` seals, opens and derives per-purpose keys for libraries that encrypt on their own; `inspectSecret` reads an envelope's key version; `validateSecretKeys`, `decodeSecretKey`, `parseSecretKeysEnv` and `generateSecretKey` handle configuration. Failures are `SecretsError` with `SECRETS_NOT_CONFIGURED`, `SECRETS_KEY_UNKNOWN`, `SECRETS_MALFORMED` or `SECRETS_AUTH_FAILED`.

## 0.0.1

Initial version.
