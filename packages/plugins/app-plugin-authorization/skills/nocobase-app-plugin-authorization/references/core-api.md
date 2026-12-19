# Request checks and permission-set services

Resolve the existing `authorizationToken` in the application. This reference covers request evaluation and runtime assignment; use [runtime setup](runtime-api.md) for installation and [code versus seeds](code-and-seeds.md) for initial configuration. Do not construct a separate authorization instance for a business feature.

## Evaluate a request

Run authentication first. `authz.guard(check)` establishes the authorization context if needed and tests availability before validation. An array is OR. Require independent checks separately for AND. In a Hono handler reuse `const ctx = c.var.authz`. For a handler without a guard, install `authz.middleware()` after authentication before accessing that variable. For delegated work use `authz.for(identity)` with verified subjects and credential constraints. Never share a context across requests.

| Method                | Purpose                                                                                         |
| --------------------- | ----------------------------------------------------------------------------------------------- |
| `ctx.can(check)`      | Feature availability, insufficient to decide whether a row is accessible                        |
| `ctx.require(check)`  | Unconditional switch. A refusal raises `AuthorizationDeniedError` (403).                        |
| `ctx.policy(check)`   | Policy for the declared single collection, including read alignment for a target write          |
| `ctx.policies(check)` | Policies keyed by **slot**. Apply each to its declared collection.                              |
| `ctx.snapshot()`      | Browser permissions, including applicable exclusions. Never execute a snapshot as a row policy. |

The action must be granted first. For each scoped branch, effective rows are `(default access ∪ role selections ∪ sharing) ∩ restrictions ∩ applicable key limits`. An absent positive selection does not mean all rows. A missing positive grant can deny with `NO_RECORD_ACCESS`. An applicable filter matching nothing returns zero rows. Never catch a denial and retry with an unbound repository.

```ts
const policy = await ctx.policy(approveOrder);
await db.transaction(async (tx) => {
  const orders = tx.repository('orders').withPolicy(policy);
  const target = await orders.findOne({ filter: { id: orderId } });
  if (!target) throw orderNotFound();
  await approvePendingOrder(orders, orderId);
});
```

The application helper must use that same bound repository and include the expected state in the update predicate. Keep hidden and missing IDs indistinguishable. Recheck authorization on idempotent replay.

## Permission sets

Build grants with [page and action checks](code-and-seeds.md). Read the revision and pass it as the third argument to `update` when replacing a definition. Use the existing service for all live changes.

| `authz.permissionSets`                                                                     | Contract                                                                |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| `create(input)`, `update(key, input, expectedRevision)`                                    | A complete `{ key, title?, grants }` definition, not a partial patch    |
| `get(key)`, `list()`, `delete(key)`                                                        | Read and remove definitions                                             |
| `assign({ id?, permissionSet, subject })`, `revoke(id)`                                    | Create or remove an assignment                                          |
| `listAssignments(permissionSet?)`                                                          | Every assignment, or those of one set                                   |
| `replaceSubjectAssignments({ subject, managedPermissionSets, permissionSets })`            | Replace only the managed subset; preserve unrelated assignments         |
| `getEffective({ principal, subjects? })`                                                   | The sets an identity holds                                              |
| `protect({ owner, keys, allow?, requireActiveAssignment?, assignableTo?, unrestricted? })` | Declare code ownership and invariants; returns a release function       |
| `protection(key)`, `assertWritable(key, operation)`                                        | Read and enforce protection; `protection(key)?.unrestricted` marks root |
| `assertSubjectRemovable(subject)`                                                          | Ensure disabling or removing a subject leaves protected sets usable     |
| `withTransaction(transaction)`                                                             | Bind every store operation to a caller-owned transaction                |
| `notifyAssignmentsChanged(subject)`                                                        | Announce a change; subscribe through `authz.onGrantsChanged(listener)`  |

The platform protects the root and default sets. Root grants unrestricted access, accepts user assignments and requires a remaining active assignment; the default set's grants may be edited. Business features create their own editable sets and leave platform protection and audience assignments to their owner. Whether the current identity is unrestricted is `snapshot().unrestricted`.

Generic HTTP management rejects changes to a protected key. Owner-side service calls are trusted and bypass `assertWritable`. `requireActiveAssignment` and `assignableTo` are enforced by the assignment APIs. Relevant failures include `PermissionSetProtectedError`, `PermissionSetLastAssignmentError` and `PermissionSetSubjectNotAllowedError`.

Protected assignment changes run in a database transaction that locks the protected set before checking remaining active assignments. Custom subject `filterActive` callbacks must use the supplied transaction. When a business mutation owns the transaction, bind the service to that connection and notify through it; the bound service publishes after the commit and not at all on rollback:

```ts
const subject = { type: 'user', id: userId };
await database.transaction(async (connection) => {
  const sets = authz.permissionSets.withTransaction(connection);
  await sets.assertSubjectRemovable(subject);
  await disableUser(connection, userId); // Application-owned mutation.
  await sets.notifyAssignmentsChanged(subject);
});
```

Never separate the removal check from the user mutation's transaction. Use the application's existing store; replacing persistence is outside ordinary feature development.

## Optional record rules

Default access, sharing and restriction rules require separate App plugins. Follow [capability discovery](optional-capabilities.md) and the owning installed Skill for implementation, APIs and seeds. Library exports alone do not establish an installed App capability.

### Parameterized record scopes in administration

Persist custom filtering as `{ type: 'recordAccess', key: 'customFilter', params: { filter: nativeFilterNode } }`, rather than the bare `customFilter` key. Collect and validate conditions before replacing the role draft selection, preserve existing object parameters and unrelated scopes, and submit the role through the revision-aware permission-set API. That HTTP boundary rejects missing conditions, unknown target fields and empty groups before writing; native boolean filter constants retain their All/None meaning. The empty scope string explicitly grants no records and is accepted by the HTTP API. Every consuming business route must still bind the resulting native database policy to list, detail and write operations; frontend filtering alone does not enforce it. A route with separately declared reviewer or process-inspection authority may admit records through that independent permission, so test scope changes with an ordinary account holding only the intended business role.
