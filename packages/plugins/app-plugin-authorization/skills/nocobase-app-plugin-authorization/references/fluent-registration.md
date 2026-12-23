# Declare resources and actions

Use `pageAccess` and `actionAccess` from `@nocobase/authorization/core`. Keep IDs independent of URLs, translated labels and component names. Put shared checks in a side-effect-free module. For example, a single Orders page may expose several operations.

```ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ordersPage = pageAccess('sales.orders');
export const viewOrders = actionAccess('orders', 'view');
export const approveOrder = actionAccess('orders', 'approve');
```

Resolve the App's authorization service in `boot()`. Use actual collection names from migrations. The database integration registers the bound collections. A definition returns a resource reference for [generated CRUD](repository-routes.md) and grants nothing by itself.

```ts
const label = (key: string) => ({ key, ns: '@example/app-plugin-sales' });
authz.resources.define({
  id: 'orders',
  title: label('orders.title'),
  usedOn: ['sales.orders'],
  collection: 'orders',
  recordAccess: ['recordsIOwn', 'allRecords', 'customFilter'],
  actions: {
    view: {
      title: label('orders.view'),
      defaultFor: ['sales.orders'],
      agentDefault: true,
    },
    create: { title: label('orders.create'), requires: ['view'] },
    approve: {
      title: label('orders.approve'),
      requires: ['view'],
      on: 'update',
      risk: 'sensitive',
    },
  },
});
```

Supply translations for titles, descriptions and reasons, including `en-US` and `zh-CN`. Register every allowed record-access key for the bound collection. Use `recordsIOwn` only with a matching ownership field. `requires` references other actions on the same resource and must be acyclic. `defaultFor` suggests companion actions for named pages. `usedOn` associates cards with real page IDs. Use `{ page: 'settings.apiKeys', linkPage: false }` for display-only grouping or omit `usedOn` for a standalone capability. Use `{ page: 'settings.example', autoOpen: true }` when the actions are of no use without their settings page: turning one on in the role editor then opens the page too, while other cards only offer to open it. These hints grant no rights.

## Choose the binding

- **Switch** — omit table bindings for operations such as rebuilding an index. Use `read` and `manage` for singleton configuration and specific verbs like `rebuild` for independently assigned rights. Enforce any separate domain ACL.
- **One collection** — `view` and `read` map to reads, `create` and `delete` to their corresponding operations, and `edit` and other domain verbs to updates. Override with `on` where needed. Creation has no existing target row to select. Keep IDs and trusted ownership server-controlled.
- **Named slots** — use `collections` and action `scopes` for multiple tables or explicit fields and relations. Do not combine `collection` with `collections` or explicit scopes. Each `slot` identifies one binding and each `on` describes its operation.

```ts
authz.resources.define({
  id: 'sales.quotes',
  title: label('quotes.title'),
  collections: { quote: 'quotes', project: 'projects' },
  objectSlot: 'quote',
  actions: {
    submit: {
      title: label('quotes.submit'),
      scopes: [
        { slot: 'quote', on: 'update', fields: ['status'] },
        { slot: 'project', on: 'read', fields: ['id', 'region'] },
      ],
    },
  },
});
```

For relation writes, allow only required operations in `relations`. For example, `{ collaborators: { connect: { through: { fields: ['note'] } } } }` limits the join payload. Declare allowed target records explicitly. A standalone target grant does not automatically constrain a relation. Exclude raw foreign keys that would bypass the relation gate. Test nested reads, forbidden fields, connect, disconnect and invalid targets.

## Choose the audience

Default `surface` is `'app'`. Use `'settings'` for administration and a registered extension surface for a container. Give each its own resource ID, HTTP routes and response schemas. `risk: 'sensitive'` and `risk: 'high'` flag an action that can do harm: neither is ticked by select-all or a template, and a `high` one also asks for a confirmation and is left out of Agents that follow their person. A Same as me key takes both as its owner does. Only page access (`page:*`) uses `humanOnly`, which no key or Agent ever holds. Reserve `agentDefault` for appropriate defaults. See [credential handling](runtime-api.md).
