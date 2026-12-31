import {
  PageBreadcrumbProvider,
  usePageBreadcrumbLevels,
} from '@nocobase/app-client';
import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLocation, useNavigate } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import DatabaseExplorerPage from '../../client/pages/settings/database-explorer/index.js';
import enUS from '../../client/locales/en-US.js';
import packageMetadata from '../../package.json' with { type: 'json' };

const table = (name: string, extra: Record<string, unknown> = {}) => ({
  name,
  tableName: name,
  schema: 'main',
  kind: 'table',
  ...extra,
});
const detail = (
  name: string,
  fields: readonly Record<string, unknown>[] = [
    { name: `${name}_name`, type: 'string', nullable: true },
  ],
  extra: Record<string, unknown> = {},
) => ({
  data: {
    collection: {
      formatVersion: 1,
      name,
      collection: { kind: 'table', name, fields, ...extra },
      warnings: [],
    },
    metadata: null,
  },
});
const main = {
  name: 'main',
  isDefault: true,
  dialect: 'mysql',
  schemaManagement: 'managed',
};
const external = {
  name: 'external',
  isDefault: false,
  dialect: 'postgres',
  schemaManagement: 'external',
};
const apiError = (
  status: number,
  reason: string,
  metadata?: Record<string, unknown>,
) =>
  Response.json(
    {
      error: {
        code: status,
        reason,
        domain: 'databaseExplorer',
        message: reason,
        ...(metadata ? { metadata } : {}),
      },
    },
    { status },
  );

/** Drives the memory router the page renders under, as the browser's Back button and address bar would. */
function RouterProbe() {
  const navigate = useNavigate();
  const location = useLocation();
  return (
    <>
      <button type='button' onClick={() => void navigate(-1)}>
        history back
      </button>
      <output data-testid='location'>{location.search}</output>
    </>
  );
}

/** Shows the trail the page declares, as the shell header would render it. */
function TrailProbe() {
  const levels = usePageBreadcrumbLevels();
  return (
    <output data-testid='trail'>{levels ? JSON.stringify(levels) : ''}</output>
  );
}

function mount(
  api: (call: ApiCall) => unknown,
  route = '/settings/database-explorer',
) {
  return renderWithApp(
    <PageBreadcrumbProvider>
      <DatabaseExplorerPage />
      <RouterProbe />
      <TrailProbe />
    </PageBreadcrumbProvider>,
    {
      route,
      namespace: packageMetadata.name,
      namespaces: { [packageMetadata.name]: enUS },
      fetch: answerApi(api),
    },
  );
}

const search = () =>
  new URLSearchParams(screen.getByTestId('location').textContent ?? '');
const tableList = () => screen.getByRole('list', { name: /^Tables in / });
const trail = () =>
  JSON.parse(screen.getByTestId('trail').textContent || 'null') as
    { label: string; to?: unknown }[] | null;
/** The table links Tab stops on. */
const tabStops = () =>
  within(tableList())
    .getAllByRole('link')
    .filter((link) => link.tabIndex === 0)
    .map((link) => link.textContent);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Fails if React reported two siblings with the same key since the call. */
function watchDuplicateKeys(): () => void {
  const error = vi.spyOn(console, 'error');
  return () =>
    expect(
      error.mock.calls.filter((call) =>
        call.some((part) => String(part).includes('same key')),
      ),
    ).toEqual([]);
}

/** Reports every observed element as this wide, as a browser would for the fields panel. */
function stubPanelWidth(width: number) {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private readonly callback: ResizeObserverCallback) {}
      observe(target: Element) {
        this.callback(
          [
            {
              target,
              contentRect: { width },
            } as unknown as ResizeObserverEntry,
          ],
          this as unknown as ResizeObserver,
        );
      }
      unobserve() {}
      disconnect() {}
    },
  );
}

it('reads every page of tables, searches the whole list and shows key and reference information', async () => {
  const user = userEvent.setup();
  const tokens: (string | undefined)[] = [];
  await mount(({ path, query }) => {
    if (path.endsWith('/connections')) return { data: [main] };
    if (path.endsWith('/collections')) {
      const token = query.pageToken as string | undefined;
      tokens.push(token);
      return token === undefined
        ? { data: [table('orders')], meta: { nextPageToken: 'next' } }
        : { data: [table('customers', { title: 'Customers' })] };
    }
    if (path.endsWith('/collections/orders'))
      return detail(
        'orders',
        [
          { name: 'id', type: 'integer', nullable: false },
          { name: 'customerId', type: 'integer', nullable: false },
          { name: 'note', type: 'text' },
        ],
        {
          constraints: [
            { type: 'primary', fields: ['id'] },
            {
              type: 'foreignKey',
              fields: ['customerId'],
              references: { collection: 'customers', fields: ['id'] },
            },
          ],
        },
      );
    if (path.endsWith('/collections/customers')) return detail('customers');
    throw new Error(`Unexpected request: ${path}`);
  });

  expect(await screen.findByText('2 tables')).toBeInTheDocument();
  expect(tokens).toEqual([undefined, 'next']);
  await user.type(
    screen.getByRole('searchbox', { name: 'Search by table name or title' }),
    'cust',
  );
  expect(screen.getByText('1 matching table of 2')).toBeInTheDocument();
  expect(
    within(tableList()).queryByRole('link', { name: /orders/ }),
  ).not.toBeInTheDocument();
  expect(search().get('q')).toBe('cust');

  await user.clear(screen.getByRole('searchbox', { name: /Search by table/ }));
  await user.click(within(tableList()).getByRole('link', { name: 'orders' }));
  const fields = await screen.findByRole('table', { name: 'Fields of orders' });
  const id = within(fields).getByRole('row', { name: /^id/ });
  expect(within(id).getByText('Primary key')).toBeInTheDocument();
  expect(within(id).getByText('No')).toBeInTheDocument();
  expect(
    within(within(fields).getByRole('row', { name: /^note/ })).getByText(
      'Not reported',
    ),
  ).toBeInTheDocument();
  expect(
    within(
      within(fields).getByRole('row', { name: /^customerId/ }),
    ).queryByText('Primary key'),
  ).not.toBeInTheDocument();

  // A reference opens the referenced table in the same connection.
  await user.click(within(fields).getByRole('link', { name: 'customers' }));
  expect(
    await screen.findByRole('table', { name: 'Fields of customers' }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: 'Customers' }),
  ).toBeInTheDocument();
  expect(search().get('table')).toBe('customers');

  await user.type(
    screen.getByRole('searchbox', { name: /Search by field/ }),
    'missing',
  );
  expect(screen.getByText('No matching results')).toBeInTheDocument();
  expect(search().get('fieldQ')).toBe('missing');
});

it('restores the browsing context from the URL and follows Back', async () => {
  const user = userEvent.setup();
  await mount(({ path }) => {
    if (path.endsWith('/connections')) return { data: [main, external] };
    if (path.endsWith('external/collections'))
      return { data: [table('contacts'), table('accounts')] };
    if (path.endsWith('/contacts')) return detail('contacts');
    if (path.endsWith('/accounts')) return detail('accounts');
    throw new Error(`Unexpected request: ${path}`);
  }, '/settings/database-explorer?connection=external&table=contacts&q=c&fieldQ=name');

  expect(
    await screen.findByRole('table', { name: 'Fields of contacts' }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('combobox', { name: 'Connection' }),
  ).toHaveTextContent('external');
  expect(
    screen.getByRole('searchbox', { name: /Search by table/ }),
  ).toHaveValue('c');
  expect(
    screen.getByRole('searchbox', { name: /Search by field/ }),
  ).toHaveValue('name');
  expect(
    within(tableList()).getByRole('link', { name: 'contacts' }),
  ).toHaveAttribute('aria-current', 'true');

  await user.click(within(tableList()).getByRole('link', { name: 'accounts' }));
  expect(
    await screen.findByRole('table', { name: 'Fields of accounts' }),
  ).toBeInTheDocument();
  // Opening another table starts its own field search.
  expect(search().get('fieldQ')).toBeNull();

  await user.click(screen.getByRole('button', { name: 'history back' }));
  expect(
    await screen.findByRole('table', { name: 'Fields of contacts' }),
  ).toBeInTheDocument();
  expect(search().get('table')).toBe('contacts');
});

it('never shows a late response for a table that is no longer selected', async () => {
  const user = userEvent.setup();
  const slow = Promise.withResolvers<unknown>();
  await mount(({ path }) => {
    if (path.endsWith('/connections')) return { data: [main] };
    if (path.endsWith('/collections'))
      return { data: [table('orders'), table('customers')] };
    if (path.endsWith('/orders')) return slow.promise;
    if (path.endsWith('/customers')) return detail('customers');
    throw new Error(`Unexpected request: ${path}`);
  });
  await user.click(
    await within(
      await screen.findByRole('list', { name: /^Tables in / }),
    ).findByRole('link', { name: 'orders' }),
  );
  // While the fields load, the panel already names the table and holds its place.
  expect(screen.getByRole('heading', { name: 'orders' })).toBeInTheDocument();
  expect(
    screen.getByText('Loading').closest('[aria-busy="true"]'),
  ).not.toBeNull();
  await user.click(
    within(tableList()).getByRole('link', { name: 'customers' }),
  );
  await screen.findByRole('table', { name: 'Fields of customers' });
  await act(async () => slow.resolve(detail('orders')));
  expect(screen.queryByText('orders_name')).not.toBeInTheDocument();
  expect(screen.getByText('customers_name')).toBeInTheDocument();
});

it('clears the table selection when switching connections and ignores the old connection’s late list', async () => {
  const user = userEvent.setup();
  const slowMain = Promise.withResolvers<unknown>();
  let mainReads = 0;
  const mainPages: unknown[] = [];
  await mount(({ path, query }) => {
    if (path.endsWith('/connections')) return { data: [main, external] };
    if (path.endsWith('main/collections')) {
      mainPages.push(query?.pageToken);
      return ++mainReads === 1 ? { data: [table('orders')] } : slowMain.promise;
    }
    if (path.endsWith('external/collections'))
      return { data: [table('contacts')] };
    if (path.endsWith('/orders')) return detail('orders');
    throw new Error(`Unexpected request: ${path}`);
  });
  await user.click(
    await within(
      await screen.findByRole('list', { name: 'Tables in main' }),
    ).findByRole('link', { name: 'orders' }),
  );
  await screen.findByRole('table', { name: 'Fields of orders' });

  await user.click(screen.getByRole('combobox', { name: 'Connection' }));
  await user.click(await screen.findByRole('option', { name: /external/ }));
  expect(
    await screen.findByRole('list', { name: 'Tables in external' }),
  ).toBeInTheDocument();
  expect(search().get('table')).toBeNull();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(
    screen.getByText('Select a table to view its fields.'),
  ).toBeInTheDocument();

  // Back to main starts a new read; switching away before it settles must not let it replace the newer list.
  await user.click(screen.getByRole('button', { name: 'history back' }));
  await user.click(screen.getByRole('button', { name: 'history back' }));
  await screen.findByText('Loading');
  await user.click(screen.getByRole('combobox', { name: 'Connection' }));
  await user.click(await screen.findByRole('option', { name: /external/ }));
  await screen.findByRole('list', { name: 'Tables in external' });
  await act(async () =>
    slowMain.resolve({
      data: [table('late_table')],
      meta: { nextPageToken: 'more' },
    }),
  );
  expect(screen.queryByText('late_table')).not.toBeInTheDocument();
  // The abandoned walk stops instead of reading the rest of the old connection's tables.
  expect(mainPages).toEqual([undefined, undefined]);
});

it('keeps the tables read before a failed page and offers to load them again', async () => {
  const user = userEvent.setup();
  let failing = true;
  const firstPages: unknown[] = [];
  await mount(({ path, query }) => {
    if (path.endsWith('/connections')) return { data: [main] };
    if (path.endsWith('/collections')) {
      if (query?.pageToken === undefined) firstPages.push(query?.refresh);
      if (query?.pageToken === undefined)
        return { data: [table('orders')], meta: { nextPageToken: 'next' } };
      return failing
        ? new Response(null, { status: 500 })
        : { data: [table('customers')] };
    }
    throw new Error(`Unexpected request: ${path}`);
  });
  // The note says why loading stopped, not only that it did.
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Loading stopped after 1 table; search covers only that table. Unable to load database information',
  );
  expect(
    within(tableList()).getByRole('link', { name: 'orders' }),
  ).toBeInTheDocument();
  failing = false;
  await user.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('2 tables')).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  // Loading again asks the server for current tables rather than what it cached.
  expect(firstPages).toEqual([undefined, 'true']);
});

it('explains connections, tables and searches that have nothing to show', async () => {
  const user = userEvent.setup();
  await mount(({ path }) => {
    if (path.endsWith('/connections')) return { data: [main, external] };
    if (path.endsWith('main/collections')) return { data: [table('orders')] };
    if (path.endsWith('external/collections')) return { data: [] };
    if (path.endsWith('/orders')) return detail('orders', []);
    if (path.endsWith('/gone')) return apiError(404, 'COLLECTION_NOT_FOUND');
    throw new Error(`Unexpected request: ${path}`);
  }, '/settings/database-explorer?table=gone');
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'This table does not exist on the connection',
  );
  expect(
    screen.queryByRole('button', { name: 'Retry' }),
  ).not.toBeInTheDocument();

  await user.click(within(tableList()).getByRole('link', { name: 'orders' }));
  expect(
    await screen.findByText('This table has no fields'),
  ).toBeInTheDocument();

  await user.type(
    screen.getByRole('searchbox', { name: /Search by table/ }),
    'zzz',
  );
  expect(screen.getByText('No matching results')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(
    within(tableList()).getByRole('link', { name: 'orders' }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('searchbox', { name: /Search by table/ }),
  ).toHaveFocus();

  await user.click(screen.getByRole('combobox', { name: 'Connection' }));
  await user.click(await screen.findByRole('option', { name: /external/ }));
  expect(
    await screen.findByText('This connection has no tables'),
  ).toBeInTheDocument();
  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  expect(screen.queryByText('0 tables')).not.toBeInTheDocument();
});

it('reports a connection named in the URL that does not exist', async () => {
  await mount(({ path }) => {
    if (path.endsWith('/connections')) return { data: [main] };
    throw new Error(`Unexpected request: ${path}`);
  }, '/settings/database-explorer?connection=removed&table=orders');
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'This connection does not exist',
  );
  expect(
    screen.getByRole('combobox', { name: 'Connection' }),
  ).toHaveTextContent('Choose a connection');
});

it('offers retry for a failed or unavailable read and handles an empty connection list', async () => {
  let attempts = 0;
  let answer = (): void => undefined;
  const user = userEvent.setup();
  await mount(() =>
    ++attempts === 1
      ? apiError(503, 'CONNECTION_UNAVAILABLE')
      : new Promise((resolve) => {
          answer = () => resolve({ data: [] });
        }),
  );
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'The database is unavailable right now',
  );
  await user.click(screen.getByRole('button', { name: 'Retry' }));
  await vi.waitFor(() => expect(attempts).toBe(2));
  // The failure stays in place until the retry is answered.
  expect(screen.getByRole('alert')).toHaveTextContent(
    'The database is unavailable right now',
  );
  answer();
  expect(
    await screen.findByText('No database connections are configured'),
  ).toBeInTheDocument();
});

it('explains forbidden access without offering a retry', async () => {
  await mount(() => new Response(null, { status: 403 }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'You do not have permission to browse databases',
  );
  expect(
    screen.queryByRole('button', { name: 'Retry' }),
  ).not.toBeInTheDocument();
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
});

it('asks to sign in again when the session has expired', async () => {
  await mount(({ path }) => {
    if (path.endsWith('/connections')) return { data: [main] };
    return new Response(null, { status: 401 });
  });
  expect(await screen.findByRole('alert')).toHaveTextContent('Session expired');
  expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
    'href',
    expect.stringMatching(/\/login$/u),
  );
});

it('moves through the table list with the keyboard', async () => {
  const user = userEvent.setup();
  await mount(({ path }) => {
    if (path.endsWith('/connections')) return { data: [main] };
    if (path.endsWith('/collections'))
      return { data: [table('alpha'), table('beta'), table('gamma')] };
    if (path.endsWith('/beta')) return detail('beta');
    throw new Error(`Unexpected request: ${path}`);
  });
  await screen.findByText('3 tables');
  // The list is one Tab stop, so Tab moves past it instead of through every table.
  expect(tabStops()).toEqual(['alpha']);
  await user.click(screen.getByRole('searchbox', { name: /Search by table/ }));
  await user.keyboard('{ArrowDown}');
  expect(
    within(tableList()).getByRole('link', { name: 'alpha' }),
  ).toHaveFocus();
  await user.keyboard('{ArrowDown}');
  expect(within(tableList()).getByRole('link', { name: 'beta' })).toHaveFocus();
  await user.keyboard('{End}');
  expect(
    within(tableList()).getByRole('link', { name: 'gamma' }),
  ).toHaveFocus();
  await user.keyboard('{ArrowUp}{Enter}');
  expect(
    await screen.findByRole('table', { name: 'Fields of beta' }),
  ).toBeInTheDocument();
  expect(tabStops()).toEqual(['beta']);
  await user.click(screen.getByRole('searchbox', { name: /Search by table/ }));
  await user.tab();
  expect(within(tableList()).getByRole('link', { name: 'beta' })).toHaveFocus();
  // The next Tab leaves the list rather than visiting the other tables.
  await user.tab();
  expect(tableList()).not.toContainElement(
    document.activeElement as HTMLElement,
  );
});

it('names relation types in words, words inspection notes itself and names the open table in the trail', async () => {
  const expectNoDuplicateKeys = watchDuplicateKeys();
  const user = userEvent.setup();
  await mount(({ path }) => {
    if (path.endsWith('/connections')) return { data: [main] };
    if (path.endsWith('/collections'))
      return { data: [table('orders'), table('customers')] };
    if (path.endsWith('/orders')) {
      const response = detail('orders', [
        { name: 'id', type: 'integer', nullable: false },
        { name: 'customer', type: 'belongsTo', target: 'customers' },
      ]);
      response.data.collection.warnings = [
        {
          code: 'COLLECTION_INSPECTION_PARTIAL',
          aspect: 'checkConstraints',
          message: 'Checks are partial.',
        },
        {
          // A dialect's own explanation of the same aspect is said once, not twice.
          code: 'COLLECTION_INSPECTION_WARNING',
          aspect: 'checkConstraints',
          sourceCode: 'SQLITE_CHECK_CONSTRAINT_PARTIAL',
          message: 'Checks are parsed from SQL.',
        },
        {
          code: 'COLLECTION_INSPECTION_UNSUPPORTED',
          aspect: 'comments',
          message: 'Comments are unsupported.',
        },
        {
          code: 'COLLECTION_INSPECTION_PARTIAL',
          aspect: 'foreignKeys',
          message: 'Foreign keys are partial.',
        },
        // The wording names no aspect, so these two notes read the same.
        {
          code: 'COLLECTION_JSON_DEFAULT_INVALID',
          aspect: 'columns',
          message: 'Default of json Field "settings" is not valid JSON.',
        },
        {
          code: 'COLLECTION_JSON_DEFAULT_INVALID',
          message: 'Default of json Field "payload" is not valid JSON.',
        },
      ] as never;
      return response;
    }
    throw new Error(`Unexpected request: ${path}`);
  });
  expect(trail()).toBeNull();
  await user.click(
    await within(
      await screen.findByRole('list', { name: /^Tables in / }),
    ).findByRole('link', { name: 'orders' }),
  );
  const fields = await screen.findByRole('table', { name: 'Fields of orders' });
  expect(
    within(within(fields).getByRole('row', { name: /^customer/ })).getByText(
      'Not applicable',
    ),
  ).toBeInTheDocument();
  expect(within(fields).getByText('Many to one')).toBeInTheDocument();
  // Indexes, constraints and comments are on the page now, so notes about them are kept, in the viewer's language.
  await user.click(screen.getByText(/^5 inspection notes/));
  for (const note of [
    'Only part of the check constraints could be read.',
    'This database does not report comments.',
    'Only part of the foreign keys could be read.',
  ])
    expect(screen.getByText(note)).toBeInTheDocument();
  expect(
    screen.getAllByText(
      'A JSON field’s default is not valid JSON; it is shown as the database wrote it.',
    ),
  ).toHaveLength(2);
  expectNoDuplicateKeys();
  expect(screen.queryByText('Checks are partial.')).not.toBeInTheDocument();

  // The header's way back leads to this connection's tables, not out of the page.
  expect(trail()).toEqual([
    { label: 'System settings', to: '/settings' },
    {
      label: 'Database',
      to: {
        pathname: '/settings/database-explorer',
        search: '?connection=main',
      },
    },
    { label: 'orders' },
  ]);
});

it('shows one level at a time on a narrow screen and returns to the table it came from', async () => {
  stubPanelWidth(360);
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({
        matches: false,
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }) as unknown as MediaQueryList,
  );
  const user = userEvent.setup();
  await mount(({ path }) => {
    if (path.endsWith('/connections')) return { data: [main] };
    if (path.endsWith('/collections'))
      return { data: [table('orders'), table('customers')] };
    if (path.endsWith('/orders')) return detail('orders');
    throw new Error(`Unexpected request: ${path}`);
  });
  await user.click(
    await within(
      await screen.findByRole('list', { name: /^Tables in / }),
    ).findByRole('link', { name: 'orders' }),
  );
  // Fields stack as compact blocks instead of a wide table, naming only what applies.
  const fields = await screen.findByRole('list', { name: 'Fields of orders' });
  expect(within(fields).getByText('orders_name')).toBeInTheDocument();
  expect(within(fields).getByText('Nullable')).toBeInTheDocument();
  expect(within(fields).queryByText('References')).toBeNull();
  // The introduction gives way to the fields.
  expect(
    screen.queryByText(
      'Browse the application’s database connections, tables and fields.',
    ),
  ).not.toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'orders' })).toHaveFocus();

  await user.click(screen.getByRole('link', { name: 'All tables' }));
  expect(search().get('table')).toBeNull();
  expect(
    within(tableList()).getByRole('link', { name: 'orders' }),
  ).toHaveFocus();
});

it.each([
  ['sqlite', 'main', false],
  ['mysql', 'app', false],
  ['postgres', 'public', true],
  ['mssql', 'dbo', true],
  ['postgres', '', false],
])(
  'shows only applicable schema metadata for %s (%s)',
  async (dialect, schema, visible) => {
    await mount(({ path }) => {
      if (path.endsWith('/connections'))
        return { data: [{ ...main, dialect }] };
      if (path.endsWith('/collections'))
        return {
          data: [
            table('orders', {
              title: 'Orders',
              tableName: 'sales_orders',
              schema,
            }),
          ],
        };
      if (path.endsWith('/orders')) return detail('orders');
      throw new Error(`Unexpected request: ${path}`);
    }, '/settings/database-explorer?table=orders');

    await screen.findByRole('table', { name: 'Fields of orders' });
    const panel = screen.getByRole('region', { name: 'Orders' });
    expect(Boolean(within(panel).queryByText('Schema'))).toBe(visible);
    if (visible) expect(within(panel).getByText(schema)).toBeInTheDocument();
    expect(within(panel).getByText('sales_orders')).toBeInTheDocument();
    const link = within(tableList()).getByRole('link', { name: 'Orders' });
    expect(link).toHaveAttribute('title', 'Orders\norders · sales_orders');
    expect(link).toHaveTextContent(/^Orders$/);
  },
);

it('keeps inspection notes collapsed until requested without hiding the fields', async () => {
  const user = userEvent.setup();
  await mount(({ path }) => {
    if (path.endsWith('/connections')) return { data: [main] };
    if (path.endsWith('/collections')) return { data: [table('orders')] };
    if (path.endsWith('/orders')) {
      const result = detail('orders');
      return {
        data: {
          ...result.data,
          collection: {
            ...result.data.collection,
            warnings: [
              {
                code: 'PARTIAL',
                message: 'Native defaults could not be inspected.',
              },
            ],
          },
        },
      };
    }
    throw new Error(`Unexpected request: ${path}`);
  }, '/settings/database-explorer?table=orders');

  const trigger = await screen.findByRole('button', {
    name: '1 inspection note',
  });
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(
    screen.queryByText('Native defaults could not be inspected.'),
  ).not.toBeInTheDocument();
  await user.click(trigger);
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
  expect(
    screen.getByText('Native defaults could not be inspected.'),
  ).toBeVisible();
  expect(screen.getByRole('table', { name: 'Fields of orders' })).toBeVisible();
});

const ordersDetail = () =>
  detail(
    'orders',
    [
      {
        name: 'id',
        type: 'integer',
        nullable: false,
        autoIncrement: true,
        description: 'Primary key',
      },
      {
        name: 'orderNo',
        type: 'string',
        nullable: false,
        length: 32,
        title: 'Order number',
        description: 'Public business number',
        db: { nativeType: 'VARCHAR(32)' },
      },
      {
        name: 'status',
        type: 'enum',
        nullable: false,
        values: ['pending', 'paid', 'closed'],
        defaultValue: 'pending',
        db: { nativeType: 'VARCHAR(24)', defaultExpression: "'pending'" },
      },
      {
        name: 'total',
        type: 'decimal',
        precision: 12,
        scale: 2,
        defaultValue: 0,
      },
    ],
    {
      title: 'Orders',
      description: 'Core order table',
      db: { comment: 'Maintained by the billing team' },
      constraints: [
        { type: 'primary', fields: ['id'] },
        { type: 'unique', fields: ['orderNo'], name: 'uq_orders_order_no' },
        { type: 'check', name: 'chk_total', expression: 'total >= 0' },
      ],
      indexes: [
        {
          name: 'idx_orders_status',
          type: 'btree',
          fields: ['status'],
          db: { predicate: 'deleted_at IS NULL', partial: true },
        },
        {
          // Fields and expressions are listed apart; `db.keys` keeps the index order.
          name: 'idx_orders_code',
          fields: ['status'],
          expressions: ['lower(code)'],
          db: {
            keys: [
              { expression: 'lower(code)' },
              { field: 'status', order: 'desc' },
            ],
          },
        },
      ],
    },
  );

it('shows comments, field descriptions, attributes, indexes and constraints, and reads the physical structure only when asked', async () => {
  const expectNoDuplicateKeys = watchDuplicateKeys();
  const user = userEvent.setup();
  const paths: string[] = [];
  await mount(({ path }) => {
    paths.push(path);
    if (path.endsWith('/connections')) return { data: [main] };
    if (path.endsWith('/collections'))
      return { data: [table('orders', { title: 'Orders' })] };
    if (path.endsWith('/orders')) return ordersDetail();
    if (path.endsWith('/orders/physicalSchema'))
      return {
        data: {
          schema: {
            formatVersion: 1,
            name: 'orders',
            physical: {
              tableName: 'orders',
              schema: 'main',
              kind: 'table',
              columns: [
                {
                  columnName: 'order_no',
                  ordinalPosition: 1,
                  dataType: 'string',
                  nativeType: 'VARCHAR(32)',
                  nullable: false,
                  autoIncrement: false,
                  comment: 'Business number',
                },
                {
                  columnName: 'customer_id',
                  ordinalPosition: 2,
                  dataType: 'integer',
                  nativeType: 'INTEGER',
                  nullable: true,
                  autoIncrement: false,
                  default: { expression: '0' },
                },
              ],
              uniqueConstraints: [
                { name: 'uq_orders_order_no', columns: ['order_no'] },
              ],
              indexes: [
                {
                  name: 'idx_orders_customer',
                  keys: [{ columnName: 'customer_id' }],
                  unique: false,
                  valid: true,
                  method: 'btree',
                  // PostgreSQL reports a partial index by its predicate alone.
                  predicate: 'customer_id IS NOT NULL',
                },
                // Names need not be unique, as with indexes in different schemas.
                {
                  name: 'idx_orders_lookup',
                  keys: [{ columnName: 'order_no' }],
                  unique: false,
                },
                {
                  name: 'idx_orders_lookup',
                  keys: [{ columnName: 'customer_id' }],
                  unique: false,
                },
                {
                  name: 'uq_orders_order_no',
                  keys: [{ columnName: 'order_no' }],
                  unique: true,
                  backsConstraint: {
                    kind: 'unique',
                    name: 'uq_orders_order_no',
                  },
                },
              ],
              foreignKeys: [
                {
                  name: 'fk_orders_customer',
                  columns: ['customer_id'],
                  referencedCollection: {
                    tableName: 'customers',
                    schema: 'main',
                  },
                  referencedColumns: ['id'],
                  onDelete: 'setNull',
                  onUpdate: 'noAction',
                },
              ],
              checkConstraints: [],
              inspection: { aspects: {}, warnings: [] },
            },
          },
        },
      };
    throw new Error(`Unexpected request: ${path}`);
  }, '/settings/database-explorer?table=orders');

  const fields = await screen.findByRole('table', { name: 'Fields of orders' });
  expect(screen.getByText('Core order table')).toBeInTheDocument();
  expect(
    screen.getByText('Maintained by the billing team'),
  ).toBeInTheDocument();
  const orderNo = within(fields).getByRole('row', { name: /^orderNo/ });
  expect(
    within(orderNo).getByText('Order number · Public business number'),
  ).toBeInTheDocument();
  expect(within(orderNo).getByText('Unique')).toBeInTheDocument();
  expect(within(orderNo).getByText('Length 32')).toBeInTheDocument();
  const status = within(fields).getByRole('row', { name: /^status/ });
  expect(within(status).getByText("Default 'pending'")).toBeInTheDocument();
  expect(within(status).getByText('3 options')).toHaveAttribute(
    'title',
    'pending, paid, closed',
  );
  const total = within(fields).getByRole('row', { name: /^total/ });
  expect(within(total).getByText('Default 0')).toBeInTheDocument();
  expect(within(total).getByText('Precision 12,2')).toBeInTheDocument();
  expect(
    within(within(fields).getByRole('row', { name: /^id/ })).getByText(
      'Auto-increment',
    ),
  ).toBeInTheDocument();

  // Search covers descriptions too.
  await user.type(
    screen.getByRole('searchbox', { name: /Search by field/ }),
    'business',
  );
  expect(screen.getByText('1 matching field of 4')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Clear search' }));
  expect(
    screen.getByRole('searchbox', { name: /Search by field/ }),
  ).toHaveFocus();

  const indexes = screen.getByRole('list', { name: 'Indexes' });
  expect(within(indexes).getByText('idx_orders_status')).toBeInTheDocument();
  expect(within(indexes).getByText('btree')).toBeInTheDocument();
  expect(within(indexes).getByText('Partial')).toBeInTheDocument();
  expect(
    within(indexes).getByText('(status) WHERE deleted_at IS NULL'),
  ).toBeInTheDocument();
  expect(
    within(indexes).getByText('(lower(code), status DESC)'),
  ).toBeInTheDocument();
  const constraints = screen.getByRole('list', { name: 'Constraints' });
  expect(
    within(constraints).getByText('uq_orders_order_no'),
  ).toBeInTheDocument();
  expect(within(constraints).getByText('(orderNo)')).toBeInTheDocument();
  expect(within(constraints).getByText('total >= 0')).toBeInTheDocument();
  // Primary keys show on their field instead.
  expect(within(constraints).getAllByRole('listitem')).toHaveLength(2);

  expect(paths.some((path) => path.endsWith('/physicalSchema'))).toBe(false);
  await user.click(screen.getByRole('tab', { name: 'Physical structure' }));
  const columns = await screen.findByRole('list', { name: 'Columns' });
  expect(search().get('view')).toBe('physical');
  expect(
    within(columns).getByText('No default · Business number'),
  ).toBeInTheDocument();
  expect(within(columns).getByText('DEFAULT 0')).toBeInTheDocument();
  expect(
    within(screen.getByRole('list', { name: 'Foreign keys' })).getByText(
      'ON DELETE SET NULL · ON UPDATE NO ACTION',
    ),
  ).toBeInTheDocument();
  const physicalIndexes = screen.getByRole('list', { name: 'Indexes' });
  expect(within(physicalIndexes).getByText('Valid')).toBeInTheDocument();
  expect(within(physicalIndexes).getByText('Partial')).toBeInTheDocument();
  expect(
    within(physicalIndexes).getAllByText('idx_orders_lookup'),
  ).toHaveLength(2);
  expectNoDuplicateKeys();
  // A unique key backed by an index is still listed as a constraint, by its own name.
  const physicalConstraints = screen.getByRole('list', {
    name: 'Unique and check constraints',
  });
  expect(
    within(physicalConstraints).getByText('uq_orders_order_no'),
  ).toBeInTheDocument();
  expect(
    within(physicalConstraints).getByText('(order_no)'),
  ).toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
});

it('shows a view’s SQL read-only with a way to copy it', async () => {
  const sql = Array.from({ length: 14 }, (_, line) => `  SELECT ${line}`).join(
    '\n',
  );
  const user = userEvent.setup();
  await mount(({ path }) => {
    if (path.endsWith('/connections')) return { data: [main] };
    if (path.endsWith('/collections'))
      return { data: [table('summary', { kind: 'view' })] };
    if (path.endsWith('/summary'))
      return detail('summary', undefined, {
        kind: 'view',
        view: { asRaw: { sql } },
      });
    throw new Error(`Unexpected request: ${path}`);
  }, '/settings/database-explorer?table=summary');

  const block = await screen.findByLabelText(
    'View definition (read-only SQL)',
    { selector: 'pre' },
  );
  // Indentation stays as the database returned it.
  expect(block.textContent).toBe(sql);
  expect(screen.getByRole('button', { name: 'Copy SQL' })).toBeInTheDocument();
  const toggle = screen.getByRole('button', { name: 'Show all' });
  await user.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(toggle).toHaveTextContent('Show less');
});

it('lists the fields compactly when the panel itself is narrow, whatever the screen width', async () => {
  stubPanelWidth(480);
  await mount(({ path }) => {
    if (path.endsWith('/connections')) return { data: [main] };
    if (path.endsWith('/collections')) return { data: [table('orders')] };
    if (path.endsWith('/orders')) return detail('orders');
    throw new Error(`Unexpected request: ${path}`);
  }, '/settings/database-explorer?table=orders');

  expect(
    await screen.findByRole('list', { name: 'Fields of orders' }),
  ).toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
});

it.each([
  [
    503,
    'SCHEMA_READ_DENIED',
    'The database account is not allowed to read this schema',
    false,
  ],
  [400, 'INVALID_LIST_OPTIONS', 'The database refused this request', false],
  [
    400,
    'COLLECTION_UNRESOLVABLE',
    'This table’s stored definition does not match the database',
    false,
  ],
  [504, 'INSPECTION_TIMEOUT', 'The database did not answer in time', true],
] as const)(
  'explains %i %s and offers a retry only when it can help',
  async (status, reason, message, retry) => {
    await mount(({ path }) => {
      if (path.endsWith('/connections')) return { data: [main] };
      return apiError(status, reason);
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(Boolean(screen.queryByRole('button', { name: 'Retry' }))).toBe(
      retry,
    );
  },
);

it('rereads the list and the open table, bypassing the server’s cache, when Refresh is pressed', async () => {
  const user = userEvent.setup();
  const reads: string[] = [];
  // Refreshed reads answer only when the test releases them, each with what it is given.
  const held = new Map<string, (answer: unknown) => void>();
  await mount(async ({ path, query }) => {
    if (path.endsWith('/connections')) return { data: [main] };
    const part = path.replace(/^.*\/collections/u, '');
    reads.push(`${part}:${query?.refresh ?? ''}`);
    if (query?.refresh)
      return new Promise((answer) => held.set(part || 'list', answer));
    if (path.endsWith('/collections')) return { data: [table('orders')] };
    if (path.endsWith('/orders')) return detail('orders');
    throw new Error(`Unexpected request: ${path}`);
  }, '/settings/database-explorer?table=orders');
  await screen.findByRole('table', { name: 'Fields of orders' });
  expect(reads.toSorted()).toEqual(['/orders:', ':']);
  const refresh = screen.getByRole('button', { name: 'Refresh' });
  await vi.waitFor(() => expect(refresh).toHaveAttribute('aria-busy', 'false'));

  reads.length = 0;
  await user.click(refresh);
  await vi.waitFor(() =>
    expect(reads.toSorted()).toEqual(['/orders:true', ':true']),
  );
  expect(refresh).toHaveAttribute('aria-busy', 'true');
  // The list answers first; the open table is still being read, so another press repeats nothing.
  held.get('list')!({ data: [table('orders')] });
  await screen.findByRole('link', { name: /orders/ });
  expect(refresh).toHaveAttribute('aria-busy', 'true');
  await user.click(refresh);
  expect(reads.toSorted()).toEqual(['/orders:true', ':true']);
  // The open table's reread fails: Refresh is usable again and its error stays where it was.
  held.get('/orders')!(apiError(503, 'SERVICE_UNAVAILABLE'));
  await vi.waitFor(() => expect(refresh).toHaveAttribute('aria-busy', 'false'));
  expect(await screen.findByRole('alert')).toBeInTheDocument();

  reads.length = 0;
  held.clear();
  await user.click(refresh);
  await vi.waitFor(() =>
    expect(reads.toSorted()).toEqual(['/orders:true', ':true']),
  );
  held.get('list')!({ data: [table('orders')] });
  held.get('/orders')!(detail('orders'));
  await vi.waitFor(() => expect(refresh).toHaveAttribute('aria-busy', 'false'));
  expect(
    await screen.findByRole('table', { name: 'Fields of orders' }),
  ).toBeInTheDocument();
});

it('keeps Refresh busy until the open table’s physical structure is reread', async () => {
  const user = userEvent.setup();
  const reads: string[] = [];
  let release: (() => void) | undefined;
  await mount(async ({ path, query }) => {
    if (path.endsWith('/connections')) return { data: [main] };
    reads.push(
      `${path.replace(/^.*\/collections/u, '')}:${query?.refresh ?? ''}`,
    );
    if (path.endsWith('/collections')) return { data: [table('orders')] };
    if (path.endsWith('/orders')) return detail('orders');
    if (path.endsWith('/orders/physicalSchema')) {
      if (query?.refresh) await new Promise<void>((done) => (release = done));
      // Failing reads are enough here: what matters is when the read settles.
      return apiError(503, 'SERVICE_UNAVAILABLE');
    }
    throw new Error(`Unexpected request: ${path}`);
  }, '/settings/database-explorer?table=orders&view=physical');
  const refresh = await screen.findByRole('button', { name: 'Refresh' });
  await vi.waitFor(() => expect(refresh).toHaveAttribute('aria-busy', 'false'));

  reads.length = 0;
  await user.click(refresh);
  await vi.waitFor(() =>
    expect(reads).toContain('/orders/physicalSchema:true'),
  );
  await vi.waitFor(() => expect(reads).toHaveLength(3));
  expect(refresh).toHaveAttribute('aria-busy', 'true');
  await user.click(refresh);
  expect(reads).toHaveLength(3);
  release!();
  await vi.waitFor(() => expect(refresh).toHaveAttribute('aria-busy', 'false'));
});

it('names a table naming conflict that stops the whole list, without offering a retry', async () => {
  await mount(({ path }) => {
    if (path.endsWith('/connections')) return { data: [main] };
    return apiError(400, 'COLLECTION_UNRESOLVABLE', {
      issues: ['COLLECTION_NAME_CONFLICT'],
    });
  });
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'does not fit the connection’s naming rules',
  );
  expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
});

it('names a naming conflict as this table’s problem when the list itself loaded', async () => {
  const user = userEvent.setup();
  const conflict = () =>
    apiError(400, 'COLLECTION_UNRESOLVABLE', {
      issues: ['COLLECTION_NAME_CONFLICT'],
    });
  await mount(({ path }) => {
    if (path.endsWith('/connections')) return { data: [main] };
    if (path.endsWith('/collections'))
      return { data: [table('orderLines', { tableName: 'order_lines' })] };
    if (path.endsWith('/order_lines') || path.endsWith('/physicalSchema'))
      return conflict();
    throw new Error(`Unexpected request: ${path}`);
  }, '/settings/database-explorer?table=order_lines');

  const tableMessage =
    'This table’s name does not fit the connection’s naming rules';
  expect(await screen.findByRole('alert')).toHaveTextContent(tableMessage);
  // The list loaded, so nothing says it could not be listed.
  expect(
    within(tableList()).getByRole('link', { name: 'orderLines' }),
  ).toBeInTheDocument();
  expect(screen.queryByText(/cannot be listed/)).toBeNull();
  expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();

  await user.click(screen.getByRole('tab', { name: 'Physical structure' }));
  await vi.waitFor(() =>
    expect(screen.getByRole('alert')).toHaveTextContent(tableMessage),
  );
  expect(screen.queryByText(/cannot be listed/)).toBeNull();
  expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
});
