# Add the business field

In a new application migration, use the main database and a static nullable scalar named exactly `departmentId`. For example, inside `up({ builder })`:

```ts
await builder.alterCollection('contracts', (table) => {
  table.string('departmentId', { length: 64 }).nullable();
  table.index('departmentId', { name: 'contracts_department_idx' });
});
```

Declare the same field on the collection and register contracts as an authorization resource. Store the ID, never the path, an array or a computed relation. Keep historical IDs on transfers and department deletion. Review role rules and preserve a snapshot before dropping the index and field on rollback.
