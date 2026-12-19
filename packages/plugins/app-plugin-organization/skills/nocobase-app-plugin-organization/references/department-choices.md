# Department choices for contracts

A source is an application-defined name for one business action and its department rule. The server registers each name once. No source exists by default. Grant the contracts page and the contract actions the user needs. Leave the Organization pages and actions ungranted. Keep the application's existing row and field policies for contracts.

## Register the sources

Use the resource and checks in [Contract permissions](contracts.md). After defining the resource in provider boot, call this function with the application's container and the allowed destination IDs from server configuration. A coordinator in this example may choose any configured destination, subject to the separate per-contract check at transfer time.

```ts
import type { ServiceResolver } from '@nocobase/service-provider';
import { businessDepartmentsToken } from '@nocobase/app-plugin-organization/server/business';
import {
  viewContracts,
  createContracts,
  transferContracts,
} from './contracts.js';

export function registerChoices(
  container: ServiceResolver,
  destinations: readonly string[],
) {
  const departments = container.resolve(businessDepartmentsToken);
  departments.register('contracts.list', {
    action: viewContracts,
    scenario: 'filter',
    scope: 'membershipsAndBelow',
  });
  departments.register('contracts.create', {
    action: createContracts,
    scenario: 'create',
  });
  departments.register('contracts.transfer', {
    action: transferContracts,
    scenario: 'transfer',
    scope: () => ({ ids: destinations }),
  });
}
```

- `filter` supports `'memberships'`, `'membershipsAndBelow'` or a resolver returning `{ ids, labelIds? }`. Choose the smallest useful tree. A department choice grants no access to the records in it.
- `create` offers the current user's active memberships. An optional resolver can narrow them. Default only to a visible `isMain` option. A user with no eligible primary must choose an eligible assignment or cannot create.
- `transfer` requires a resolver. For a record-specific rule, pass `recordId` to options and to the write check. Treat it as untrusted. Check the source record and destination against the caller's rights, returning no choices for an inaccessible source. Use the supplied connection for database reads. Resolve action policies before entering a write transaction.
- `admin` gives access to every active department. Register it only behind a separate privileged business action, for example `departments.register('contracts.admin', { action: actionAccess('sales.contracts', 'administer'), scenario: 'admin' })` after declaring and granting that action. Keep ordinary View, Create and Transfer grants separate.

The source checks action availability with `context.can(action)`. Both **All records** and **My departments** can open the same source. The source rule limits department choices. Bind the action's `context.policies(action)` to the repository for every contract read and write, including queries inside a resolver.

## Label readable contracts

The resolver receives the verified `userId`, `authorization` context, active `membershipIds`, `connection`, optional `recordId` and, for names only, deduplicated `requestedIds`. It may return a promise. A user's own contract can belong to a department outside the filter tree. For the list, send the page's department IDs to `contracts.listLabels/resolveNames`. Register this separate source in the same provider to grant display names for departments on readable contracts. The View policy filters the rows before the database selects one per requested department.

```ts
departments.register('contracts.listLabels', {
  action: viewContracts,
  scenario: 'filter',
  async scope({ authorization, connection, requestedIds }) {
    if (!requestedIds?.length) return { ids: [] };
    const { contracts } = await authorization.policies(viewContracts);
    const rows = await connection
      .repository('contracts')
      .withPolicy(contracts)
      .findMany({
        filter: (f) => f.string('departmentId').in([...requestedIds]),
        distinct: ['departmentId'],
        select: (s) => s.fields('departmentId'),
      });
    return { ids: [], labelIds: rows.map((row) => String(row.departmentId)) };
  },
});
```

For a detail page, restrict the lookup to the requested contract.

```ts
departments.register('contracts.detail', {
  action: viewContracts,
  scenario: 'filter',
  async scope({ authorization, connection, recordId, requestedIds }) {
    if (!recordId || !requestedIds?.length) return { ids: [] };
    const { contracts } = await authorization.policies(viewContracts);
    const row = await connection
      .repository('contracts')
      .withPolicy(contracts)
      .findOne({ filter: { id: recordId } });
    return {
      ids: [],
      labelIds: typeof row?.departmentId === 'string' ? [row.departmentId] : [],
    };
  },
});
```

Only grant `labelIds` the user may see. These extra IDs are for display only. Ancestors need no grant for their names: every answer carries the full path from the root. Never echo `requestedIds` as the grant. An active ID can be selectable through `ids`. A revoked ID can appear only through `labelIds`.

## Call from the application

In React, prefer the [department components and hooks](business-components.md), which follow every rule below. Call the endpoints directly only from other clients.

Use the application API client under its configured API base. Import the request and response types from `@nocobase/app-plugin-organization/shared` with `import type`. URL-encode the source. Keep membership, user ID, permission, scope and expanded department lists out of the request.

| Request under `/api/organization/departmentSources/{source}` | Input                                                                                                                                                        | Response                                                                              |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| `GET /options`                                               | `DepartmentOptionsQuery` with optional `q` (name substring, up to 100 characters), `page` (starts at 1), `pageSize` (default 20, maximum 100) and `recordId` | `DepartmentOptionsResult` with `data` and `meta: { revision, total, page, pageSize }` |
| `POST /resolveNames`                                         | `DepartmentNamesQuery` as JSON with `ids` (up to 500 UUIDs) and optional `recordId`                                                                          | `DepartmentNamesResult` with `data` and `meta: { revision, total }`                   |

Options contain `id`, `name`, `path`, `status: 'active'`, `parentId`, `isMember` and `isMain`. Assemble a forest by ID across pages in response order. A parent the source does not offer gives a null parent ID, while `path` still names it. Search matches the department's own name and returns matching rows with their full paths even when their parents do not match. Use the create source without search for the user's assignments. No response contains people, manager names or counts of members.

Names contain `id`, `name`, `path`, `status` (`active` or `revoked`) and `selectable`, once per visible ID in first-request order. `selectable` is `true` when the source offers the ID through `ids`, the same check its filter and write routes apply, and `false` for a name granted only through `labelIds`; it is typed optional so earlier response shapes still compile. Use it to mark a chosen value unavailable without loading every page of options. Treat a missing `selectable` as unknown, never as a grant: the write route checks the selection itself. `path` holds the names from the root down to the department itself, including ancestors the source does not offer, so two departments with the same name can be told apart. It gives those ancestors' names only: never their IDs, status or other fields, and an ancestor ID requested on its own is omitted like any other ID the source does not grant. For a short label use `name`, for parent and name use `path.slice(-2)`, and to tell departments apart join all segments. Deduplicate a page before batching, index by ID, and use the same neutral placeholder for absent and hidden IDs. Do not fall back to an administrative lookup.

**Refresh and errors.** Send one request per batch. Share in-flight reads only within the same application, session, credential and permission context, source, record and query. Cancel or ignore outdated responses when inputs change. Discard results on sign-out, account or permission changes, including role changes without a new login. Revalidate on focus, reopen, manual refresh and after relevant changes. Compare `meta.revision` only for equality. On change discard earlier pages and labels and restart from page one. Permissions and application data can change at the same revision. Never reuse a previous user's cached labels while refreshing.

Read the standard `error.reason`. Fix `400 INVALID_INPUT` before retrying. For 401 request sign-in. For 403 clear stale results and stop, including unknown sources and `DEPARTMENT_ACCESS_DENIED` on an invalid write target. Refresh choices after a refused write. Offer retry for `409 ORGANIZATION_BUSY` or a failed read. Keep failed reads distinct from a successful empty list.

## Apply a list selection

The business route decides the source. Validate its outer input strictly. Use `DepartmentSelection` for the optional selection. Single selection uses a one-item array. Multiple selection uses up to 5,000 UUIDs. Omit the whole selection to clear it. An explicit empty array, an unknown ID or any unauthorized root matches no rows. Invalid shapes fail with 400. Only list filters accept `includeDescendants`, a boolean defaulting to false. The server expands and deduplicates the active subtrees and intersects them with the allowed IDs.

```ts
import {
  condition,
  scopeAst,
  type AuthorizationContext,
} from '@nocobase/app-plugin-authorization/server';
import type { DatabaseManager } from '@nocobase/db';
import type { DepartmentSelection } from '@nocobase/app-plugin-organization/shared';

async function listContracts(
  container: ServiceResolver,
  database: DatabaseManager,
  context: AuthorizationContext,
  selection: DepartmentSelection | undefined,
  title: string | undefined,
  offset: number,
) {
  const source = await container
    .resolve(businessDepartmentsToken)
    .authorize(context, 'contracts.list');
  const { contracts } = await context.policies(viewContracts);
  const rows = database.repository('contracts').withPolicy(contracts);
  const node = await source.filter(
    selection,
    title ? condition('title', '$includes', title) : undefined,
  );
  const filter = node && scopeAst('contracts', node);
  const data = await rows.findMany({
    filter,
    sort: (s) => s.field('id').asc(),
    limit: 20,
    offset,
  });
  const total = await rows.count({ filter });
  return { data, total };
}
```

Use this same policy-bound repository and filter for aggregates, detail constraints and every export page. An ownership grant may include a person's records in other departments. Selecting a department restricts even those records by their stored `departmentId`. Keep this filter separate from the authorization policy. Never drop it on an error.

## Recheck on save

Resolve a fresh source from the write request's authorization context and a constant source name. Before opening the transaction, call `context.policies()` with each action the write or its resolver needs. For a transfer that reads the source, call both `context.policies(viewContracts)` and `context.policies(transferContracts)`. Reuse that same context so the resolver can use the cached decisions without borrowing a second connection. Use the supplied transaction connection for record lookups.

`requireSelection` rechecks eligibility at that point in the transaction. It takes no organization lock. A concurrent revocation can still commit between this check and the business commit. If eligibility must hold through commit, serialize the check and write with organization changes using the same lock protocol. Never accept an earlier options response as proof.

In the [create example](contracts.md#server-operations), replace the membership check and insert with this block, retaining the imports and `currentUser` helper. Use `createMany` without `select` for a write that returns no row.

```ts
const create = await container
  .resolve(businessDepartmentsToken)
  .authorize(context, 'contracts.create');
const { contracts: policy } = await context.policies(createContracts);
await database.transaction(async (connection) => {
  const departmentId = await create.requireSelection(
    connection,
    input.departmentId,
  );
  await connection
    .repository('contracts')
    .withPolicy(policy)
    .createMany({
      values: [
        {
          id: randomUUID(),
          title: input.title,
          ownerId: currentUser(context),
          departmentId,
        },
      ],
    });
});
```

For transfer, authorize `'contracts.transfer'` before the transaction. Call `await transferSource.requireSelection(connection, targetId, id)` before the update, retaining the authorized source lookup, the per-source destination rule and the Transfer policy on both sides of the move. Granting the admin source for a separate operation never changes the checks on normal creation or transfer.
