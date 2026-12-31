import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import type { ColumnDef } from '@tanstack/react-table';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  TABLE_VIEWS_NS,
  reconcileConfig,
  useApiTableViewStore,
  type TableViewStore,
} from '../../client/index.js';
import tableViewsLocales from '../../client/locales/index.js';
import {
  defineTableSource,
  systemViewConfig,
  type TableViewConfig,
  type TableViewSettings,
} from '../../shared/table-views.js';
import { DataTable, enUS, zhCN } from '../fixtures/data-table.js';
import {
  createTableViewsBackend,
  deviceColumns,
  devicePage,
  devices,
  deviceSource,
} from '../fixtures/table-views-backend.js';
import { DevicesTable } from '../fixtures/table-views-host.js';

const namespace = '@nocobase/table-views-test';
const namespaces = {
  [namespace]: {
    'en-US': async () => ({ default: enUS }),
    'zh-CN': async () => ({ default: zhCN }),
  },
  [TABLE_VIEWS_NS]: tableViewsLocales,
};

const config = (overrides: Partial<TableViewConfig> = {}): TableViewConfig => ({
  ...systemViewConfig(deviceColumns, {
    sort: [{ id: 'code', desc: false }],
    pageSize: 10,
  }),
  ...overrides,
});
const headers = () =>
  screen
    .getAllByRole('columnheader', { hidden: true })
    .map((header) => header.textContent?.trim());
const firstCells = () =>
  screen
    .getAllByRole('row', { hidden: true })
    .slice(1)
    .map(
      (row) =>
        within(row).getAllByRole('cell', { hidden: true })[0]!.textContent,
    );

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

/** A phone-sized viewport for `DataTable`'s media query. */
function phoneViewport(): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

/** Captures the next CSV download and answers its lines. */
function captureDownload(): () => Promise<string[]> {
  let blob: Blob | undefined;
  vi.spyOn(URL, 'createObjectURL').mockImplementation((value) => {
    blob = value as Blob;
    return 'blob:export';
  });
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  return async () => {
    await waitFor(() => expect(blob).toBeDefined());
    return (await blob!.text())
      .replace(/^\uFEFF/u, '')
      .trim()
      .split('\r\n');
  };
}

const render = (backend: ReturnType<typeof createTableViewsBackend>) =>
  renderWithApp(<DevicesTable store={backend.store} />, {
    namespace,
    namespaces,
  });
const openSettings = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(
    await screen.findByRole('button', { name: /^Table settings/u }),
  );
  return screen.findByRole('dialog', { name: 'Table settings' });
};
/** The failure toast's Retry. The test host renders toasts beside the open drawer, which hides everything else. */
const retryButton = () =>
  screen.findByRole('button', { name: 'Retry', hidden: true });
const saves = (backend: ReturnType<typeof createTableViewsBackend>) =>
  backend.calls.filter(
    (call) => call.method === 'PUT' && call.path === 'tableViewSettings',
  );

/** Hides a column in the settings drawer and closes it. */
const hideColumn = async (
  user: ReturnType<typeof userEvent.setup>,
  column: string,
) => {
  const drawer = await openSettings(user);
  await user.click(
    within(drawer).getByRole('checkbox', { name: `Show ${column}` }),
  );
  await user.keyboard('{Escape}');
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
};
const settingsButton = () =>
  screen.queryByRole('button', { name: 'Table settings' });
const spareSource = defineTableSource({
  key: 'fixture.spares',
  fields: deviceSource.fields,
});

/** Two lists of one application, one shown at a time, on the application's own store. */
function ApiLists() {
  const [spares, setSpares] = useState(false);
  const [identity, setIdentity] = useState('ann');
  const source = spares ? spareSource : deviceSource;
  return (
    <>
      <button onClick={() => setSpares(false)}>Devices</button>
      <button onClick={() => setSpares(true)}>Spares</button>
      <button onClick={() => setIdentity('lee')}>Switch person</button>
      <ApiList
        key={`${identity}:${source.key}`}
        source={source}
        identity={identity}
      />
    </>
  );
}
function ApiList(props: {
  readonly source: typeof deviceSource;
  readonly identity: string;
}) {
  return <DevicesTable store={useApiTableViewStore()} {...props} />;
}

/** Renders `ApiLists`; `answer` answers the settings request the shown list is waiting for. */
async function renderApiLists() {
  // One person's settings as the server stores them; a held save is stored only when it is released.
  let personal: TableViewSettings['personal'] = null;
  const heldSaves: (() => void)[] = [];
  let holdSaves = false;
  const saved: TableViewConfig[] = [];
  // The writes that reached the server, in the order it stored them.
  const stored: string[] = [];
  let refuseReset = false;
  const waiting: ((settings: TableViewSettings) => void)[] = [];
  const settings = vi.fn(
    () =>
      new Promise<TableViewSettings>((resolve) => {
        waiting.push(resolve);
      }),
  );
  await renderWithApp(<ApiLists />, {
    namespace,
    namespaces,
    fetch: answerApi(async ({ method, path, query, json }) => {
      if (path === 'devices')
        return devicePage({
          page: Number(query?.page),
          pageSize: Number(query?.pageSize),
          ...(query?.search ? { search: String(query.search) } : {}),
        });
      if (method === 'GET') return { data: await settings() };
      if (method === 'DELETE') {
        if (refuseReset) return new Response(null, { status: 403 });
        stored.push('reset');
        const cleared = personal;
        personal = null;
        return { data: cleared };
      }
      const body = json as { table: string; config: TableViewConfig };
      if (holdSaves)
        await new Promise<void>((resolve) => heldSaves.push(resolve));
      saved.push(body.config);
      stored.push('save');
      personal = {
        id: 'settings',
        tableKey: body.table,
        scope: 'personal',
        ownerId: 'ann',
        config: body.config,
        updatedAt: '2026-01-01T00:00:00.000Z',
      };
      return { data: personal };
    }),
  });
  return {
    settings,
    saved,
    stored,
    heldSaves,
    refuseReset: () => {
      refuseReset = true;
    },
    /** Keep the following saves waiting for `releaseSave`. */
    holdSaves: () => {
      holdSaves = true;
    },
    releaseSave: async () => {
      await waitFor(() => expect(heldSaves).toHaveLength(1));
      await act(async () => heldSaves.shift()!());
    },
    /** What the server would answer to a read made now, sent when called. */
    snapshot: () => {
      const read = personal;
      const send = waiting.shift()!;
      return () =>
        act(async () =>
          send({
            personal: read,
            tableDefault: null,
            canCustomize: true,
            canPublish: false,
          }),
        );
    },
    waiting,
    answer: async (permissions: { readonly canCustomize: boolean }) => {
      await waitFor(() => expect(waiting).toHaveLength(1));
      await act(async () =>
        waiting.shift()!({
          personal: null,
          tableDefault: null,
          canPublish: false,
          ...permissions,
        }),
      );
      await waitFor(() =>
        permissions.canCustomize
          ? expect(settingsButton()).toBeEnabled()
          : expect(settingsButton()).not.toBeInTheDocument(),
      );
    },
  };
}

describe('table settings', () => {
  it('a table without the plugin shows no table settings and asks for nothing', async () => {
    const api = vi.fn((_call: ApiCall) => new Response(null, { status: 404 }));
    const columns: ColumnDef<{ id: string }>[] = [
      { accessorKey: 'id', header: 'ID' },
    ];
    await renderWithApp(
      <DataTable columns={columns} data={[{ id: 'row-1' }]} />,
      { namespace, namespaces, fetch: answerApi(api) },
    );
    expect(screen.getByText('row-1')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /Table settings/u }),
    ).not.toBeInTheDocument();
    expect(api).not.toHaveBeenCalled();
  });

  it('the table’s own filter and search narrow the rows within the default range, for this visit only', async () => {
    const user = userEvent.setup();
    const backend = createTableViewsBackend({
      canCustomize: false,
      tableDefault: config({
        filters: [{ field: 'status', op: 'eq', value: 'repair' }],
      }),
    });
    await render(backend);
    // The default range shows as a note; without the customize grant it opens nothing and no settings are offered.
    const note = await screen.findByText(
      'Default range: Status is Under repair',
    );
    expect(note.closest('button')).toBeNull();
    expect(
      screen.queryByRole('button', { name: /Table settings/u }),
    ).not.toBeInTheDocument();
    await waitFor(() => expect(firstCells()[0]).toBe('EQ-002'));

    await user.click(screen.getByRole('button', { name: 'Filter' }));
    const form = document.querySelector<HTMLElement>(
      '[data-slot=data-table-condition-form]',
    )!;
    await user.click(within(form).getByRole('combobox', { name: 'Field' }));
    await user.click(await screen.findByRole('option', { name: 'Price' }));
    await user.click(within(form).getByRole('combobox', { name: 'Condition' }));
    await user.click(
      await screen.findByRole('option', { name: 'is at least' }),
    );
    await user.clear(within(form).getByRole('spinbutton', { name: 'Value' }));
    await user.type(
      within(form).getByRole('spinbutton', { name: 'Value' }),
      '5000',
    );
    await user.click(within(form).getByRole('button', { name: 'Add filter' }));
    expect(await screen.findByText('Price is at least 5000')).toBeVisible();
    await waitFor(() =>
      expect(
        firstCells().every((code) => {
          const device = devices.find((row) => row.code === code)!;
          return device.status === 'repair' && device.price >= 5000;
        }),
      ).toBe(true),
    );
    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'EQ-0');
    await waitFor(() =>
      expect(firstCells().every((code) => code!.startsWith('EQ-0'))).toBe(true),
    );
    await user.click(
      screen.getByRole('button', { name: 'Remove Price is at least 5000' }),
    );
    expect(
      screen.queryByText('Price is at least 5000'),
    ).not.toBeInTheDocument();
    expect(backend.calls.every(({ method }) => method === 'GET')).toBe(true);
  });

  it('changes apply at once and are saved for the person alone', async () => {
    const user = userEvent.setup();
    const backend = createTableViewsBackend();
    const hiddenColumnSave = Promise.withResolvers<void>();
    const renamedColumnSave = Promise.withResolvers<void>();
    const saveSettings = backend.store.saveSettings;
    const writes = vi.spyOn(backend.store, 'saveSettings');
    for (const response of [hiddenColumnSave, renamedColumnSave]) {
      writes.mockImplementationOnce(async (...args) => {
        const view = await saveSettings(...args);
        await response.promise;
        return view;
      });
    }
    await render(backend);
    await screen.findByText('EQ-001');
    const drawer = await openSettings(user);
    expect(
      within(drawer).getByText(
        'Only applies to you. Changes apply at once and are saved automatically.',
      ),
    ).toBeVisible();
    await user.click(
      within(drawer).getByRole('checkbox', { name: 'Show Status' }),
    );
    await waitFor(() => expect(writes).toHaveBeenCalledTimes(1));
    await user.click(
      within(drawer).getByRole('button', { name: 'Rename Code' }),
    );
    await user.type(
      within(drawer).getByRole('textbox', { name: 'Display name for Code' }),
      'Device code{Enter}',
    );
    // The earlier save must not hide the rename while its own response is pending.
    await act(async () => hiddenColumnSave.resolve());
    await waitFor(() => expect(writes).toHaveBeenCalledTimes(2));
    expect(within(drawer).getByText('Original name: Code')).toBeVisible();
    await act(async () => renamedColumnSave.resolve());
    // Reorder with the keyboard: Price moves above Name.
    const handle = within(drawer).getByRole('button', {
      name: 'Drag to reorder Price, or use the arrow keys',
    });
    handle.focus();
    await user.keyboard('{ArrowUp}{ArrowUp}');
    await waitFor(() =>
      expect(headers()).toEqual(['Device code', 'Price', 'Name', 'Purchased']),
    );

    await user.click(within(drawer).getByRole('tab', { name: 'Sort' }));
    await user.click(
      within(drawer).getByRole('button', { name: 'Descending' }),
    );
    await user.click(
      within(drawer).getByRole('tab', { name: 'Default filter' }),
    );
    await user.click(
      within(drawer).getByRole('button', { name: 'Add condition' }),
    );
    await user.type(
      within(drawer).getByRole('textbox', { name: 'Value' }),
      'EQ-04',
    );
    await user.click(within(drawer).getByRole('tab', { name: 'Display' }));
    await user.click(within(drawer).getByRole('button', { name: 'Compact' }));
    // The changes are stored as one set of settings.
    await waitFor(() =>
      expect(backend.personal()?.config.density).toBe('compact'),
    );
    const last = backend.personal()!.config;
    expect(last).toMatchObject({
      sort: [{ id: 'code', desc: true }],
      filters: [{ field: 'code', op: 'eq', value: 'EQ-04' }],
      density: 'compact',
      freezeCount: 0,
    });
    expect(last.columns.slice(0, 3)).toEqual([
      { id: 'code', visible: true, label: 'Device code' },
      { id: 'price', visible: true },
      { id: 'name', visible: true },
    ]);
    // Everything is saved already: the drawer only closes, with its × or Esc.
    expect(
      within(drawer).queryByRole('button', { name: 'Done' }),
    ).not.toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(drawer).not.toBeInTheDocument());
    expect(screen.getByText('Default range: Code is EQ-04')).toBeVisible();
    expect(
      document.querySelector('[data-slot=table-settings-dot]'),
    ).toBeInTheDocument();
  });

  it('reports saves in one toast, once each, also after the drawer closed', async () => {
    const user = userEvent.setup();
    const backend = createTableViewsBackend();
    const { toasts } = await render(backend);
    await screen.findByText('EQ-001');
    const drawer = await openSettings(user);
    await user.click(within(drawer).getByRole('tab', { name: 'Display' }));
    await user.click(within(drawer).getByRole('button', { name: 'Compact' }));
    expect(toasts()).toEqual([]);
    await waitFor(() =>
      expect(toasts()).toMatchObject([{ type: 'success', title: 'Saved' }]),
    );
    expect(within(drawer).queryByText('Saved')).not.toBeInTheDocument();
    await user.click(
      within(drawer).getByRole('button', { name: 'Comfortable' }),
    );
    await waitFor(() => expect(saves(backend)).toHaveLength(2));
    await waitFor(() => expect(toasts()).toHaveLength(1));

    // Closed before the save is sent: its failure still shows, and Retry stores the change.
    backend.loseNextResponses(1);
    await user.click(within(drawer).getByRole('button', { name: 'Standard' }));
    await user.keyboard('{Escape}');
    await waitFor(() => expect(toasts()).toMatchObject([{ type: 'error' }]));
    await user.click(await retryButton());
    const saved = await screen.findByText('Saved');
    expect(toasts()).toHaveLength(1);
    // Opening the drawer again does not repeat the last result.
    await openSettings(user);
    expect(screen.getByText('Saved')).toBe(saved);
  });

  describe.each([
    ['leaves the table for another', true],
    ['switches the same view to another table', false],
  ])('when the person %s', (_name, remount) => {
    const other = { ...deviceSource, key: 'fixture.other' };
    /** Two tables of which one shows, with a store that keeps each table's settings apart. */
    const setup = async () => {
      const first = createTableViewsBackend();
      const second = createTableViewsBackend();
      const of = (table: string) => (table === other.key ? second : first);
      const store: TableViewStore = {
        ...first.store,
        settings: (table) => of(table).store.settings(table),
        saveSettings: (table, config, op) =>
          of(table).store.saveSettings(table, config, op),
        resetSettings: (table, op) => of(table).store.resetSettings(table, op),
      };
      const writes = vi.spyOn(store, 'saveSettings');
      function Tables() {
        const [table, setTable] = useState(deviceSource);
        return (
          <>
            <button type='button' onClick={() => setTable(other)}>
              Other table
            </button>
            <button type='button' onClick={() => setTable(deviceSource)}>
              First table
            </button>
            <DevicesTable
              key={remount ? table.key : 'table'}
              store={store}
              source={table}
            />
          </>
        );
      }
      const user = userEvent.setup();
      const { toasts } = await renderWithApp(<Tables />, {
        namespace,
        namespaces,
      });
      await screen.findByText('EQ-001');
      const toggle = async (column: string) => {
        const drawer = await openSettings(user);
        await user.click(
          within(drawer).getByRole('checkbox', { name: `Show ${column}` }),
        );
        return drawer;
      };
      const close = async (drawer: HTMLElement) => {
        await user.keyboard('{Escape}');
        await waitFor(() => expect(drawer).not.toBeInTheDocument());
      };
      const switchTable = () =>
        user.click(screen.getByRole('button', { name: 'Other table' }));
      const switchBack = () =>
        user.click(screen.getByRole('button', { name: 'First table' }));
      const written = () => writes.mock.calls.map(([table]) => table);
      const shows = (
        backend: typeof first,
        column: string,
      ): boolean | undefined =>
        backend.personal()?.config.columns.find(({ id }) => id === column)
          ?.visible;
      return {
        user,
        first,
        second,
        writes,
        toasts,
        toggle,
        close,
        switchTable,
        switchBack,
        written,
        shows,
      };
    };

    it('removes the Retry of a save that failed before', async () => {
      const page = await setup();
      page.first.loseNextResponses(1);
      const drawer = await page.toggle('Price');
      const retry = await retryButton();
      await page.close(drawer);
      expect(retry).toBeInTheDocument();
      await page.switchTable();
      await waitFor(() => expect(page.toasts()).toEqual([]));
      await page.toggle('Status');
      expect(await screen.findByText('Saved')).toBeVisible();
      expect(page.written()).toEqual([deviceSource.key, other.key]);
      // The new table's settings hold its own change alone.
      expect(page.shows(page.second, 'status')).toBe(false);
      expect(page.shows(page.second, 'price')).toBe(true);
    });

    it.each(['fails', 'succeeds'])(
      'keeps the new table untouched when the old save %s afterwards',
      async (outcome) => {
        const page = await setup();
        const answer = Promise.withResolvers<void>();
        page.writes.mockImplementationOnce(async (table, config, op) => {
          await answer.promise;
          return page.first.store.saveSettings(table, config, op);
        });
        const drawer = await page.toggle('Price');
        await waitFor(() => expect(page.writes).toHaveBeenCalledTimes(1));
        await page.close(drawer);
        await page.switchTable();
        await screen.findByRole('button', { name: 'Table settings' });
        await act(async () => {
          if (outcome === 'fails') answer.reject(new Error('Network error'));
          else answer.resolve();
          await answer.promise.catch(() => {});
        });
        // No result, no Retry and no changed column on the table shown now.
        expect(page.toasts()).toEqual([]);
        expect(headers()).toContain('Price');
        expect(
          document.querySelector('[data-slot=table-settings-dot]'),
        ).not.toBeInTheDocument();
        expect(page.written()).toEqual([deviceSource.key]);

        // The new table fails, retries and saves on its own.
        page.second.loseNextResponses(1);
        await page.toggle('Status');
        await page.user.click(await retryButton());
        expect(await screen.findByText('Saved')).toBeVisible();
        expect(page.written()).toEqual([
          deviceSource.key,
          other.key,
          other.key,
        ]);
        expect(page.shows(page.second, 'status')).toBe(false);
        expect(page.shows(page.second, 'price')).toBe(true);
        expect(page.shows(page.first, 'price')).toBe(
          outcome === 'fails' ? undefined : false,
        );
      },
    );

    it('saves a change still waiting to the table it was made on', async () => {
      const page = await setup();
      const drawer = await page.toggle('Price');
      expect(page.writes).not.toHaveBeenCalled();
      await page.close(drawer);
      await page.switchTable();
      await waitFor(() => expect(page.shows(page.first, 'price')).toBe(false));
      expect(page.written()).toEqual([deviceSource.key]);
      expect(page.second.personal()).toBeNull();
    });

    it('stores a change made after coming back behind the save still under way', async () => {
      const page = await setup();
      const answer = Promise.withResolvers<void>();
      page.writes.mockImplementationOnce(async (table, config, op) => {
        await answer.promise;
        return page.first.store.saveSettings(table, config, op);
      });
      await page.close(await page.toggle('Price'));
      await waitFor(() => expect(page.writes).toHaveBeenCalledTimes(1));
      await page.switchTable();
      expect(headers()).toContain('Price');
      await page.switchBack();
      expect(headers()).not.toContain('Price');
      await page.close(await page.toggle('Status'));
      await act(async () => answer.resolve());
      expect(await screen.findByText('Saved')).toBeVisible();
      expect(page.written()).toEqual([deviceSource.key, deviceSource.key]);
      expect(page.shows(page.first, 'price')).toBe(false);
      expect(page.shows(page.first, 'status')).toBe(false);
      expect(page.second.personal()).toBeNull();
    });

    it('saves again after coming back from a save that got no answer', async () => {
      const page = await setup();
      page.first.loseNextResponses(1);
      const drawer = await page.toggle('Price');
      await retryButton();
      await page.close(drawer);
      await page.switchTable();
      await page.switchBack();
      await page.toggle('Status');
      expect(await screen.findByText('Saved')).toBeVisible();
      expect(page.shows(page.first, 'status')).toBe(false);
    });
  });

  it('keeps the application’s toasts above the drawer’s footer while it is open', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(90);
    const user = userEvent.setup();
    const view = await render(createTableViewsBackend());
    const viewport = document.createElement('div');
    viewport.dataset.slot = 'toast-viewport';
    view.container.append(viewport);
    const drawer = await openSettings(user);
    // The footer's height and a gap of 1rem.
    expect(getComputedStyle(viewport).bottom).toBe('106px');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(drawer).not.toBeInTheDocument());
    // jsdom keeps the computed style of a removed rule, so look for the rule itself.
    expect(
      [...document.querySelectorAll('style')].filter((style) =>
        style.textContent.includes('toast-viewport'),
      ),
    ).toEqual([]);
  });

  it.each([
    { name: 'before its answer is handled', handled: false, newer: false },
    { name: 'between its answer and the render', handled: true, newer: false },
    {
      name: 'between its answer and the render, with a newer change waiting',
      handled: true,
      newer: true,
    },
  ])(
    'keeps a change made while a save ends, $name, through the next edits',
    async ({ handled, newer }) => {
      const user = userEvent.setup();
      const backend = createTableViewsBackend();
      const answer = Promise.withResolvers<void>();
      const saveSettings = backend.store.saveSettings;
      const writes = vi
        .spyOn(backend.store, 'saveSettings')
        .mockImplementationOnce(async (...args) => {
          const view = await saveSettings(...args);
          await answer.promise;
          return view;
        });
      await render(backend);
      await screen.findByText('EQ-001');
      const drawer = await openSettings(user);
      const show = (column: string) =>
        within(drawer).getByRole('checkbox', { name: `Show ${column}` });
      await user.click(show('Status'));
      await waitFor(() => expect(writes).toHaveBeenCalledTimes(1));
      if (newer) await user.click(show('Price'));
      await user.click(within(drawer).getByRole('tab', { name: 'Sort' }));
      const descending = within(drawer).getByRole('button', {
        name: 'Descending',
      });

      // Outside `act`, React renders in a later task, as in a browser: microtasks alone handle the answer first.
      vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false);
      answer.resolve();
      if (handled) for (let i = 0; i < 200; i += 1) await Promise.resolve();
      descending.click();
      vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);

      await user.click(
        within(drawer).getByRole('tab', { name: 'Default filter' }),
      );
      await user.click(
        within(drawer).getByRole('button', { name: 'Add condition' }),
      );
      await user.type(
        within(drawer).getByRole('textbox', { name: 'Value' }),
        'EQ-04',
      );
      await user.click(within(drawer).getByRole('tab', { name: 'Display' }));
      await user.click(within(drawer).getByRole('button', { name: 'Compact' }));
      await waitFor(() =>
        expect(backend.personal()?.config.density).toBe('compact'),
      );
      const { columns, sort, filters } = backend.personal()!.config;
      expect(sort).toEqual([{ id: 'code', desc: true }]);
      expect(filters).toEqual([{ field: 'code', op: 'eq', value: 'EQ-04' }]);
      expect(columns.filter((c) => !c.visible).map((c) => c.id)).toEqual(
        newer ? ['status', 'price', 'location'] : ['status', 'location'],
      );
    },
  );

  it('keeps a change made after "Saved" when the table is left at once', async () => {
    const user = userEvent.setup();
    const backend = createTableViewsBackend();
    const view = await render(backend);
    await screen.findByText('EQ-001');
    const drawer = await openSettings(user);
    await user.click(within(drawer).getByRole('tab', { name: 'Display' }));
    await user.click(within(drawer).getByRole('button', { name: 'Compact' }));
    expect(await screen.findByText('Saved')).toBeVisible();
    await user.click(
      within(drawer).getByRole('button', { name: 'Comfortable' }),
    );
    view.unmount();
    await waitFor(() =>
      expect(backend.personal()?.config.density).toBe('comfortable'),
    );

    // Opening the table again shows what was stored last.
    await render(backend);
    const reopened = await openSettings(user);
    await user.click(within(reopened).getByRole('tab', { name: 'Display' }));
    expect(
      within(reopened).getByRole('button', { name: 'Comfortable' }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('opens with the saved settings, and Restore defaults goes back to the default', async () => {
    const user = userEvent.setup();
    const backend = createTableViewsBackend({
      personal: config({
        columns: [
          { id: 'name', visible: true, label: 'Device', width: 220 },
          { id: 'code', visible: true },
        ],
        freezeCount: 1,
        sort: [{ id: 'price', desc: true }],
      }),
    });
    await render(backend);
    // Columns added to the table since are shown at the end; the stored width applies.
    await waitFor(() =>
      expect(headers()).toEqual([
        'Device',
        'Code',
        'Status',
        'Price',
        'Purchased',
        'Location',
      ]),
    );
    expect(
      document.querySelector<HTMLElement>('th[data-column=name]')!.style.width,
    ).toBe('220px');
    expect(
      document.querySelector<HTMLElement>('th[data-column=name]')!.style
        .position,
    ).toBe('sticky');
    const drawer = await openSettings(user);
    await user.click(
      within(drawer).getByRole('button', { name: 'Restore defaults' }),
    );
    await waitFor(() =>
      expect(headers()).toEqual([
        'Code',
        'Name',
        'Status',
        'Price',
        'Purchased',
      ]),
    );
    expect(backend.personal()).toBeNull();
    expect(
      within(drawer).getByRole('button', { name: 'Restore defaults' }),
    ).toBeDisabled();
  });

  it('an administrator makes the settings everyone’s default and restores the table’s own', async () => {
    const user = userEvent.setup();
    const backend = createTableViewsBackend({ canPublish: true });
    await render(backend);
    const drawer = await openSettings(user);
    await user.click(
      within(drawer).getByRole('checkbox', { name: 'Show Price' }),
    );
    await user.click(
      within(drawer).getByRole('button', {
        name: 'Set as default for everyone',
      }),
    );
    const confirm = await screen.findByRole('alertdialog', {
      name: 'Make these settings the default for everyone?',
    });
    await user.click(
      within(confirm).getByRole('button', { name: 'Set as default' }),
    );
    await waitFor(() => expect(backend.tableDefault()).not.toBeNull());
    expect(
      backend.tableDefault()!.config.columns.find((c) => c.id === 'price'),
    ).toMatchObject({ visible: false });

    await within(drawer).findByRole('button', {
      name: 'Restore table default',
    });
    // One group: the person's own reset first, then what applies to everyone.
    expect(
      Array.from(
        within(drawer).getByRole('button', { name: 'Restore defaults' })
          .parentElement!.children,
        (button) => button.textContent,
      ),
    ).toEqual([
      'Restore defaults',
      'Set as default for everyone',
      'Restore table default',
    ]);
    await user.click(
      await within(drawer).findByRole('button', {
        name: 'Restore table default',
      }),
    );
    await user.click(
      within(
        await screen.findByRole('alertdialog', {
          name: 'Restore the table’s own default for everyone?',
        }),
      ).getByRole('button', { name: 'Restore' }),
    );
    await waitFor(() => expect(backend.tableDefault()).toBeNull());
  });

  it('offers no everyone default to a person without the publish grant', async () => {
    const user = userEvent.setup();
    await render(createTableViewsBackend());
    const drawer = await openSettings(user);
    expect(
      within(drawer).queryByRole('button', {
        name: 'Set as default for everyone',
      }),
    ).not.toBeInTheDocument();
    expect(
      within(drawer).queryByRole('button', { name: 'Restore table default' }),
    ).not.toBeInTheDocument();
  });

  it('retries a save whose answer was lost with the same operation key', async () => {
    const user = userEvent.setup();
    const backend = createTableViewsBackend();
    await render(backend);
    const drawer = await openSettings(user);
    backend.loseNextResponses(1);
    await user.click(
      within(drawer).getByRole('checkbox', { name: 'Show Price' }),
    );
    await user.click(await retryButton());
    expect(await screen.findByText('Saved')).toBeVisible();
    const [first, second] = saves(backend);
    expect(second!.key).toBe(first!.key);
  });

  it('exports every row the table shows, with the settings’ columns, order and names', async () => {
    const user = userEvent.setup();
    const download = captureDownload();
    const backend = createTableViewsBackend({
      maxPageSize: 4,
      personal: config({
        columns: [
          { id: 'name', visible: true, label: 'Device' },
          { id: 'code', visible: true },
          { id: 'status', visible: false },
        ],
        filters: [{ field: 'status', op: 'eq', value: 'retired' }],
        sort: [{ id: 'code', desc: true }],
      }),
    });
    await render(backend);
    const retired = devices
      .filter((row) => row.status === 'retired')
      .sort((a, b) => b.code.localeCompare(a.code));
    await waitFor(() => expect(firstCells()[0]).toBe(retired[0]!.name));
    await user.click(screen.getByRole('button', { name: 'Export' }));
    const lines = await download();
    expect(lines[0]).toBe('Device,Code,Price,Purchased,Location');
    expect(lines).toHaveLength(retired.length + 1);
    expect(
      lines[1]!.startsWith(`${retired[0]!.name},${retired[0]!.code},`),
    ).toBe(true);
  });

  it('shows phone cards with the visible columns in order, and the settings as a full-screen panel', async () => {
    phoneViewport();
    const user = userEvent.setup();
    const backend = createTableViewsBackend({
      personal: config({
        columns: [
          { id: 'status', visible: true, label: 'State' },
          { id: 'code', visible: true },
          { id: 'name', visible: false },
        ],
      }),
    });
    await renderWithApp(<DevicesTable store={backend.store} />, {
      namespace,
      namespaces,
    });
    const card = (
      await screen.findAllByText('EQ-001', { exact: true })
    )[0]!.closest('[data-slot=table-view-card]') as HTMLElement;
    expect(within(card).getByText('State')).toBeVisible();
    expect(within(card).queryByText('Name')).not.toBeInTheDocument();
    const drawer = await openSettings(user);
    expect(drawer).toHaveAttribute('data-side', 'bottom');
    expect(
      within(drawer)
        .getAllByRole('tab')
        .map((tab) => tab.textContent),
    ).toEqual(['Columns', 'Sort', 'Default filter', 'Display']);
  });

  it('shows the button at once when a list is opened again, for the same person only', async () => {
    const user = userEvent.setup();
    const { settings, answer } = await renderApiLists();
    // The first visit: the button is there but opens nothing until the permission is known.
    expect(settingsButton()).toBeVisible();
    expect(settingsButton()).toBeDisabled();
    await answer({ canCustomize: true });
    expect(settingsButton()).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Spares' }));
    expect(settingsButton()).toBeDisabled();
    await answer({ canCustomize: true });

    // Back on the first list, the settings read before apply while they are read again.
    await user.click(screen.getByRole('button', { name: 'Devices' }));
    expect(settings).toHaveBeenCalledTimes(3);
    expect(settingsButton()).toBeEnabled();
    await answer({ canCustomize: true });

    // Another person in the same tab starts from nothing.
    await user.click(screen.getByRole('button', { name: 'Switch person' }));
    expect(settingsButton()).toBeDisabled();
    await answer({ canCustomize: false });
    expect(settingsButton()).not.toBeInTheDocument();
  });

  it('hides the button once the settings say the person may not use it', async () => {
    const { answer } = await renderApiLists();
    expect(settingsButton()).toBeVisible();
    expect(settingsButton()).toBeDisabled();
    await answer({ canCustomize: false });
    expect(settingsButton()).not.toBeInTheDocument();
  });

  it('opens a list again with a change that was still being saved when it was left', async () => {
    const user = userEvent.setup();
    const { answer } = await renderApiLists();
    await answer({ canCustomize: true });
    await hideColumn(user, 'Status');
    await user.click(screen.getByRole('button', { name: 'Spares' }));
    await answer({ canCustomize: true });
    await user.click(screen.getByRole('button', { name: 'Devices' }));
    // The list's settings are still being read here.
    expect(headers()).toEqual(['Code', 'Name', 'Price', 'Purchased']);
  });

  it('keeps a change when the list is opened again before it is saved', async () => {
    const user = userEvent.setup();
    const lists = await renderApiLists();
    await lists.answer({ canCustomize: true });
    lists.holdSaves();
    await hideColumn(user, 'Status');
    await user.click(screen.getByRole('button', { name: 'Spares' }));
    await lists.answer({ canCustomize: true });
    await user.click(screen.getByRole('button', { name: 'Devices' }));
    // The change shows at once, and the settings are read only after it is stored.
    const kept = ['Code', 'Name', 'Price', 'Purchased'];
    expect(headers()).toEqual(kept);
    expect(lists.waiting).toHaveLength(0);

    // Another change made now is stored after the first one and includes it.
    await hideColumn(user, 'Price');
    await lists.releaseSave();
    await lists.releaseSave();
    expect(
      lists.saved.map((config) =>
        config.columns.filter((column) => column.visible).map(({ id }) => id),
      ),
    ).toEqual([
      ['code', 'name', 'price', 'purchasedAt'],
      ['code', 'name', 'purchasedAt'],
    ]);
    await waitFor(() => expect(lists.waiting).toHaveLength(1));
    await lists.snapshot()();
    expect(headers()).toEqual(['Code', 'Name', 'Purchased']);

    await user.click(screen.getByRole('button', { name: 'Spares' }));
    await user.click(screen.getByRole('button', { name: 'Devices' }));
    expect(headers()).toEqual(['Code', 'Name', 'Purchased']);
  });

  it.each([
    { left: false, name: 'on the same visit' },
    { left: true, name: 'after leaving the list and coming back' },
  ])(
    'restores the defaults after a change that is still being saved, $name',
    async ({ left }) => {
      const user = userEvent.setup();
      const lists = await renderApiLists();
      await lists.answer({ canCustomize: true });
      const defaults = headers();
      lists.holdSaves();
      await hideColumn(user, 'Status');
      await waitFor(() => expect(lists.heldSaves).toHaveLength(1));
      if (left) {
        await user.click(screen.getByRole('button', { name: 'Spares' }));
        await lists.answer({ canCustomize: true });
        await user.click(screen.getByRole('button', { name: 'Devices' }));
      }
      const drawer = await openSettings(user);
      const restore = within(drawer).getByRole('button', {
        name: 'Restore defaults',
      });
      await user.click(restore);
      // It waits its turn, and cannot be asked for twice meanwhile.
      expect(restore).toBeDisabled();
      expect(lists.stored).toEqual([]);

      await lists.releaseSave();
      await waitFor(() => expect(lists.stored).toEqual(['save', 'reset']));
      await waitFor(() => expect(headers()).toEqual(defaults));
      await user.keyboard('{Escape}');
      if (left) {
        await waitFor(() => expect(lists.waiting).toHaveLength(1));
        await lists.snapshot()();
        expect(headers()).toEqual(defaults);
      }
      await user.click(screen.getByRole('button', { name: 'Spares' }));
      await user.click(screen.getByRole('button', { name: 'Devices' }));
      expect(headers()).toEqual(defaults);
    },
  );

  it.each([
    { refused: false, stored: ['reset'] },
    { refused: true, stored: [] },
  ])(
    'restoring the defaults cancels a change that was not sent yet (refused: $refused)',
    async ({ refused, stored }) => {
      const user = userEvent.setup();
      const lists = await renderApiLists();
      await lists.answer({ canCustomize: true });
      const defaults = headers();
      if (refused) lists.refuseReset();
      const drawer = await openSettings(user);
      // Both clicks in one go, before the change is due to be saved.
      fireEvent.click(
        within(drawer).getByRole('checkbox', { name: 'Show Status' }),
      );
      expect(headers()).not.toEqual(defaults);
      fireEvent.click(
        within(drawer).getByRole('button', { name: 'Restore defaults' }),
      );
      await waitFor(() => expect(headers()).toEqual(defaults));
      await user.keyboard('{Escape}');
      // Leaving saves a change that still waits; there is none.
      await user.click(screen.getByRole('button', { name: 'Spares' }));
      await lists.answer({ canCustomize: true });
      expect(lists.stored).toEqual(stored);
    },
  );

  it('leaves the page of another list alone when a waiting reset finishes', async () => {
    const user = userEvent.setup();
    const lists = await renderApiLists();
    await lists.answer({ canCustomize: true });
    lists.holdSaves();
    await hideColumn(user, 'Status');
    await waitFor(() => expect(lists.heldSaves).toHaveLength(1));
    const drawer = await openSettings(user);
    await user.click(
      within(drawer).getByRole('button', { name: 'Restore defaults' }),
    );
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Spares' }));
    await lists.answer({ canCustomize: true });
    const next = screen.getByRole('button', { name: /next page/iu });
    await waitFor(() => expect(next).toBeEnabled());
    await user.click(next);
    expect(await screen.findByText('Page 2 of 5')).toBeVisible();

    await lists.releaseSave();
    await waitFor(() => expect(lists.stored).toEqual(['save', 'reset']));
    // The first list is read again only after the reset has ended; the page in the URL is still the one chosen here.
    await user.click(screen.getByRole('button', { name: 'Devices' }));
    expect(headers()).toContain('Status');
    await waitFor(() => expect(lists.waiting).toHaveLength(1));
    expect(await screen.findByText('Page 2 of 5')).toBeVisible();
  });

  it('keeps a search made while a reset waits', async () => {
    const user = userEvent.setup();
    const lists = await renderApiLists();
    await lists.answer({ canCustomize: true });
    lists.holdSaves();
    await hideColumn(user, 'Status');
    await waitFor(() => expect(lists.heldSaves).toHaveLength(1));
    const drawer = await openSettings(user);
    await user.click(
      within(drawer).getByRole('button', { name: 'Restore defaults' }),
    );
    await user.keyboard('{Escape}');
    await user.type(
      await screen.findByRole('searchbox', { name: 'Search' }),
      'EQ-04',
    );
    expect(await screen.findByText('Page 1 of 1')).toBeVisible();

    await lists.releaseSave();
    await waitFor(() => expect(headers()).toContain('Status'));
    expect(await screen.findByText('Page 1 of 1')).toBeVisible();
  });

  it('ignores settings read before a change that is stored by the time they arrive', async () => {
    const user = userEvent.setup();
    const lists = await renderApiLists();
    await lists.answer({ canCustomize: true });
    await user.click(screen.getByRole('button', { name: 'Spares' }));
    await lists.answer({ canCustomize: true });
    await user.click(screen.getByRole('button', { name: 'Devices' }));
    await waitFor(() => expect(lists.waiting).toHaveLength(1));
    const answerOldSettings = lists.snapshot();
    await hideColumn(user, 'Status');
    await waitFor(() => expect(lists.saved).toHaveLength(1));
    const kept = ['Code', 'Name', 'Price', 'Purchased'];
    await answerOldSettings();
    expect(headers()).toEqual(kept);

    // They are read again instead, and the change is still there on the next visit.
    await waitFor(() => expect(lists.waiting).toHaveLength(1));
    await lists.snapshot()();
    expect(headers()).toEqual(kept);
    await user.click(screen.getByRole('button', { name: 'Spares' }));
    await user.click(screen.getByRole('button', { name: 'Devices' }));
    expect(headers()).toEqual(kept);
  });

  it('completes stored settings against the table as it is now', () => {
    const own = config();
    const stored = config({
      columns: [
        { id: 'retiredColumn', visible: true },
        { id: 'price', visible: true },
        { id: 'code', visible: false },
      ],
    });
    const result = reconcileConfig(stored, own, deviceSource);
    expect(result.columns.map((column) => [column.id, column.visible])).toEqual(
      [
        ['price', true],
        ['code', false],
        ['name', true],
        ['status', true],
        ['purchasedAt', true],
        ['location', true],
      ],
    );
  });
});
