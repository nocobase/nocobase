# Fill missing contract departments

The logical field `departmentId` maps to `department_id` under the default naming strategy. Raw SQL and Knex below use physical names.

Run once after creating departments, assigning people and reconciling primary departments. Back up contracts, pause writes and verify physical names (examples assume unprefixed snake_case, text IDs, owner_id and created_by_id). Review custom mappings first. Never copy old Organization IDs. Only null fields qualify. Use the owner's primary and fall back to the creator only if the owner ID is null. A missing owner account or an owner without a primary leaves the record unassigned.

Use the matching statement for [PostgreSQL](sql/backfill-postgres.sql), [MySQL](sql/backfill-mysql.sql), [SQLite](sql/backfill-sqlite.sql) or [SQL Server](sql/backfill-mssql.sql). Run the count before and after inside the same transaction. The quoted spelling below works on PostgreSQL and SQLite. For MySQL use backticks around department_id and for SQL Server use [department_id].

```sql
SELECT COUNT(*) AS missing FROM contracts WHERE "department_id" IS NULL;
```

For an application-owned data migration, copy the reviewed statement into a constant in the new migration for the target engine. Keep the SQL immutable and separate from later Skill updates. Example inside the migration object, with Knex imported as a type from knex:

```ts
async up({ connection }) {
  const client = await connection.client<Knex>();
  await client.transaction(async (trx) => {
    const count = () => trx('contracts').whereNull('department_id').count('* as missing').first();
    const before = await count();
    await trx.raw(backfillSql);
    const after = await count();
    if (Number(after?.missing) > Number(before?.missing)) throw new Error('Unexpected missing departments');
  });
}
```

Record the expected counts during rehearsal and review remaining rows before resuming writes. Only owners with owner access and people with full record access see unassigned records under the suggested grants. Restore the saved values by record ID for rollback. Never clear every department_id.
