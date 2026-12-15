# Department components and hooks for contracts

Import business screens' department UI from `@nocobase/app-plugin-organization/client/business`. It reads only the sources the server registers in [Department choices for contracts](department-choices.md), through `/api/organization/departmentSources/{source}`. It never uses the Organization settings pages, their hooks or the management routes, and the user needs no Organization permission. Do not import from `@nocobase/app-plugin-organization/client` or `client/page-kit` for business screens, and do not copy the settings tree.

| Export                 | Use                                                                                                                                                            |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DepartmentFilterTree` | The tree left of a list: All, search, expand and collapse, single or multiple selection, “Include sub-departments”, Clear, and optional business record counts |
| `DepartmentSelect`     | A searchable single or multiple choice for a filter bar, form or dialog; `defaultToMain` for a new record; the sub-department switch only on list filters      |
| `DepartmentLabel`      | A record's department as `name`, `parent` (parent and name) or the full visible `path`; revoked names marked, absent and hidden ones as one placeholder        |
| `useDepartmentTree`    | All options of a source as a tree: every page of 100, from one revision                                                                                        |
| `useDepartmentOptions` | One search, one page at a time, with `loadMore`                                                                                                                |
| `useDepartmentFilter`  | The list filter value and the `DepartmentSelection` to send                                                                                                    |
| `useMyDepartments`     | The current user's assignments a source offers, primary first, and `main`                                                                                      |
| `useDepartmentNames`   | Labels for a page of IDs: deduplicated, batched, `get(id)` is `undefined` while loading and `null` when unavailable                                            |

The types `DepartmentOption`, `DepartmentLabelData`, `DepartmentSelection`, `DepartmentFilterValue`, `DepartmentTreeNode` and `DepartmentQueryError` come from the same entry.

## Values, changes and clearing

- `DepartmentFilterTree`, `useDepartmentFilter` and a filter `DepartmentSelect` share `DepartmentFilterValue`: `{ departmentIds, includeDescendants }`. Pass `value` and `onChange` to control it, or `defaultValue` alone. `onChange(value, selection)` reports both.
- `selection` is `undefined` when nothing is selected, so the list route omits the filter and the original list returns, including the user's own records in other departments. The components never send an empty `departmentIds`, which would match no rows. Clearing keeps the user's sub-department preference.
- A single `DepartmentSelect` takes `string | null` and calls `onChange(id, option)`; a multiple one takes `string[]` and calls `onChange(ids, options)`. A saved value the list has not loaded is named through the same source; one the user cannot see shows “Unavailable department”.
- `defaultToMain` chooses the primary assignment once while the value is empty. Clearing it afterwards is respected. Without an eligible primary the field stays empty and the server refuses an empty create.
- Leave `includeDescendants` and `onIncludeDescendantsChange` unset on create, transfer and every other write form.

## Loading, errors and refresh

Every component and hook sharing a source, record and query shares one request and one cached result in the application. A name request carries up to 500 deduplicated IDs; a tree loads pages of 100 and restarts from page one when two pages report different revisions. A search term nobody shows any more is cancelled, and a late answer for an earlier term never replaces the current list.

The cache belongs to one session and permission revision. Signing in or out, switching accounts and any permission change the server announces start from an empty cache, even when the organization revision is unchanged. Results are revalidated when the window regains focus or a component opens again. A response with a different revision discards the scope's other pages and labels. Call `reload()` from any hook after the application changes the organization or a write is refused.

`status` is `idle` (disabled), `loading`, `success` or `error`. `error.kind` is `forbidden` (403: results cleared, no retry), `unauthenticated` (401), `invalid` (400: fix the caller), `busy` (409 `ORGANIZATION_BUSY`) or `failed`; the components offer a retry only for the last two. An empty `success` is not a failure.

## Contract list, form and transfer

This page uses the sources `contracts.list`, `contracts.listLabels`, `contracts.create`, `contracts.transfer` and, behind the separate administer action, `contracts.admin`. The application's own routes apply the selection and recheck writes as [Department choices](department-choices.md) describes.

```tsx
import { useApiClient } from '@nocobase/app-client';
import {
  DepartmentFilterTree,
  DepartmentLabel,
  DepartmentSelect,
  useDepartmentFilter,
} from '@nocobase/app-plugin-organization/client/business';
import type { DepartmentSelection } from '@nocobase/app-plugin-organization/shared';
import { useEffect, useState } from 'react';

interface Contract {
  id: string;
  title: string;
  departmentId: string;
}
interface ContractPage {
  data: Contract[];
  meta: { total: number; counts: Record<string, number> };
}

function useContracts(
  selection: DepartmentSelection | undefined,
  version: number,
) {
  const api = useApiClient();
  const [page, setPage] = useState<ContractPage>();
  useEffect(() => {
    let active = true;
    void api
      .request<ContractPage>({
        path: 'sales/contracts',
        query: selection
          ? {
              departmentIds: selection.departmentIds.join(','),
              includeDescendants: String(selection.includeDescendants ?? false),
            }
          : {},
      })
      .then((result) => active && setPage(result));
    return () => {
      active = false;
    };
  }, [api, selection, version]);
  return page;
}

export function ContractsPage() {
  const api = useApiClient();
  const filter = useDepartmentFilter();
  const [version, setVersion] = useState(0);
  const contracts = useContracts(filter.selection, version);
  const [departmentId, setDepartmentId] = useState<string | null>(null);
  const [moving, setMoving] = useState<Contract>();
  const [target, setTarget] = useState<string | null>(null);
  const reload = () => setVersion((v) => v + 1);

  return (
    <div className='flex flex-col gap-4 md:flex-row'>
      <aside className='h-96 md:h-[34rem] md:w-72'>
        <DepartmentFilterTree
          source='contracts.list'
          multiple
          value={filter.value}
          onChange={filter.setValue}
          counts={contracts?.meta.counts}
        />
      </aside>
      <main className='min-w-0 flex-1'>
        <DepartmentSelect
          multiple
          aria-label='Departments'
          source='contracts.list'
          value={filter.departmentIds}
          onChange={filter.setDepartmentIds}
          includeDescendants={filter.includeDescendants}
          onIncludeDescendantsChange={filter.setIncludeDescendants}
        />
        <table>
          <tbody>
            {contracts?.data.map((row) => (
              <tr key={row.id}>
                <td>{row.title}</td>
                <td>
                  <DepartmentLabel
                    source='contracts.listLabels'
                    id={row.departmentId}
                    format='parent'
                  />
                </td>
                <td>
                  <button onClick={() => setMoving(row)}>Transfer</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void api
              .request({
                path: 'sales/contracts',
                method: 'POST',
                json: { title: 'New contract', departmentId },
              })
              .then(reload);
          }}
        >
          <DepartmentSelect
            aria-label='Department'
            source='contracts.create'
            defaultToMain
            value={departmentId}
            onChange={setDepartmentId}
          />
          <button disabled={!departmentId}>Create</button>
        </form>

        {moving ? (
          <div role='dialog' aria-label='Transfer contract'>
            <DepartmentSelect
              aria-label='Target department'
              source='contracts.transfer'
              recordId={moving.id}
              value={target}
              onChange={setTarget}
            />
            <button
              disabled={!target}
              onClick={() =>
                void api
                  .request({
                    path: `sales/contracts/${moving.id}/transfer`,
                    method: 'POST',
                    json: { departmentId: target },
                  })
                  .then(() => {
                    setMoving(undefined);
                    reload();
                  })
              }
            >
              Transfer
            </button>
          </div>
        ) : null}
      </main>
    </div>
  );
}
```

- `counts` are the application's own record counts under the View policy, by department ID. The tree shows no member counts.
- Pass `recordId` for a record-specific source. It is untrusted; the transfer resolver checks it against the caller's View policy and returns no choices for an inaccessible record.
- After a refused save, show the error and call `reload()` on the source; never treat an earlier option as proof.
- Render the administrator choice only for users granted the separate administer action, for example with `useCan`, and still let the server refuse others.

## The same screen with hooks only

```tsx
import {
  useDepartmentFilter,
  useDepartmentNames,
  useDepartmentTree,
  useMyDepartments,
  type DepartmentTreeNode,
  type UseDepartmentFilterResult,
} from '@nocobase/app-plugin-organization/client/business';

function Branch({
  nodes,
  filter,
}: {
  nodes: readonly DepartmentTreeNode[];
  filter: UseDepartmentFilterResult;
}) {
  return (
    <ul>
      {nodes.map((node) => (
        <li key={node.department.id}>
          <label>
            <input
              type='checkbox'
              checked={filter.departmentIds.includes(node.department.id)}
              onChange={() => filter.toggle(node.department.id, true)}
            />
            {node.department.name}
          </label>
          <Branch nodes={node.children} filter={filter} />
        </li>
      ))}
    </ul>
  );
}

export function ContractsWithHooks({
  rows,
}: {
  rows: { id: string; title: string; departmentId: string }[];
}) {
  const tree = useDepartmentTree('contracts.list');
  const filter = useDepartmentFilter();
  const mine = useMyDepartments('contracts.create');
  const names = useDepartmentNames(
    'contracts.listLabels',
    rows.map((row) => row.departmentId),
  );
  if (tree.error) return <button onClick={tree.reload}>Retry</button>;
  return (
    <>
      <p>Primary department: {mine.main?.name ?? '—'}</p>
      <Branch nodes={tree.roots} filter={filter} />
      <ul>
        {rows.map((row) => {
          const label = names.get(row.departmentId);
          return (
            <li key={row.id}>
              {row.title}:{' '}
              {label === undefined
                ? '…'
                : label === null
                  ? '—'
                  : label.path.join(' / ')}
            </li>
          );
        })}
      </ul>
    </>
  );
}
```

Send `filter.selection` to the list route exactly as the component page does. A department whose parent is hidden from the user is a root with `depth` 0; never fill in a hidden parent's name.

## Verify

Sign in as accounts granted **All records**, **My departments** and no contract action, plus one with the separate administer action. Check that the list, its counts and labels follow each account's View policy; that the account without a grant sees the access message and no retry; that the create form defaults to the primary assignment and rejects a forged department; that transfer offers only the rule's destinations; and that only the administrator's source lists every active department. On a source with more than 100 departments the tree loads every page once. Check the tree with the keyboard (arrows move and fold, Enter or Space selects, Home and End jump) and at a phone width.
