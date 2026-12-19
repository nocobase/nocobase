# Department components and hooks for contracts

Import business screens' department UI from `@nocobase/app-plugin-organization/client/business`. It reads only the sources the server registers in [Department choices for contracts](department-choices.md), through `/api/organization/departmentSources/{source}`. It never uses the Organization settings pages, their hooks or the management routes, and the user needs no Organization permission. Do not import from `@nocobase/app-plugin-organization/client` or `client/page-kit` for business screens, and do not copy the settings tree.

| Export                 | Use                                                                                                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DepartmentFilterTree` | The tree left of a list: All, search, expand and collapse, single or multiple selection, “Include sub-departments”, Clear, and optional business record counts                        |
| `DepartmentSelect`     | A searchable single or multiple choice for a filter bar, form or dialog, showing full paths; `defaultToMain` for a new record; the sub-department switch only on list filters         |
| `DepartmentLabel`      | A record's department as its full `path` from the root (the default), `parent` (parent and name) or the short `name`; revoked names marked, absent and hidden ones as one placeholder |
| `useDepartmentTree`    | All options of a source as a tree: every page of 100, from one revision                                                                                                               |
| `useDepartmentOptions` | One search, one page at a time, with `loadMore`                                                                                                                                       |
| `useDepartmentFilter`  | The list filter value and the `DepartmentSelection` to send                                                                                                                           |
| `useMyDepartments`     | The current user's assignments a source offers, primary first, and `main`                                                                                                             |
| `useDepartmentNames`   | Labels for a page of IDs: deduplicated, batched, `get(id)` is `undefined` while loading and `null` when unavailable                                                                   |

The types `DepartmentOption`, `DepartmentLabelData`, `DepartmentNameData` (a label with the optional `selectable` flag of `useDepartmentNames`), `DepartmentSelection`, `DepartmentFilterValue`, `DepartmentTreeNode` and `DepartmentQueryError` come from the same entry.

## Full department paths

Two departments may share a name, such as Sales under two regional centers. Every department the source offers or names for display comes with `path`, the names from the root down to the department itself, including ancestors the source does not offer; those are named only, never returned with their IDs, offered as choices or answered when asked for on their own. `DepartmentSelect` shows the path in its options, search results, the chosen value of a single select, the chips of a multiple select and saved values the list has not loaded, and uses it as their accessible names. `DepartmentLabel` shows it by default; pass `format='name'` for the short name. `DepartmentFilterTree` keeps children under their parents and writes the path on a top-level row whose ancestors the source does not offer, without making those ancestors rows. Telling departments apart never depends on which other departments are on screen, the page they are on or their IDs. From the keyboard, ArrowDown on the last loaded option of `DepartmentSelect` loads the next page and keeps the focus in the field, so the next ArrowDown reaches the first new option; the Load more button below the list is for pointers. The hooks return the same `path`; join it with “ / ” in a custom interface.

## Values, changes and clearing

- `DepartmentFilterTree`, `useDepartmentFilter` and a filter `DepartmentSelect` share `DepartmentFilterValue`: `{ departmentIds, includeDescendants }`. Pass `value` and `onChange` to control it, or `defaultValue` alone. `onChange(value, selection)` reports both.
- `selection` is `undefined` when nothing is selected, so the list route omits the filter and the original list returns, including the user's own records in other departments. The components never send an empty `departmentIds`, which would match no rows. Clearing keeps the user's sub-department preference.
- A single `DepartmentSelect` takes `string | null` and calls `onChange(id, option)`; a multiple one takes `string[]` and calls `onChange(ids, options)`. A saved value the list has not loaded is named through the same source; one the user cannot see shows “Unavailable department”.
- A selected value is ruled out only on clear evidence: the source refuses its list, an unfiltered and complete list leaves the value out, or a successful name lookup finds no such department or returns it with `selectable: false`, a name the source grants for display only. That lookup settles a value on any page without loading the others. A name returned without `selectable` proves nothing either way. A list kept from before the select was opened again proves nothing until its new answer arrives. A value that is only on a page not yet loaded, outside the current search, still being looked up or whose lookup failed for now stays selected and is checked again on the next answer; a late answer to an earlier lookup never brings a ruled-out value back. A ruled-out value shows “Unavailable department” and is reported once through `onUnavailable(ids)`; the value itself stays with the caller. Clear it in write forms so it cannot be submitted. The server refuses it anyway, and leaves the record unchanged.
- `defaultToMain` chooses the primary assignment once while the value is empty. Clearing it afterwards is respected. Without an eligible primary the field stays empty and the server refuses an empty create.
- Leave `includeDescendants` and `onIncludeDescendantsChange` unset on create, transfer and every other write form.

## Loading, errors and refresh

Every component and hook sharing a source, record and query shares one request and one cached result in the application. A name request carries up to 500 deduplicated IDs; a tree loads pages of 100 and restarts from page one when two pages report different revisions. A search term nobody shows any more is cancelled, and a late answer for an earlier term never replaces the current list.

The cache belongs to one session and permission revision. Signing in or out, switching accounts and any permission change the server announces start from an empty cache, even when the organization revision is unchanged. A selected value is named only from what the current session, source, record and organization revision offer, so a narrowed permission shows “Unavailable department” rather than the old name or path. Results are revalidated when the window regains focus or a component opens again; the earlier result stays on screen until the answer replaces it, and `isRefreshing` stays `true` until then. A response with a different revision discards the scope's other pages and labels and asks again for the labels still shown. Call `reload()` from any hook after the application changes the organization or a write is refused.

`status` is `idle` (disabled), `loading`, `success` or `error`. `error.kind` is `forbidden` (403: results cleared, no retry), `unauthenticated` (401), `invalid` (400: fix the caller), `busy` (409 `ORGANIZATION_BUSY`) or `failed`; the components offer a retry only for the last two. A refused name request makes every label of that source and record unavailable, and a refused list also refuses that source's names. Nothing refused is requested again, not on focus, reopening, a new organization revision or after the cache dropped unused results, until `reload()` or a session or permission change. A slow, late or failed request is never taken for a refusal. An empty `success` is not a failure.

The application's own list follows the same rule: key the screen by `useAuthorizationRevision()` from `@nocobase/app-plugin-authorization/client`, so a permission change drops its rows, counts and open dialogs, and clear the rows when the list request fails.

## Contract list, form and transfer

This page uses the sources `contracts.list`, `contracts.listLabels`, `contracts.create`, `contracts.transfer` and, behind the separate administer action, `contracts.admin`. The application's own routes apply the selection and recheck writes as [Department choices](department-choices.md) describes.

```tsx
import { ApiClientError, useApiClient } from '@nocobase/app-client';
import { useAuthorizationRevision } from '@nocobase/app-plugin-authorization/client';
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

/** One page of the application's list route; the selection is omitted when cleared. */
export function useContracts(
  selection: DepartmentSelection | undefined,
  version = 0,
) {
  const api = useApiClient();
  const [state, setState] = useState<{
    page?: ContractPage;
    refused?: boolean;
  }>({});
  useEffect(() => {
    // A late answer for an earlier filter is cancelled and never shown.
    const controller = new AbortController();
    api
      .request<ContractPage>({
        path: 'sales/contracts',
        query: selection
          ? {
              departmentIds: selection.departmentIds.join(','),
              includeDescendants: String(selection.includeDescendants ?? false),
            }
          : {},
        signal: controller.signal,
      })
      .then(
        (page) => setState({ page }),
        (error: unknown) => {
          if (controller.signal.aborted) return;
          // Never leave earlier rows on screen after a failure.
          setState({
            refused: error instanceof ApiClientError && error.status === 403,
          });
        },
      );
    return () => controller.abort();
  }, [api, selection, version]);
  return state;
}

export function ContractsPage() {
  // A sign-in, account switch or permission change starts the screen afresh: no rows, counts or dialog remain.
  const revision = useAuthorizationRevision();
  return <ContractsScreen key={revision} />;
}

function ContractsScreen() {
  const api = useApiClient();
  const filter = useDepartmentFilter();
  const [version, setVersion] = useState(0);
  const { page: contracts, refused } = useContracts(filter.selection, version);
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
        {refused ? <p role='alert'>You cannot view contracts.</p> : null}
        <table>
          <tbody>
            {contracts?.data.map((row) => (
              <tr key={row.id}>
                <td>{row.title}</td>
                <td>
                  <DepartmentLabel
                    source='contracts.listLabels'
                    id={row.departmentId}
                  />
                </td>
                <td>
                  <button
                    onClick={() => {
                      // A target chosen for another contract is not carried over.
                      setTarget(null);
                      setMoving(row);
                    }}
                  >
                    Transfer
                  </button>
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
              // A target the record or permission no longer allows cannot be submitted.
              onUnavailable={() => setTarget(null)}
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
                    setTarget(null);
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

The list comes from the same `useContracts` as above, so the selection reaches the list route and clearing omits it.

```tsx
import { useAuthorizationRevision } from '@nocobase/app-plugin-authorization/client';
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
            {/* A top-level department may sit under ancestors the source does not offer: its path names them. */}
            {node.depth === 0
              ? node.department.path.join(' / ')
              : node.department.name}
          </label>
          <Branch nodes={node.children} filter={filter} />
        </li>
      ))}
    </ul>
  );
}

export function ContractsWithHooks() {
  const revision = useAuthorizationRevision();
  return <HooksScreen key={revision} />;
}

function HooksScreen() {
  const tree = useDepartmentTree('contracts.list');
  const filter = useDepartmentFilter();
  const { page, refused } = useContracts(filter.selection);
  const rows = page?.data ?? [];
  const mine = useMyDepartments('contracts.create');
  const names = useDepartmentNames(
    'contracts.listLabels',
    rows.map((row) => row.departmentId),
  );
  if (tree.error)
    return (
      <p role='alert'>
        {tree.error.kind === 'forbidden'
          ? 'You do not have access to these departments.'
          : 'Departments could not be loaded.'}
        {/* Retry only what can succeed unchanged, as the components do. */}
        {tree.error.kind === 'busy' || tree.error.kind === 'failed' ? (
          <button onClick={tree.reload}>Try again</button>
        ) : null}
      </p>
    );
  return (
    <>
      <p>Primary department: {mine.main?.path.join(' / ') ?? '—'}</p>
      <Branch nodes={tree.roots} filter={filter} />
      <label>
        <input
          type='checkbox'
          checked={filter.includeDescendants}
          onChange={(event) =>
            filter.setIncludeDescendants(event.target.checked)
          }
        />
        Include sub-departments
      </label>
      <button onClick={filter.clear}>Clear</button>
      {refused ? <p role='alert'>You cannot view contracts.</p> : null}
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

A department whose parent the source does not offer is a root with `depth` 0. Its `path` already names the ancestors; never add them as rows or choices, and never look their names up elsewhere.

## Verify

Sign in as accounts granted **All records**, **My departments** and no contract action, plus one with the separate administer action. Check that the list, its counts and labels follow each account's View policy; that the account without a grant sees the access message and no retry; that the create form defaults to the primary assignment and rejects a forged department; that transfer offers only the rule's destinations; and that only the administrator's source lists every active department. Give two departments the same name under parents the account cannot choose, on different pages of the select: the options, the chosen value, the chips and the labels show different full paths, the parents are never offered, and a parent ID sent on its own gets no name. On a source with more than 100 departments the tree loads every page once. Check the tree with the keyboard (arrows move and fold, Enter or Space selects, Home and End jump), reach a second page of the select with ArrowDown alone, and check both at a phone width.
