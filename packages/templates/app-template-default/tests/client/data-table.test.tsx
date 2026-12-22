import { renderWithApp } from '@nocobase/app-testing/client';
import type { ColumnDef, PaginationState } from '@tanstack/react-table';
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import {
  DataTable,
  DataTableColumnHeader,
  DataTableViewOptions,
  type DataTableCondition,
  type DataTableViews,
} from '../../client/components/data-table/index.js';
import enUS from '../../client/locales/en-US.js';
import zhCN from '../../client/locales/zh-CN.js';
import { dataTableBaseline } from '../fixtures/data-table-baseline.js';
const namespace = '@nocobase/datatable-test';
const namespaces = {
  [namespace]: {
    'en-US': async () => ({ default: enUS }),
    'zh-CN': async () => ({ default: zhCN }),
  },
};
type Item = { id: string; amount: number };
const rows: Item[] = Array.from({ length: 12 }, (_, amount) => ({
  id: `row-${amount}`,
  amount,
}));
const columns: ColumnDef<Item>[] = [
  { accessorKey: 'id', header: 'ID', enableHiding: false },
  {
    accessorKey: 'amount',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Amount' />
    ),
  },
];
describe('standard DataTable', () => {
  it('uses real TanStack sorting, pagination and column visibility with restoration', async () => {
    const user = userEvent.setup();
    await renderWithApp(
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        showSelectedCount={false}
        toolbar={(table) => (
          <DataTableViewOptions table={table} getColumnLabel={() => 'Amount'} />
        )}
      />,
      { namespace, namespaces },
    );
    expect(screen.getByText('Page 1 of 2')).toBeVisible();
    expect(screen.queryByText('row-10')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Go to next page' }));
    expect(screen.getByText('row-10')).toBeVisible();
    await user.click(
      screen.getByRole('button', { name: 'Go to previous page' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Amount', exact: true }),
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Desc', exact: true }),
    );
    expect(
      within(screen.getAllByRole('row')[1]!).getByText('row-11'),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'View', exact: true }));
    await user.click(
      await screen.findByRole('menuitemcheckbox', {
        name: 'Amount',
        exact: true,
      }),
    );
    expect(screen.getAllByRole('columnheader', { hidden: true })).toHaveLength(
      1,
    );
    await user.click(
      await screen.findByRole('menuitemcheckbox', {
        name: 'Amount',
        exact: true,
      }),
    );
    expect(screen.getByRole('columnheader', { name: 'Amount' })).toBeVisible();
  });
  it('preserves the server page and sort instead of applying client paging or sorting again', async () => {
    const user = userEvent.setup();
    const pageRows = rows.slice(0, 2);
    function ServerPage() {
      const [page, setPage] = useState<PaginationState>({
        pageIndex: 2,
        pageSize: 2,
      });
      return (
        <DataTable
          columns={columns}
          data={pageRows}
          manualPagination
          rowCount={12}
          paginationState={page}
          onPaginationChange={setPage}
          manualSorting
          sortingState={[{ id: 'amount', desc: true }]}
          showSelectedCount={false}
          pageSizeOptions={[2]}
        />
      );
    }
    await renderWithApp(<ServerPage />, { namespace, namespaces });
    expect(screen.getByText('Page 3 of 6')).toBeVisible();
    expect(screen.getByText('row-0')).toBeVisible();
    expect(
      within(screen.getAllByRole('row')[1]!).getByText('row-0'),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Go to next page' }));
    expect(screen.getByText('Page 4 of 6')).toBeVisible();
    expect(screen.getByText('row-0')).toBeVisible();
  });
  it('localizes successful emptiness and keeps the table headers without paging controls', async () => {
    await renderWithApp(
      <DataTable columns={columns} data={[]} showSelectedCount={false} />,
      { namespace, namespaces, locale: 'zh-CN' },
    );
    expect(screen.getByText(zhCN.listFeedback.empty)).toBeVisible();
    expect(screen.getByRole('table')).toBeVisible();
    expect(screen.getByRole('columnheader', { name: 'ID' })).toBeVisible();
    expect(
      screen.queryByText(zhCN.dataTable.noResults),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: zhCN.dataTable.nextPage }),
    ).not.toBeInTheDocument();
  });
});

type Ticket = { id: string; title: string; status: string; owner: string };
const tickets: Ticket[] = [
  { id: 't-1', title: 'Printer jam', status: 'Open', owner: 'Ada' },
  { id: 't-2', title: 'VPN down', status: 'Closed', owner: 'Lin' },
];
const ticketColumns: ColumnDef<Ticket>[] = (
  [
    ['title', 'Title'],
    ['status', 'Status'],
    ['owner', 'Owner'],
  ] as const
).map(([key, title]) => ({
  accessorKey: key,
  header: ({ column }) => (
    <DataTableColumnHeader column={column} title={title} />
  ),
}));

function ticketViews(overrides: Partial<DataTableViews> = {}): DataTableViews {
  return {
    draft: {
      columns: [
        { id: 'owner', visible: true, label: 'Assignee', width: 160 },
        { id: 'title', visible: true },
        { id: 'status', visible: false },
      ],
      freezeFirst: true,
      density: 'compact',
    },
    columns: [
      { id: 'title', label: 'Title' },
      { id: 'status', label: 'Status' },
      { id: 'owner', label: 'Owner' },
    ],
    labelOf: (id) => (id === 'owner' ? 'Assignee' : undefined),
    setColumnVisibility: vi.fn(),
    setColumnWidth: vi.fn(),
    renderToolbar: () => ({
      start: <span>Default range</span>,
      end: <button type='button'>Table settings</button>,
    }),
    ...overrides,
  };
}

describe('DataTable extension points', () => {
  it('offers no table settings, filter or column resizing without the extension props', async () => {
    await renderWithApp(
      <DataTable
        columns={ticketColumns}
        data={tickets}
        showSelectedCount={false}
      />,
      { namespace, namespaces },
    );
    expect(
      screen.getAllByRole('columnheader').map((cell) => cell.textContent),
    ).toEqual(['Title', 'Status', 'Owner']);
    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Filter' }),
    ).not.toBeInTheDocument();
    for (const cell of screen.getAllByRole('columnheader'))
      expect(cell).not.toHaveAttribute('style');
  });

  it('lays the columns out from the views draft and places its toolbar controls', async () => {
    await renderWithApp(
      <DataTable
        columns={ticketColumns}
        data={tickets}
        showSelectedCount={false}
        views={ticketViews()}
      />,
      { namespace, namespaces },
    );
    const headers = screen.getAllByRole('columnheader');
    expect(headers.map((cell) => cell.textContent)).toEqual([
      'Assignee',
      'Title',
    ]);
    // The first visible column is frozen and keeps its stored width.
    expect(headers[0]).toHaveStyle({ position: 'sticky', width: '160px' });
    expect(headers[1]).not.toHaveStyle({ position: 'sticky' });
    // Compact density tightens every body cell.
    for (const cell of screen.getAllByRole('cell'))
      expect(cell).toHaveClass('py-1');
    expect(screen.getByText('Default range')).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Table settings' }),
    ).toBeVisible();
  });

  it('reports a column hidden from its header and a resized column to the views', async () => {
    const user = userEvent.setup();
    const views = ticketViews();
    const { unmount } = await renderWithApp(
      <DataTable
        columns={ticketColumns}
        data={tickets}
        showSelectedCount={false}
        views={views}
      />,
      { namespace, namespaces },
    );
    await user.click(
      screen.getByRole('button', { name: 'Title', exact: true }),
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Hide', exact: true }),
    );
    expect(views.setColumnVisibility).toHaveBeenCalledWith({
      owner: true,
      title: false,
      status: false,
    });

    const [ownerHandle] = screen.getAllByRole('separator', {
      name: 'Drag to resize; double-click to fit the content',
    });
    fireEvent.doubleClick(ownerHandle!);
    expect(views.setColumnWidth).toHaveBeenCalledWith('owner', undefined);
    fireEvent.pointerDown(ownerHandle!, { clientX: 100 });
    fireEvent(window, new MouseEvent('pointermove', { clientX: 300 }));
    fireEvent(window, new MouseEvent('pointerup'));
    // jsdom lays nothing out, so the drag starts from a width of 0 and moves 200 pixels.
    expect(views.setColumnWidth).toHaveBeenLastCalledWith('owner', 200);
    fireEvent.pointerDown(ownerHandle!, { clientX: 100 });
    fireEvent(window, new MouseEvent('pointermove', { clientX: 400 }));
    unmount();
    fireEvent(window, new MouseEvent('pointerup'));
    expect(views.setColumnWidth).toHaveBeenCalledTimes(2);
  });

  it('offers no resize handles when the views cannot store widths', async () => {
    await renderWithApp(
      <DataTable
        columns={ticketColumns}
        data={tickets}
        showSelectedCount={false}
        views={ticketViews({ setColumnWidth: undefined })}
      />,
      { namespace, namespaces },
    );
    expect(screen.getAllByRole('columnheader')).toHaveLength(2);
    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
  });

  it('adds and removes temporary filter conditions the host keeps', async () => {
    const user = userEvent.setup();
    const changes: (readonly DataTableCondition[])[] = [];
    function Host() {
      const [value, setValue] = useState<readonly DataTableCondition[]>([]);
      return (
        <DataTable
          columns={ticketColumns}
          data={tickets}
          showSelectedCount={false}
          conditions={{
            fields: [
              {
                id: 'status',
                label: 'Status',
                type: 'enum',
                ops: ['eq', 'ne'],
                options: [
                  { value: 'open', label: 'Open' },
                  { value: 'closed', label: 'Closed' },
                ],
              },
              { id: 'title', label: 'Title', type: 'text', ops: ['contains'] },
            ],
            value,
            onChange: (next) => {
              changes.push(next);
              setValue(next);
            },
          }}
        />
      );
    }
    await renderWithApp(<Host />, { namespace, namespaces });
    await user.click(
      await screen.findByRole('button', { name: 'Filter', expanded: false }),
    );
    await user.click(await screen.findByRole('button', { name: 'Add filter' }));
    expect(changes.at(-1)).toEqual([
      { field: 'status', op: 'eq', value: 'open' },
    ]);
    const remove = await screen.findByRole('button', {
      name: 'Remove Status is Open',
    });
    await user.click(remove);
    expect(changes.at(-1)).toEqual([]);
    expect(
      screen.queryByRole('button', { name: 'Remove Status is Open' }),
    ).not.toBeInTheDocument();
  });

  it('renders the search box from searchBox', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    await renderWithApp(
      <DataTable
        columns={ticketColumns}
        data={tickets}
        showSelectedCount={false}
        searchBox={{ value: '', onSearch, label: 'Search tickets' }}
      />,
      { namespace, namespaces },
    );
    await user.type(screen.getByLabelText('Search tickets'), 'vpn{Enter}');
    expect(onSearch).toHaveBeenLastCalledWith('vpn');
  });
});

/**
 * The structure the table rendered before `views`, `conditions` and `searchBox` existed, recorded in
 * `tests/fixtures/data-table-baseline.ts` from that earlier source with the same props: elements, classes, roles,
 * ARIA state, widths and text. A table that passes none of them must keep rendering it, after the same interactions;
 * update the baseline only for a change that is meant to alter every table. It is a plain comparison, not a Vitest
 * snapshot, so it also holds when the test runs from a copy of the template.
 */
describe('DataTable without the extension props', () => {
  type Ticket = { id: string; title: string; status: string };
  const tickets: Ticket[] = Array.from({ length: 23 }, (_, index) => ({
    id: `T-${String(index + 1).padStart(2, '0')}`,
    title: `Ticket ${index + 1}`,
    status: index % 3 ? 'Open' : 'Closed',
  }));
  const ticketColumns: ColumnDef<Ticket>[] = [
    {
      accessorKey: 'id',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Code' />
      ),
    },
    {
      accessorKey: 'title',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Title' />
      ),
    },
    { accessorKey: 'status', header: 'Status' },
  ];
  // What a person sees and what assistive technology reads, independent of the DOM serializer and of the inner
  // markup of third-party controls: each element with its tag, classes, role, ARIA state, slot, table geometry and
  // own text, attributes sorted. Generated ids, `data-base-ui-*` internals and the `type="hidden"` / inline styles
  // of hidden native controls vary with the Base UI and jsdom versions an application resolves, so they are left out.
  const KEPT =
    /^(class|role|aria-(?!controls|labelledby|describedby|owns|activedescendant).*|data-slot|data-state|colspan|rowspan|type|disabled|href|scope)$/u;
  const markup = (container: HTMLElement): string => {
    const lines: string[] = [];
    const visit = (element: Element, depth: number) => {
      const hiddenControl =
        element instanceof HTMLInputElement &&
        (element.type === 'hidden' ||
          element.getAttribute('aria-hidden') === 'true');
      const attributes = [...element.attributes]
        .filter(
          (attribute) =>
            KEPT.test(attribute.name) &&
            !(
              hiddenControl &&
              attribute.name === 'type' &&
              attribute.value === 'hidden'
            ),
        )
        .map((attribute) => `${attribute.name}="${attribute.value}"`)
        .sort();
      if (
        !hiddenControl &&
        element instanceof HTMLElement &&
        element.style.width
      )
        attributes.push(`width="${element.style.width}"`);
      const text = [...element.childNodes]
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent?.trim())
        .filter(Boolean)
        .join(' ');
      lines.push(
        `${'  '.repeat(depth)}<${element.tagName.toLowerCase()}${attributes.length ? ' ' + attributes.join(' ') : ''}>${text ? ' ' + text : ''}`,
      );
      for (const child of element.children) visit(child, depth + 1);
    };
    for (const child of container.children) visit(child, 0);
    return lines.join('\n');
  };
  const phone = (matches: boolean) =>
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));

  function Tickets(props: {
    readonly data?: readonly Ticket[];
    readonly loading?: boolean;
    readonly cards?: boolean;
  }) {
    const [pagination, setPagination] = useState<PaginationState>({
      pageIndex: 0,
      pageSize: 10,
    });
    return (
      <DataTable
        columns={ticketColumns}
        data={props.data ?? tickets}
        loading={props.loading}
        getRowId={(row) => row.id}
        paginationState={pagination}
        onPaginationChange={setPagination}
        sortableColumns={['id', 'title']}
        search={<input aria-label='Search tickets' />}
        filters={<button type='button'>Status</button>}
        filterCount={1}
        filtered={props.data?.length === 0}
        onClearFilters={() => {}}
        summary={<span>23 tickets</span>}
        getColumnLabel={(column) => column.id}
        emptyMessage='No tickets'
        {...(props.cards
          ? {
              renderCard: (row) => (
                <div>
                  {row.original.id} {row.original.title}
                </div>
              ),
            }
          : {})}
      />
    );
  }

  it.each([
    ['desktop', {}],
    ['empty', { data: [] }],
    ['loading', { loading: true }],
  ] as const)('renders the %s table as before', async (name, props) => {
    phone(false);
    const { container } = await renderWithApp(<Tickets {...props} />, {
      namespace,
      namespaces,
    });
    expect(markup(container)).toBe(
      dataTableBaseline[`renders the ${name} table as before`],
    );
    vi.unstubAllGlobals();
  });

  it('renders phone cards as before', async () => {
    phone(true);
    const { container } = await renderWithApp(<Tickets cards />, {
      namespace,
      namespaces,
    });
    expect(markup(container)).toBe(
      dataTableBaseline['renders phone cards as before'],
    );
    vi.unstubAllGlobals();
  });

  it('pages, sorts and selects as before', async () => {
    phone(false);
    const user = userEvent.setup();
    const { container } = await renderWithApp(<Tickets />, {
      namespace,
      namespaces,
    });
    await user.click(screen.getByRole('button', { name: 'Go to next page' }));
    await user.click(
      screen.getByRole('button', { name: 'Title', exact: true }),
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Desc', exact: true }),
    );
    await user.keyboard('{Escape}');
    expect(markup(container)).toBe(
      dataTableBaseline['pages, sorts and selects as before'],
    );
    vi.unstubAllGlobals();
  });
});
