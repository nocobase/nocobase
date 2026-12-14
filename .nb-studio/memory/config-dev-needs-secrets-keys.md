---
name: The configuration page's missing-secrets-keys state cannot be shown in a dev server
description: pnpm dev in the Default template refuses to start without secrets.keys, so the unsealed warning of System settings › Application configuration is verified with page tests, not a running app.
type: feedback
modified: 2026-12-14
---

Starting a second Default template dev server with a config file without `secrets.keys` (and `NOCOBASE_DEV_ALLOW_MULTIPLE=true`, a separate `APP_STORAGE_DIR` and port) stops at startup asking to set `secrets.keys` or `SECRETS_KEYS`, so `meta.status.store.sealed: false` never reaches the page.

**Why:** The development runtime derives sign-in and session keys from the secrets keys and refuses to start without them.

**How to apply:** Cover the unsealed entry dialog with a page test that returns `sealed: false` in `meta.status.store`, and list the running-app check as not possible in the delivery instead of retrying other startup variants.
