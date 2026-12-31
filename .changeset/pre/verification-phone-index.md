---
'@nocobase/app-plugin-verification': patch
---

Fix first-time installation of Verification on PostgreSQL. The released migration `202611250001_verification_create_tables` tried to create a second index with the same name as the primary key index on `user_phones.user_id`. This prevented any later migration from running, so this release corrects the original migration in place.

Existing SQLite installations can upgrade normally with the default checksum policy. The next `nocobase db apply` reports a checksum warning and skips the already applied migration. Existing phone bindings and the extra index remain in place.

To clear the warning, or **before restarting** if `onChecksumMismatch` is set to `error`, run `pnpm nocobase db repair --connection main --dry-run` with the updated application. Confirm that only the migration above changed, then run `pnpm nocobase db repair --connection main` and confirm the prompt. This updates the recorded checksum without rerunning the migration or changing data.
