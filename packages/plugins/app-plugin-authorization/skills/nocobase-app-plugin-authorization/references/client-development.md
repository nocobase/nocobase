# Client routes, controls and permission editors

## Route boundaries

Import checks from `@nocobase/authorization/core` or the client re-export in `@nocobase/app-client/plugins`. Use [shared constants](fluent-registration.md) across routes, controls and server operations.

| Browser route        | Declaration                                                                                                     |
| -------------------- | --------------------------------------------------------------------------------------------------------------- |
| Public or guest page | `defineAppRoutes` with `auth: 'optional'` or `'guest'` and `authz: 'skip'`                                      |
| All signed-in users  | Require authentication and explicitly set `authz: 'skip'`                                                       |
| Business module      | `defineAppRoutes` with one `authz: pageAccess('sales.orders')`                                                  |
| Administration       | `defineSystemSettingsRoutes` with `pageAccess('settings.users')` or `'unrestricted'` for privileged diagnostics |
| Personal settings    | `definePersonalSettingsRoutes` under `/me` requires sign-in and defaults to skipping the page grant             |
| Portal extension     | `definePortalRoutes` inside the installed extension's gate, then a page check                                   |

Leave pure navigation groups without a loader or `authz`. The first protected page beneath a group still needs a declaration. Missing protected entries fall back to unrestricted-only access with a development warning. A detail child inherits the parent. An action child adds its own check to the parent's check. An array of checks means **any** at that level.

```ts
const ordersRoute = {
  name: 'orders',
  path: 'orders',
  authz: ordersPage,
  componentLoader: () => import('./pages/orders.js'),
  children: [
    {
      name: 'orderDetail',
      path: ':id',
      componentLoader: () => import('./pages/detail.js'),
    },
    {
      name: 'orderApprove',
      path: ':id/approve',
      authz: approveOrder,
      componentLoader: () => import('./pages/approve.js'),
    },
  ],
};
```

Render the outlet and call `const { can } = useCan(approveOrder)` from `@nocobase/app-plugin-authorization/client` for the button. `useCan([viewOrders, approveOrder])` tests either action. Hide unavailable controls while pending, on failure and after revocation. Obtain per-record eligibility from the server. Check direct URLs and API requests independently.

## Configure the role editor

The route tree supplies human page entries. Keep navigation and breadcrumb titles localized. Use the client plugin's `pageTitles` for unnamed entries and `pageCatalog` for application menu grouping. System settings lists its pages flat, in the order of the settings menu, with the submenus and the module above a page as a short path such as `AI › Providers`; an application that arranges that menu with `systemSettingsMenu` passes the same arrangement as the catalog's `settingsMenu`, built with `permissionSettingsMenu(resolveSettingsMenu(...))`, as the Default template's `client/pages/settings/permission-catalog.ts` does. A root `kind: 'submenu'` settings group lists its pages under its title. An editor that lists settings permissions by resource, such as an agent's custom actions, arranges them with `useSettingsMenuSlots()` from `loadSettingsMenuSlots()`, which gives each settings row's label, parent path and resource ids in that order. The server supplies actions, descriptions, scopes and `usedOn` associations. Check Page access, Business operations and System settings independently. Settings pages and actions can share a card while remaining separate grants. A settings table can have record scopes. Create may require a related-record picker even when the created row has no selector.

### Example: create a waybill with scoped related records

Give the module `pageAccess('tms.waybills')` and the New child and button `actionAccess('tms.waybills', 'create')`. Register the bindings in provider boot with [localized labels](fluent-registration.md).

```ts
authz.resources.define({
  id: 'tms.waybills',
  title: label('waybills.title'),
  usedOn: ['tms.waybills'],
  collections: {
    waybill: 'tmsWaybills',
    carrier: 'tmsCarriers',
    site: 'tmsSites',
    vehicle: 'tmsVehicles',
  },
  objectSlot: 'waybill',
  actions: {
    create: {
      title: label('waybills.create'),
      scopes: [
        { slot: 'waybill', on: 'create' },
        { slot: 'carrier', on: 'read' },
        { slot: 'site', on: 'read' },
        { slot: 'vehicle', on: 'read' },
      ],
    },
  },
});
```

Grant the three read selections independently in the editor. The new waybill has no existing row to select. Guard the option endpoints and the submission with the same Create action. Resolve `ctx.policies(check)` and bind each picker and count to its read policy. Return only option IDs and display labels. On submit, verify every selected ID again inside the transaction, check vehicle ownership and bind `waybill` to the insert. Follow [transaction handling](repository-routes.md#use-custom-handlers-for-workflows). Test an out-of-scope ID sent directly and a selection revoked after opening the form. Neither may create a waybill.

## Extend the Roles and permissions page

Resolve `authorizationSettingsToken` in a client provider. Use `roleTabs.add` with a unique key, localized title, lazy component and explicit `targets: ['role', 'apiKey']` for a shared tab. Declare owned `surfaces` (for example `['portal:*']`) or `resourceTypes`. In the API key target exclude pages, mark sensitive and high-risk actions and never select them automatically. Register additional inspection pickers with `checkSubjects.add`. Keep changes in the host draft until Save and preserve other tabs' values.

Use `useRoles` and `useRoleForm` for customized role pages. Respect editability and revision conflicts. For ejected Data rules pages, check the [current owning plugins](optional-capabilities.md) before merging application changes.
