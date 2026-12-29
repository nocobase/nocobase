# @nocobase/app-plugin-api-keys

API key authentication for NocoBase applications, built on Better Auth.

A key authenticates as the user who created it. `Auth.getSession()` resolves the `x-api-key` header the same way it resolves a session cookie, so `auth.required()`, the route guards, and `@nocobase/app-plugin-authorization` all see the owning user and exactly the roles that user holds. Nothing in an application has to know a request arrived by key rather than by cookie.

Signed-in users manage their own keys in Personal settings › Personal API keys, which this plugin's client registers (see [Pages](#pages)). A system key instead acts as a service account of its own, not as any member, and administrators manage system keys, member personal keys and key rules in System settings › API keys (see [System keys](#system-keys)).

## Ejectable pages and endpoints

All personal and system key pages and the API key management endpoints can be ejected. Each copied endpoint keeps the original settings or key permissions: a signed-in person, or a key or Agent given `apiKeys/read`, `apiKeys/manage` or `personalApiKeys/create`. The public client page parts and `@nocobase/app-plugin-api-keys/server/route-kit` provide the components, schemas and guards the copies use. The key rules page uses `useKeyRules`, which lets an application add validation before saving its draft.

In an ejected list or detail page, use the hook exported from that page's `client/page-parts/*` entry to keep permission checks, loading, and lifecycle actions. The copied JSX owns the columns and detail fields. `client/key-components` provides components such as `KeyExpiry` and `KeyScopeSummary`. The creation pages compose fields with `usePersonalKeyForm` or `useSystemKeyForm`; pass `validate` to return a message before the create request. `useKeyRules` also accepts a validator before saving.

Run `pnpm nocobase plugin eject api-keys --list` to list the units, or copy and register the units you want to customize.

```sh
pnpm nocobase plugin eject api-keys apiKeysPersonal apiKeysListKeys
```

## Pages

The client plugin (`@nocobase/app-plugin-api-keys/client`) registers Personal settings › Personal API keys at `/me/api-keys`: the person's keys with what each can do, its expiry and last use, rotate and revoke; New personal key (`/me/api-keys/create`), where a key gets its permissions from the authorization plugin's permission table limited to what the person holds, a template or quick settings, and its secret is shown once with a copy button and a `curl` example; and a key's read-only detail (`/me/api-keys/:keyId`), where permissions the person has lost show struck through as lapsed. New personal key shows only to a person who may create keys (see below); everyone can list, open and revoke their own keys. The pages need the authorization plugin's client registered, whose `KeyPermissionEditor` they use, and an application lists the plugin in `client/plugins.ts` with nothing else to write.

System settings › API keys keeps the module name API keys (matching its role permissions card) and presents three top tabs: System keys (`/settings/api-keys`), Review member keys (`/settings/api-keys/members`), and Key rules (`/settings/api-keys/rules`), with a Personal keys button in the header that opens the person's own keys; clicking anywhere in a key's name cell opens it. A key opens at `:identityId` with its permissions and Change history, where a permission change longer than three lines on either side starts folded with changed entries sorted first and unfolds on its own. Administrators create system keys at `create`. The page requires `page:settings.apiKeys/access`. Reading takes `apiKeys/read` (defaulted on with the page). Creating, editing, revoking member keys and changing rules take `apiKeys/manage` (which requires `apiKeys/read`). Its client service provider adds System key and Personal key to the subjects of Roles and permissions › Permission check, through the authorization plugin's `checkSubjects`.

An application replaces a page with its own through `routeComponentOverrides` on its runtime definition, naming the page by the ids in `API_KEY_ROUTES` (`@nocobase/app-plugin-api-keys:apiKeysPersonal`, `…:apiKeysPersonalCreate`, `…:apiKeysPersonalDetail`, `…:apiKeysSystem`, `…:apiKeysSystemCreate`, `…:apiKeysSystemDetail`, `…:apiKeysMembers`, `…:apiKeysRules`), or leaves every page out with `apiKeys({ routes: false })` and builds its own on `authClient.apiKey.*` or the HTTP API below.

## Who may create keys

`personalApiKeys/create` lets a person create and rotate their own keys without granting them the system settings page. Like `apiKeys/manage`, it is high risk: a key or an Agent takes it only when its own permissions or its owner's, for a Same as me key, include it. Without an application policy (`ScopedApiKeys.setOwnKeyPolicy`), which still decides when set, `/api/apiKeys` and Better Auth's `/api-key/create` require `personalApiKeys/create` from a role. Administrators can grant this permission to an existing role. The API keys plugin creates no roles and assigns no permissions by default.

A key that acts as its owner in full ("Same as me", `permissions: null` or the deprecated `scope: null`) is refused with 403 `SAME_AS_ME_DISABLED` unless the application sets `apiKeys.allowSameAsMe: true`, on new and upgraded installations alike. Keys that exist keep working and can be rotated either way. A service account's key is bounded by the account's own permissions and is not one of these. An application whose callers still create such keys, through `/api/apiKeys` or Better Auth's `/api-key/create`, turns the option on. Studio is one: its CLI and tests create such keys, so it adds `apiKeys.allowSameAsMe: true` to its configuration (PM-1766). That one line of configuration is the only change Studio needs for this release; everything else it uses works unchanged.

A Same as me key takes every action its owner may take, sensitive and high-risk ones such as `users/view` or changing roles included. Only page access (`page:*`) and flows that need a browser sign-in, such as approving a device code, are out of its reach. The initial permissions of a Custom personal key, **Everything I can do** and every template leave out every sensitive and high-risk action; each is ticked by hand.

## System keys

Set `apiKeys.systemApiKeyRoutes: false` to omit the `/api/systemApiKeys` management endpoints. They are enabled by default. Personal key management, key rules, authentication of existing system keys and scheduled maintenance continue to work. To restore HTTP rotation or revocation for an existing system key, re-enable the routes.

Set `apiKeys.keyAdministrationRoutes: false` to omit the member key and rule administration endpoints under `/api/apiKeys/members` and `/api/apiKeys/rules`. They are enabled by default. The rules keep applying from the application's configuration.

A system key is a service account this plugin creates for it (`kind: 'service'`, never listed among members or in member pickers), a hidden, protected Permission Set `system-key-<account id>` that account holds (owner `@nocobase/app-plugin-api-keys`), and one API key of that account whose own permissions are the same grants, so the two intersect. It does not act as its owner, who only receives its reminders, and it keeps working when people leave. Its permissions are granted one by one from what the administrator holds (`KEY_SCOPE_EXCEEDS_YOURS` otherwise), start with none, and change at any time; every change is recorded in `apiKeyEvents` with who made it and the permissions before and after, as are creating, editing, rotating, disabling, enabling and deleting. Rotating keeps the identity, name, permissions and activity and stops the old secret at once; disabling stops the key at once.

A system key is no member, so it takes records as all (`{ type: 'all' }`, `allRecords`) or as selected ones (a `{ type: 'records' }` scope or the records a key is limited to), never scopes counted from a person such as "mine" or actions ending in `.related` (`SYSTEM_KEY_SCOPE`). Its scope is marked `personless`, so default access and sharing rules that add records by a `personal` record access ("records I own", "records I created") add none for it; restriction rules apply to it as to anyone, and sharing rules cannot name a service account. An administrator who holds only records counted from themselves can give it only records chosen from those they can see (`{ type: 'records', ids }`, listed, searched and paged by `GET /api/apiKeys/scopeRecords`). Chosen records are checked again on saving against what the giver reaches now, restriction rules included, even under a role that reaches every record; every record or a record they cannot see is refused (`KEY_SCOPE_EXCEEDS_YOURS`). Its owner must be an active member and is told a week before the key expires. Permission changes are made one at a time per key, with the set, the key's scope and the activity written in one transaction. Every process protects the hidden sets by their `system-key-` prefix, so a set another process creates later is hidden and protected at once. No role can be created in the prefix. Sets an application had already named in it, such as its roles from before, are listed by the migration that creates `apiKeyPrefixExemptions`, in batches, and again if that migration is rolled back and applied again (a set named after a registered system key or a service account is never listed; rolling it back is refused while the list holds a name whose role was deleted, which applying again could not list), and keep working as they were — visible, editable and assigned — in every process, whenever it starts; the list never changes afterwards, and no system key ever takes one of those names, even once its role is gone (`SYSTEM_KEY_SET_TAKEN`), nor a name another owner protects, such as a root set configured under the prefix, which stays theirs. Nothing is renamed. A set created in the prefix after the upgrade is always protected as a system key's. A failure to read the list at boot is logged as an error, and every set in the prefix is then protected as a system key's.

Only service accounts listed in `apiKeySystemKeys` are system keys. An application's own service accounts and their Permission Sets, such as Studio's organization keys (`api-key-<id>` sets, `studioApiKeyEvents`, `/api/organizationKeys`), are never listed or changed; `SystemApiKeys.adopt({ identityId, keyId, permissions?, ownerId?, managedBy?, events? })` lists one as a system key: the key named must belong to the account. The hidden set takes the grants the account holds, read from its Permission Sets in the same transaction (scopes counted from a person stay: they only narrow); `permissions`, when given, must each be held exactly (`ADOPT_NOT_HELD`). The key keeps its own scope, so what it may do stays the intersection of both, and its history is copied. It runs in one transaction and refuses when a Permission Set already carries the account's reserved name (`SYSTEM_KEY_SET_TAKEN`, also for a name the upgrade left to an application's role or another owner protects), so an application's role and its members are never given the import. Calling it again for the same key and the same requested grants (in any order, split or merged per resource, as the system key's own row records them apart from the history it brought along) answers the adopted key; another key or other grants answer `ALREADY_SYSTEM_KEY`. An application then removes its own set and records.

Managed keys are system keys another feature creates and adjusts for a person: `createManaged(userId, input, managedBy)`, `setPermissionsManaged(identityId, userId, permissions)` and `rotateManaged(identityId, actorId)` need no `resource:apiKeys/manage` but never give more than that person holds. `managedBy` (`{ kind, id, title }`) shows as "Managed · <title>"; administrators can only view, disable or delete them (`SYSTEM_KEY_MANAGED` otherwise; `updateManaged` and `enableManaged` are the manager's). A manager registered with `managers.add(kind, { onRevoked })` is told when an administrator disables or deletes one: the notice is stored (`apiKeyManagerNotices`) in the transaction that disables or deletes the key, delivered once it commits with its `noticeId`, the same on every attempt, and removed once taken, and `deliverNotices()`, which the daily schedule runs, tries a failed one again, even after the key is gone, so a manager should treat a repeated notice as the same event.

### Rules

System settings › API keys › Key rules set whether "same as me" personal keys may be created (off by default), the longest and the default lifetime of a personal key with permissions, and after how many idle days keys are disabled (off by default; at least 8 days, leaving a week for the reminder). They are `apiKeys.allowSameAsMe`, `apiKeys.personalMaxDays`, `apiKeys.personalDefaultDays` and `apiKeys.idleDisableDays` in the application's configuration, declared by `defineApiKeysConfig()` (`@nocobase/app-plugin-api-keys/config`, registered as `apiKeys` in the Default template's `server/config/api-keys.ts`) and read on every use, so a change applies at once. In the configuration `0` means no limit for `personalMaxDays` and off for `idleDisableDays`, as does `null` or leaving it out in `config.yml`; the page and the HTTP API show both as `null`. Left unset, the default lifetime is 90 days, or `personalMaxDays` when that is shorter. The usual order of the configuration decides them: `config.yml`, then a value saved on the page (the configuration store), then the environment (`API_KEYS_ALLOW_SAME_AS_ME`, `API_KEYS_PERSONAL_MAX_DAYS`, `API_KEYS_PERSONAL_DEFAULT_DAYS`, `API_KEYS_IDLE_DISABLE_DAYS`, where `0` also means no limit or off). `config.locked` keeps a rule as the deployment sets it, and with `config.store.type: none` (`APP_CONFIG_STORE=none`) the page is read-only. The page shows where each rule comes from, why it cannot be changed when that is so, and restores a value saved over `config.yml`; it saves only the rules that changed, over the revision it read, and loads the latest rules when someone else saved first, reading the store again at once when that change came from another process. `pnpm nocobase config list`, `config get apiKeys.personalMaxDays --explain`, `config set apiKeys.idleDisableDays=60 --target store` and `config check` work on them like any setting. `apiKeys.maxScopedKeyDays`, the former name of `personalMaxDays`, is still read from `config.yml` while `personalMaxDays` is not set there or in the environment, and `config check` warns to rename it (an error when both are set to different limits). A value saved on the page wins over it like over any `config.yml` value, and restoring returns to it. Rules saved before in `apiKeyRules` move into the configuration store when the application upgrades, without replacing a value already stored there; the table is kept for one release and no longer read.

The rules act on keys created or rotated afterwards. Idle disabling applies to personal and system keys alike, by the rule each key took when it was created or last rotated: a key made before the rule, or while it was off, is never disabled for being idle, and changing the rule reaches a key only when it is rotated. The plugin's daily schedule (at 03:00 UTC through `@nocobase/jobs`) reminds the owner, by an in-app notification, a week before, and counts idle time from the later of the last use and the current value's issue; rotating clears the last reminder. Who may open the page, manage system keys or create personal keys is set on roles, never in the rules. While "same as me" keys are off, the New personal key page tells someone who can open and manage API keys rules which rule turns them on, with a link to Key rules, and tells anyone else to ask an administrator.

## What this package is

Better Auth's [API Key plugin](https://www.better-auth.com/docs/plugins/api-key), plus the parts an application needs around it:

- the `apikey` table migration;
- `apiKey` and `apiKeyClient`, carrying Better Auth's own names and options.

`apiKey` is wrapped only to supply four defaults, all of them overridable; everything else is Better Auth's behavior and its documentation applies unchanged. They come from this package rather than from a dependency each application installs because the migration here has to match the schema that version of `@better-auth/api-key` declares; a test asserts the table carries a column for every field the plugin declares.

## Installing it

```ts
// server/plugins.ts — migrations for the apikey table
import apiKeys from '@nocobase/app-plugin-api-keys/server';

// server/config/auth.ts — turns API keys on
export default defineAuthConfig({
  defaults: {
    authenticators: { 'api-key': { type: 'api-key', enabled: true } },
  },
});
```

```ts
// client/plugins.ts — registers Personal API keys and System settings › API keys pages, and authClient.apiKey.*
import apiKeys from '@nocobase/app-plugin-api-keys/client';
apiKeys();
```

Then run `pnpm nocobase db apply`.

`auth.authenticators.api-key` can be changed without a restart; with `enabled: false` no key authenticates and the endpoints are gone, while the keys themselves are kept. Registering the server plugin without the authenticator creates the table and mounts no endpoints.

To pass options, add `apiKey(options)` from `@nocobase/app-plugin-api-keys/server` to `plugins` in `server/config/auth.ts` instead. It wins over the authenticator, and applications that already do so need no change. `apiKeyClient()` in `client/config/auth.ts` is no longer needed but still accepted.

## The four defaults

| Option                    | Better Auth                         | Here    | Why                                                                                                                     |
| ------------------------- | ----------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------- |
| `enableSessionForAPIKeys` | `false`                             | `true`  | Without it a key authenticates nothing: keys are still issued, and every request carrying one answers 401               |
| `rateLimit.enabled`       | `true`, 10 requests per key per day | `false` | That is a quota for issuing keys rather than for using them, and it silently breaks the first integration anyone writes |
| `requireName`             | `false`                             | `true`  | A key is identified by its name, and a key listed as "unnamed" cannot be revoked with any confidence                    |
| `maximumNameLength`       | `32`                                | `100`   | Matches scoped key creation and rotation.                                                                               |

All four are overridable. `apiKey({ rateLimit: { enabled: true, maxRequests: 1000, timeWindow: 60_000 } })` sets a quota, and passing all four back reproduces Better Auth's own behaviour exactly.

## Using a key

```bash
curl -H 'x-api-key: <key>' https://example.com/api/orders
```

## Reading the API document with a key

A valid key may read the application's OpenAPI document and its Swagger UI, exactly as a signed-in session may: `curl -H 'x-api-key: <key>' https://example.com/api/swagger` returns the JSON document, and `/api/swagger/docs` the page. The key is checked the way every other request checks it, so an unknown, expired or disabled key, or one whose owner is disabled, gets `401` with `error.reason` `API_DOCS_UNAUTHENTICATED`, and reading the document extends no session. The document lists this plugin's endpoints under `/api/auth/api-key/...` with the rest of Better Auth's, tagged `Authentication`. A configuration with a `customAPIKeyGetter` is not consulted by this check, because the getter needs a Better Auth endpoint context.

## What a key can do

An unscoped key authenticates as its owner, but some Better Auth endpoints require a stored sign-in session. Verified with this plugin's default `apiKey()` configuration, `better-auth` and `@better-auth/api-key` 1.7.21, database-backed sessions, the `bearer()` plugin the Default template enables, and `x-api-key` as the only authentication header (no cookie or bearer token). The source regression suite is `packages/plugins/app-plugin-api-keys/tests/endpoint-reachability.test.ts`; run it again when upgrading Better Auth. These results include this plugin's guards, rather than describing the upstream API Key plugin alone.

| Endpoint                                                                                                        | Result                                                                                                                                       |
| --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api-key/create`, `GET /api-key/list`, `GET /api-key/get`, `POST /api-key/update`, `POST /api-key/delete` | 403 `API_KEY_SESSION_FORBIDDEN` — this plugin requires a sign-in to manage keys                                                              |
| `POST /update-user`                                                                                             | 200 — updates the owner's profile                                                                                                            |
| `GET /list-sessions`                                                                                            | 200 — returns session rows including the unsigned session `token`                                                                            |
| `POST /sign-out`                                                                                                | 200 — leaves the key and existing sign-in sessions valid                                                                                     |
| `POST /delete-user`, `POST /change-email`, `POST /revoke-sessions`                                              | 401 `UNAUTHORIZED`                                                                                                                           |
| `POST /change-password`                                                                                         | 401 `UNAUTHORIZED` with a valid body, even with the correct `currentPassword`; omitting `currentPassword` gives 400 `VALIDATION_ERROR` first |

**No key uses Better Auth's own key endpoints.** This plugin refuses every `/api-key/*` endpoint, the browser steps of device sign-in (`/device`, `/device/approve`, `/device/deny`) and every `/passkey/*` endpoint, to a request authenticated by a key, scoped or not, with `API_KEY_SESSION_FORBIDDEN`. Keys are managed through this plugin's `/api/apiKeys` and `/api/systemApiKeys`, which a key or Agent calls only when it was given `apiKeys/read`, `apiKeys/manage` or `personalApiKeys/create`, and which never let it issue more than it holds itself: a wider scope answers 403 `KEY_SCOPE_EXCEEDS_YOURS`.

**`/list-sessions` turns an unscoped key into a sign-in session.** It returns each session's `token`, the unsigned half of the `token.signature` session cookie. Replayed as a cookie the token alone does not authenticate, but the Default template enables Better Auth's `bearer()` plugin (for CLI device sign-in), and with its default `requireSignature: false` it signs a bearer token itself. `Authorization: Bearer <token>` is therefore the owner's full sign-in session, not a key session: the guards above do not apply to it, so it can create new keys, revoke sessions and reach every endpoint a sign-in reaches. The regression suite pins this. A leaked unscoped key must be treated as a leaked sign-in: revoke the key, revoke the owner's sessions, and review every key the owner holds.

In an App with the default templates' `bearer()`, close this path in one of two ways: give every key a scope (a scoped key cannot use account endpoints other than `/get-session`), or reject `/list-sessions` in the App's Better Auth `hooks.before` when an API key header is present. Check the configured key header names (`x-api-key` by default) rather than a resolved Session: the App's hook runs before plugin hooks resolve the key.

A rejected key — expired, revoked, or wrong — is answered by a guarded `/api` route with Better Auth's own status in the standard error body, its code as `error.reason` and `authentication` as `error.domain`, so the caller can tell why: `401 KEY_EXPIRED`, `401 KEY_NOT_FOUND`, `429 USAGE_EXCEEDED`. Branch on `error.reason`, never on `message`. `Auth.getSession()` throws Better Auth's `APIError` for a refused key, exactly as Better Auth itself does, and a caller that only asks who is signed in catches it. A disabled user's keys stop working immediately, because `Auth.getSession()` re-reads `user.disabledAt` on every request.

## Scoped keys

A key may carry permissions, as a GitHub fine-grained token does. Its effective permission is its holder's current permission intersected with them: they never grant anything, and a holder who loses a permission takes it from every key at once. A key without permissions acts as its holder, as described above, except that no key ever takes an action a person's only (below).

### Permissions in the shape of a permission set

A key's permissions are the grants of a permission set — the same resources and actions (pages, settings items and their actions, business actions, composite actions and the tabs plugins add), with the record scopes of a composite action as its policy — and the records a business is limited to:

```json
{
  "grants": [
    {
      "resource": { "type": "page", "id": "rel-apps" },
      "actions": [{ "action": "access" }]
    },
    {
      "resource": { "type": "rel", "id": "rel.apps" },
      "actions": [{ "action": "deploy.all" }]
    },
    {
      "resource": { "type": "composite", "id": "sales.quotes" },
      "actions": [
        {
          "action": "view",
          "policy": {
            "type": "composite",
            "scopes": { "quote": "recordsIOwn" }
          }
        }
      ]
    }
  ],
  "objects": { "rel.apps": ["app-1"] }
}
```

`POST /api/apiKeys` takes them as `permissions` (null for the caller in full) and every key answers them as `permissions`. They are checked when the key is made: each action must be registered (`UNKNOWN_PERMISSION`), one a key may hold (`KEY_ACTION_HUMAN_ONLY`) and one the maker holds today (403 `KEY_SCOPE_EXCEEDS_YOURS`); each record must be one the maker may see (`UNKNOWN_SCOPE_OBJECT`), of a business that offers record selection (`SCOPE_OBJECTS_NOT_OFFERED`). `GET /api/apiKeys/grantable` lists what the caller may give: the actions they hold, those no key may hold marked with the reason, the templates resolved to what they hold, and the businesses offering record selection.

They are stored in Better Auth's `permissions` column as format `2` — `{ "$v": "2", "grants": [...], "objects": {...} }` — which Better Auth refuses to take from a client (`SERVER_ONLY_PROPERTY`), so a key's holder cannot widen them. A value in an unknown format grants nothing; a field left out means none, while a damaged one is never read as left out: a damaged grant list or record-limit map grants nothing, an action whose policy is damaged is dropped, and a business whose record list is damaged reaches none of its records.

Plugins declare what keys are offered with the authorization plugin, next to the actions they register, without depending on this package:

- **Risk:** `risk: 'sensitive'` or `risk: 'high'` on an action. Select-all, row select-all and templates never tick either; ticking a `high` one asks for a confirmation. A Same as me key takes both as its owner does. Use this for every operation and setting, and accept scoped keys on its route.
- **Actions no key may hold:** `humanOnly: <reason>`, which the platform uses for page access (`page:*`) only. A request made with any key — with permissions, without, or a service account's — is denied the action with `KEY_HUMAN_ONLY`, whatever its holder's grants say; a person signed in takes it as their role allows.
- **Templates:** `authz.credentials.templates.add({ id, title, description?, expiresInDays?, grants: [{ resource, actions, objects?: 'pick' }] })`. An action name stands for each of its levels (`deploy` for `deploy.related` and `deploy.all`); a key gets the levels its maker holds. In the editor a template, deprecated presets included, leaves out its sensitive and high-risk actions, which the person selects by hand. `ScopedApiKeys.templatePermissions(templateId, identity, objects?)` makes the permissions in code, for an integration that creates keys from a template; it keeps those actions, since the code chose the template. A built-in `read-only` template takes every `access`, `read` and `view` action the maker holds.
- **Record sources:** `authz.credentials.objectSources.add(business, source)`, where `business` is what `keyScope.objects(business)` takes and the resource id of its grants (`rel.apps`), and `source.list({ identity, search?, ids? })` answers only what `identity` may see.

### Format 1, deprecated

Before format `2`, a scope was a set of permission groups at a read, write or admin level, which plugins declared as data (`KeyScopeGroupDeclaration`, `KeyScopePresetDeclaration`) and the application assembled through `apiKeyScopesToken` (`groups.add`, `presets.add`, `mapAccess`). All of it is deprecated and still works for one more minor release, then removed:

- `POST /api/apiKeys` still takes `scope`, and `GET /scopeOptions` and `GET /scopeObjects/:group` still answer (marked `deprecated` in the API document). A key answers `scope` as the groups it was made or converted from — none for a key made with `permissions` — next to `permissions`.
- `ScopedApiKeys.scopeOptions`, `scopeObjects`, `check`, `issueChecked`, `setScope` and `identityOf` take and answer the groups as before; a scope is checked against the registered groups as before, then stored converted to format `2` with the groups kept alongside (`legacy`). An action a group maps to that no key may hold is dropped from the converted permissions.
- `encodeKeyScope` and `decodeKeyScope` read and write format `1`; `decodeKeyScope` answers a format-`2` value's groups. Use `encodeKeyPermissions` and `decodeKeyPermissions`.
- A key still stored in format `1` (`{ "$v": ["1"], "releases.apps": ["read", "write"], "releases.apps@": ["app-1"] }`) keeps working as before. After an upgrade, the first request the application serves converts every such key in the background, exactly as it is enforced at that moment, so no key widens; in batches; a key naming a group no longer registered, or one that fails to convert, stays in format `1` and is tried again on the next start, and the application log gets a summary with counts and key ids only. Nothing has to be regenerated.
- The `KEY_SCOPE_GROUPS` and `KEY_SCOPE_PRESETS` of the projects, releases and agents plugins are still exported; those plugins now declare templates, record sources and risks as above.

To migrate an application: stop registering groups and presets, register templates and record sources with `authz.credentials`, mark the actions that can do harm with `risk`, and send `permissions` instead of `scope`.

`/api/apiKeys` offers no way to change a person's key's permissions; create another. An application that manages keys of its own (an organization's keys, say) may change one with `ScopedApiKeys.setScope`, deciding itself who may and what they may give.

What enforces a scope on each request:

- Better Auth turns the key into its owner's session, as for any key. This plugin's provider then recognizes the key behind the session (its id and token), reads its permissions once per request (one query), and adds them to the authorization identity as `keyScope` (`authz.use`). `authz.can`, `require`, `authorize` and the permissions snapshot deny anything outside them with `KEY_SCOPE`, and any action a person's only with `KEY_HUMAN_ONLY`, which is checked first. A composite action's record scopes apply to an unrestricted holder's key too. A composite action's record scopes restrict the records it reaches the way a restriction rule does (`keyScope.policy`). A key without permissions carries a `keyScope` that narrows no action (`permissions: null`), so it too is denied what a person only may do.
- `auth.required()` refuses a scoped key with 403 `SCOPED_KEY_FORBIDDEN` unless the route opts in with `auth.required({ scopedKeys: true })`. Opt in only where every operation is authorized through `authz`, or where the code narrows by `identity.keyScope` itself; anything that derives permissions on its own (from `permissionSets.getEffective`, say) must intersect with `keyScope` or it widens the key back to its owner.
- A scoped key reaches no Better Auth account endpoint but `/get-session`: it cannot mint or list keys, change the profile, list sessions or sign out.
- Record selections are enforced only by the plugin that owns the records, through `keyScope.objects(business)`. An empty selection reaches none of them: the key holds the group's actions, so the commands and routes that need them are offered, while every record the plugin checks is refused.

A service account's key is treated as scoped even without a scope: `required()` refuses it unless the route opts in, it reaches no account endpoint, and its identity carries a `keyScope` without explicit permissions (`permissions: null`), so plugins can tell a key from a person. Disabling the account stops all its keys immediately.

`apiKeys.personalMaxDays` caps how long a scoped key lives; `0` or unset keeps "never expires" available. The editor proposes `apiKeys.personalDefaultDays`.

### Server API

| Export                                         | What it is                                                                                                                                                                                                                                                                                          |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apiKeyScopesToken`                            | The deprecated format-`1` registry: `groups.add`, `presets.add`, `mapAccess`, `validate`, `compile`; and `compilePermissions`, `convert`                                                                                                                                                            |
| `scopedApiKeysToken`                           | `ScopedApiKeys`: `grantable`, `checkPermissions`, `templatePermissions`, `list`, `get`, `check`, `create`, `issueChecked`, `update`, `rotate`, `revoke`, `revokeAll`, `resolve`, `credentialScope`, `upgradeLegacyScopes`, `setOwnKeyPolicy`; deprecated `scopeOptions`, `scopeObjects`, `setScope` |
| `systemApiKeysToken`                           | `SystemApiKeys`: `list`, `get`, `events`, `create`, `update`, `setPermissions`, `rotate`, `disable`, `enable`, `remove`, `createManaged`, `setPermissionsManaged`, `rotateManaged`, `updateManaged`, `enableManaged`, `adopt`, `deliverNotices`, `managers.add`                                     |
| `memberApiKeysToken`, `idleApiKeysToken`       | `MemberKeys` (`list`, `revoke`) and `IdleKeys` (`sweep`), behind Members' personal keys and the idle rule                                                                                                                                                                                           |
| `ApiKeyScopeError`                             | Refused permissions, 400 with a stable code                                                                                                                                                                                                                                                         |
| `encodeKeyPermissions`, `decodeKeyPermissions` | The storage format; `encodeKeyScope`, `decodeKeyScope` read and write the deprecated format `1`                                                                                                                                                                                                     |

`ScopedApiKeys` acts on whichever user it is told; the caller decides who may manage whose keys. An application builds its own key pages and a service account's keys on it.

- `check(input, identity)` validates what `create` would issue — name, description, scope, the records it picks (each must be one `identity` may see) and expiry — without issuing anything, so a caller can refuse before it creates whatever the key belongs to; `issueChecked(userId, checked)` then issues it.
- `rotate(userId, keyId)` gives a key a new secret in place: the same id, name, description, scope and owner, with the expiry renewed for the lifetime the key had. The old secret stops at once. Better Auth generates and hashes the new value, so its key options apply.
- `setScope(userId, keyId, scope, identity)` replaces a scoped key's scope; `update(userId, keyId, { name?, description? })` renames it.
- `setOwnKeyPolicy(policy)` says who may create (and rotate) keys of their own: `(userId) => Promise<boolean>`. Without one everyone may. With one, `POST /api/apiKeys`, its rotation and Better Auth's own `/api-key/create` from a sign-in answer 403 `API_KEY_CREATION_FORBIDDEN` to anyone the policy refuses, while listing and revoking stay open. The plugin's provider connects the Better Auth hook at boot (`connectOwnKeyPolicy`).

### HTTP API

`/api/apiKeys`, for the caller's own keys: a signed-in person, or a key or Agent acting for one that was given `personalApiKeys/create`. A service account has no keys of its own and is refused with 400 `PERSON_REQUIRED`; a key without the action gets 403. A credential issues keys within its own permissions only (403 `KEY_SCOPE_EXCEEDS_YOURS`), and a Same as me one only when it is one itself. Failures answer in the standard error body with domain `apiKeys` and the codes above as `reason`; an invalid body is 400 `INVALID_INPUT` naming the field, and an unknown field is rejected.

| Request                                                                               | Answer                                                                                                      |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `GET /grantable`                                                                      | `{ data }`, `GrantablePermissions`: what the caller holds, human-only marks, templates, expiry, `mayCreate` |
| `GET /scopeOptions` (deprecated)                                                      | `{ data }`, `KeyScopeOptions`: the groups with what the caller holds today, presets, expiry, `mayCreate`    |
| `GET /scopeObjects/:group?q=&id=` (deprecated)                                        | `{ data, meta: { total } }`: the records the caller may choose for a group; `id` may repeat                 |
| `GET /objects/:business?q=&id=`                                                       | `{ data, meta: { total } }`: the records the caller may limit a key to for a business; `id` may repeat      |
| `GET /`                                                                               | `{ data, meta: { total, mayCreate, allowSameAsMe } }`: the caller's keys, never a secret                    |
| `GET /:keyId`                                                                         | `{ data }`: one key with `lapsed`, the actions it lost because the caller no longer holds them              |
| `POST /` `{ name, description?, expiresInDays, permissions }` (or deprecated `scope`) | 201 `{ data: { key, secret } }`, the secret shown once                                                      |
| `POST /:keyId/rotate`                                                                 | `{ data: { key, secret } }`: same id, name, scope and lifetime; the old secret stops at once                |
| `DELETE /:keyId`                                                                      | 204                                                                                                         |

System settings › API keys answers on the same router and on `/api/systemApiKeys`. Reading takes `resource:apiKeys/read`, every change `manage`, from a sign-in or from a key or Agent given that action:

| Request                                                                                                                                                 | Answer                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/apiKeys/members?q=&sameAsMember=&idleDays=&page=&pageSize=`                                                                                   | `{ data, meta: { total } }`: members' personal keys with their member, never a secret                                                                                                                                                                                                  |
| `DELETE /api/apiKeys/members/:keyId`                                                                                                                    | 204                                                                                                                                                                                                                                                                                    |
| `GET /api/apiKeys/rules`, `PATCH /api/apiKeys/rules` `{ revision, allowSameAsMe?, personalMaxDays?, personalDefaultDays?, idleDisableDays?, restore? }` | `{ data }`: the rules, each rule's `source`, `editable`, `readonlyReason`, `env`, `stored`, `overridden` and `configuration.revision`; the save answers `{ rules, change }`; 400 `CONFIG_INVALID`, `CONFIG_PATH_NOT_WRITABLE`, `CONFIG_STORE_DISABLED`, 409 `CONFIG_REVISION_CONFLICT` |
| `GET /api/systemApiKeys?q=&managed=&page=&pageSize=`, `GET /api/systemApiKeys/:identityId`                                                              | `{ data, meta: { total } }`: system keys with owner, manager, status and permissions, paged                                                                                                                                                                                            |
| `GET /api/apiKeys/scopeRecords?resource=&action=&scope=&q=&page=`                                                                                       | `{ data, meta: { hasMore } }`: the records the caller sees through a composite action's data scope, 50 a page                                                                                                                                                                          |
| `POST /api/systemApiKeys` `{ name, description?, ownerId?, expiresInDays, permissions }`                                                                | 201 `{ data: { key, secret } }`, the secret shown once                                                                                                                                                                                                                                 |
| `PATCH /api/systemApiKeys/:identityId` `{ name?, description?, ownerId? }`                                                                              | `{ data }`                                                                                                                                                                                                                                                                             |
| `PUT /api/systemApiKeys/:identityId/permissions` `{ permissions }`                                                                                      | `{ data }`; 400 `SYSTEM_KEY_MANAGED` for a managed key                                                                                                                                                                                                                                 |
| `POST /api/systemApiKeys/:identityId/rotate`                                                                                                            | `{ data: { key, secret } }`; 400 `SYSTEM_KEY_MANAGED` for a managed key                                                                                                                                                                                                                |
| `POST /api/systemApiKeys/:identityId/disable`, `…/enable`                                                                                               | `{ data }`; disabling or deleting a managed key calls its manager                                                                                                                                                                                                                      |
| `DELETE /api/systemApiKeys/:identityId`                                                                                                                 | 204: the key, its service account and its Permission Set go                                                                                                                                                                                                                            |
| `GET /api/systemApiKeys/:identityId/events`                                                                                                             | `{ data }`: its change history, newest first                                                                                                                                                                                                                                           |

`toApiKeysApiError(error)` turns `ApiKeyScopeError` and `ApiKeyRequestError` into that body's `ApiError`, for an application's own key routes: `router.onError((error, context) => apiErrorHandler(toApiKeysApiError(error), context))`.

## Verification

```bash
pnpm --filter @nocobase/app-plugin-api-keys check
```

## Server extensions

Pass an array to `apiKey()` to configure multiple key classes with unique `configId` values. Each entry receives the usual overridable NocoBase defaults. Set `enableSessionForAPIKeys: false` for keys that an application verifies explicitly instead of resolving into the owner’s Session.

`ApiKeyService` from the server entry binds trusted `create`, `get`, `verify`, `disable`, and `remove` calls to one registered configuration and the Authentication plugin API. It never returns a hash, and creation returns the plaintext once. The service supports database storage only; callers own authorization, the resources they bind keys to, and restrictions on public self-service endpoints. No application-specific scope or App identity is built into this plugin.

Server calls run through `Auth.pluginApi()` and the normal Better Auth hooks; `withConnection(connection)` binds all credential writes to a caller-owned transaction. The added get/delete operations are declared with `createAuthEndpoint.serverOnly` and cannot be reached over HTTP.

`findRequestApiKey(plugin, headers)` returns the key a request carries, read from the headers of every configuration that resolves keys into sessions, and `createApiKeyApiDocsAccess(resolveAuth)` is the API document access check the plugin's server registers; an application assembling its own providers can register it on `apiDocsToken` itself. `Auth.plugin<ApiKeysPlugin>('api-key')?.options.configurations` holds the configurations `apiKey()` was created with, after its defaults.

Trusted lifecycle integrations can call `removeUserApiKeys(connection, userId, configIds)` within their user-deletion transaction to remove database-backed credentials for explicit user-referencing configurations. Do not pass organization-referencing or custom-storage configurations.
