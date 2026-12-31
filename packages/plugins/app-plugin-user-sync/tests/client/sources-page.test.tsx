import type { ClientApplication } from '@nocobase/app-client';
import { defineClientPlugin } from '@nocobase/app-client/plugins';
import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { ServiceProvider } from '@nocobase/service-provider';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentType } from 'react';
import { Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import SourcesPage from '../../client/pages/sources/index.js';
import SourceFormPage from '../../client/pages/sources/source-form.js';
import userSync from '../../client/plugin.js';
import {
  clientUserSyncSourceTypesToken,
  type UserSyncConnectionFormProps,
} from '../../client/source-types.js';
import type {
  SettingFieldView,
  SourceDetail,
  SourceListMeta,
  SourceSummary,
  SourceTypeView,
} from '../../shared/contracts.js';

const LIST = '/settings/user-sync/sources';

const field = (
  path: string,
  label: string,
  more: Partial<SettingFieldView> = {},
): SettingFieldView => ({
  path,
  label,
  type: 'string',
  required: true,
  secret: false,
  ...more,
});

const hr: SourceTypeView = {
  type: 'hr',
  label: 'HR system',
  connectionFields: [
    field('baseUrl', 'API URL'),
    field('apiKey', 'API key', { secret: true }),
  ],
  optionFields: [],
  identityFields: [],
  supportsStandalone: true,
  supportsAuthenticator: false,
  canTest: true,
  authenticators: [],
};
const directory: SourceTypeView = {
  type: 'directory',
  label: 'Directory',
  connectionFields: [field('server', 'Server'), field('idAttribute', 'ID')],
  optionFields: [field('baseDn', 'Base DN')],
  identityFields: ['idAttribute'],
  supportsStandalone: true,
  supportsAuthenticator: true,
  canTest: true,
  authenticators: [
    { name: 'corp', label: 'Corp', enabled: true, usedBySourceId: null },
    { name: 'old', label: 'Old', enabled: false, usedBySourceId: null },
    { name: 'taken', label: 'Taken', enabled: true, usedBySourceId: 'other' },
  ],
};

const detail = (more: Partial<SourceDetail> = {}): SourceDetail => ({
  id: 's1',
  name: 'Staff',
  sourceType: 'hr',
  sourceTypeLabel: 'HR system',
  connectionMode: 'standalone',
  authenticator: null,
  authenticatorLabel: null,
  connection: { baseUrl: 'https://hr.example.com', apiKey: { set: true } },
  options: {},
  users: {
    enabled: true,
    linkByUsername: true,
    linkByEmail: true,
    createAccounts: true,
  },
  departments: {
    enabled: false,
    parentId: null,
    createDepartment: false,
    departmentName: null,
  },
  createdAt: '2026-01-01T00:00:00.000Z',
  identityLocked: false,
  version: 'v1',
  problems: [],
  ignoredCount: 0,
  ...more,
});

const summary = (more: Partial<SourceSummary> = {}): SourceSummary => ({
  id: 's1',
  name: 'Staff',
  sourceType: 'hr',
  sourceTypeLabel: 'HR system',
  connectionMode: 'standalone',
  authenticatorLabel: null,
  syncUsers: true,
  syncDepartments: false,
  problems: [],
  lastRun: null,
  ...more,
});

const refuse = (
  reason: string,
  message: string,
  metadata: Record<string, unknown> = {},
): Response =>
  Response.json(
    {
      error: {
        code: 400,
        status: 'INVALID_ARGUMENT',
        reason,
        domain: 'userSync',
        message,
        metadata,
        requestId: 'r1',
      },
    },
    { status: 400 },
  );

interface Answers {
  readonly sources?: readonly SourceSummary[];
  readonly meta?: Partial<SourceListMeta>;
  readonly source?: SourceDetail;
  readonly types?: readonly SourceTypeView[];
  readonly departmentsAvailable?: boolean;
  /** The connection form of a source plugin, for the type `directory`. */
  readonly connectionForm?: ComponentType<UserSyncConnectionFormProps>;
  /** Answers a call before the defaults do. */
  readonly answer?: (call: ApiCall) => unknown;
}

/** A source plugin with a connection form of its own. */
const sourcePlugin = (form: ComponentType<UserSyncConnectionFormProps>) =>
  defineClientPlugin({
    packageName: '@test/directory',
    serviceProviders: [
      class extends ServiceProvider<ClientApplication> {
        public readonly name: string = '@test/directory';
        public override boot(): Promise<void> {
          this.app.container.resolve(clientUserSyncSourceTypesToken).register({
            type: 'directory',
            connectionForm: () => Promise.resolve({ default: form }),
          });
          return Promise.resolve();
        }
      },
    ],
  });

async function open(
  route: string,
  {
    sources = [],
    meta,
    source = detail(),
    types = [hr, directory],
    departmentsAvailable = true,
    connectionForm,
    answer,
  }: Answers = {},
) {
  const calls: ApiCall[] = [];
  const rendered = await renderWithApp(
    <Routes>
      <Route path={LIST} element={<SourcesPage />}>
        <Route path='new' element={<SourceFormPage />} />
        <Route path=':sourceId' element={<SourceFormPage />} />
      </Route>
    </Routes>,
    {
      plugins: [
        userSync(),
        ...(connectionForm ? [sourcePlugin(connectionForm)()] : []),
      ],
      namespace: '@nocobase/app-plugin-user-sync',
      route,
      fetch: answerApi((call) => {
        calls.push(call);
        const custom = answer?.(call);
        if (custom !== undefined) return custom;
        const path = call.path.replace('userSync/', '');
        if (path === 'sources' && call.method === 'GET')
          return {
            data: sources,
            meta: {
              total: sources.length,
              page: 1,
              pageSize: 20,
              writing: null,
              storeWritable: true,
              hasSourceTypes: types.length > 0,
              ...meta,
            },
          };
        if (path === 'sourceTypes')
          return {
            data: types,
            meta: { total: types.length, departmentsAvailable },
          };
        if (path === 'parentDepartments')
          return {
            data: [
              { id: 'd1', name: 'Company', parentId: null },
              { id: 'd2', name: 'Synced', parentId: 'd1' },
            ].map((item) => ({
              ...item,
              disabledReason: item.id === 'd2' ? 'syncedBySource' : null,
            })),
          };
        if (path.endsWith('/previewDefaults')) {
          // As on the server, a connection that is not filled in yet has no base DN.
          const { authenticator, connection } = call.json as {
            authenticator?: string;
            connection?: { server?: string };
          };
          return {
            data: {
              options:
                authenticator || connection?.server
                  ? { baseDn: 'dc=corp' }
                  : {},
              secretFields: [],
            },
          };
        }
        if (path === 'sources/testConnection' || call.method === 'DELETE')
          return new Response(null, { status: 204 });
        return { data: source };
      }),
    },
  );
  return {
    ...rendered,
    calls,
    sent: (method: string, path: string) =>
      calls
        .filter(
          (call) => call.method === method && call.path === `userSync/${path}`,
        )
        .map((call) => call.json),
  };
}

const drawer = (name: string) => screen.findByRole('dialog', { name });
/** The form, once it replaced the loading drawer. */
const openForm = async (name: string) => {
  await screen.findByLabelText(/^Source name/u);
  return drawer(name);
};
const choose = async (label: string, option: string) => {
  await userEvent.click(screen.getByLabelText(new RegExp(`^${label}`, 'u')));
  await userEvent.click(await screen.findByRole('option', { name: option }));
};

/** jsdom cannot scroll. Remembers what a form scrolled to. */
const reveal = vi.fn<(this: Element) => void>();
beforeEach(() => {
  reveal.mockClear();
  Element.prototype.scrollIntoView = reveal;
});
afterEach(() => vi.unstubAllGlobals());

describe('Source list', () => {
  it('explains where sources come from while no source plugin is enabled', async () => {
    await open(LIST, { types: [] });
    await screen.findByText('No sync source available');
    expect(screen.queryByText('Add source')).toBeNull();
    expect(
      screen.getByRole('button', { name: 'View documentation' }),
    ).toHaveAttribute('target', '_blank');
  });

  it.each([1440, 390])(
    'names every problem of a source and asks before deleting it at %i px',
    async (width) => {
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query.includes('max-width') && width < 640,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
      const { sent } = await open(LIST, {
        sources: [
          summary({
            connectionMode: 'authenticator',
            authenticatorLabel: 'Corp',
            problems: ['authenticatorMissing', 'parentMissing'],
          }),
        ],
      });
      await screen.findByText('Linked authenticator - Corp');
      expect(screen.getByText('Never synced')).toBeInTheDocument();
      await userEvent.click(
        screen.getByRole('button', { name: 'Problems of Staff' }),
      );
      await screen.findByText('The authenticator has been removed');
      expect(
        screen.getByText(/The parent department was deleted/u),
      ).toBeInTheDocument();
      await userEvent.keyboard('{Escape}');

      await userEvent.click(
        screen.getByRole('button', { name: 'Actions for Staff' }),
      );
      await userEvent.click(
        await screen.findByRole('menuitem', { name: 'Delete' }),
      );
      const asked = await screen.findByRole('alertdialog');
      expect(asked).toHaveTextContent(
        'Synced users, departments and history are kept.',
      );
      expect(sent('DELETE', 'sources/s1')).toHaveLength(0);
      await userEvent.click(
        within(asked).getByRole('button', { name: 'Delete' }),
      );
      await waitFor(() => expect(sent('DELETE', 'sources/s1')).toHaveLength(1));
    },
  );

  it.each<[string, Answers, string]>([
    [
      'a problem of the source',
      { sources: [summary({ problems: ['identityChanged'] })] },
      'The external ID attribute was changed',
    ],
    [
      'another source being written',
      {
        sources: [summary()],
        meta: {
          writing: {
            runId: 'r1',
            sourceId: 's2',
            sourceName: 'Partners',
            overdue: false,
          },
        },
      },
      '"Partners" is being written',
    ],
  ])('says why a sync cannot start: %s', async (_, answers, reason) => {
    await open(LIST, answers);
    await userEvent.click(
      await screen.findByRole('button', { name: 'Actions for Staff' }),
    );
    // The reason is no second line of the item, but is still read out with it.
    const start = await screen.findByRole('menuitem', { name: 'Start sync' });
    expect(start).toHaveAttribute('aria-disabled', 'true');
    expect(start).toHaveAccessibleDescription(new RegExp(reason, 'u'));
    expect(within(start).getByText(reason, { exact: false })).not.toBeVisible();
    const shown = () =>
      screen
        .queryAllByText(reason, { exact: false })
        .filter((element) => !start.contains(element));
    expect(shown()).toHaveLength(0);
    await userEvent.hover(start);
    await waitFor(() => expect(shown()).toHaveLength(1));
  });

  it.each([true, false])(
    'opens the settings from the menu with a plain item, keeping the list as it is (can save: %s)',
    async (storeWritable) => {
      const { calls } = await open(`${LIST}?page=2&pageSize=10`, {
        sources: [summary()],
        meta: { storeWritable, total: 11, page: 2, pageSize: 10 },
      });
      await userEvent.click(
        await screen.findByRole('button', { name: 'Actions for Staff' }),
      );
      const item = await screen.findByRole('menuitem', {
        name: storeWritable ? 'Edit' : 'View',
      });
      // The style of a record's name underlines on hover and focus.
      expect(item).not.toHaveAttribute('data-slot', 'record-link');
      expect(item.className).not.toContain('underline');
      expect(item).toHaveAttribute(
        'href',
        expect.stringContaining('/sources/s1?page=2&pageSize=10'),
      );
      await userEvent.click(item);
      await openForm('Edit sync source');
      expect(calls.some(({ path }) => path === 'userSync/sources/s1')).toBe(
        true,
      );
    },
  );

  it('reads the list again silently, and says so when another part of it loads', async () => {
    const page = (names: readonly string[], writing = false) => ({
      data: names.map((name) => summary({ id: name, name })),
      meta: {
        total: names.length,
        page: 1,
        pageSize: 20,
        writing: writing
          ? {
              runId: 'r1',
              sourceId: 'Staff',
              sourceName: 'Staff',
              overdue: false,
            }
          : null,
        storeWritable: true,
        hasSourceTypes: true,
      },
    });
    let answers = Promise.resolve(page(['Staff', 'Partners'], true));
    const hold = () => {
      const held = Promise.withResolvers<ReturnType<typeof page>>();
      answers = held.promise;
      return held.resolve;
    };
    const { calls } = await open(LIST, {
      answer: ({ method, path }) =>
        method === 'GET' && path === 'userSync/sources' ? answers : undefined,
    });
    const reads = () =>
      calls.filter(
        ({ method, path }) => method === 'GET' && path === 'userSync/sources',
      ).length;
    /** Longer than it takes until loading is shown. */
    const slowly = () => new Promise((done) => setTimeout(done, 600));
    await screen.findByText('Partners');

    // By itself while a source is written.
    let release = hold();
    await waitFor(() => expect(reads()).toBe(2), { timeout: 5000 });
    await slowly();
    expect(screen.queryByRole('status')).toBeNull();
    release(page(['Staff', 'Partners', 'Interns']));
    await screen.findByText('Interns');

    // After a source was deleted.
    release = hold();
    await userEvent.click(
      screen.getByRole('button', { name: 'Actions for Partners' }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Delete' }),
    );
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Delete',
      }),
    );
    await waitFor(() => expect(reads()).toBe(3));
    await slowly();
    expect(screen.queryByRole('status', { name: 'Refreshing' })).toBeNull();
    expect(screen.getByText('Interns')).toBeInTheDocument();
    release(page(['Staff', 'Interns']));
    await waitFor(() => expect(screen.queryByText('Partners')).toBeNull());

    // Another order is another question.
    release = hold();
    await userEvent.click(screen.getByRole('button', { name: /^Source/u }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Asc' }));
    await screen.findByRole('status', { name: 'Loading' });
    release(page(['Interns', 'Staff']));
    await screen.findByText('Interns');
  }, 15_000);

  it.each([
    ['above the table', [summary()], 'Staff'],
    ['in the same place of an empty list', [], 'No sync sources yet'],
  ])('offers to add a source %s', async (_, sources, text) => {
    await open(LIST, { sources });
    await screen.findByText(text);
    const add = screen.getAllByRole('button', { name: 'Add source' });
    expect(add).toHaveLength(1);
    expect(screen.getByRole('tabpanel')).toContainElement(add[0]!);
    expect(
      add[0]!.compareDocumentPosition(screen.getByText(text)) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Refresh' })).toBeNull();
  });

  it('offers no change while the application cannot save settings', async () => {
    await open(LIST, {
      sources: [summary()],
      meta: { storeWritable: false },
    });
    await screen.findByText(/This application cannot save settings, so/u);
    expect(screen.getByRole('button', { name: 'Add source' })).toBeDisabled();
  });
});

describe('Source form', () => {
  it('adds a source after a test that names what is wrong', async () => {
    const { sent } = await open(`${LIST}/new`, {
      answer: ({ path, json }) =>
        path.endsWith('testConnection') &&
        JSON.stringify(json).includes('wrong')
          ? refuse('USER_SYNC_CONNECTION_FAILED', 'The key was refused.')
          : undefined,
    });
    const form = await openForm('Add sync source');
    const save = within(form).getByRole('button', { name: 'Save only' });
    await userEvent.click(save);
    // Nothing is sent while a setting is missing, and the first one is where to go on.
    await waitFor(() =>
      expect(screen.getByLabelText(/^Source name/u)).toHaveFocus(),
    );
    await userEvent.type(screen.getByLabelText(/^Source name/u), 'Staff');
    await choose('Source type', 'HR system');
    expect(within(form).queryByText('Connection mode')).toBeNull();
    await userEvent.type(
      screen.getByLabelText(/^API URL/u),
      'https://hr.example.com',
    );
    const key = screen.getByLabelText(/^API key/u);
    expect(key).toHaveAttribute('type', 'password');
    await userEvent.type(key, 'wrong');
    const test = screen.getByRole('button', { name: 'Test connection' });
    await userEvent.click(test);
    await screen.findByText('The key was refused.');
    // Beside the button, where it is also announced.
    expect(test.nextElementSibling).toHaveAttribute('role', 'status');
    expect(test.nextElementSibling).toHaveTextContent('The key was refused.');
    await userEvent.clear(key);
    expect(screen.queryByText('The key was refused.')).toBeNull();
    await userEvent.type(key, 'right');
    await userEvent.click(
      screen.getByRole('button', { name: 'Test connection' }),
    );
    await screen.findByText('Connection succeeded');
    expect(sent('POST', 'sources')).toEqual([]);

    await userEvent.click(save);
    await waitFor(() =>
      expect(sent('POST', 'sources')).toMatchObject([
        {
          name: 'Staff',
          sourceType: 'hr',
          connectionMode: 'standalone',
          connection: { baseUrl: 'https://hr.example.com', apiKey: 'right' },
        },
      ]),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('links an authenticator no other source uses, with the scope it starts with', async () => {
    const { sent } = await open(`${LIST}/new`);
    await openForm('Add sync source');
    await userEvent.type(screen.getByLabelText(/^Source name/u), 'Corp');
    await choose('Source type', 'Directory');
    await userEvent.click(screen.getByLabelText(/^Authenticator/u));
    expect(
      (await screen.findAllByRole('option')).map((item) => item.textContent),
    ).toEqual(['Corp', 'Old (disabled)', 'TakenUsed by another source']);
    expect(screen.getByRole('option', { name: /^Taken/u })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await userEvent.click(screen.getByRole('option', { name: 'Corp' }));
    await waitFor(() =>
      expect(screen.getByLabelText(/^Base DN/u)).toHaveValue('dc=corp'),
    );

    // The department of the source itself cannot be its parent.
    await userEvent.click(
      screen.getByRole('button', { name: /^Parent department/u }),
    );
    const picker = await drawer('Choose a parent department');
    expect(
      within(picker).getByRole('radio', { name: /^Synced/u }),
    ).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(
      within(picker).getByRole('radio', { name: 'Company' }),
    );
    await userEvent.click(
      within(picker).getByRole('button', { name: 'Confirm' }),
    );
    await userEvent.click(
      screen.getByRole('switch', { name: 'Create a department' }),
    );
    expect(screen.getByLabelText(/^Department name/u)).toHaveValue('Corp');
    await userEvent.click(screen.getByRole('button', { name: 'Save only' }));
    await waitFor(() =>
      expect(sent('POST', 'sources')).toMatchObject([
        {
          connectionMode: 'authenticator',
          authenticator: 'corp',
          options: { baseDn: 'dc=corp' },
          departments: {
            enabled: true,
            parentId: 'd1',
            createDepartment: true,
            departmentName: 'Corp',
          },
        },
      ]),
    );
  });

  const free = {
    name: 'corp',
    label: 'Corp',
    enabled: true,
    usedBySourceId: null,
  };
  const used = { ...free, name: 'hq', label: 'HQ', usedBySourceId: 's9' };
  it.each([
    { state: 'none', authenticators: [], options: null },
    { state: 'a free one', authenticators: [free], options: ['Corp'] },
    {
      state: 'a free and a used one',
      authenticators: [free, used],
      options: ['Corp', 'HQUsed by source "Head office"'],
    },
    {
      state: 'only used ones',
      authenticators: [used],
      options: ['HQUsed by source "Head office"'],
    },
  ])(
    'always shows the authenticators and what to do without one: $state',
    async ({ authenticators, options }) => {
      await open(`${LIST}/new`, {
        sources: [summary({ id: 's9', name: 'Head office' })],
        types: [{ ...directory, authenticators }],
      });
      await openForm('Add sync source');
      const select = screen.getByRole('combobox', { name: /^Authenticator/u });
      const hint = 'Add one in Authentication first, or choose Standalone.';
      if (authenticators.includes(free)) {
        expect(select).toHaveTextContent('Choose an authenticator');
        expect(screen.queryByText(hint)).toBeNull();
      } else {
        expect(select).toHaveTextContent('No authenticator available');
        expect(select).toHaveAccessibleDescription(hint);
        expect(
          screen.getByRole('button', { name: 'Go to Authentication' }),
        ).toHaveAttribute('target', '_blank');
      }
      if (!options) return expect(select).toBeDisabled();
      await userEvent.click(select);
      await waitFor(() =>
        expect(
          screen.getAllByRole('option').map((item) => item.textContent),
        ).toEqual(options),
      );
      for (const item of screen.getAllByRole('option'))
        expect(item.getAttribute('aria-disabled') === 'true').toBe(
          !!item.textContent?.includes('Used by'),
        );
    },
  );

  it('offers an authenticator added in another tab on return', async () => {
    let authenticators: SourceTypeView['authenticators'] = [];
    await open(`${LIST}/new`, {
      answer: ({ path }) =>
        path === 'userSync/sourceTypes'
          ? {
              data: [{ ...directory, authenticators }],
              meta: { total: 1, departmentsAvailable: true },
            }
          : undefined,
    });
    await openForm('Add sync source');
    const select = screen.getByRole('combobox', { name: /^Authenticator/u });
    expect(select).toBeDisabled();
    authenticators = [free];
    document.dispatchEvent(new Event('visibilitychange'));
    await waitFor(() => expect(select).toBeEnabled());
    await choose('Authenticator', 'Corp');
    expect(select).toHaveTextContent('Corp');
  });

  it('leaves the connection to the form of the source plugin, with what is wrong and what is fixed', async () => {
    const props: { latest?: UserSyncConnectionFormProps } = {};
    const { sent } = await open(`${LIST}/s1`, {
      connectionForm: function Form(given) {
        props.latest = given;
        return (
          <input
            aria-label='Server'
            aria-invalid={given.problems.server ? true : undefined}
            value={String(given.value.server ?? '')}
            onChange={(event) =>
              given.onChange({ ...given.value, server: event.target.value })
            }
          />
        );
      },
      source: detail({
        sourceType: 'directory',
        identityLocked: true,
        connection: { server: 'a', idAttribute: 'uuid' },
        options: { baseDn: 'dc=corp' },
      }),
      answer: ({ method }) =>
        method === 'PATCH'
          ? refuse('USER_SYNC_SOURCE_INVALID', 'Two problems.', {
              fields: ['connection.server', 'connection.idAttribute'],
            })
          : undefined,
    });
    await openForm('Edit sync source');
    const server = await screen.findByLabelText('Server');
    expect(props.latest).toMatchObject({
      fields: directory.connectionFields,
      problems: {},
      savedSecrets: [],
      lockedFields: { idAttribute: expect.any(String) },
    });
    await userEvent.type(server, 'b');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(Object.keys(props.latest!.problems)).toEqual([
        'server',
        'idAttribute',
      ]),
    );
    expect(sent('PATCH', 'sources/s1')).toMatchObject([
      { connection: { server: 'ab', idAttribute: 'uuid' } },
    ]);
    // Only what was changed is answered.
    await userEvent.type(server, 'c');
    expect(Object.keys(props.latest!.problems)).toEqual(['idAttribute']);
  });

  it('shows and requires an option for users only while they are synced', async () => {
    const { sent } = await open(`${LIST}/new`, {
      types: [
        {
          ...directory,
          supportsAuthenticator: false,
          optionFields: [
            field('baseDn', 'Base DN'),
            field('userFilter', 'User filter', { onlyFor: 'users' }),
          ],
        },
      ],
    });
    await openForm('Add sync source');
    await userEvent.type(screen.getByLabelText(/^Source name/u), 'Corp');
    if (!screen.queryByLabelText(/^Server/u))
      await choose('Source type', 'Directory');
    const baseDn = screen.getByLabelText(/^Base DN/u);
    await userEvent.click(screen.getByRole('button', { name: 'Save only' }));
    expect(baseDn).toBeInvalid();
    await userEvent.type(screen.getByLabelText(/^Server/u), 'a');
    await userEvent.type(screen.getByLabelText(/^ID/u), 'uuid');
    // The connection fills it in, which also answers what was wrong with it.
    await waitFor(() => expect(baseDn).toHaveValue('dc=corp'));
    expect(baseDn).toBeValid();
    expect(screen.getByLabelText(/^User filter/u)).toBeRequired();
    await userEvent.click(screen.getByRole('button', { name: 'Save only' }));
    expect(sent('POST', 'sources')).toEqual([]);
    await userEvent.click(screen.getByRole('switch', { name: 'Sync users' }));
    expect(screen.queryByLabelText(/^User filter/u)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Save only' }));
    await waitFor(() =>
      expect(sent('POST', 'sources')).toMatchObject([
        { options: { baseDn: 'dc=corp' }, users: { enabled: false } },
      ]),
    );
  });

  it.each([
    { linkByUsername: false, linkByEmail: false, createAccounts: true },
    { linkByUsername: false, linkByEmail: true, createAccounts: false },
  ])(
    'creates accounts once users are synced again only without a way of linking: %o',
    async (saved) => {
      const { sent } = await open(`${LIST}/s1`, {
        source: detail({
          users: { ...saved, enabled: false, createAccounts: false },
          departments: { ...detail().departments, enabled: true },
        }),
      });
      await openForm('Edit sync source');
      await userEvent.click(screen.getByRole('switch', { name: 'Sync users' }));
      const create = screen.getByRole('switch', {
        name: 'Create accounts for new users',
      });
      expect(create.getAttribute('aria-checked')).toBe(
        String(saved.createAccounts),
      );
      expect(create.getAttribute('aria-disabled') === 'true').toBe(
        !saved.linkByEmail,
      );
      await userEvent.click(screen.getByRole('button', { name: 'Save' }));
      await waitFor(() =>
        expect(sent('PATCH', 'sources/s1')).toMatchObject([
          { users: { ...saved, enabled: true } },
        ]),
      );
    },
  );

  it('leaves the options for users alone while they are not synced', async () => {
    const users = {
      enabled: false,
      linkByUsername: false,
      linkByEmail: false,
      createAccounts: false,
    };
    const { sent } = await open(`${LIST}/s1`, {
      source: detail({
        users,
        departments: { ...detail().departments, enabled: true },
      }),
    });
    await openForm('Edit sync source');
    await userEvent.type(screen.getByLabelText(/^Source name/u), ' 2');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(sent('PATCH', 'sources/s1')).toMatchObject([{ users }]),
    );
  });

  it('keeps creating accounts on while no way of linking is', async () => {
    await open(`${LIST}/s1`);
    await openForm('Edit sync source');
    const create = screen.getByRole('switch', {
      name: 'Create accounts for new users',
    });
    await userEvent.click(create);
    await userEvent.click(
      screen.getByRole('switch', { name: 'Link users by username' }),
    );
    expect(create).not.toBeChecked();
    await userEvent.click(
      screen.getByRole('switch', { name: 'Link users by email' }),
    );
    expect(create).toBeChecked();
    expect(create).toHaveAttribute('aria-disabled', 'true');
  });

  it.each(['HR system', 'Directory'])(
    'saves and starts a source that only syncs departments, once: %s',
    async (type) => {
      let answerSave = (_: unknown): void => {};
      const { sent } = await open(`${LIST}/new`, {
        answer: ({ method, path }) =>
          method === 'POST' && path === 'userSync/sources'
            ? new Promise((resolve) => {
                answerSave = resolve;
              })
            : undefined,
      });
      const form = await openForm('Add sync source');
      await userEvent.type(screen.getByLabelText(/^Source name/u), 'Staff');
      await choose('Source type', type);
      if (type === 'Directory') {
        await choose('Authenticator', 'Corp');
        await waitFor(() =>
          expect(screen.getByLabelText(/^Base DN/u)).toHaveValue('dc=corp'),
        );
      } else {
        await userEvent.type(
          screen.getByLabelText(/^API URL/u),
          'https://hr.example.com',
        );
        await userEvent.type(screen.getByLabelText(/^API key/u), 'right');
      }
      const start = within(form).getByRole('button', {
        name: 'Save and start sync',
      });
      const departments = screen.getByRole('switch', {
        name: 'Sync departments',
      });
      await userEvent.click(screen.getByRole('switch', { name: 'Sync users' }));
      expect(start).toBeEnabled();
      await userEvent.click(departments);
      expect(start).toBeDisabled();
      await userEvent.click(departments);

      await userEvent.dblClick(start);
      expect(start).toBeDisabled();
      expect(sent('POST', 'sources')).toMatchObject([
        { users: { enabled: false }, departments: { enabled: true } },
      ]);
      answerSave({ data: detail() });
      // The page of the sync takes the place of the form.
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(sent('POST', 'sources')).toHaveLength(1);
    },
  );

  it('keeps a saved secret, and asks for it where the server needs it again', async () => {
    let refused = false;
    const { sent } = await open(`${LIST}/s1`, {
      answer: ({ method }) => {
        if (method !== 'PATCH' || refused) return undefined;
        refused = true;
        return refuse('USER_SYNC_SECRET_REQUIRED', 'Enter it again.', {
          fields: ['connection.apiKey'],
        });
      },
    });
    await openForm('Edit sync source');
    const save = screen.getByRole('button', { name: 'Save' });
    expect(save).toBeDisabled();
    const key = screen.getByLabelText(/^API key/u);
    expect(key).toHaveValue('');
    expect(key).toHaveAttribute(
      'placeholder',
      'Already set. Leave empty to keep it.',
    );
    const url = screen.getByLabelText(/^API URL/u);
    await userEvent.clear(url);
    await userEvent.type(url, 'https://new.example.com');
    await userEvent.click(save);
    await screen.findByText('Enter it again.');
    await waitFor(() => expect(key).toHaveFocus());
    expect(key).not.toHaveAttribute('placeholder');
    await userEvent.type(key, 'secret');
    await userEvent.click(save);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const [first, second] = sent('PATCH', 'sources/s1') as {
      connection: Record<string, unknown>;
    }[];
    expect(first).toMatchObject({ version: 'v1' });
    expect(first!.connection.apiKey).not.toBeTypeOf('string');
    expect(second!.connection).toEqual({
      baseUrl: 'https://new.example.com',
      apiKey: 'secret',
    });
  });

  it('shows that the name of the department to create is taken, below the last field', async () => {
    const departments = {
      enabled: true,
      parentId: 'd1',
      createDepartment: true,
      departmentName: 'Plant',
    };
    await open(`${LIST}/s1`, {
      source: detail({ departments }),
      answer: ({ method }) =>
        method === 'PATCH'
          ? refuse('USER_SYNC_DEPARTMENT_NAME_TAKEN', 'Name taken.', {
              path: 'departments.departmentName',
            })
          : undefined,
    });
    await openForm('Edit sync source');
    const name = screen.getByLabelText(/^Department name/u);
    await userEvent.type(name, ' 2');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    const message = await screen.findByText('Name taken.');
    await waitFor(() => expect(name).toHaveFocus());
    expect(reveal.mock.contexts).toEqual([
      expect.toSatisfy((shown: Element) => shown.contains(message)),
    ]);
    expect(name).toHaveValue('Plant 2');
  });

  it('says at the top what is wrong with a setting the form does not show', async () => {
    // The form can be scrolled to its end, where departments are.
    await open(`${LIST}/s1`, {
      answer: ({ method }) =>
        method === 'PATCH'
          ? refuse('USER_SYNC_SOURCE_INVALID', 'The name is not valid.', {
              path: 'departments.departmentName',
            })
          : undefined,
    });
    await openForm('Edit sync source');
    await userEvent.type(screen.getByLabelText(/^Source name/u), ' 2');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The name is not valid.',
    );
    expect(reveal).toHaveBeenCalledOnce();
  });

  it('has nothing to save or discard back at the saved authenticator', async () => {
    const { sent } = await open(`${LIST}/s1`, {
      source: detail({
        sourceType: 'directory',
        connectionMode: 'authenticator',
        authenticator: 'corp',
        authenticatorLabel: 'Corp',
        connection: {},
        options: { baseDn: 'ou=staff,dc=corp' },
      }),
      answer: ({ path }) =>
        path.endsWith('/previewDefaults')
          ? { data: { options: { baseDn: 'dc=old' }, secretFields: [] } }
          : undefined,
    });
    await openForm('Edit sync source');
    const dn = screen.getByLabelText(/^Base DN/u);
    await choose('Authenticator', 'Old (disabled)');
    await waitFor(() => expect(dn).toHaveValue('dc=old'));
    await choose('Authenticator', 'Corp');
    expect(dn).toHaveValue('ou=staff,dc=corp');
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(sent('PATCH', 'sources/s1')).toEqual([]);
  });

  it('does not confirm a saved parent that can no longer be chosen', async () => {
    await open(`${LIST}/s1`, {
      source: detail({
        departments: {
          ...detail().departments,
          enabled: true,
          parentId: 'd2',
        },
      }),
    });
    await openForm('Edit sync source');
    const clear = screen.getByRole('button', {
      name: 'Clear the parent department',
    });
    await userEvent.hover(clear);
    expect(
      await screen.findByText('Clear the parent department'),
    ).toBeInTheDocument();
    await userEvent.unhover(clear);
    await userEvent.click(
      await screen.findByRole('button', { name: /^Parent department/u }),
    );
    const picker = await drawer('Choose a parent department');
    await within(picker).findByRole('radio', { name: /^Synced/u });
    expect(
      within(picker).getByRole('button', { name: 'Confirm' }),
    ).toBeDisabled();
  });

  it('fixes the directory once data was written, and nothing else', async () => {
    await open(`${LIST}/s1`, {
      source: detail({
        sourceType: 'directory',
        connection: { server: 'ldaps://one', idAttribute: 'objectGUID' },
        options: { baseDn: 'dc=corp' },
        identityLocked: true,
      }),
    });
    await openForm('Edit sync source');
    for (const radio of screen.getAllByRole('radio'))
      expect(radio).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByLabelText(/^ID/u)).toBeDisabled();
    expect(screen.getByLabelText(/^Server/u)).toBeEnabled();
    expect(screen.getByLabelText(/^Base DN/u)).toBeEnabled();
  });

  it.each([
    { problems: [], shown: 'Corp', name: 'corp' },
    {
      problems: ['authenticatorMissing' as const],
      shown: 'Gone',
      name: 'gone',
    },
  ])(
    'keeps showing the authenticator $name once data was written',
    async ({ problems, shown, name }) => {
      await open(`${LIST}/s1`, {
        source: detail({
          sourceType: 'directory',
          connectionMode: 'authenticator',
          authenticator: name,
          authenticatorLabel: shown,
          connection: {},
          options: { baseDn: 'dc=corp' },
          identityLocked: true,
          problems,
        }),
        types: [
          {
            ...directory,
            authenticators: [{ ...free, usedBySourceId: 's1' }, used],
          },
        ],
      });
      await openForm('Edit sync source');
      const select = screen.getByRole('combobox', { name: /^Authenticator/u });
      expect(select).toBeDisabled();
      expect(select).toHaveTextContent(shown);
      expect(select).toHaveAccessibleDescription(
        'Data has been written, so this cannot be changed.',
      );
      expect(
        screen.queryByText('The authenticator has been removed') !== null,
      ).toBe(problems.length > 0);
    },
  );

  it('lets departments be given up, but not turned on, without the department plugin', async () => {
    const departments = { ...detail().departments, enabled: true };
    await open(`${LIST}/s1`, {
      source: detail({ departments, problems: ['departmentPluginOff'] }),
      departmentsAvailable: false,
    });
    await openForm('Edit sync source');
    const sync = screen.getByRole('switch', { name: 'Sync departments' });
    await userEvent.click(sync);
    expect(sync).not.toBeChecked();
    expect(sync).toHaveAttribute('aria-disabled', 'true');
    expect(
      screen.getByText(/the department plugin is not enabled/u),
    ).toBeInTheDocument();
  });

  it('restores a user that is always ignored, without saving the form', async () => {
    let ignored = true;
    const { sent } = await open(`${LIST}/s1`, {
      answer: ({ method, path }) => {
        if (path.endsWith('/ignoredItems'))
          return {
            data: ignored
              ? [
                  {
                    kind: 'user',
                    externalId: 'e-1',
                    name: 'Ann',
                    actorName: 'Root',
                    createdAt: '2026-01-01T00:00:00.000Z',
                  },
                ]
              : [],
            meta: { total: ignored ? 1 : 0, page: 1, pageSize: 10 },
          };
        if (path.endsWith('/restoreIgnored')) {
          ignored = false;
          return new Response(null, { status: 204 });
        }
        return method === 'GET' && path === 'userSync/sources/s1'
          ? { data: detail({ ignoredCount: ignored ? 1 : 0 }) }
          : undefined;
      },
    });
    await openForm('Edit sync source');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Restore "Ann"' }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /^Restore/u })).toBeNull(),
    );
    expect(sent('POST', 'sources/s1/restoreIgnored')).toEqual([
      { kind: 'user', externalIds: ['e-1'] },
    ]);
    expect(sent('PATCH', 'sources/s1')).toEqual([]);
  });

  it('only says so when the plugin of the source is not enabled', async () => {
    await open(`${LIST}/s1`, {
      source: detail({ problems: ['pluginDisabled'] }),
      types: [directory],
    });
    await screen.findByText(/^The sync source plugin is not enabled/u);
    const form = await drawer('Edit sync source');
    expect(within(form).queryByRole('button', { name: 'Save' })).toBeNull();
  });
});
