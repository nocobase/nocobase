---
name: Pack check and hash imports in client ts files
description: 'A # alias import in a published client .ts file can fail pack:check although attw marks every error as ignored; import by relative path there.'
type: feedback
modified: 2027-01-02
---

In a plugin that publishes its `client` source, `attw --profile esm-only` can exit with code 1 while the table shows no error that is not marked ignored. The cause is an `InternalResolutionError` in the `node10` resolution: node10 reads the published source files and does not know `#lib/*`, `#extensions/*` and the other package `imports`. The profile does not ignore this kind of error.

**Why:** Two `#` imports added to `packages/plugins/app-plugin-approvals/client/pages/center/shared.ts` passed lint, types and tests, and failed only CI's Build job.

**How to apply:** In a client `.ts` file that other modules import by relative path, import the plugin's own modules by relative path too. After changing such imports, build and run `PACK_CHECK_PREBUILT=1 PACK_CHECK_PACKAGES=<package> pnpm pack:check`. When it fails, run `pnpm exec attw <archive> --profile esm-only -f json` and read the problems whose `resolutionOption` is `node10`.
