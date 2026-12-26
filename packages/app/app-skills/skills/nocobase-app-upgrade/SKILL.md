---
name: nocobase-app-upgrade
description: >-
  Upgrade this application to a newer release of the template it was generated
  from, which is how this application moves to a newer NocoBase version. Users
  rarely think in terms of templates, so use it whenever the user asks to
  upgrade or update NocoBase, the NocoBase core, kernel or framework version,
  or the @nocobase packages as a whole — for example "upgrade NocoBase",
  "update the NocoBase core version", "move to the latest NocoBase release",
  "升级 NocoBase", "升级 NocoBase 内核版本", "更新 NocoBase 到最新版" — as well as
  when they ask to upgrade the template, pull in template changes, move to a
  newer template version, or reconcile the application with upstream. Also use
  for applications upgrading from the retired multi-app, sub-app or
  multi-portal templates to Enterprise, and for explicit Community to
  Professional or Enterprise and Professional to Enterprise requests,
  including “社区版转专业版” and “专业版转企业版”. Do not
  use for ordinary feature development, for upgrading a single dependency, or
  for upgrading an already deployed build on a server, which the app installer
  handles.
metadata:
  short-description: Merge a newer template release or switch editions in this application
---

# Upgrading the application template

`pnpm create @nocobase/app` copied a template into the user's hands and left no link back to it, so a newer template release arrives only by someone merging it in.

The difficulty is telling the template's changes from the user's. Comparing the application against the latest template cannot: a file that differs may have been changed by either side, or both. So compare the two template _releases_ instead — the baseline already merged and the target — and decide file by file how each of their differences lands here.

```text
BASE     nocobase.defaultTemplateVersion — the release already merged in
TARGET   the release being moved to
PROJECT  the application as the user has it now

BASE → TARGET    what the template changed — the work to bring in
BASE → PROJECT   what the user changed — the work that must survive
```

`defaultTemplateVersion` is not the application's `version`. It records how far template source has been merged, and moves only after a merge actually happens.

The diff is information. Decide each file yourself and write every edit by hand — a text-merge tool applied to the project would reconcile only what its hunks happen to touch, leaving the user's own files unexamined and step 5 undone.

Never: overwrite the application with a fresh template copy; bump `defaultTemplateVersion` without merging the source; resolve a conflict by discarding the user's side; run `git checkout --`, `git restore`, `git reset --hard`, `git stash`, `git clean`, or `rm -rf` against the working tree; regenerate with `create-app` and copy the user's code across.

When the App already supplies the project plugin development Skill, check for a missed [global plugin Skill migration](references/plugin-development-skill.md) even if no template version change is needed. This cleanup does not advance `defaultTemplateVersion`.

## 1. Secure a way back

For a retry on an existing upgrade branch, verify its original checkpoint and pinned artifacts, review the pending upgrade edits, and resume the failed step. For a new upgrade in a Git project, require a clean tree (ask the user to commit anything outstanding — do not stash or commit it for them) and record `git rev-parse HEAD`. After the read-only artifact and access checks in steps 3 and 3a pass, create the branch with `git checkout -b template-upgrade-<target>` before presenting the plan. Wait for the user's agreement before changing application files, registry routing, dependencies, configuration or data.

Not a Git project: do not touch it. Offer `git init` plus a commit, or a full copy in a scratch directory to upgrade and verify before moving back. Never proceed with no way back.

## 2. Identify the source

```bash
node -p "JSON.stringify(require('./package.json').nocobase, null, 2)"
```

`templatePackage` names the template; `defaultTemplateVersion` is BASE. Treat that package name as authoritative even when it names a template this Skill has never seen. If it is missing, the application predates the field: inspect `templateKind`, dependency history, plugin registrations, database directories, and published template versions, then confirm the source package before fetching. `templateKind: "app"` alone does not name the template package, while `templateKind: "hub"` identifies the discontinued Hub template, which has no newer version to upgrade to: tell the user rather than picking another template as BASE. If `defaultTemplateVersion` itself is missing or was bumped without a merge, the baseline is unknown — work it out with the user from Git history rather than guessing, since too old a baseline replays changes already present and too new a one skips changes never applied.

If `templatePackage` is `@nocobase/app-template-multi-app`, `@nocobase/app-template-sub-app` or `@nocobase/app-template-multi-portal`, switch to the [scenario template migration workflow](references/scenario-template-migration.md). It selects an Enterprise release, resolves the exact original archive and uses the Enterprise tool to preview and apply the source migration.

For a same-edition upgrade of Professional or Enterprise, compare two releases of the recorded edition package (`@nocobase/app-template-pro` or `@nocobase/app-template-enterprise`). Its `defaultTemplateVersion` is the edition release. The `upstreamTemplateVersion` and `upstreamTemplateCommit` fields identify the Default source used to build that release. When the user explicitly requests Community → Professional, Community → Enterprise or Professional → Enterprise, follow [switching editions](references/edition-transition.md) alongside the shared source merge. Read the source package and version from the project and select the destination separately. Keep the recorded identity until acceptance passes.

If `nocobase.templatePackage` is missing, use the confirmed package name for `BASE_PACKAGE` instead of the manifest lookup below, then record it in the manifest during the agreed source merge.

## 3. Select the release channel and fetch both releases

For an edition change, select the destination package's exact release or requested tag (default `latest`) and check its Default baseline as described in [switching editions](references/edition-transition.md#select-compatible-artifacts). For upgrades within the recorded package, resolve TARGET before fetching. An explicit version takes precedence, and an explicitly requested dist-tag, such as `beta`, uses that tag. If the user only asks to upgrade, prefer `latest` whatever release BASE came from: when `latest` resolves to a version newer than BASE by semantic version ordering, that version is TARGET. When it does not, and another dist-tag points to a version newer than BASE, name the tag and its version and ask before using it, since it is a prerelease line the user did not ask for; when no tag does, the application is already current. State the selected tag and resolved version in the upgrade plan.

`latest` comes first because of how NocoBase 3 publishes: every beta release has also moved `latest`, so before the first stable release `latest` and `beta` point to the same version. From the first stable release on, `latest` carries stable releases and `beta` follows them only for a transition period, after which it stays on the last version it pointed at. An application created from a beta therefore keeps upgrading by following `latest`, while retaining `beta` would leave it stuck once the transition ends. Before a stable release exists `latest` still resolves to a beta; that is expected, not an error. If the user explicitly asks for a stable release and `latest` resolves to a prerelease, explain that no stable release exists yet and clarify before proceeding. Do not otherwise pick the highest version across all tags, and do not treat a missing requested tag as permission to fall back to another.

Run these commands from the application root so npm uses its native authentication and package scope settings. For a commercial TARGET set the scope override below, even if the generated application's `.npmrc` still selects a public registry. Use the same override when fetching TARGET's guidance. Follow the [commercial registry checks](references/edition-transition.md#check-commercial-registry-access) before editing. A BASE taken from Default still uses its original public registry.

```bash
# For an edition change, set REQUESTED_TEMPLATE to its full package name.
# Set REQUESTED_VERSION for an exact release or REQUESTED_TAG for a channel.
BASE_PACKAGE=$(node -p "require('./package.json').nocobase.templatePackage")
BASE=$(node -p "require('./package.json').nocobase.defaultTemplateVersion")
TARGET_PACKAGE=${REQUESTED_TEMPLATE:-$BASE_PACKAGE}
COMMERCIAL_SCOPE=(--@nocobase:registry=https://pkg-v3.nocobase.com/)
BASE_REGISTRY_ARGS=()
TARGET_REGISTRY_ARGS=()
case "$BASE_PACKAGE" in
  @nocobase/app-template-pro|@nocobase/app-template-enterprise|@nocobase/app-template-multi-app|@nocobase/app-template-sub-app|@nocobase/app-template-multi-portal) BASE_REGISTRY_ARGS=("${COMMERCIAL_SCOPE[@]}") ;;
esac
case "$TARGET_PACKAGE" in
  @nocobase/app-template-pro|@nocobase/app-template-enterprise) TARGET_REGISTRY_ARGS=("${COMMERCIAL_SCOPE[@]}") ;;
esac
if [ -n "${REQUESTED_VERSION:-}" ]; then
  TARGET=$REQUESTED_VERSION
else
  CHANNEL=${REQUESTED_TAG:-latest}
  TARGET=$(npm "${TARGET_REGISTRY_ARGS[@]}" view "$TARGET_PACKAGE@$CHANNEL" version --prefer-online)
fi
# Stop on a failed lookup or an empty result. Verify read access even for an exact version.
npm "${TARGET_REGISTRY_ARGS[@]}" view "$TARGET_PACKAGE@$TARGET" dist.integrity --prefer-online
```

When BASE_PACKAGE and TARGET_PACKAGE are the same, use semantic version ordering to compare the resolved TARGET with BASE. Within that package, equal versions mean no source upgrade and an older version would be a downgrade. Resolve a tag once, then use that exact version for fetching, the source diff and `defaultTemplateVersion`, even if the tag moves during the upgrade. Fetch dependencies from the target template's manifest; do not independently move every `@nocobase/*` dependency to a dist-tag, since packages have separate versions and release schedules.

```bash
WORK=$(mktemp -d)

fetch_release() {
  local spec=$1 output=$2 archive
  shift 2
  mkdir -p "$output" || return 1
  npm "$@" pack "$spec" --prefer-online --ignore-scripts --json --pack-destination "$WORK" > "$output.pack.json" || return 1
  archive=$(node -p 'require(process.argv[1])[0].filename' "$output.pack.json") || return 1
  tar -xzf "$WORK/$archive" -C "$output" --strip-components=1
}
fetch_release "$BASE_PACKAGE@$BASE" "$WORK/base" "${BASE_REGISTRY_ARGS[@]}" &&
  fetch_release "$TARGET_PACKAGE@$TARGET" "$WORK/target" "${TARGET_REGISTRY_ARGS[@]}"
```

Record the registry, selected channel or explicit version, exact BASE/TARGET versions, tarball integrity and source checkpoints. A missing target, missing required guidance package, invalid integrity or incompatible target baseline stops the upgrade before editing dependencies, source or the completion marker. Do not substitute a Git checkout, same-version snapshot or another channel.

These are published tarballs, not Git checkouts — they carry only what `files` publishes, and npm never publishes `.gitignore`. That is fine: both sides are missing the same things.

## 3a. Discover the target release’s requirements before editing

Read TARGET’s `AGENTS.md` and `README.MD` from the extracted package, even when the installed upgrade Skill is older. Those files can introduce new mandatory upgrade requirements. Resolve the `@nocobase/app-skills` range in TARGET’s manifest through the registry configured for its scope, fetch that exact package, record its version/integrity, and read its `skills/nocobase-app-upgrade/SKILL.md` and applicable references before planning the source merge. Fetching and reading a package does not require installing or synchronizing it into the application first. Keep the application’s installed old Skill and dependencies until the plan is agreed.

```bash
SKILLS_RANGE=$(node -p "const p=require('$WORK/target/package.json'); p.devDependencies?.['@nocobase/app-skills'] ?? p.dependencies?.['@nocobase/app-skills'] ?? ''")
# Stop if the target declares no guidance package; do not guess a replacement.
fetch_release "@nocobase/app-skills@$SKILLS_RANGE" "$WORK/target-guidance" "${TARGET_REGISTRY_ARGS[@]}"
# Record the version and integrity from target-guidance.pack.json.
# Read target-guidance/skills/nocobase-app-upgrade/SKILL.md and its applicable references.
```

When target guidance changes an older workflow, include the target requirements in this same upgrade. In particular, list feedback requires reconciling copied components, every template and application-owned table/card request owner, translations and installed Registry copies; dependency installation or Skill synchronization alone does not implement it. Do not finish the upgrade and leave this as a separate page-patching task. Preserve application identity, grants, custom behavior and retained data.

Use [versioned upgrade verification](references/versioned-upgrade-verification.md) to distinguish candidate-package evidence from verification of a publicly released target.

## 4. Read what changed, and who else changed it

```bash
diff -rq "$WORK/base" "$WORK/target"
```

`Files ... differ` is modified, `Only in TARGET` added, `Only in BASE` removed. Read the substantive ones with `diff -u`. Use the actual BASE → TARGET changes and the project's current state to decide what applies. The target template's `@nocobase/app-skills` dependency identifies the shared guidance shipped for that release; inspect that package's relevant references when a changed framework contract needs explanation. Check [edge cases](references/edge-cases.md) for generated configuration, synchronized Skills, and migration history that the template diff cannot describe. When the target package introduces the project plugin development Skill, read [its migration procedure](references/plugin-development-skill.md), inspect same-named global installations, and include their exact cleanup and recovery in the upgrade plan.

When the upgrade changes application migrations or registered plugins that supply migrations, read [database upgrades](references/database-upgrades.md) during planning, before starting the target application. Review the affected packages' upgrade notes as well as the template diff: a dependency update can change database behavior without adding a migration file to the application. Include any documented checksum correction, data prerequisite, and irreversible migration in the upgrade and recovery plan. A Git branch protects source, not the database.

When BASE → TARGET changes Realtime contracts, read [Realtime upgrades](references/realtime-upgrade.md) during planning and include application-owned consumers, custom plugins, workers and transport/test adapters in step 5. Topic authorization, ignored publication promises and recovery gaps can survive type checking; use the actual package contracts and project usage to decide which migration steps apply.

When BASE → TARGET changes notification contracts, read [Notification upgrades](references/notification-upgrade.md) during planning. Include application-owned test-send forms, API clients, permissions, log pages, E2E fixtures and custom channel extensions in step 5; distinguish removed TestAdapter APIs from deprecated registration and configuration APIs that remain compatible.

When the target adds standard form feedback, follow [form feedback source upgrades](references/form-feedback-upgrade.md). Reconcile copied components and application-owned form consumers as well as dependencies, and verify new and retained applications with the same scenarios.

When BASE → TARGET changes authorization, read [Authorization upgrades](references/authorization-upgrade.md) **before starting TARGET or applying migrations**. Plan the outage and backup, reconcile custom grants, split endpoints and overrides, then verify key removals and run both contract checks.

When BASE → TARGET moves the sign-in methods of `server/config/auth.ts` into `authenticators`, read [sign-in methods as configuration](references/authenticators-upgrade.md). Both former `config/auth.ts` files keep working, so the source migration is optional; decide it with the project, and keep every provider id so linked accounts still sign in. The same reference covers `client/pages/auth/login.tsx`: without its two hooks, an OIDC, social or instant messaging authenticator added in the settings does not appear on the sign-in page, and `authentication({ signInButtons: [], signInMethods: [] })` in `client/plugins.ts` reports it as not shown.

When the template introduces or changes the System settings structure (one settings entry, a home page of cards, tabs inside a module), follow [System settings navigation upgrades](references/settings-navigation-upgrade.md). Merge the navigation transform, routing, settings pages and locales, and move existing administration pages into categories without changing their names, paths or authorization; updating dependencies alone keeps the old navigation. When TARGET takes User management from `@nocobase/app-plugin-users`, remove or convert the application's copy of the Users pages as [its section](references/settings-navigation-upgrade.md#user-management-from-the-users-plugin) describes.

When the template changes list-return behavior, read [list navigation upgrades](references/list-navigation-upgrade.md). Merge the routing context, breadcrumb and back-link sources together, and examine application-owned detail links and forms; updating dependencies alone does not update these copied sources.

When the template changes loading, empty, filtered or failed list feedback, follow [list feedback source upgrades](references/list-feedback-upgrade.md). Reconcile copied components, request owners, translations and business empty content together, and verify both new and upgraded applications with retained permissions and records.

When TARGET introduces `@nocobase/app-plugin-department`, check which directory the existing application registers before merging the template. An application using the deprecated `@nocobase/app-plugin-organization` keeps its dependency and both registrations and omits the new Department dependency and registrations until a deliberate cutover. For an application adopting Department, verify the client and server registrations, apply the migrations, and follow the installed Department Skill. See [Organization legacy maintenance and cutover](references/organization-upgrade.md).

When TARGET preinstalls `@nocobase/app-plugin-table-views`, follow [table settings upgrades](references/table-settings-upgrade.md): add it to `devDependencies` only, leave it unregistered and the application's DataTable copy as it is; its DataTable props are merged only when the customer turns table settings on.

When the template adds or changes cross-view updates after writes (`client/hooks/use-data-changes.ts` and the `scopes`/`merge` options of `useListData`), follow [data change upgrades](references/data-change-upgrade.md). Merge both hooks together, keep application changes to `useListData`, and migrate business pages one at a time; existing `Outlet` reload callbacks keep working until a page moves.

When TARGET adds `client/overrides/` and `server/overrides/`, or the upgrade moves a plugin the application has ejected pages or API routes of, follow [plugin overrides](references/plugin-overrides-upgrade.md). A dependency update never changes the copies.

Then ask the project which of those files it has also touched:

```bash
diff -rq "$WORK/base" "$WORK/target" \
  | sed -n "s|^Files $WORK/base/\(.*\) and .* differ$|\1|p" \
  | while read -r file; do
      if [ ! -f "$file" ]; then echo "gone:      $file"
      elif diff -q "$WORK/base/$file" "$file" >/dev/null; then echo "untouched: $file"
      else echo "modified:  $file"; fi
    done
```

Show the user this listing, the version range, any manual actions identified from the changed contracts and project state, the removals from step 5, and the rollback. Include every removed `@nocobase/*` package, the application references and capabilities it supplies, and the proposed retention, migration, or removal. Get agreement on that plan before editing.

## 5. Check what the diff cannot show

Do this before editing, so its findings are in the plan. The template's files are consistent with each other after a change; the user's are not, and no diff points at them.

Check every direct `@nocobase/*` package dropped from the manifest, and check plugins dropped from any composition root even when the application never changed those files. Search application code, configuration, tests, and build scripts for the package name, imports, exports, services, routes, configuration keys, and other public contracts. For plugins, also complete the [plugin usage review](references/edge-cases.md#review-a-removed-plugins-usage). When no usage is found, propose removal and obtain the user's confirmation before invoking the removal command; the command does not rewrite business code or configuration.

```bash
# For each `Only in BASE` file, and each export that vanished from a surviving file:
grep -hE '^export ' "$WORK/base/<removed-file>"
diff -u "$WORK/base/<file>" "$WORK/target/<file>" | grep -E '^-\s*export '

# Then search the user's own code for every name found:
grep -rn "<name>" client server cli database tests --include='*.ts' --include='*.tsx'
```

A hit outside the template's own files is a decision: migrate to the replacement the target added, agree with the user on what replaces a capability deliberately removed, or keep the package and affected file as application-owned code and say the template no longer maintains them. Changed signatures are the same class of problem — `pnpm typecheck` in step 8 is what catches those.

## 6. Work through the files

For each file read three versions — `$WORK/base/<file>`, `$WORK/target/<file>`, and the project's — then write the result with Edit.

- **Untouched by the user** — take the template's version for ordinary source. Manifests and plugin composition roots follow the edge-case rules, including the usage review from step 5, even when unchanged. Most ordinary files, including `client/components/ui/` shadcn primitives, belong here.
- **Both changed it** — express what the template was trying to achieve inside the user's version. Their code exists for a reason, so this is a merge of two intents, not a choice between them. If the template's change makes their customization unnecessary, say so rather than deleting it.
- **Template added a file** — copy it in; if something already exists at that path, reconcile rather than overwrite.
- **Template removed a file** — only after step 5.

The generator rewrites template identity into some files, so those files legitimately differ from both releases. Current candidates include `client/runtime.ts` and `client/service-provider.ts`; inspect the project and generator behavior instead of treating this as an exhaustive list for future templates. Keep the application's name when taking a template change there — copying verbatim splits the i18n namespace. When a target removes one of these files, preserve any application-owned customization until step 5 establishes that it is unused or migrated.

A template upgrade is not a theme reset. Preserve application-owned visual customizations by default; apply non-conflicting presentation changes and obtain a decision before replacing a customized visual result. For theme or shell deltas, inspect the [theme upgrade checks](references/theme-upgrade.md) during planning and merging, not only at final verification. An explicit request to adopt the new default theme authorizes replacement only within the agreed visual scope.

When the right answer is unclear, stop and ask about the concrete conflict and options. Keep the unresolved files and recovery checkpoint, leave `defaultTemplateVersion` at BASE, and do not report a completed upgrade. The user is the only one who knows why their code is the way it is. Resume the same upgrade after the decision; never silently discard a business customization.

### Mobile overlays

When the target introduces `useOverlayBackDismiss`, upgrade `@nocobase/app-client` together with the template. Reconcile application-owned and installed Registry copies of dialog, alert dialog, sheet, drawer, route overlays, personal settings, file preview, filters and chat. Preserve custom handlers, translated labels and nested backdrops. Remove duplicate history pushes, keep URL-driven dialogs opted out and retain submission locks. Install the target's Base UI drawer and reconcile its dependencies instead of adding the upstream vaul drawer. Follow [the overlay guide](../nocobase-app-development/references/frontend/references/overlay.md). At phone width verify Back preserves drafts, manual closes leave no extra stop, and dragging navigation, filters and conversation details dismisses only the intended drawer. Check desktop Escape and outside clicks too.

When the target introduces `useSwipeDismiss`, upgrade `@nocobase/app-client` together with the template and reconcile `client/components/ui/sheet.tsx` and `client/components/route-overlay.tsx` with their target versions: the sheet root provides `OverlayActionsContext` and its content attaches the returned ref. Remove touch handlers of your own that dragged these panels closed. Check that a drag on a changed form asks to discard, that a running save keeps the panel open, and that a drag over a stacked picker closes only the picker.

When the target fits the shell to a phone's soft keyboard (`interactive-widget=resizes-content` in `index.html`, `min-h-dvh` on `body`, `min-h-0 h-dvh` on `AppSidebarProvider` and `client/layouts/use-shell-keyboard-fit.ts`), merge all four together: the meta alone shrinks the shell only on Android, and the hook alone leaves the static `svh` height in place. Keep an application's own changes to the sidebar provider's classes. An installed `agent-chat` Registry copy also takes the target's `use-keyboard-fit.ts`. At phone width with a software keyboard open, check that the header stays at the top of full-height pages, the Agent panel and an ordinary form, and that everything returns to full height once the keyboard closes.

## 7. Reconcile what is not ordinary source

`package.json`, generated configuration, synchronized Skills, and the plugin composition roots have their own rules — see [edge cases](references/edge-cases.md). For each user-confirmed `@nocobase/*` removal, run `pnpm nocobase package remove @nocobase/example` while the dependency is still declared, so the package manager updates the manifest and lockfile and the CLI cleans its Skills and plugin registrations. Do not delete only its manifest key; the edge-case reference covers older CLI versions and already-removed dependencies.

## 8. Finish

Keep `defaultTemplateVersion` at BASE while validating the merged source. It is a completion record, not a feature switch. Unresolved conflicts, missing target requirements, failed installation or failed acceptance must not advance it or produce a completion report.

```bash
pnpm install && pnpm dedupe && pnpm nocobase skills sync
pnpm typecheck && pnpm test && pnpm lint && pnpm build
```

`pnpm install` can retain older transitive dependencies in `pnpm-lock.yaml` even after the template raises a direct dependency. Run `pnpm dedupe` to refresh compatible resolutions before synchronizing Skills from the final `node_modules`. Review and include the resulting lockfile changes in the upgrade. If type checking still reports incompatible types from two versions of the same package, follow [dependency resolution conflicts](references/edge-cases.md#dependency-resolution-conflicts) before changing application code.

When the application has ejected copies, `pnpm nocobase plugin eject --status` shows no unmerged upstream change and `pnpm nocobase plugin eject --check` passes before the application starts.

For changes to preinstalled packages, verify the [plugin and driver dependency placements](references/edge-cases.md#preinstalled-plugins-and-database-drivers) against the installed CLI and the built application.

After synchronization, complete the applicable [global plugin Skill migration](references/plugin-development-skill.md): verify the project replacement before removing the old global installation, then report cleanup and session reload requirements.

`typecheck` is doing real work here — it catches the broken import a removal left behind. Before starting the application against retained data, complete the applicable [database upgrade checks](references/database-upgrades.md); startup may apply migrations automatically. Then run the application and check what the delta touched: sign-in, the user's pages, navigation, locale switching, any new migration. Passing commands are not evidence the application still behaves. For a theme or shell change, also complete the [theme upgrade checks](references/theme-upgrade.md); token changes alone do not verify the application-owned consumers.

For a Realtime contract change, complete the applicable [Realtime acceptance checks](references/realtime-upgrade.md#verify-the-migrated-application), including access denial, reconnect catch-up and publication failure; a connected socket alone is insufficient evidence.

For a notification contract change, complete the applicable [notification acceptance checks](references/notification-upgrade.md#verify-the-migrated-application) through business notifications, including delivery results, log permissions and inbox ownership. Preserve historical records and report which configured transports were exercised.

Before declaring completion, verify that the resolved runtime exports the target contracts, installed component copies and all request owners are connected, and applicable target acceptance checks pass with preserved customizations and data. Include both template-provided and application-owned lists and installed Registry copies. Compare retained business records, approval history, permissions and executed migration sources against the recovery checkpoint. If any required check fails, retain BASE and report the failure with recovery instructions.

Only after those checks pass, record the accepted template identity. For an edition change, set `templatePackage` to TARGET_PACKAGE and `edition` to the value in TARGET. Set `defaultTemplateVersion` to the exact TARGET selected in step 3. For an edition template, copy its `upstreamTemplateVersion` and `upstreamTemplateCommit` from that same TARGET, and for Enterprise also its `nocobase.presets` list. Verify the final manifest and lockfile and commit the reconciled source, dependencies and markers together. Report the registry/channel, exact source and guidance package versions and integrity, range merged, how each contested file was decided, manual actions and their validation, and how to roll back. State whether the target is a local candidate or a publicly released package.

## Crossing several releases

Compare BASE directly with TARGET and merge the resulting changes once. Check the user's code against changed or removed contracts and preserve existing configuration, data, and migration history. If a compatibility step cannot be determined from the endpoints, inspect the relevant intermediate release or ask for the missing project context; do not assume every historical instruction applies.

When the target adds or changes the standard process UI sources, also follow [standard process management source upgrades](references/edge-cases.md#standard-process-management-source-upgrades): confirm existing process pages actually consume the merged components, while preserving explicit user customizations, parameters, grants and history.

When the target introduces standard submission protection, follow [submission source upgrades](references/submission-upgrade.md) during planning and reconciliation. Dependency or version-marker changes alone do not update copied forms, custom actions or the application's receipt migrations. Verify both a fresh application and retained customized data.

When the application defines lifecycles (`defineLifecycle()`) and the target adds definition versions, follow [lifecycle definition versions upgrade](references/lifecycle-versioning-upgrade.md) in the same upgrade: give every definition `key` and `version`, add and backfill each process's definition field from its creation log with a conflict list, move category assignments to the key, and plan the write window and deployment order. Missing values only warn in this release and are required in the next minor release. For lifecycle behavior changes or deletion during an upgrade, follow the [Git freezing decision and user-confirmed retirement rules](../nocobase-app-development/references/lifecycle-versions.md); an upgrade does not itself authorize deleting definition code, merged migrations or historical data.

For a target that adds notification template administration, follow [notification template source reconciliation](references/notification-template-upgrade.md) in the same version-selected upgrade, preserving business renderers, workflows, permissions and channel configuration.
