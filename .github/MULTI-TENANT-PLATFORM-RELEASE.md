# Multi-tenant Platform image releases

`v3-multi-tenant-platform-release.yml` in `nocobase/nocobase` builds the private `nocobase/multi-tenant-platform-app` application and publishes `pkg-v3.nocobase.com/nocobase/multi-tenant-platform`. It copies Studio's release, status-reporting and recovery behavior, adapting only the application's repository, source layout, build entry and artifacts. It is manual-only and never deploys a running platform, upgrades tenants or touches production databases.

## Relationship to Studio

The reference is `.github/workflows/v3-studio-release.yml` and `scripts/studio-release-images.mjs`. Neither file is modified. The single-image helper copies Studio's preparation/publication functions and reuses its unchanged `Registry` transport. Tests compare those functions and the source-resolution, version, tag, bump, merge and GitHub Release scripts against Studio, allowing only documented product substitutions.

This is not a hardening project. Studio's squash-merge invocation without `--match-head-commit`, `[skip ci]` bump commits, branch-protection interactions and manual recovery limitations remain unchanged. There is no added historical-PR lookup, retained-branch verification, automatic reuse of merged bump PRs or stricter prerelease policy. Any future changes to shared risks need separate approval and scope.

| Necessary adaptation           | Application behavior                                                                                                                                                                                                                   |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source repository and branches | `nocobase/multi-tenant-platform-app`; both channels resolve `main`, because the application has no Studio-style `dev` branch.                                                                                                          |
| Product artifacts              | One image, `nocobase/multi-tenant-platform`, with amd64 and arm64 manifests; no Studio EE/CE images, public CE mirrors, installer or website publication.                                                                              |
| Source dependencies            | Pin the app's `vendor/nocobase3-pro` gitlink and Pro's `vendor/nocobase3` gitlink; do not advance dependencies.                                                                                                                        |
| Build entry                    | `pnpm build --target linux-x64\|linux-arm64 --node-version 24`, then the application's Dockerfile with `DIST=prebuilt`.                                                                                                                |
| Version files                  | Bump only the root `package.json`; there is no Studio CLI manifest to bump.                                                                                                                                                            |
| Release notes                  | Keep Studio's optional source-owned generator, warning/fallback, registry upload and status handling. If a generator is present, its changelogs join the bump into `main` for either channel; there is no separate `dev` changelog PR. |
| Runner checks                  | No Studio runner package/version gate: the application builds its own runtime.                                                                                                                                                         |

## Source, channel and version

Choose `channel=latest` or `channel=beta` manually, as in Studio. This application defaults to `latest`. The channel is not inferred from `package.json`; both choices resolve application `main` once to a full SHA. Both platform jobs build that SHA and its two recorded submodule SHAs, using fixed repository URLs. The image-job summaries record all three revisions.

The root `package.json` provides the version. Studio's existing semver validation applies: stable versions increment the patch, and prereleases must end in a numeric component to increment it. General prereleases such as `X.Y.Z-rc.N` remain supported; build metadata is not accepted by the reference implementation. The workflow does not add a channel/version consistency restriction.

The immutable version tag is always published. `channel=latest` moves `latest`. `channel=beta` moves `beta` and also moves `latest` when it is absent or points exclusively to prerelease versions; stable or unrecognized `latest` remains unchanged. Existing immutable versions block a new run. Publication records moving-tag baselines and refuses conflicting versions or newer aliases, exactly as Studio does.

After the image is published, the workflow tags the built commit as `v<version>`, attempts optional release notes, opens and squash-merges the bump PR, and creates the GitHub Release on a best-effort basis. The root version changes without changing dependency versions, template metadata, the lockfile or submodule pointers. Generated changelogs join the bump when available. A failed merge leaves the PR for manual resolution and fails the release job.

The application's `scripts/release/release-notes.mjs` generates full `release-notes.<locale>.md` files for GitHub Release and public `release-notes.public.<locale>.md` files without private pull request links for the registry. This contract was verified against application `main` at `72672da3a840f481c7079a9da93ecd177deafcf9` (PR #82). Upload English and Chinese public files, plus Japanese when present, to `/-/release-notes/nocobase/multi-tenant-platform/<version>`, the endpoint the application's update dialog reads. Keep the source repository `nocobase/multi-tenant-platform-app` distinct from the image repository `nocobase/multi-tenant-platform`. Older commits without the generator and generation/upload failures retain Studio's warning/fallback behavior; they do not change image publication status.

## Credentials and access

Configure these on **`nocobase/nocobase`**, where the workflow runs:

| Setting                             | Kind                     | Required access                                                                             |
| ----------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------- |
| `NOCOBASE_APP_ID`                   | Actions variable         | Existing NocoBase GitHub App ID                                                             |
| `NOCOBASE_APP_PRIVATE_KEY`          | Actions secret           | App installed on `multi-tenant-platform-app` and `nocobase3-pro`                            |
| `DOCKER_PUBLISH_TOKEN`              | Actions secret           | Registry publisher authorized for `nocobase/multi-tenant-platform`; Docker username is `ci` |
| `RELEASE_RESULT_FEISHU_WEBHOOK_URL` | Actions secret, optional | Existing release-result notification webhook                                                |

Source tokens request contents read only and are revoked before application installation/build code runs. After image publication, the release job creates a fresh token for the application alone, with contents write and pull requests write. Pro receives no write grant. Branch protections remain in force; the copied merge behavior does not bypass required checks. The built-in `GITHUB_TOKEN` has contents read only. Confirm the App's effective permissions and the application's required-check policy before release, including its interaction with Studio's retained `[skip ci]` commits.

No private npm credential is needed: workspace dependencies come from the pinned Pro and public framework sources, with third-party packages resolved from the lockfile. Private source, `dist/`, archives and Docker build records are not uploaded to public Actions artifacts or shared caches. Only the small platform digest JSON records are retained as artifacts for 30 days.

## Build and validation

Each platform job uses an x64 Linux runner, Node.js 24.15.0 and pnpm from the application's `packageManager`, runs `pnpm install --frozen-lockfile`, then builds for `linux-x64` or `linux-arm64`. The framework resolves native production dependencies for that target. The application's own Dockerfile receives `DIST=prebuilt` and Node.js 24.15.0; ARM64 uses QEMU for runtime-layer commands. Builds push by digest, and the manifest job publishes one two-platform OCI index.

Confirm the application's external quality checks passed at the intended commit before release. The workflow validates image construction, not initial-administrator login, nested Host behavior, tenant SSO or persistence. Those require a separately authorized runtime acceptance environment. Runtime configuration belongs at `/app/config.yml` and persistent data at `/app/storage`, never inside the image; follow the application's deployment documentation.

## Run a dry run first

After merging this workflow into the main repository's default branch, choose **Actions → V3 Multi-tenant Platform Release → Run workflow**, select the intended channel and enable `dry_run`. Leave `source_ref` empty for normal source and version-availability checks. Without a registry token, a dry run explicitly reports registry checks as skipped.

To validate a specific application commit whose version may already be published, provide its full lowercase SHA as `source_ref` with `dry_run=true`. Studio's override behavior skips tag/bump-branch and registry availability checks, but still validates and builds the source. It cannot push, tag, create a PR, bump versions or notify. A real release rejects the override.

```bash
DEFAULT_BRANCH=$(gh repo view nocobase/nocobase --json defaultBranchRef --jq .defaultBranchRef.name)
gh workflow run v3-multi-tenant-platform-release.yml \
  --repo nocobase/nocobase --ref "$DEFAULT_BRANCH" \
  -f channel=latest -f dry_run=true
```

After the dry run and required application checks pass, a separately authorized dispatch with `dry_run=false` and no `source_ref` publishes. It resolves `main` again; a dry run does not reserve its commit. Verify both image platforms, the source tag and the merged version-bump PR before another release.

## Status and recovery

The summary reports the image digest/tags, Git tag, bump PR and merge result, GitHub Release, generated changelog and registry release notes separately. Feishu uses the existing `scripts/feishu-notify.sh`: success includes the actual tags and a warning if GitHub Release creation failed; merge failure has its own manual-intervention notice; other failures distinguish a pushed source tag, published image and potentially partial manifest publication. Optional metadata failures do not claim that the image was rolled back.

Only this serialized workflow should publish the image repository. The registry manifest API is not compare-and-swap; a separate publisher must not write concurrently.

For a partial manifest publication, choose **Re-run failed jobs on the original run**, retaining its original prepare outputs and successful build artifacts. Identical writes are skipped and missing writes resume. Do not start a new run or rerun all jobs to rebuild a partially published version. After the 30-day artifact retention period, recover the original metadata manually rather than rebuilding under the same version.

Recovery of tags and version bumps is Studio's existing behavior, not an additional automatic retry system. An existing tag is accepted only if it points to the recorded release commit. If images or the source tag already exist but the bump failed, manually complete or merge the bump PR before releasing again. Do not assume rerunning the entire release job will reuse an existing bump branch or historical PR: it deliberately does not. Conflicting tags/aliases need manual inspection, and best-effort GitHub Release metadata can be created manually without republishing the image.

## Local tooling checks

```bash
node --test scripts/tests/multi-tenant-platform-release*.test.mjs scripts/tests/studio-release-images.test.mjs scripts/tests/studio-release-workflow.test.mjs
node --test tests/scripts/v3-workflow-routing.test.mjs
actionlint .github/workflows/v3-multi-tenant-platform-release.yml
pnpm exec oxlint --type-aware --deny-warnings --no-error-on-unmatched-pattern -- scripts/multi-tenant-platform-release.mjs scripts/tests/multi-tenant-platform-release*.test.mjs
```

The routing test requires the root development dependency `yaml`. Run the Changed files lint/format checks as well as the behavioral tests; passing tests alone does not prove CI compliance. These checks establish local source/behavior parity and publication/recovery invariants, not working production credentials, successful image builds or runtime acceptance. Those remain unverified until an authorized Actions run and runtime checks complete.
