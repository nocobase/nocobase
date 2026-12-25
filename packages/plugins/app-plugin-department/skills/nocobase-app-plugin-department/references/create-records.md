# Create a contract

Offer `DepartmentSelect` from `@nocobase/app-plugin-department/client` with `source="any"` and `defaultToPrimary`. Display the result with `DepartmentName` and `mode="path"`. When the business restricts choices, register a server source and use its fixed key on both sides.

After checking create permission, derive userId from the session, parse the optional choice as a nonempty ID of at most 64 characters and run this inside the write transaction. Resolve the tokens from `@nocobase/app-plugin-department/server/tokens` in the current application.

```ts
const queries = container.resolve(departmentQueryServiceToken);
const sources = container.resolve(departmentSourcesToken);
const own = await queries.departmentsOf([userId], { connection });
const departmentId =
  choice ?? own[userId]?.find((a) => a.isPrimary)?.departmentId ?? null;
if (departmentId !== null) {
  await sources.assertSelectable('any', userId, [departmentId], connection);
}
await createAuthorizedContract({ title, departmentId }, connection);
```

Here createAuthorizedContract is the host's permission-checked writer. Reject invalid choices and lookup failures. If there is no primary, require a choice when the business disallows null. Revalidate explicit transfers on edits and leave an omitted field unchanged. Never accept a client-supplied actor or source.
