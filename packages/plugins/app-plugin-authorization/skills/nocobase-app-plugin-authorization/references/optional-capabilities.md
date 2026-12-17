# Record access and optional rules

Start with action grants and per-role selections. Built-in record access includes `allRecords`, `recordsIOwn` (`ownerId`), `recordsICreated` (`createdById`) and `customFilter`. Inspect the actual fields. Declare reusable strategies in provider boot with `defineRecordAccess` from `@nocobase/authorization/core` and `condition` from `@nocobase/app-plugin-authorization/server`.

```ts
authz.recordAccess.define(
  defineRecordAccess('sales.myDepartment', (access) =>
    access
      .title(label('scopes.myDepartment'))
      .personal()
      .collections('orders')
      .resolver(async ({ principal }) => {
        if (principal.type !== 'user') return false;
        const ids = await departmentsFor(principal.id);
        return ids.length ? condition('departmentId', '$in', ids) : false;
      }),
  ),
);
```

For a rule that also grants personally owned records, use `anyScope([condition('ownerId', '$eq', principal.id), condition('departmentId', '$in', ids)])` from the same server entry point. An empty set grants only personally owned rows in this union. A NULL department never matches the set. Keep the entire array in one condition so the driver can bind it efficiently.

Resolve memberships from trusted data and test the empty set. Mark person-dependent resolvers `.personal()`. A personless system key gains no rows from personal positive selections. Restrictions still apply. Add the key to the resource's `recordAccess` list when it has one.

## Discover optional plugins

| Need                                          | Installed Skill                               |
| --------------------------------------------- | --------------------------------------------- |
| A narrow baseline for holders of an action    | `nocobase-app-plugin-authz-default-access`    |
| Additional records for selected collaborators | `nocobase-app-plugin-authz-sharing-rules`     |
| A mandatory limit on permitted records        | `nocobase-app-plugin-authz-restriction-rules` |

Read the corresponding App-local Skill and verify the package, registration, configuration and migrations before using its builders or management pages. Report missing capabilities. Never silently substitute a broader grant. Each rule targets the resource, action and applicable slot. Use the unified `{ type: 'resource', id }` reference and the same selections as [the permission sets](code-and-seeds.md).

Defaults, role selections and sharing add rows. A broad default cannot be narrowed by selecting a smaller role scope. Restrictions intersect the result. No rule creates a missing action. Exercise the [Users example](business-module.md#user-management-on-the-settings-surface) with a non-root actor.
