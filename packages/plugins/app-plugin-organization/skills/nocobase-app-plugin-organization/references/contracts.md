# Contract permissions in an application

## New collection

For a new table, put this migration in `database/main/migrations/202612150001_create_contracts.ts`. Choose a unique name after the app's latest migration and match the filename. For an existing table, follow the staged backfill in the [Organization Skill](../SKILL.md#give-each-contract-a-department) instead.

```ts
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202612150001_create_contracts',
  async up({ builder }) {
    await builder.createCollection('contracts', (table) => {
      table.string('id', { length: 36 }).primary();
      table.string('title', { length: 200 }).notNull();
      table.string('ownerId', { length: 64 }).notNull();
      table.string('departmentId', { length: 36 }).notNull();
      table.index('ownerId', { name: 'contracts_owner_idx' });
      table.index('departmentId', { name: 'contracts_department_idx' });
    });
  },
  async down({ builder }) {
    await builder.dropCollection('contracts');
  },
});

export default migration;
```

Run `pnpm nocobase db apply` in the app. The server generates each string ID below. If the database already generates IDs, omit `id` from both the Create grant and the insert.

## Server operations

Declare the resource once in provider boot with the application's authorization service. The organization scopes apply to every collection with `ownerId` and `departmentId`, so list them with the record access the role editor may offer. Use the app's translations for production labels.

```ts
import { randomUUID } from 'node:crypto';
import { actionAccess } from '@nocobase/authorization/core';
import {
  authorizationToken,
  type AuthorizationContext,
} from '@nocobase/app-plugin-authorization/server';
import { organizationQueryServiceToken } from '@nocobase/app-plugin-organization/server/tokens';
import { ApiError } from '@nocobase/app-server/router';
import { RepositoryError, type DatabaseManager } from '@nocobase/db';
import type { ServiceResolver } from '@nocobase/service-provider';

const label = (key: string) => ({ ns: '@example/app-plugin-sales', key });
const fields = ['id', 'title', 'ownerId', 'departmentId'];

export const viewContracts = actionAccess('sales.contracts', 'view');
export const createContracts = actionAccess('sales.contracts', 'create');
export const editContracts = actionAccess('sales.contracts', 'edit');
export const transferContracts = actionAccess('sales.contracts', 'transfer');

export function registerContracts(container: ServiceResolver): void {
  container.resolve(authorizationToken).resources.define({
    id: 'sales.contracts',
    title: label('contracts.title'),
    usedOn: ['sales.contracts'],
    collections: { contracts: 'contracts' },
    recordAccess: [
      'organization.myDepartments',
      'organization.myDepartmentsAndBelow',
      'allRecords',
      'customFilter',
    ],
    actions: {
      view: {
        title: label('contracts.view'),
        defaultFor: ['sales.contracts'],
        scopes: [{ slot: 'contracts', on: 'read', fields }],
      },
      create: {
        title: label('contracts.create'),
        requires: ['view'],
        scopes: [{ slot: 'contracts', on: 'create', fields }],
      },
      edit: {
        title: label('contracts.edit'),
        requires: ['view'],
        scopes: [{ slot: 'contracts', on: 'update', fields: ['title'] }],
      },
      transfer: {
        title: label('contracts.transfer'),
        requires: ['view'],
        scopes: [{ slot: 'contracts', on: 'update', fields: ['departmentId'] }],
      },
    },
  });
}

function denied(): ApiError {
  return new ApiError({
    status: 'PERMISSION_DENIED',
    reason: 'CONTRACT_ACCESS_DENIED',
    domain: 'sales',
    message: 'This contract operation is not allowed.',
  });
}

function currentUser(context: AuthorizationContext): string {
  const principal = context.identity.principal;
  if (principal.type !== 'user') throw denied();
  return principal.id;
}

export async function createContract(
  container: ServiceResolver,
  database: DatabaseManager,
  context: AuthorizationContext,
  input: { title: string; departmentId?: string },
): Promise<void> {
  // Check the operation before borrowing a connection.
  const userId = currentUser(context);
  const { contracts: policy } = await context.policies(createContracts);
  const queries = container.resolve(organizationQueryServiceToken);
  await database.transaction(async (connection) => {
    const local = queries.withConnection(connection);
    const memberships = (await local.membershipsOf([userId])).get(userId);
    const selected = memberships?.find((m) =>
      input.departmentId === undefined
        ? m.isMain
        : m.departmentId === input.departmentId,
    );
    if (!selected) throw denied();
    await connection
      .repository('contracts')
      .withPolicy(policy)
      // Create grants write access only. Insert one row without reading it back.
      .createMany({
        values: [
          {
            id: randomUUID(),
            title: input.title,
            ownerId: userId,
            departmentId: selected.departmentId,
          },
        ],
      });
  });
}

export async function transferContract(
  container: ServiceResolver,
  database: DatabaseManager,
  context: AuthorizationContext,
  id: string,
  targetId: string,
  destinations: ReadonlyMap<string, ReadonlySet<string>>,
): Promise<void> {
  // Resolve both policies before the transaction.
  const { contracts: view } = await context.policies(viewContracts);
  const { contracts: transfer } = await context.policies(transferContracts);
  const queries = container.resolve(organizationQueryServiceToken);
  await database.transaction(async (connection) => {
    const rows = connection.repository('contracts');
    const source = await rows.withPolicy(view).findOne({ filter: { id } });
    if (!source)
      throw new RepositoryError('RECORD_NOT_FOUND', 'Contract not found.');
    const from = source.departmentId;
    if (
      typeof from !== 'string' ||
      from === targetId ||
      !destinations.get(from)?.has(targetId)
    )
      throw denied();
    const targets = await queries
      .withConnection(connection)
      .departmentsById([targetId]);
    if (targets.get(targetId)?.status !== 'active') throw denied();
    await rows.withPolicy(transfer).updateOne({
      filter: { id, departmentId: from },
      values: { departmentId: targetId },
    });
  });
}
```

Install `authentication.required()` and `authz.guard(<the route's check>)` on each route. Use strict schemas with a nonempty title of at most 200 characters and nonempty IDs within the column lengths. Create accepts only `title` and an optional `departmentId`. Pass `c.var.authz` and validated values to the service. Choose a constant action per handler.

- **List and detail** resolve `context.policies(viewContracts)` and bind its `contracts` policy with `database.repository('contracts').withPolicy(policy)` for `findMany`, `count` and `findOne({ filter: { id } })`. Bound the page size. Use the same business filters for list and count.
- **Edit** accepts only `title`. Use `editContracts` and `updateOne({ filter: { id }, values: { title } })` on that action's bound repository. Never expose a generic write path for ownership fields.
- **Missing or filtered rows** return 404. When detail returns no row, throw the same `RepositoryError('RECORD_NOT_FOUND', 'Contract not found.')` as the transfer lookup. The app's `apiErrorHandler` already maps `updateOne`'s `RECORD_NOT_FOUND` to 404. Never probe without a policy to tell missing and hidden rows apart. Keep 403 for a denied action or destination and 400 for unexpected fields.

## Transfer between departments

Pass the ID from the route and accept only `departmentId` in the body. Build `destinations` from trusted server configuration. For example, `new Map([[salesId, new Set([marketingId])]])` allows Sales → Marketing only. This rule still applies when the owner would match a personal scope in any department. The original department in the update predicate prevents overwriting a concurrent move. Return 204 on success and never retry without the predicate.

Give a coordinator **View** on the source and a separate **Transfer** grant covering the row both before and after the move. For another person's Sales contract, **My departments and sub-departments** for a Sales-only coordinator excludes Marketing. Choose a custom scope covering both departments or, only for a coordinator trusted with every contract, **All records**. Check saved grants separately. A broader View also expands the coordinator's list and detail access across roles. Keep Transfer off the ordinary editor role and test both actions by direct ID.

If the business allows every move covered by Transfer, omit only the `destinations` check. Keep the active target check and the policy on the update. Confirm that owners may then move their own records to any active department when the grant includes personal access.
