# finder-smart-lab release

Run **V3 finder-smart-lab Release** in `nocobase/nocobase` Actions from the default branch. The workflow lives in [v3-finder-smart-lab-release.yml](workflows/v3-finder-smart-lab-release.yml). The private `nocobase/finder-smart-lab` repository's `main` is the application source and receives the release tags and version PRs.

## Inputs

The Run workflow form shows the short labels below above their fields and the full instructions underneath. For API or CLI dispatch, use the exact instruction text from the workflow as the input key; the short labels are display text.

| Input             | Default                                                | Meaning                                                                                                                  |
| ----------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `server_url`      | `https://multi-tenant-platform.demo.nocobase.com/main` | Platform base URL, including its mount path. The configured deployment key must belong to this destination.              |
| `target_platform` | Empty                                                  | Discover the platform nodes; set, for example, `linux-x64` when node discovery is unavailable.                           |
| `target_node`     | Empty                                                  | Discover the target Node.js major; an explicit value such as `24` requires `target_platform`.                            |
| `dry_run`         | `false`                                                | Release by default. Turn on to build and inspect the archive without uploading, tagging, or changing the source version. |
| `source_ref`      | Empty                                                  | Optional full commit SHA for a dry run only. Releases always resolve source `main` once.                                 |

## Credentials

Configure these in the `nocobase/nocobase` repository or an organization scope accessible to it. Never put credential values in workflow inputs, logs, or source files.

| Name                                  | Kind             | Access                                                                                                                                                                                                           |
| ------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NOCOBASE_APP_ID`                     | Actions variable | Existing NocoBase GitHub App ID.                                                                                                                                                                                 |
| `NOCOBASE_APP_PRIVATE_KEY`            | Actions secret   | App installed on `finder-smart-lab`, with Contents and Pull requests write permissions for tags and version PRs. Source checkout tokens request Contents read only and are revoked before application code runs. |
| `PRO_NPM_TOKEN`                       | Actions secret   | Read access to the application's commercial packages at `https://pkg-v3.nocobase.com/`. Used during dependency installation and native dependency packaging.                                                     |
| `MULTI_TENANT_SUB_APP_DEPLOY_API_KEY` | Actions secret   | Target platform key allowed to upload this child application's versions; node read access permits automatic target discovery.                                                                                    |

The deployment secret retains its existing name `MULTI_TENANT_SUB_APP_DEPLOY_API_KEY` so the workflow rename needs no credential reconfiguration.

## Release sequence

1. Resolve source `main` to one commit, read the root package version, and ensure its `v<version>` tag and next-version branch are free. A dry run with `source_ref` skips the free-name checks so an old commit can be rebuilt.
2. Install dependencies using the source's pinned pnpm version. Run `pnpm nocobase deploy artifact build --json`, then the application's `check:portal-archive` command against `storage/exports/dist.tar.gz`. Target overrides go to the deployment CLI. The archive contains the built application, its portals and production dependencies.
3. For a real release, upload that exact archive using `pnpm nocobase deploy artifact upload --archive storage/exports/dist.tar.gz --version <version> --yes --json`. The CLI uses `NB_DEPLOY_SERVER` and `NB_DEPLOY_API_KEY`; a checked-in `deploy.yml` is rejected to avoid inheriting another destination.
4. Only after a confirmed upload, create `v<version>` on the built source commit. Increment a stable version's patch, or the final numeric prerelease identifier. Open a PR changing only the root `package.json` against source `main`, then attempt a squash merge without bypassing branch protection. Remove the version branch after a successful merge.
5. Create a GitHub Release in the source repository with the commit, archive checksum and workflow run. This is metadata only; it contains no application archive or next-release shortcut.

The platform receives a **test version**. A platform administrator publishes that version for tenant use. This workflow does not create, restart, or upgrade tenant instances, and it does not change tenant databases.

## Validation and recovery

An optional dry run verifies source access, dependency installation, platform target discovery when available, the complete build and portal archive integrity. It does not prove upload or Git write permission because it deliberately performs neither operation. Only the checksum and non-secret release report are saved as a GitHub Actions artifact. Private source and commercial dependencies are never uploaded as public Actions artifacts or placed in a shared build cache.

An upload with an unknown outcome fails the run and is never retried automatically. Inspect the target platform's version list before any rerun. The runner's deployment receipts are ephemeral and are not exported to this public repository; do not assume a new runner can resume the same upload. If upload succeeded but tagging or version PR merging failed, keep the uploaded version and tag, resolve the source PR or complete the metadata manually, and do not rebuild and republish that version. The run summary records the last completed release stage and any created PR. A failed GitHub Release metadata request is reported separately and can be completed manually without uploading again.

The helper's focused tests run with `node --test tests/scripts/finder-smart-lab-release.test.mjs`. No framework package is published by this workflow change, so it requires no changeset.
