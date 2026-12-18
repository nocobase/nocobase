# @nocobase/app-plugin-authz-default-access

Adds default access: records every identity that already holds an action reaches, in addition to what its own grants select. A default-access rule never grants an action, a page or a field; it widens the records of an action some grant already allows, and restriction rules still narrow the result. Choose it as an intentional baseline, not as a fallback for identities without a selection of their own.

## Ejectable pages and endpoints

The `authz-default-access` plugin owns `settingsDefaultAccess` at `/settings/default-access` under Roles and permissions. Its page guard is `pageAccess('settings.defaultAccess')`. Eject the page or its API endpoints from this plugin. The `create` child also requires `actionAccess('authorization.defaultAccess', 'create')`.

Run `pnpm nocobase plugin eject authz-default-access --list` to list the units, or copy and register the units you want to customize.

```sh
pnpm nocobase plugin eject authz-default-access authorizationListDefaultAccessRules
```

## Terminology

| Term                | Meaning                                                                                                                                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Default-access rule | `DefaultAccessRule { key, resource, actions }`, stored by this plugin. A resource holds at most one rule.                                                                                                    |
| Rule action         | `RuleAction { action, scopeKey?, selection }`: one action of the rule and the records it adds.                                                                                                               |
| Record selection    | `all`, `records` with ids, or `recordAccess` with a key and params.                                                                                                                                          |
| Data scope          | `scopeKey` names the slot on a unified resource action or a legacy composite action.                                                                                                                         |
| Settings resource   | `authorization.defaultAccess` on the `settings` surface. All four actions on `authorization.defaultAccess` (`view`, `create`, `edit` and `delete`) require a signed-in person. API keys cannot manage rules. |

## Layers

```text
 storage                         judgement                                        use
 ─────────────────────────       ────────────────────────────────────────         ────────────────────────────
 default-access rules ─────────▶ `expand` constraint for every identity ─┐        context.authorize(...)
                                  Permission Set grants ─────────────────┴▶ type  authz.database.policyFor(...)
 display: settingsDefaultAccess in Roles and permissions, guarded by settings.defaultAccess
```

## Entry points

| Import                                                    | Contents                                       |
| --------------------------------------------------------- | ---------------------------------------------- |
| `@nocobase/app-plugin-authz-default-access/server`        | Server plugin and the `defaultAccess` factory. |
| `@nocobase/app-plugin-authz-default-access/client`        | Client plugin.                                 |
| `@nocobase/app-plugin-authz-default-access/client/plugin` | The client plugin factory alone.               |
| `@nocobase/app-plugin-authz-default-access/package.json`  | The package manifest.                          |

## Install

Register the default exports of `./client` and `./server` alongside the authorization plugin and run the application's migrations. The client adds the Default access tab under Data rules. Add the factory to the application's authorization configuration.

```ts
import { defaultAccess } from '@nocobase/app-plugin-authz-default-access/server';

export default { plugins: [defaultAccess()] };
```

`defaultAccess({ store? })` wraps `defaultAccessPlugin` from `@nocobase/authorization/default-access` with the bundled database store; a replacement store implements `DefaultAccessStore<DatabaseConnection>`. The factory registers `authorization.defaultAccess` in the `authorization` subsection. The server mounts the endpoints at `/api/authorization/defaultAccess` when the factory is configured.

## Service API

```ts
import { selection } from '@nocobase/authorization/core';
import {
  defineDefaultAccessRule,
  type DefaultAccessAuthorizationApi,
} from '@nocobase/authorization/default-access';
import type { DatabaseConnection } from '@nocobase/db';

if (!('defaultAccess' in authz))
  throw new Error('Default access is not configured');
const rules = (
  authz as typeof authz & DefaultAccessAuthorizationApi<DatabaseConnection>
).defaultAccess;

await rules.create(
  defineDefaultAccessRule('quotes-baseline', quotes.reference())
    .scope('view', 'quotes', selection.recordAccess('sales.public'))
    .build(),
);
await rules.create({
  key: 'orders-baseline',
  resource: { type: 'database.collection', id: 'orders' },
  actions: [
    { action: 'read', selection: selection.recordAccess('recordsIOwn') },
  ],
});
```

| `authz.defaultAccess` method        | Contract                                                                                                       |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `create(rule)`                      | Stores a new rule after validating it; a resource that already has a rule throws `DefaultAccessConflictError`. |
| `update(key, rule)`                 | Replaces a rule with a complete definition; the key may change, but not onto a resource another rule holds.    |
| `delete(key)`, `get(key)`, `list()` | Remove and read rules.                                                                                         |
| `withTransaction(transaction)`      | An API bound to a caller-owned transaction.                                                                    |

A rule on a unified resource (`{ type: 'resource', id }`) or a legacy composite names its data scope in `scopeKey` and applies to that action's branch only. A rule on a `database.collection` omits `scopeKey` and applies across every branch that reaches the collection. The service is a trusted provisioning API. Custom HTTP routes must apply `requireRuleAccess` from `@nocobase/app-plugin-authorization/server/route-kit` before parsing input and validate the rule against the registered model with `validateDataScopeRule` followed by `await validateRuleFields(authz, rule)`, as this plugin's handler does.

## Check access

Rules take effect through the ordinary checks; nothing calls them directly.

```ts
const decision = await c.get('authz').authorize({
  resource: { type: 'composite', id: 'sales.quotes' },
  action: 'view',
});
const policy = decision.conditions?.database?.quotes; // includes the baseline records
```

An unrestricted identity skips every rule.

## HTTP API

Paths are under `/api/authorization`. Each endpoint checks its action on `authorization.defaultAccess` before input validation. A rule key may not be `options`, `subjects` or `records`, reserved keys for this API; it is refused as `INVALID_INPUT` naming `key`. Responses wrap results in `{ data }`, and the rule list adds `meta: { total }`; the records list pages by `page` (default 1) and `pageSize` (default 20, at most 100); creation answers `201` and deletion `204` with no body. A `PATCH` changes only the fields it names. Failures use the standard error body with domain `authorization`, except `INVALID_INPUT`, whose domain is `app`; branch on `error.reason`. Errors answer `403 PERMISSION_DENIED` (`AUTHORIZATION_DENIED`), `400 INVALID_ARGUMENT` for a body that does not match the schema (`INVALID_INPUT`) or a rule the registered model does not accept (`INVALID_AUTHORIZATION_INPUT`, whose `fieldViolations` name the offending field, such as `resource.id` or `actions.0.scopeKey`), `404 NOT_FOUND` (`RULE_NOT_FOUND`) for an unknown key, `404 COLLECTION_NOT_FOUND` for a `records/:collection` name the database holds no Collection for, `409 ALREADY_EXISTS` (`RULE_ALREADY_EXISTS`, with `metadata.key`) when a create or rename asks for a key another rule already uses, and `409 ALREADY_EXISTS` with reason `DEFAULT_ACCESS_CONFLICT` when the resource already has a rule, and `metadata.existing` naming that rule. The table enforces the same with a unique `(resourceType, resourceId)` constraint beside the unique `key`.

Every route is described, with its parameters, request and response schemas and error statuses, in the application's API document at `/api/swagger/docs` (JSON at `/api/swagger`, served to a signed-in user or a valid API key), under the `Authorization` tag.

| Method and path                          | Required action | Request                        | Response `data`                                                         |
| ---------------------------------------- | --------------- | ------------------------------ | ----------------------------------------------------------------------- |
| `GET /defaultAccess`                     | `view`          |                                | `DefaultAccessRule[]`, with `meta: { total }`                           |
| `POST /defaultAccess`                    | `create`        | a complete `DefaultAccessRule` | the rule                                                                |
| `PATCH /defaultAccess/:key`              | `edit`          | the fields that change         | the rule                                                                |
| `DELETE /defaultAccess/:key`             | `delete`        |                                | none                                                                    |
| `GET /defaultAccess/options`             | `view`          |                                | `AuthorizationOptions`                                                  |
| `GET /defaultAccess/records/:collection` | `view`          | query `page`, `pageSize`       | `[{ id, label, description? }]`, with `meta: { page, pageSize, total }` |

Opening the page with `pageAccess('settings.defaultAccess')` does not grant access to its data. The list, options and record picker require `view`. Default access applies to everyone with the relevant operation and has no subject endpoints. Writes require `create`, `edit` or `delete` respectively.

## `@nocobase/app-plugin-authz-default-access/server`

### Exports

| Export                 | Kind     | Signature                                                                                                                                   | Purpose                        |
| ---------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| `default`              | plugin   | `defineServerPlugin(...)`                                                                                                                   | The server plugin to register. |
| `defaultAccess`        | function | `defaultAccess(options?: DefaultAccessOptions): AuthorizationPlugin<DefaultAccessAuthorizationApi<DatabaseConnection>, DatabaseConnection>` | The configuration factory.     |
| `DefaultAccessOptions` | type     | `{ store?: DefaultAccessStore<DatabaseConnection> }`                                                                                        | Replaces the bundled store.    |

## `@nocobase/app-plugin-authz-default-access/client`

### Exports

| Export    | Kind   | Signature                 | Purpose                        |
| --------- | ------ | ------------------------- | ------------------------------ |
| `default` | plugin | `defineClientPlugin(...)` | The client plugin to register. |

## `@nocobase/app-plugin-authz-default-access/client/plugin`

### Exports

| Export    | Kind   | Signature                | Purpose                    |
| --------- | ------ | ------------------------ | -------------------------- |
| `default` | plugin | `AppClientPluginFactory` | The client plugin factory. |

## `@nocobase/app-plugin-authz-default-access/package.json`

The package manifest.
