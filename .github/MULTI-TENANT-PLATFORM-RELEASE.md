# Multi-tenant Platform image releases

`v3-multi-tenant-platform-release.yml` in `nocobase/nocobase` builds the private `nocobase/multi-tenant-platform-app` application and publishes `pkg-v3.nocobase.com/nocobase/multi-tenant-platform-app`. It is manual-only and does not replace the application's external quality or PR preview pipelines. It never deploys a running platform, upgrades a tenant, or touches production databases.

## Source and version

The source is the application's `main` branch, resolved once to a full commit SHA. Both platform jobs build that commit and its recorded `vendor/nocobase3-pro` gitlink, then Pro's recorded `vendor/nocobase3` gitlink. The workflow checks out fixed repository URLs with those SHAs; it does not follow submodule branches or advance dependencies. The run summary records all three revisions.

The root application's `package.json` provides the release version. Stable `X.Y.Z` versions publish the immutable version and `latest`; `X.Y.Z-beta.N` versions publish the immutable version and `beta`. Like Studio, a beta also moves `latest` when it is absent or points exclusively to prerelease versions. A stable or unrecognized `latest` remains unchanged during a beta release. Other prerelease formats and build metadata are refused before building. Unlike Studio's two source branches, this application uses `main` for both version formats; there is no invented `dev` branch or edition matrix.

After publication, the workflow tags the built commit as `v<version>`, creates a GitHub Release with the image reference, digest and source commit, and opens and squash-merges a version-only PR into the source branch. A stable release increments the patch; a beta increments its numeric suffix. The bump changes only the root version, not dependency versions, template metadata, the lockfile or submodule pointers. Branch protections still apply: a failed merge fails the release job and leaves the PR for manual resolution. GitHub Release creation is best-effort and does not undo already published images.

Studio's CE public mirrors, installer upload, edition-specific notes, website changelogs and runner-version gate are Studio-specific and are not invoked here. The application currently has no equivalent release-notes generator. A configured Feishu webhook receives the manifest and version-bump job results.

## Credentials and access

Configure these on **`nocobase/nocobase`**, where the workflow runs, not on the application repository:

| Setting                             | Kind                     | Required access                                                                                 |
| ----------------------------------- | ------------------------ | ----------------------------------------------------------------------------------------------- |
| `NOCOBASE_APP_ID`                   | Actions variable         | Existing NocoBase GitHub App ID                                                                 |
| `NOCOBASE_APP_PRIVATE_KEY`          | Actions secret           | App installed on `multi-tenant-platform-app` and `nocobase3-pro`                                |
| `DOCKER_PUBLISH_TOKEN`              | Actions secret           | Registry publisher authorized for `nocobase/multi-tenant-platform-app`; Docker username is `ci` |
| `RELEASE_RESULT_FEISHU_WEBHOOK_URL` | Actions secret, optional | Release-result notification webhook                                                             |

Source tokens request contents read only and are revoked before application installation or build code runs. The release job mints a fresh token for the application alone, with contents write and pull requests write. Pro never receives a write grant. Grant the App the listed permissions and permit its version-bump PR to merge under the application's rules; do not bypass required checks. The built-in `GITHUB_TOKEN` has contents read only.

No `PRO_NPM_TOKEN` is needed: workspace dependencies come from the pinned Pro and public framework sources, and third-party packages use the committed lockfile. Private source, `dist/`, archives and Docker build records are not uploaded to public Actions artifacts or shared caches. Only small JSON records containing architecture, digest, source commit and version are retained as artifacts for 30 days.

## Build and validation

Each platform job runs on an x64 Linux runner with Node.js 24.15.0 and the application's declared `packageManager`, installs with `pnpm install --frozen-lockfile`, then runs `pnpm build --target linux-x64|linux-arm64 --node-version 24`. The framework build resolves native production dependencies for the selected target. Both jobs use the application's own Dockerfile with `DIST=prebuilt` and Node.js 24.15.0, so its architecture, libc, Node-major and relocatable-build checks run before constructing the runtime image. ARM64 uses QEMU for the runtime layer. No image receives a platform-specific version tag: jobs push by digest, and the manifest job publishes one two-platform OCI index.

Before a real release, confirm the application's external quality checks passed at the intended source commit. A release build is not a replacement for those checks. The workflow validates image construction, not initial-administrator login, nested Host behavior, tenant SSO or persistence. Those need a separately authorized runtime acceptance environment. Runtime configuration belongs at `/app/config.yml` and persistent data at `/app/storage`, never inside the image; follow the application's deployment documentation for secrets, Host configuration and volumes.

## Run a dry run first

After merging the workflow into the main repository's default branch, choose **Actions → V3 Multi-tenant Platform Release → Run workflow** and enable `dry_run`. Leave `source_ref` empty to validate the current application source and normal version-availability checks. The registry publish token is optional for a dry run; without it, registry checks are explicitly reported as skipped, not successful.

To validate a reviewed application commit whose version may already be published, supply its full lowercase SHA as `source_ref` with `dry_run=true`. This mode skips tag and registry availability checks. It cannot publish, tag, create a PR, bump a version or notify. The override is rejected for real releases.

The CLI equivalent reads the main repository's default branch instead of assuming its name:

```bash
DEFAULT_BRANCH=$(gh repo view nocobase/nocobase --json defaultBranchRef --jq .defaultBranchRef.name)
gh workflow run v3-multi-tenant-platform-release.yml \
  --repo nocobase/nocobase --ref "$DEFAULT_BRANCH" \
  -f dry_run=true
```

Once the dry run and required application checks pass, dispatch again with `dry_run=false` and no `source_ref`. This resolves `main` again, so inspect the source SHA in the plan; the dry run does not reserve its commit. Verify the published version contains both `linux/amd64` and `linux/arm64`, its source tag points at the recorded commit, and the version-bump PR merged before starting another release.

## Partial publication and recovery

Only this serialized workflow should publish this image repository. It checks version/tag availability before building and captures moving-tag digests. Publication refuses a conflicting version or an alias moved by another release. Registry outages and authentication failures are errors, never interpreted as an absent image. The registry's manifest API is not a compare-and-swap operation, so a separate publisher must not write concurrently.

After partial publication, use **Re-run failed jobs on the original run**. Successful prepare/build jobs retain their original plan and digest artifacts; identical manifests and tags are left alone, and missing writes can resume. Do not start a new run or choose Re-run all jobs to reconstruct a partly published version. After the 30-day digest-artifact retention window, stop and recover the original metadata manually; do not rebuild under the old version.

The tag step accepts an existing tag only on the original commit. A retried version bump reuses an already merged PR or verifies that the retained branch contains exactly the original version-only change before proceeding. Resolve a conflicting tag, changed alias or bump PR manually rather than forcing it. A failed notification can be retried independently. Best-effort GitHub Release metadata can be created manually if its step failed; image publication is already complete at that point.

## Local tooling checks

```bash
node --test scripts/tests/multi-tenant-platform-release*.test.mjs scripts/tests/studio-release-images.test.mjs
node --test tests/scripts/v3-workflow-routing.test.mjs
actionlint .github/workflows/v3-multi-tenant-platform-release.yml
```

The routing test requires the root development dependency `yaml`. These checks cover version handling, publication ordering, repeat/partial-write recovery, stale aliases, wrong-source digests, workflow credential boundaries and dry-run guards. They do not establish that production credentials work or that an image was built and pushed; that requires a real Actions run.
