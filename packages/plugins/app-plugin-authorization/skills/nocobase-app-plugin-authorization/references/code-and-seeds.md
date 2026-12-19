# Code, installation data and live changes

Providers declare stable resources, bindings, translations, record access resolvers and protection. Seeds create initial editable sets for agreed responsibilities. The builder creates data in memory. Do not resolve runtime services from an installation seed.

```ts
import {
  actionAccess,
  pageAccess,
  selection,
} from '@nocobase/authorization/core';
import { definePermissionSet } from '@nocobase/authorization/permission-sets';
import { buildFilter } from '@nocobase/repository-input';

const north = selection.recordAccess('customFilter', {
  filter: buildFilter((f) => f.string('region').eq('north')).root,
});
const reviewer = definePermissionSet('north-reviewer')
  .title('Northern region reviewer')
  .grant(pageAccess('sales.orders'))
  .grant(actionAccess('orders', 'view'), { scope: north })
  .grant(actionAccess('orders', 'approve'), { scope: north })
  .build();
```

This assumes [Orders](fluent-registration.md) has a `region` field. Use a registered record-access key such as `recordsIOwn` or a validated selection. The one-slot `scope` shorthand cannot express two independent selections. For the quote example the persisted grant has a unified resource reference and a structured policy. The policy discriminator is part of the storage format.

```ts
const submitter = definePermissionSet('regional-submitter')
  .title('Regional submitter')
  .grant({
    resource: { type: 'resource', id: 'sales.quotes' },
    actions: [
      {
        action: 'submit',
        policy: {
          type: 'composite',
          scopes: { quote: 'recordsIOwn', project: north },
        },
      },
    ],
  })
  .build();
```

Use the actual `collections` slot keys. This example assumes `quotes.ownerId` and `projects.region`. It grants only submission. Add explicit page and list rights when required. Treat `''` as no additional rows from this role. Check [parameterized filter round trips](core-api.md#parameterized-record-scopes-in-administration).

## Persist safely

- In a fresh installation use an ordered transactional `defineSeed` after the authorization schema exists. Check `authorizationPermissionSets` by key, insert only missing sets with an ID, key, `encodeAuthorizationTitle(set.title)` when titled, JSON grants and timestamps. Follow the installed schema. Keep optional rules with their [owning plugins](optional-capabilities.md).
- Assign only confirmed users or supported subjects. Keep demo assignments opt-in. Never broaden the built-in member role or grant to the authenticated audience to make a demo work.
- In a running App use [management APIs](runtime-api.md#management-http-api) or authorized services, preserving revisions and unrelated grants. Changing a seed does not update existing data. Migrate renamed IDs and rule slots with a new migration. Verify fresh install, repeat application, an administrator edit and a user's effective access separately.
