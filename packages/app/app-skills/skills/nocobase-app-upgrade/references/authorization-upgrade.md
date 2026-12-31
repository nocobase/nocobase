# Upgrade to separate page and action grants

Compare BASE, the application and TARGET. Inventory the installed authorization, authentication, Users, API keys, rule and feature plugins and their migrations. Include local packages and commercial extensions only where installed. Record the current outcomes for representative roles, keys and Agents so you can detect both lost and newly gained access.

## 1. Schedule one offline database upgrade

Follow [Database upgrades](database-upgrades.md) before any automatic startup migration. Rehearse on a restored copy. Drain traffic and stop **all** old replicas, workers, schedulers and other writers. Keep a tested, consistent backup of the database, migration history and journals together with the matching old release. Cover these four groups of logical collections, including optional ones when present.

| Group      | Compare before and after                                                                                                                                                                                   |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Roles      | `authorizationPermissionSets.grants` and revisions, including system key sets. Preserve assignments and scopes. Check derived settings pages and the explicit replacement actions for old page-gated APIs. |
| Keys       | `apikey.permissions`, nested permissions in `apikey.metadata` and `apiKeySystemKeys.importRequest`. Preserve record limits and eligible explicit grants such as `users/view`.                              |
| Data rules | `authorizationDefaultAccessRules`, `authorizationSharingRules` and `authorizationRestrictionRules`. Check resource type, ID, action, slot, filter parameters and subjects.                                 |
| Agents     | `agAgents.actions` and revision. Compare the allowlist against the new catalog and the invoking user's rights.                                                                                             |

Use the target CLI's `pnpm nocobase db apply --dry-run --json` and `pnpm nocobase db repair --dry-run --json` for the same connections. Resolve drift per the database guide. After source reconciliation, apply pending migrations once with `pnpm nocobase db apply` during the outage. Keep old nodes offline. Recheck pending tasks and compare results before reopening traffic.

Retain the structured removal events (`migration`, `table`, `keyId`, `removed`). Reconcile affected key IDs and each resource, action and reason (`page` or `humanOnly`) against the inventory and import records without recording key material. Check personal, Same as me and system keys. A removed page must never turn into API rights. Confirm automation still works with approved actions and rejects the removed ones. Investigate unexplained differences before rollout. Keep journals until rollback expires. On failure stop writers, reconcile any subsequent edits offline and restore the matching database and release together. Never run an old binary against converted grants.

## 2. Find application-owned checks and seeds

Search tracked source from the App root, including overrides, worker entry points and local plugins. Repeat for separately maintained packages. These searches find candidates, including routes that may omit a check.

```sh
git grep -nE 'settings\.add|compositeResources\.define|ui\.place|defineCompositeResource|resourceTypes\.add|[Pp]ermissionWorkspaceSelection|PortalPageBoundary' -- '*.ts' '*.tsx'
git grep -nE "pageAccess|type: *['\"]page|\.require\(|\.authorize\(|\.policyFor\(" -- server packages
git grep -nE 'define(App|SystemSettings|PersonalSettings|Portal)Routes|componentLoader|authz:' -- client packages
git grep -nE 'definePermissionSet|\.grant\(|recordAccess|[Ss]haringRule|[Rr]estrictionRule|[Dd]efaultAccessRule|/agents|/mail|/multiApp' -- '*.ts' '*.tsx'
```

- Replace `authz.settings.add` with `authz.resources.define` on `surface: 'settings'`. Replace `authz.compositeResources.define` with a single `collection` or named `collections` and per-action `scopes`. Replace `authz.ui.place` with surface and `usedOn` metadata. Keep distinct IDs, HTTP operations and response schemas across surfaces.
- Inspect **every first page**, including children of componentless groups. Give protected entries `pageAccess(id)`, deliberate all-member pages `'skip'` and privileged diagnostics `'unrestricted'`. Leave groups unguarded and let details inherit. Gate create/edit children and buttons with the matching `actionAccess(id, action)`.
- Remove every backend `page` check. Authenticate, then use `authz.guard(check)` before validation. Use `ctx.require(check)` for switches and `ctx.policy(check)` or `ctx.policies(check)` with `.withPolicy(policy)` on each matching repository, including transaction writes, related records and retries. Accept scoped credentials on each route that checks an action (`auth.required({ scopedKeys: true })`). Replace `humanOnly` on operations and settings with `risk: 'sensitive'` or `risk: 'high'`: only page access (`page:*`) keeps `humanOnly`.
- Update new-install seeds to grant pages and actions separately. Verify each scope key, parameter and rule against TARGET. Migrate existing custom IDs with a new, self-contained migration using the versioned `defineAuthorizationMigrationV1` helper from `@nocobase/app-plugin-authorization/server` where applicable. Freeze mappings, preserve slot names, give the migration a private durable journal and test both directions. Transitional `legacyAliases` do not update stored data. Never edit applied seeds or rerun defaults over administrator choices.

## 3. Preserve editor customizations

Compare `client/pages/settings/permission-workspace.ts` and any edition-specific `system-permissions.ts` with BASE. Move custom titles, descriptions, scope labels and translations to the owning resource, action and record-access declarations. Map menu associations to `usedOn` and keep translated fallback `pageTitles` and the application's `pageCatalog` in `client/plugins.ts`. Remove the obsolete `workspace` option, hand-maintained lists, placement patches and unused application imports once their customizations are accounted for. Leave package compatibility exports intact. Verify both languages, protected roles, unchanged scope parameters after a rename and stale-revision conflicts.

## 4. Trace callers of split HTTP operations

Compare TARGET's operation IDs and schemas with browser requests, CLI clients, jobs and tests. Use its authenticated API document. Update callers and response projections together.

- Agents separates owner-only `/api/me/agents/*` from administration under `/api/settings/agents/*` and chat under `/api/agents/*`. Check runners, runs, usage, variables, attachments and chat pickers. Do not move machine callbacks by prefix.
- Mail account connections and preferences use `/api/me/mail/*`. Verify `/api/mail/messages` and sending with `mail.workspace` actions. Check team and settings callers separately under `/api/mail/management/*` and `/api/mail/settings/*`. Personal setup must work without the workspace page.
- With Multi-app, find `/multiApp/instance-options` callers and remove the `?target=apiKey` branch. Resolve role and key selectors to their separate TARGET operations and permissions. Verify each refuses the other audience. Check personal and system key selectors separately too.

## 5. Reconcile overrides and portals

Follow [Plugin overrides](plugin-overrides-upgrade.md) for `client/overrides/` and `server/overrides/`. Compare each ejected unit with its current owner, carry customizations onto split operations and new guards, and record merges only after inspection. Check [Data rules page ownership](edge-cases.md#default-data-scope-administration-source-upgrades). Regenerate registrations with `pnpm nocobase plugin eject --sync` when units change.

For a compatible Multi-portal target, remove `<PortalPageBoundary>` and its imports and old per-page access flags. Use `definePortalRoutes` with page and action checks under the portal gate. Verify the namespaced page grants, `portalSurface(id)` actions and `portalAccess(id)` independently, including a disabled portal and direct API calls.

## 6. Block release on unresolved differences

Run both commands from the upgraded application root after synchronizing installed Skills and overrides.

```sh
pnpm nocobase authorization check
pnpm nocobase plugin eject --check
```

Fix all diagnostics and repeat. Run the target's typecheck and tests. Inspect saved roles in Permission check and compare navigation, direct URLs, API denials, allowed rows and out-of-range IDs with the baseline. Include a page-only role, an action-only caller, a limited key and an Agent invoked by two different users. Static analysis cannot verify generated declarations, database state or effective rights. Record audit discrepancies, unresolved customizations and rollback readiness in the upgrade report.
