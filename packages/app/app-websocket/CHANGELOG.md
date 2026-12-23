# @nocobase/app-websocket

## 3.0.0-beta.2

### Patch Changes

- 2bab457: Update archive diagnostics for tar 8 and patch database, email, document extraction, WebSocket and web push dependencies.

  MySQL 8 connections and backups using `caching_sha2_password` without TLS can fail on first login or after a server restart. Enable verified TLS before upgrading. Only on a trusted network, if TLS is unavailable, explicitly set `driverOptions.allowPublicKeyRetrieval: true` on the connection to allow retrieval of the server public key.

- 89c33e2: Avoid retaining completed HTTP requests, close aborted WebSocket upgrades safely, report scheduled transition failures after sweeping healthy records, describe the built-in concurrency backend and reject overflowing relay intervals.

## 3.0.0-beta.1

### Patch Changes

- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.

## 3.0.0-beta.0

## 0.1.0-beta.1

### Minor Changes

- 1952789: Require explicitly declared realtime topics and authorize dynamic resources before subscription and delivery. Isolate the server core behind a broker contract, retain the application adapter and service tokens, and handle asynchronous publication throughout plugins and examples. Add acknowledged browser subscriptions, bounded recovery and heartbeat handling, shared React refresh helpers, original-session revalidation, transport limits, and usage documentation. The included adapter remains in-process; events are transient and clients recover by refetching after acknowledgement.

## 0.0.2-beta.0

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.

## 0.0.1

### Patch Changes

- Initial release.
