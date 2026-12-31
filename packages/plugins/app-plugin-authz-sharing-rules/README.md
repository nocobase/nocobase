# @nocobase/app-plugin-authz-sharing-rules

Adds sharing rules: selected records, or a record access selection, for the subjects a rule lists, in addition to what their grants select. Sharing never grants an action, a page, a field or related records, and a sharing rule cannot select all records. Grants, default access and sharing combine first; restriction rules then narrow the result.

## Ejectable pages and endpoints

The `authz-sharing-rules` plugin owns `settingsSharingRules` at `/settings/sharing-rules` under Roles and permissions. Its page guard is `pageAccess('settings.sharingRules')`. Eject the page or its API endpoints from this plugin.

Run `pnpm nocobase plugin eject authz-sharing-rules --list` to list the units, or copy and register the units you want to customize.

```sh
pnpm nocobase plugin eject authz-sharing-rules authorizationListSharingRules
```

## Terminology

| Term              | Meaning                                                                                                                                                                                                    |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sharing rule      | `SharingRule { key, resource, actions, title?, subjects, reason? }`, stored by this plugin.                                                                                                                |
| Rule action       | `RuleAction { action, scopeKey?, selection }`: one action of the rule and the records it shares.                                                                                                           |
| Record selection  | `records` with ids, or `recordAccess` with a key and params. `all` is rejected.                                                                                                                            |
| Data scope        | `scopeKey` names the slot on a unified resource action or a legacy composite action.                                                                                                                       |
| Subject           | Who the rule applies to, `{ type, id }`: a user, a team, or any subject type the application declares.                                                                                                     |
| Settings resource | `authorization.sharingRules` on the `settings` surface. All four actions on `authorization.sharingRules` (`view`, `create`, `edit` and `delete`) require a signed-in person. API keys cannot manage rules. |

## Layers

```text
 storage                     judgement                                                use
 ──────────────────────      ─────────────────────────────────────────────────        ────────────────────────────
 sharing rules ────────────▶ `expand` constraint for the rule's subjects ─┐           context.authorize(...)
                              Permission Set grants ──────────────────────┴▶ type     authz.database.policyFor(...)
 display: settingsSharingRules in Roles and permissions, guarded by settings.sharingRules
```

## Entry points

| Import                                                   | Contents                                      |
| -------------------------------------------------------- | --------------------------------------------- |
| `@nocobase/app-plugin-authz-sharing-rules/server`        | Server plugin and the `sharingRules` factory. |
| `@nocobase/app-plugin-authz-sharing-rules/client`        | Client plugin.                                |
| `@nocobase/app-plugin-authz-sharing-rules/client/plugin` | The client plugin factory alone.              |
| `@nocobase/app-plugin-authz-sharing-rules/package.json`  | The package manifest.                         |

## Install

Register the default exports of `./client` and `./server` alongside the authorization plugin and run the application's migrations. The client adds the Sharing rules tab under Data rules. Add the factory to the application's authorization configuration.

```ts
import { sharingRules } from '@nocobase/app-plugin-authz-sharing-rules/server';

export default { plugins: [sharingRules()] };
```

`sharingRules({ store? })` wraps `sharingRulesPlugin` from `@nocobase/authorization/sharing-rules` with the bundled database store; a replacement store implements `SharingRuleStore<DatabaseConnection>`. The factory registers `authorization.sharingRules` in the `authorization` subsection. The server mounts the endpoints at `/api/authorization/sharingRules` when the factory is configured.

## Service API

```ts
import { selection } from '@nocobase/authorization/core';
import {
  defineSharingRule,
  type SharingRulesAuthorizationApi,
} from '@nocobase/authorization/sharing-rules';
import type { DatabaseConnection } from '@nocobase/db';

if (!('sharingRules' in authz))
  throw new Error('Sharing rules is not configured');
const rules = (
  authz as typeof authz & SharingRulesAuthorizationApi<DatabaseConnection>
).sharingRules;

await rules.create(
  defineSharingRule('proposal-handover', quotes.reference())
    .title('Proposal handover')
    .subjects({ type: 'sales.team', id: 'proposal' })
    .scope('submit', 'quotes', selection.records(['quote-7']))
    .scope(
      'submit',
      'projects',
      selection.recordAccess('sales.region', { region: 'north' }),
    )
    .reason('Delegate this proposal to the team')
    .build(),
);
await rules.create({
  key: 'orders-for-alice',
  resource: { type: 'database.collection', id: 'orders' },
  subjects: [{ type: 'user', id: 'alice' }],
  actions: [{ action: 'read', selection: selection.records(['order-1']) }],
});
```

| `authz.sharingRules` method         | Contract                                                                |
| ----------------------------------- | ----------------------------------------------------------------------- |
| `create(rule)`                      | Stores a new rule after validating it; a selection of `all` is refused. |
| `update(key, rule)`                 | Replaces a rule with a complete definition; the key may change.         |
| `delete(key)`, `get(key)`, `list()` | Remove and read rules.                                                  |
| `withTransaction(transaction)`      | An API bound to a caller-owned transaction.                             |

A rule on a unified resource (`{ type: 'resource', id }`) or a legacy composite names its data scope in `scopeKey` and applies to that action's branch only. A rule on a `database.collection` omits `scopeKey` and applies across every branch that reaches the collection. Record ids are stored per action and data scope. The service is a trusted provisioning API. Custom HTTP routes must apply `requireRuleAccess` from `@nocobase/app-plugin-authorization/server/route-kit` before parsing input and validate the rule with `validateDataScopeRule` followed by `await validateRuleFields(authz, rule)`, as this plugin's handler does.

## Check access

Rules take effect through the ordinary checks; nothing calls them directly.

```ts
const decision = await c.get('authz').authorize({
  resource: { type: 'composite', id: 'sales.quotes' },
  action: 'submit',
});
const policy = decision.conditions?.database?.quotes; // includes quote-7 for the proposal team
```

An unrestricted identity skips every rule.

## HTTP API

Paths are under `/api/authorization`. Each endpoint checks its action on `authorization.sharingRules` before input validation. A rule key may not be `options`, `subjects` or `records`, the fixed segments beside `/sharingRules/:key`, and a rule may not list a subject twice; both are refused as `INVALID_INPUT` naming the field (`key`, or the repeated `subjects.<index>`). Responses wrap results in `{ data }`, and the rule list adds `meta: { total }`; the records list pages by `page` (default 1) and `pageSize` (default 20, at most 100); creation answers `201` and deletion `204` with no body. Both `POST` and `PATCH` require a nonempty `subjects` array. A `PATCH` preserves other omitted fields and `title: null` or `reason: null` clears that field. Failures use the standard error body with domain `authorization`, except `INVALID_INPUT`, whose domain is `app`; branch on `error.reason`. Errors answer `403 PERMISSION_DENIED` (`AUTHORIZATION_DENIED`), `400 INVALID_ARGUMENT` for a body that does not match the schema (`INVALID_INPUT`) or a rule the registered model does not accept (`INVALID_AUTHORIZATION_INPUT`, whose `fieldViolations` name the offending field, such as `resource.id` or `actions.0.scopeKey`), `404 NOT_FOUND` (`RULE_NOT_FOUND`) for an unknown key, `404 COLLECTION_NOT_FOUND` for a `records/:collection` name the database holds no Collection for, `409 ALREADY_EXISTS` (`RULE_ALREADY_EXISTS`, with `metadata.key`) when a create or rename asks for a key another rule already uses, and `404 UNKNOWN_SUBJECT_TYPE` for a subject type without a directory.

Every route is described, with its parameters, request and response schemas and error statuses, in the application's API document at `/api/swagger/docs` (JSON at `/api/swagger`, served to a signed-in user or a valid API key), under the `Authorization` tag.

| Method and path                             | Required action | Request                        | Response `data`                                                         |
| ------------------------------------------- | --------------- | ------------------------------ | ----------------------------------------------------------------------- |
| `GET /sharingRules`                         | `view`          |                                | `SharingRule[]`, with `meta: { total }`                                 |
| `POST /sharingRules`                        | `create`        | a complete `SharingRule`       | the rule                                                                |
| `PATCH /sharingRules/:key`                  | `edit`          | `subjects` and changed fields  | the rule                                                                |
| `DELETE /sharingRules/:key`                 | `delete`        |                                | none                                                                    |
| `GET /sharingRules/options`                 | `view`          |                                | `AuthorizationOptions`                                                  |
| `GET /sharingRules/subjects/:type`          | `view`          | query `q?`, `page`, `pageSize` | `SubjectOption[]`, with `meta: { page, pageSize, total }`               |
| `POST /sharingRules/subjects/:type/resolve` | `view`          | `{ ids: string[] }`            | `SubjectOption[]`                                                       |
| `GET /sharingRules/records/:collection`     | `view`          | query `page`, `pageSize`       | `[{ id, label, description? }]`, with `meta: { page, pageSize, total }` |

Opening the page with `pageAccess('settings.sharingRules')` does not grant access to its data. The list, options and record picker require `view`. Listing and resolving subjects also require `view`. Writes require `create`, `edit` or `delete` respectively.

## `@nocobase/app-plugin-authz-sharing-rules/server`

### Exports

| Export                | Kind     | Signature                                                                                                                                | Purpose                        |
| --------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| `default`             | plugin   | `defineServerPlugin(...)`                                                                                                                | The server plugin to register. |
| `sharingRules`        | function | `sharingRules(options?: SharingRulesOptions): AuthorizationPlugin<SharingRulesAuthorizationApi<DatabaseConnection>, DatabaseConnection>` | The configuration factory.     |
| `SharingRulesOptions` | type     | `{ store?: SharingRuleStore<DatabaseConnection> }`                                                                                       | Replaces the bundled store.    |

## `@nocobase/app-plugin-authz-sharing-rules/client`

### Exports

| Export    | Kind   | Signature                 | Purpose                        |
| --------- | ------ | ------------------------- | ------------------------------ |
| `default` | plugin | `defineClientPlugin(...)` | The client plugin to register. |

## `@nocobase/app-plugin-authz-sharing-rules/client/plugin`

### Exports

| Export    | Kind   | Signature                | Purpose                    |
| --------- | ------ | ------------------------ | -------------------------- |
| `default` | plugin | `AppClientPluginFactory` | The client plugin factory. |

## `@nocobase/app-plugin-authz-sharing-rules/package.json`

The package manifest.
