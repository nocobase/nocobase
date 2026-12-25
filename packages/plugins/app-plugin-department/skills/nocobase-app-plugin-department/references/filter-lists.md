# Filter contracts without widening access

In a host component, import DepartmentFilterTree from @nocobase/app-plugin-department/client. Pass the two fields to the host list query and reset pagination on change.

```tsx
function ContractList() {
  const [value, setValue] = useState({
    departmentIds: [] as string[],
    includeDescendants: false,
  });
  const params = new URLSearchParams({
    includeDescendants: String(value.includeDescendants),
  });
  for (const id of value.departmentIds) params.append('departmentIds', id);
  return (
    <>
      <DepartmentFilterTree variant='bar' value={value} onChange={setValue} />
      <ContractTable key={params.toString()} query={params.toString()} />
    </>
  );
}
```

ContractTable calls the app's contracts endpoint. Inside that authenticated handler, use the session actor, the same main connection and the role-enforcing list function for both rows and count. Parse repeated parameters without treating the string false as truthy.

```ts
const departmentIds = params.getAll('departmentIds');
const flag = params.get('includeDescendants');
if (
  !['true', 'false'].includes(flag ?? '') ||
  departmentIds.some((id) => !id.trim() || id.length > 64)
) {
  return new Response(null, { status: 400 });
}
if (!departmentIds.length) return listAuthorizedContracts();
const scope = container.resolve(departmentScopeServiceToken);
const filter = await scope.departmentFilter({
  scope: 'departments',
  userId,
  departmentIds,
  connection,
  includeDescendants: flag === 'true',
});
if (filter === false)
  return Response.json({ data: [], meta: { total: 0, page: 1, pageSize: 20 } });
return listAuthorizedContracts({ filter });
```

Here listAuthorizedContracts intersects its additional predicate with existing search and role constraints. Check action permission even for empty results. Propagate lookup failures as denials. Test a parent with the toggle off and on and a department outside the caller's role.
