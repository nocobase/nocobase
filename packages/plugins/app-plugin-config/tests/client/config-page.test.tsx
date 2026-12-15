import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import type {
  ConfigNamedEntryGroupView,
  ConfigSectionComponentProps,
} from '@nocobase/app-client/config';
import { useLocation, useNavigate } from 'react-router';

import config, {
  CONFIG_NAMESPACE,
  type ConfigClusterStatus,
  type ConfigItem,
  type ConfigListMeta,
} from '../../client/index.js';
import ConfigPage from '../../client/pages/config/index.js';

function item(path: string, overrides: Partial<ConfigItem> = {}): ConfigItem {
  return {
    path,
    type: 'string',
    value: '',
    source: 'defaults',
    baseSource: { source: 'defaults' },
    editable: false,
    readonlyReason: 'notWritable',
    apply: 'restart',
    secret: false,
    status: 'readonly',
    actions: [],
    ...overrides,
  };
}

const editable = { editable: true, readonlyReason: undefined } as const;

/** A store with writable, waiting, overridden, secret and unknown settings, as a cluster with Redis reports them. */
const ITEMS: ConfigItem[] = [
  item('logging.level', {
    ...editable,
    value: 'info',
    source: 'deployment',
    sourceName: 'config.yml',
    baseValue: 'info',
    baseSource: { source: 'deployment', sourceName: 'config.yml' },
    apply: 'live',
    status: 'default',
    actions: ['set'],
  }),
  item('api.timeout', {
    ...editable,
    value: '30s',
    pendingValue: '60s',
    source: 'store',
    baseValue: '30s',
    status: 'pendingRestart',
    actions: ['set', 'reset'],
  }),
  item('jobs.default', {
    ...editable,
    value: 'memory',
    pendingValue: 'redis',
    source: 'store',
    baseValue: 'memory',
    apply: 'restart-all',
    status: 'pendingRestart',
    actions: ['set', 'reset'],
  }),
  item('jobs.backends.memory.adapter', { value: 'memory' }),
  item('jobs.backends.redis.adapter', { value: 'redis' }),
  item('api.bodyLimit', {
    value: '20mb',
    source: 'env',
    variable: 'API_BODY_LIMIT',
    storeValue: '10mb',
    shadowedBy: 'API_BODY_LIMIT',
    baseValue: '10mb',
    readonlyReason: 'shadowedByEnv',
    status: 'lockedByEnv',
    actions: ['set', 'reset'],
  }),
  item('mailers.system.auth.password', {
    ...editable,
    value: '[redacted]',
    source: 'store',
    baseValue: '[redacted]',
    apply: 'live',
    secret: true,
    status: 'customized',
    actions: ['set', 'reset'],
  }),
  item('acme.feature.enabled', {
    ...editable,
    type: 'boolean',
    value: false,
    apply: 'live',
    status: 'default',
    actions: ['set'],
  }),
  item('acme.allowedHosts', {
    ...editable,
    type: 'array',
    value: ['a.example.com'],
    apply: 'live',
    status: 'default',
    actions: ['set'],
  }),
  item('server.port', {
    type: 'number',
    value: 13000,
    readonlyReason: 'bootstrap',
  }),
];

/** The read-only job backends, as the server describes them, so their leaves show as entries on one card. */
const JOBS_BACKENDS: ConfigNamedEntryGroupView = {
  path: 'jobs.backends',
  section: 'jobs',
  reserved: [],
  protected: [],
  discriminator: 'adapter',
  writable: false,
  readonlyReason: 'notWritable',
  apply: 'restart',
  variants: {
    memory: { hasSecret: false, fields: [] },
    redis: { hasSecret: false, fields: [] },
  },
};

function meta(
  overrides: Partial<ConfigListMeta['status']> = {},
  namedEntries: readonly ConfigNamedEntryGroupView[] = [JOBS_BACKENDS],
): ConfigListMeta {
  return {
    total: ITEMS.length,
    revision: { store: '14', deployment: 'a91f3c00', env: '4d20e100' },
    sections: [
      { section: 'server', bootstrap: true },
      { section: 'logging', bootstrap: false },
    ],
    namedEntries,
    status: {
      store: { name: 'database', shared: true, sealed: true },
      pendingRestart: ['api.timeout'],
      pendingRestartAll: ['jobs.default'],
      errors: [],
      warnings: [],
      ...overrides,
    },
  };
}

const NODE = {
  online: true,
  applied: true,
  storeRevision: '14',
  deploymentRevision: 'a91f3c00',
  envRevision: '4d20e100',
  pendingRestart: [],
  pendingRestartAll: [],
  shadowed: [],
  errors: [],
  startedAt: '2026-12-13T10:00:00.000Z',
  reconciledAt: '2026-12-13T10:05:00.000Z',
  heartbeatAt: '2026-12-13T10:06:00.000Z',
};

const STATUS: ConfigClusterStatus = {
  storeRevision: '14',
  notifier: { adapter: 'redis', sharing: 'shared' },
  nodes: { total: 2, online: 2, applied: 2, pendingRestart: 0, errors: 0 },
  deploymentRevisionDiverged: false,
  envRevisionDiverged: false,
  items: [
    { ...NODE, nodeId: 'web-1' },
    { ...NODE, nodeId: 'web-2' },
  ],
  warnings: [],
};

function apiError(
  status: number,
  reason: string,
  metadata: Record<string, unknown>,
): Response {
  return Response.json(
    {
      error: {
        code: status,
        status: 'ABORTED',
        reason,
        domain: 'config',
        message: reason,
        metadata,
      },
    },
    { status },
  );
}

type Handler = (call: {
  method: string;
  path: string;
  json?: unknown;
}) => unknown;

/** The page's query string, as the router holds it. */
function Location() {
  return <output data-testid='location'>{useLocation().search}</output>;
}

/** Leaves the page, comes to it from elsewhere, or goes back, the way a link or the browser's Back does. */
function Leave() {
  const navigate = useNavigate();
  return (
    <>
      <button type='button' onClick={() => void navigate('/elsewhere')}>
        Go elsewhere
      </button>
      <button type='button' onClick={() => void navigate(-1)}>
        Go back
      </button>
      <button type='button' onClick={() => void navigate('/?section=mail')}>
        Open mail settings
      </button>
    </>
  );
}

async function renderPage(
  handler: Handler,
  route = '/',
  plugin: ReturnType<typeof config> = config(),
) {
  const api = vi.fn(handler);
  await renderWithApp(
    <>
      <ConfigPage />
      <Location />
      <Leave />
    </>,
    {
      plugins: [plugin],
      namespace: CONFIG_NAMESPACE,
      route,
      fetch: answerApi(api),
    },
  );
  await screen.findByRole('heading', { name: /Application configuration/u });
  // The heading shows while the settings still load; Refresh turns on once they have answered, loaded or failed.
  await vi.waitFor(() =>
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeEnabled(),
  );
  return api;
}

const defaultHandler: Handler = ({ method, path }) => {
  if (method === 'GET' && path === 'config')
    return { data: ITEMS, meta: meta() };
  if (method === 'GET' && path === 'config/status') return { data: STATUS };
  return new Response(null, { status: 404 });
};

/** The panel on the right: the open section, or what a search finds. */
const panel = () =>
  document.querySelector<HTMLElement>('[data-section]')!.parentElement!;

/** Opens a section from the section list. */
async function openSection(section: string): Promise<HTMLElement> {
  await userEvent.click(
    document.querySelector<HTMLElement>(`[data-section-link="${section}"]`)!,
  );
  return panel();
}

/** No section offers an editor: neither a select nor a switch, in any panel. */
async function expectNoEditors(): Promise<void> {
  for (const section of ['logging', 'acme', 'api']) {
    const shown = within(await openSection(section));
    expect(shown.queryByRole('combobox')).toBeNull();
    expect(shown.queryByRole('switch')).toBeNull();
  }
}

/** Opens a select and picks an option by its name. */
async function selectOption(
  combobox: HTMLElement,
  name: string | RegExp,
): Promise<void> {
  await userEvent.click(combobox);
  await userEvent.click(await screen.findByRole('option', { name }));
}

/** A setting's row as it shows now, without opening its section. */
const rowNow = (path: string) =>
  document.querySelector<HTMLElement>(`[data-path="${path}"]`);

/** A setting's row, opening its section from the section list when the panel shows another one. */
async function row(path: string): Promise<HTMLElement> {
  const shown = rowNow(path);
  if (shown) return shown;
  const link = document.querySelector<HTMLElement>(
    `[data-section-link="${path.split('.')[0]}"]`,
  );
  if (link) await userEvent.click(link);
  return rowNow(path)!;
}

it('shows where each value comes from, what waits for a restart, and never a secret', async () => {
  await renderPage(defaultHandler);
  expect(await screen.findByText('database · rev #14')).toBeInTheDocument();
  expect(
    screen.getByText(
      /2 settings are saved and take effect after a restart \(including settings that need every instance restarted\)/u,
    ),
  ).toBeInTheDocument();
  // A waiting setting shows the running value beside the one after the restart.
  const timeout = within(await row('api.timeout'));
  expect(timeout.getAllByText('30s').at(-1)).toHaveClass('line-through');
  expect(timeout.getByText('60s')).toBeInTheDocument();
  // A stored value an environment variable hides: the value in use and the stored one, each named.
  expect(
    within(await row('api.bodyLimit')).getByText(
      'In use: 20mb from API_BODY_LIMIT',
    ),
  ).toBeInTheDocument();
  expect(
    within(await row('api.bodyLimit')).getByText(
      'Stored value 10mb is overridden by API_BODY_LIMIT',
    ),
  ).toBeInTheDocument();
  expect(
    within(await row('api.bodyLimit')).getByText('API_BODY_LIMIT'),
  ).toBeInTheDocument();
  // A secret shows as dots and the server's placeholder is never shown.
  expect(
    within(await row('mailers.system.auth.password')).getByText('••••••••'),
  ).toBeInTheDocument();
  expect(screen.queryByText('[redacted]')).toBeNull();
  // A section no plugin registers is listed under Extensions by its key.
  const nav = screen.getByRole('navigation', {
    name: 'Configuration sections',
  });
  expect(
    nav.querySelector(
      '[data-category="extensions"] [data-section-link="acme"]',
    ),
  ).not.toBeNull();
  expect(
    within(await row('acme.allowedHosts')).getByText('["a.example.com"]'),
  ).toBeInTheDocument();
  // Startup sections are listed last, open like every category, and read-only.
  const startup = within(nav).getByRole('button', {
    name: 'Startup infrastructure',
  });
  expect(startup).toHaveAttribute('aria-expanded', 'true');
  expect(
    within(await row('server.port')).getByText('Loaded at startup'),
  ).toBeInTheDocument();
  // A category folds on its own, and every category folds and opens at once.
  await userEvent.click(startup);
  expect(startup).toHaveAttribute('aria-expanded', 'false');
  expect(nav.querySelector('[data-section-link="server"]')).toBeNull();
  await userEvent.click(
    within(nav).getByRole('button', { name: 'Collapse all' }),
  );
  expect(nav.querySelectorAll('[data-section-link]')).toHaveLength(0);
  await userEvent.click(
    within(nav).getByRole('button', { name: 'Expand all' }),
  );
  expect(nav.querySelector('[data-section-link="server"]')).not.toBeNull();
});

it('only ever shows the values, also where the server says the caller could change them', async () => {
  const api = await renderPage(defaultHandler);
  expect(
    screen.getByText('You can view the configuration but not change it'),
  ).toBeInTheDocument();
  await expectNoEditors();
  expect(
    screen.queryByRole('button', { name: /Editable|Restart to apply|Reset/u }),
  ).toBeNull();
  expect(
    within(await row('logging.level')).getByText('View only'),
  ).toBeInTheDocument();
  expect(new Set(api.mock.calls.map(([call]) => call.method))).toEqual(
    new Set(['GET']),
  );
});

it('falls back to a read-only view without a store, and explains the single-instance mode', async () => {
  const stored = ITEMS.map((entry) => ({
    ...entry,
    editable: false,
    readonlyReason:
      entry.readonlyReason === 'bootstrap'
        ? ('bootstrap' as const)
        : ('storeDisabled' as const),
    status:
      entry.status === 'pendingRestart' ? ('default' as const) : entry.status,
    pendingValue: undefined,
    actions: [],
  }));
  await renderPage((call) => {
    if (call.path === 'config')
      return {
        data: stored,
        meta: meta({
          store: { name: 'none', shared: false, sealed: true },
          pendingRestart: [],
          pendingRestartAll: [],
        }),
      };
    if (call.path === 'config/status')
      return apiError(400, 'CONFIG_NODE_STATUS_UNAVAILABLE', { store: 'none' });
    return defaultHandler(call);
  });
  expect(screen.getByText('store: none')).toBeInTheDocument();
  expect(
    screen.getByText('Read-only: the runtime configuration store is off'),
  ).toBeInTheDocument();
  await expectNoEditors();
  expect(within(panel()).queryByRole('textbox', { name: '' })).toBeNull();
  expect(
    within(await row('logging.level')).getByText('Store is off'),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole('tab', { name: /Instance sync/u }));
  expect(
    await screen.findByText('No instance sync status in this mode'),
  ).toBeInTheDocument();
});

it('warns about a local notifier, diverging instances and a secret an instance cannot open', async () => {
  await renderPage(
    (call) =>
      call.path === 'config/status'
        ? {
            data: {
              ...STATUS,
              notifier: { adapter: 'inProcess', sharing: 'local' },
              deploymentRevisionDiverged: true,
              envRevisionDiverged: true,
              items: [
                { ...NODE, nodeId: 'web-1' },
                {
                  ...NODE,
                  nodeId: 'web-2',
                  applied: false,
                  storeRevision: '13',
                  errors: [
                    {
                      path: 'mailers.system.auth.password',
                      reason: 'CONFIG_STORE_UNSEALABLE',
                    },
                  ],
                },
                {
                  ...NODE,
                  nodeId: 'web-3',
                  deploymentRevision: 'f08b1200',
                  envRevision: '8e11c400',
                },
                { ...NODE, nodeId: 'web-4', pendingRestart: ['api.timeout'] },
              ],
              warnings: [
                {
                  code: 'CONFIG_NOTIFIER_LOCAL',
                  message:
                    '4 instances use a notifier that reaches only one process.',
                },
              ],
            } satisfies ConfigClusterStatus,
          }
        : defaultHandler(call),
    '/?tab=nodes',
  );
  expect(
    await screen.findByText('Instances are not notified of changes right away'),
  ).toBeInTheDocument();
  expect(
    screen.getByText(
      '4 instances use a notifier that reaches only one process.',
    ),
  ).toBeInTheDocument();
  expect(
    screen.getByText('Instances run with different deployment settings'),
  ).toBeInTheDocument();
  expect(screen.getByText('inProcess · this process only')).toBeInTheDocument();
  const rowOf = (node: string) => within(screen.getByText(node).closest('tr')!);
  expect(rowOf('web-2').getByText('Load error')).toBeInTheDocument();
  expect(
    rowOf('web-2').getByText(
      'mailers.system.auth.password: CONFIG_STORE_UNSEALABLE',
    ),
  ).toBeInTheDocument();
  expect(rowOf('web-3').getByText('file:f08b1200')).toHaveAttribute(
    'data-tone',
    'warning',
  );
  expect(rowOf('web-1').getByText('file:a91f3c00')).toHaveAttribute(
    'data-tone',
    'neutral',
  );
  expect(rowOf('web-4').getByText('Waiting for restart')).toBeInTheDocument();
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

it('shows the value in use beside an overridden stored one, and masks both when secret', async () => {
  const listed = ITEMS.map((entry) =>
    entry.path === 'mailers.system.auth.password'
      ? {
          ...entry,
          source: 'env' as const,
          variable: 'MAIL_PASSWORD',
          shadowedBy: 'MAIL_PASSWORD',
          storeValue: '[redacted]',
          status: 'lockedByEnv' as const,
        }
      : entry,
  );
  await renderPage((call) =>
    call.method === 'GET' && call.path === 'config'
      ? { data: listed, meta: meta() }
      : defaultHandler(call),
  );
  const secret = within(await row('mailers.system.auth.password'));
  expect(
    secret.getByText('In use: •••••••• from MAIL_PASSWORD'),
  ).toBeInTheDocument();
  expect(
    secret.getByText('Stored value •••••••• is overridden by MAIL_PASSWORD'),
  ).toBeInTheDocument();
  expect(document.body.textContent).not.toContain('[redacted]');
});

it('says when a refresh fails, and drops instance status once the store is off', async () => {
  let mode: 'ok' | 'failing' | 'off' = 'ok';
  await renderPage((call) => {
    if (call.path === 'config') {
      if (mode === 'failing') return new Response(null, { status: 500 });
      if (mode === 'off')
        return {
          data: ITEMS,
          meta: meta({ store: { name: 'none', shared: false, sealed: true } }),
        };
    }
    if (call.path === 'config/status' && mode === 'off')
      return apiError(400, 'CONFIG_NODE_STATUS_UNAVAILABLE', { store: 'none' });
    return defaultHandler(call);
  }, '/?tab=nodes');
  await screen.findByText('web-1');
  const nodesTab = screen.getByRole('tab', { name: /Instance sync/u });
  expect(nodesTab).toHaveTextContent('2/2');
  mode = 'failing';
  await userEvent.click(screen.getByRole('button', { name: 'Refresh' }));
  expect(
    await screen.findByText(
      'Could not refresh. The configuration shown was loaded earlier.',
    ),
  ).toBeInTheDocument();
  mode = 'off';
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await userEvent.click(screen.getByRole('button', { name: 'Refresh' }));
  expect(
    await screen.findByText('No instance sync status in this mode'),
  ).toBeInTheDocument();
  expect(screen.queryByText('web-1')).toBeNull();
  // The tab label follows the same status as the tab: no online count left over from before.
  expect(nodesTab).toHaveTextContent('single');
  expect(nodesTab).not.toHaveTextContent('2/2');
});

it('counts no instances once the instance status fails to refresh', async () => {
  let failing = false;
  await renderPage(
    (call) =>
      call.path === 'config/status' && failing
        ? new Response(null, { status: 500 })
        : defaultHandler(call),
    '/?tab=nodes',
  );
  await screen.findByText('web-1');
  failing = true;
  await userEvent.click(screen.getByRole('button', { name: 'Refresh' }));
  expect(
    await screen.findByText('The instance status could not be loaded.'),
  ).toBeInTheDocument();
  expect(screen.queryByText('web-1')).toBeNull();
  expect(
    screen.getByRole('tab', { name: /Instance sync/u }),
  ).not.toHaveTextContent('2/2');
});

it('agrees on what waits for a restart across the banner and the filter', async () => {
  const settled = ITEMS.map((entry) =>
    entry.status === 'pendingRestart'
      ? { ...entry, status: 'customized' as const, pendingValue: undefined }
      : entry,
  );
  await renderPage((call) => {
    if (call.path === 'config')
      return {
        data: settled,
        // This instance waits for a read-only setting it lists only in its metadata.
        meta: meta({
          pendingRestart: ['jobs.backends.redis.adapter'],
          pendingRestartAll: [],
        }),
      };
    if (call.path === 'config/status')
      return {
        data: {
          ...STATUS,
          items: [
            { ...NODE, nodeId: 'web-1' },
            // Only another online instance waits for `jobs.default`.
            { ...NODE, nodeId: 'web-2', pendingRestartAll: ['jobs.default'] },
          ],
        },
      };
    return defaultHandler(call);
  });
  expect(
    await screen.findByText(
      /2 settings are saved and take effect after a restart/u,
    ),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: /^Waiting for restart/u }),
  ).toHaveTextContent('2');
  await userEvent.click(
    screen.getByRole('button', { name: 'Show only these' }),
  );
  // The waiting scalar shows as a row, the waiting backend on its entry's card.
  const shown = [
    ...document.querySelectorAll<HTMLElement>('section [data-path]'),
  ].map((element) => element.dataset.path);
  expect(shown).toEqual(['jobs.default']);
  expect(
    within(await row('jobs.default')).getByText('Waiting for restart'),
  ).toBeInTheDocument();
  expect(
    [...panel().querySelectorAll<HTMLElement>('[data-entry]')].map(
      (element) => element.dataset.entry,
    ),
  ).toEqual(['jobs.backends.redis']);
});

it('keeps failed instance status out until a retry succeeds', async () => {
  const settled = ITEMS.map((entry) =>
    entry.status === 'pendingRestart'
      ? { ...entry, status: 'customized' as const, pendingValue: undefined }
      : entry,
  );
  let mode: 'ok' | 'failing' | 'held' = 'ok';
  const retried = deferred<unknown>();
  const waiting: ConfigClusterStatus = {
    ...STATUS,
    items: [
      { ...NODE, nodeId: 'web-1' },
      { ...NODE, nodeId: 'web-2', pendingRestartAll: ['jobs.default'] },
    ],
  };
  await renderPage((call) => {
    if (call.path === 'config')
      return {
        data: settled,
        meta: meta({ pendingRestart: [], pendingRestartAll: [] }),
      };
    if (call.path === 'config/status') {
      if (mode === 'failing') return new Response(null, { status: 500 });
      if (mode === 'held') return retried.promise;
      return { data: waiting };
    }
    return defaultHandler(call);
  }, '/?tab=nodes');
  const tab = screen.getByRole('tab', { name: /Instance sync/u });
  await screen.findByText('web-2');
  expect(tab).toHaveTextContent('2/2');
  mode = 'failing';
  await userEvent.click(screen.getByRole('button', { name: 'Refresh' }));
  expect(
    await screen.findByText('The instance status could not be loaded.'),
  ).toBeInTheDocument();
  // While the retry is under way, nothing from before the failure comes back.
  mode = 'held';
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('Loading')).toBeInTheDocument();
  expect(tab).not.toHaveTextContent('2/2');
  expect(screen.queryByText('web-2')).toBeNull();
  expect(screen.queryByText(/take effect after a restart/u)).toBeNull();
  // Once it succeeds, the status is back.
  await act(async () => {
    retried.resolve({ data: waiting });
    await retried.promise;
  });
  expect(await screen.findByText('web-2')).toBeInTheDocument();
  expect(tab).toHaveTextContent('2/2');
  expect(
    screen.getByText(/1 setting is saved and takes effect after a restart/u),
  ).toBeInTheDocument();
});

it('lists a setting only another instance has, and opens startup settings when showing what waits', async () => {
  const local = ITEMS.filter((entry) => entry.path !== 'jobs.default').map(
    (entry) =>
      entry.status === 'pendingRestart'
        ? { ...entry, status: 'customized' as const, pendingValue: undefined }
        : entry,
  );
  await renderPage((call) => {
    if (call.path === 'config')
      return {
        data: local,
        // A startup setting waits here too; its group is folded by default.
        meta: meta({ pendingRestart: ['server.port'], pendingRestartAll: [] }),
      };
    if (call.path === 'config/status')
      return {
        data: {
          ...STATUS,
          items: [
            { ...NODE, nodeId: 'web-1' },
            { ...NODE, nodeId: 'web-2', pendingRestartAll: ['jobs.default'] },
          ],
        },
      };
    return defaultHandler(call);
  });
  const expected = ['jobs.default', 'server.port'];
  expect(
    await screen.findByText(
      /2 settings are saved and take effect after a restart/u,
    ),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: /^Waiting for restart/u }),
  ).toHaveTextContent('2');
  expect(await row('jobs.default')).toBeNull();
  await userEvent.click(
    screen.getByRole('button', { name: 'Show only these' }),
  );
  const shown = [
    ...document.querySelectorAll<HTMLElement>('section [data-path]'),
  ].map((element) => element.dataset.path);
  expect(shown.sort()).toEqual(expected);
  const remote = within(await row('jobs.default'));
  expect(remote.getByText('Jobs backend')).toBeInTheDocument();
  expect(
    remote.getByText('Needs every instance restarted'),
  ).toBeInTheDocument();
  expect(
    remote.getByText(/known only to the other instances/u),
  ).toBeInTheDocument();
  expect(remote.queryByRole('combobox')).toBeNull();
  // A search over every setting finds it as well.
  await userEvent.click(screen.getByRole('button', { name: /^All\d+$/u }));
  await userEvent.type(screen.getByRole('searchbox'), 'jobs.default');
  expect(await row('jobs.default')).not.toBeNull();
});

it('shows the running and after-restart values on a read-only waiting row, beside an override', async () => {
  const listed = ITEMS.map((entry) => {
    if (entry.path === 'jobs.backends.redis.adapter')
      return { ...entry, pendingValue: 'redis-cluster' };
    if (entry.path === 'api.bodyLimit')
      return { ...entry, pendingValue: '30mb' };
    if (entry.path === 'mailers.system.auth.password')
      return {
        ...entry,
        actions: [],
        editable: false,
        readonlyReason: 'notWritable' as const,
        pendingValue: '[redacted]',
      };
    return entry;
  });
  await renderPage((call) =>
    call.method === 'GET' && call.path === 'config'
      ? {
          data: listed,
          meta: meta({
            pendingRestart: [
              'api.timeout',
              'jobs.backends.redis.adapter',
              'api.bodyLimit',
              'mailers.system.auth.password',
            ],
          }),
        }
      : defaultHandler(call),
  );
  // A read-only backend waits on its entry's card; viewing it shows the value after the restart.
  await openSection('jobs');
  const adapter = within(
    document.querySelector<HTMLElement>('[data-entry="jobs.backends.redis"]')!,
  );
  expect(adapter.getByText('Waiting for restart')).toBeInTheDocument();
  await userEvent.click(adapter.getByRole('button', { name: 'View' }));
  const view = await screen.findByRole('dialog');
  expect(within(view).getByText('redis-cluster')).toBeInTheDocument();
  expect(within(view).getByText('Managed in config.yml')).toBeInTheDocument();
  await userEvent.click(
    within(view).getAllByRole('button', { name: 'Close' })[0]!,
  );
  // An overridden setting keeps both: the restart, and what the variable sets.
  const limit = within(await row('api.bodyLimit'));
  expect(limit.getAllByText('20mb').at(-1)).toHaveClass('line-through');
  expect(limit.getByText('30mb')).toBeInTheDocument();
  expect(
    limit.getByText('In use: 20mb from API_BODY_LIMIT'),
  ).toBeInTheDocument();
  // A secret is masked on both sides.
  const secret = within(await row('mailers.system.auth.password'));
  expect(
    secret.getByText('after restart', { exact: false }),
  ).toBeInTheDocument();
  expect(secret.getAllByText('••••••••').length).toBeGreaterThanOrEqual(2);
  expect(document.body.textContent).not.toContain('[redacted]');
});

const MAIL_PROVIDERS: ConfigNamedEntryGroupView = {
  path: 'mail.providers',
  section: 'mail',
  keyPattern: '^[A-Za-z][A-Za-z0-9_-]*$',
  reserved: [],
  protected: [],
  discriminator: 'type',
  writable: true,
  apply: 'restart',
  variants: {
    gmail: {
      hasSecret: true,
      fields: [
        { path: 'clientId', type: 'string', required: true },
        { path: 'clientSecret', type: 'string', required: true, secret: true },
      ],
    },
    'imap-smtp': {
      hasSecret: true,
      fields: [
        { path: 'imap.host', type: 'string', required: true },
        { path: 'imap.port', type: 'number', required: true, default: 993 },
        { path: 'password', type: 'string', secret: true, advanced: true },
      ],
    },
  },
};

const GOOGLE = [
  item('mail.providers.google.type', {
    value: 'gmail',
    source: 'store',
    readonlyReason: 'variantKey',
    status: 'customized',
  }),
  item('mail.providers.google.clientId', {
    ...editable,
    value: 'client.apps.googleusercontent.com',
    source: 'store',
    status: 'customized',
    actions: ['set', 'reset'],
  }),
  item('mail.providers.google.clientSecret', {
    ...editable,
    value: '[redacted]',
    source: 'store',
    secret: true,
    status: 'customized',
    actions: ['set', 'reset'],
  }),
];

it('shows a group config.yml owns and one the store could change alike, only to view', async () => {
  await renderPage(
    (call) =>
      call.method === 'GET' && call.path === 'config'
        ? {
            data: [...ITEMS, ...GOOGLE],
            meta: meta({}, [JOBS_BACKENDS, MAIL_PROVIDERS]),
          }
        : defaultHandler(call),
    '/?section=jobs',
  );
  const jobs = within(panel());
  expect(jobs.getByText('Read-only · config.yml')).toBeInTheDocument();
  expect(jobs.queryByRole('button', { name: 'Add' })).toBeNull();
  await userEvent.click(
    within(
      document.querySelector<HTMLElement>(
        '[data-entry="jobs.backends.memory"]',
      )!,
    ).getByRole('button', { name: 'View' }),
  );
  const view = within(await screen.findByRole('dialog'));
  expect(view.getByText('Managed in config.yml')).toBeInTheDocument();
  expect(
    view.getByText('nocobase config get jobs.backends.memory --explain'),
  ).toBeInTheDocument();
  await userEvent.click(view.getAllByRole('button', { name: 'Close' })[0]!);
  const mail = within(await openSection('mail'));
  expect(
    within(
      document.querySelector<HTMLElement>('[data-group="mail.providers"]')!,
    ).getByText('Read-only'),
  ).toBeInTheDocument();
  expect(mail.queryByRole('button', { name: /Add|Edit|Delete/u })).toBeNull();
  await userEvent.click(mail.getByRole('button', { name: 'View' }));
  expect(await screen.findByText('View only')).toBeInTheDocument();
  expect(screen.getByText('••••••••')).toBeInTheDocument();
});

it('searches across sections, opens one from the results and keeps the open section in the address', async () => {
  await renderPage(
    (call) =>
      call.method === 'GET' && call.path === 'config'
        ? {
            data: [
              ...ITEMS,
              ...GOOGLE.map((leaf) =>
                leaf.path.endsWith('.clientId')
                  ? {
                      ...leaf,
                      pendingValue: 'new.apps.googleusercontent.com',
                      status: 'pendingRestart' as const,
                    }
                  : leaf,
              ),
            ],
            meta: meta({}, [JOBS_BACKENDS, MAIL_PROVIDERS]),
          }
        : defaultHandler(call),
    '/?section=logging',
    config({
      variants: [
        { path: 'mail.providers', variant: 'gmail', title: 'Workspace mail' },
      ],
    }),
  );
  expect(screen.getByTestId('location')).toHaveTextContent('?section=logging');
  expect(
    document.querySelector('[data-section-link="logging"]'),
  ).toHaveAttribute('aria-current', 'page');
  await userEvent.type(screen.getByRole('searchbox'), 'redis');
  expect(screen.getByTestId('location')).toHaveTextContent(
    '?section=logging&q=redis',
  );
  // The list narrows to the matching sections, each with a way into its panel.
  const nav = screen.getByRole('navigation', {
    name: 'Configuration sections',
  });
  expect(
    [...nav.querySelectorAll<HTMLElement>('[data-section-link]')].map(
      (link) => link.dataset.sectionLink,
    ),
  ).toEqual(['jobs']);
  expect(
    document.querySelector('[data-entry="jobs.backends.redis"]'),
  ).not.toBeNull();
  // Choosing a section while searching goes to its results and keeps the search.
  await userEvent.click(
    nav.querySelector<HTMLElement>('[data-section-link="jobs"]')!,
  );
  expect(screen.getByRole('searchbox')).toHaveValue('redis');
  expect(screen.getByTestId('location')).toHaveTextContent(
    '?section=jobs&q=redis',
  );
  // A type the group offers but no entry uses finds nothing; a value saved and waiting for a restart is found.
  await userEvent.clear(screen.getByRole('searchbox'));
  await userEvent.type(screen.getByRole('searchbox'), 'imap-smtp');
  expect(document.querySelector('[data-group="mail.providers"]')).toBeNull();
  await userEvent.clear(screen.getByRole('searchbox'));
  await userEvent.type(screen.getByRole('searchbox'), 'new.apps');
  expect(
    document.querySelector('[data-entry="mail.providers.google"]'),
  ).not.toBeNull();
  // A state filter still finds an entry by the title of its type.
  const statuses = within(
    screen.getByRole('group', { name: 'Filter by state' }),
  );
  await userEvent.clear(screen.getByRole('searchbox'));
  await userEvent.click(statuses.getByRole('button', { name: /^Customized/u }));
  await userEvent.type(screen.getByRole('searchbox'), 'workspace');
  expect(
    document.querySelector('[data-entry="mail.providers.google"]'),
  ).not.toBeNull();
  await userEvent.click(statuses.getByRole('button', { name: /^All/u }));
  await userEvent.clear(screen.getByRole('searchbox'));
  await userEvent.type(screen.getByRole('searchbox'), 'redis');
  await userEvent.click(screen.getByRole('button', { name: 'Open jobs' }));
  expect(screen.getByRole('searchbox')).toHaveValue('');
  expect(screen.getByTestId('location')).toHaveTextContent('?section=jobs');
  expect(within(panel()).getByText('Background jobs')).toBeInTheDocument();
  // Back returns to the results, search included.
  await userEvent.click(screen.getByRole('button', { name: 'Go back' }));
  expect(screen.getByTestId('location')).toHaveTextContent(
    '?section=jobs&q=redis',
  );
  expect(screen.getByRole('searchbox')).toHaveValue('redis');
  // With the list folded to its icons, the toolbar's select opens a whole panel, even while searching.
  await userEvent.click(
    screen.getAllByRole('button', {
      name: 'Show or hide the section list',
    })[0]!,
  );
  await selectOption(
    screen.getByRole('combobox', { name: 'Section' }),
    /API and rate limits/u,
  );
  expect(screen.getByTestId('location')).toHaveTextContent('?section=api');
  expect(screen.getByRole('searchbox')).toHaveValue('');
  expect(await row('api.timeout')).not.toBeNull();
  expect(rowNow('api.bodyLimit')).not.toBeNull();
});

function AcmeForm({ items, ui, onDraft }: ConfigSectionComponentProps) {
  return (
    <div>
      <p>Acme console</p>
      <button
        type='button'
        onClick={() =>
          onDraft('acme.feature.enabled', { op: 'set', value: true })
        }
      >
        Turn on
      </button>
      <ui.ItemList items={items.filter((entry) => entry.type === 'array')} />
    </div>
  );
}

it('renders a section form the application registers, with the page building blocks, but never for a startup section', async () => {
  const listeners: ConfigNamedEntryGroupView = {
    ...JOBS_BACKENDS,
    path: 'server.listeners',
    section: 'server',
    discriminator: 'kind',
    readonlyReason: 'bootstrap',
    variants: { http: { hasSecret: false, fields: [] } },
  };
  await renderPage(
    (call) =>
      call.method === 'GET' && call.path === 'config'
        ? {
            data: [
              ...ITEMS,
              item('server.listeners.main.kind', {
                value: 'http',
                readonlyReason: 'bootstrap',
              }),
            ],
            meta: meta({}, [JOBS_BACKENDS, listeners]),
          }
        : defaultHandler(call),
    '/?section=acme',
    config({
      variants: [
        {
          path: 'server.listeners',
          variant: 'http',
          title: 'HTTP listener',
          summarize: () => 'Summarized by the application',
        },
      ],
      categories: [{ id: 'business', title: 'Our business', order: 1 }],
      sections: [
        {
          section: 'acme',
          category: 'business',
          title: 'Acme',
          lazy: () => Promise.resolve({ default: AcmeForm }),
        },
        { section: 'server', title: 'Web server', component: AcmeForm },
      ],
    }),
  );
  const nav = screen.getByRole('navigation', {
    name: 'Configuration sections',
  });
  expect(
    within(
      nav.querySelector<HTMLElement>('[data-category="business"]')!,
    ).getByText('Our business'),
  ).toBeInTheDocument();
  expect(await screen.findByText('Acme console')).toBeInTheDocument();
  expect(rowNow('acme.allowedHosts')).not.toBeNull();
  expect(rowNow('acme.feature.enabled')).toBeNull();
  const server = within(await openSection('server'));
  expect(server.getByText('Web server')).toBeInTheDocument();
  expect(server.queryByText('Acme console')).toBeNull();
  // A startup entry takes the registered title, never the registered summary.
  expect(server.getByText('HTTP listener')).toBeInTheDocument();
  expect(server.queryByText('Summarized by the application')).toBeNull();
  expect(
    within(await row('server.port')).getByText('Loaded at startup'),
  ).toBeInTheDocument();
});

it('never runs a registered summary on a startup entry for a viewer, whose groups the server reports as not permitted', async () => {
  const summarize = vi.fn(() => 'Summarized by the application');
  // The server replaces every reason with `noPermission` for a viewer; the section stays a startup one.
  const listeners: ConfigNamedEntryGroupView = {
    ...JOBS_BACKENDS,
    path: 'server.listeners',
    section: 'server',
    discriminator: 'kind',
    readonlyReason: 'noPermission',
    variants: { http: { hasSecret: false, fields: [] } },
  };
  await renderPage(
    (call) =>
      call.method === 'GET' && call.path === 'config'
        ? {
            data: [
              ...ITEMS,
              item('server.listeners.main.kind', { value: 'http' }),
            ].map((entry) => ({
              ...entry,
              editable: false,
              readonlyReason: 'noPermission' as const,
              actions: [],
            })),
            meta: meta({}, [JOBS_BACKENDS, listeners]),
          }
        : defaultHandler(call),
    '/?section=server',
    config({
      variants: [
        {
          path: 'server.listeners',
          variant: 'http',
          title: 'HTTP listener',
          summarize,
        },
      ],
    }),
  );
  const server = within(panel());
  expect(await server.findByText('HTTP listener')).toBeInTheDocument();
  expect(server.queryByText('Summarized by the application')).toBeNull();
  expect(summarize).not.toHaveBeenCalled();
});

/** Interface and appearance settings as the Default template declares them, all applied live. */
const CLIENT_ITEMS: ConfigItem[] = [
  ['client.app.title', 'string', 'NocoBase', undefined],
  ['client.app.watermark', 'boolean', false, undefined],
  [
    'client.app.defaultColorScheme',
    'string',
    null,
    ['light', 'dark', 'system'],
  ],
  ['client.app.defaultTheme', 'string', null, ['compact', 'default']],
  [
    'client.layout.sidebarVariant',
    'string',
    null,
    ['sidebar', 'floating', 'inset'],
  ],
  [
    'client.systemSettings.entry',
    'string',
    null,
    ['sidebar', 'header', 'none'],
  ],
  ['client.layout.sidebarFooter.title', 'string', null, undefined],
  ['client.personalSettings.openMode', 'string', 'page', ['page', 'dialog']],
].map(([path, type, value, choices]) =>
  item(path as string, {
    ...editable,
    type: type as ConfigItem['type'],
    value,
    apply: 'live',
    status: 'default',
    actions: ['set'],
    ...(choices ? { enum: choices as string[] } : {}),
  }),
);

it('disables every control of the client panel', async () => {
  await renderPage(
    (call) =>
      call.method === 'GET' && call.path === 'config'
        ? { data: [...ITEMS, ...CLIENT_ITEMS], meta: meta() }
        : defaultHandler(call),
    '/?section=client',
  );
  await screen.findByRole('figure', { name: 'Live preview' });
  expect(
    screen.getByRole('textbox', { name: 'Application title' }),
  ).toBeDisabled();
  const radios = screen.getAllByRole('radio');
  expect(radios.length).toBeGreaterThan(0);
  for (const radio of radios)
    expect(radio).toHaveAttribute('aria-disabled', 'true');
});

it('previews the shell as the template shows empty settings: the first preset and the watermark', async () => {
  const empty = CLIENT_ITEMS.map((leaf) =>
    leaf.path === 'client.app.title' ? leaf : { ...leaf, value: null },
  );
  const logo = (name: string) =>
    item(`client.app.logo.${name}`, {
      ...editable,
      value: null,
      apply: 'live',
      status: 'default',
      actions: ['set'],
    });
  await renderPage(
    (call) =>
      call.method === 'GET' && call.path === 'config'
        ? {
            data: [...ITEMS, ...empty, logo('light'), logo('mark')],
            meta: meta(),
          }
        : defaultHandler(call),
    '/?section=client',
  );
  const preview = await screen.findByRole('figure', { name: 'Live preview' });
  const shell = preview.querySelector<HTMLElement>('[data-theme]')!;
  // The server lists the presets in the template's order; the first is the default.
  expect(shell).toHaveAttribute('data-theme', 'compact');
  expect(screen.getByRole('radio', { name: /^Compact/u })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  expect(preview.querySelector('[data-preview-watermark]')).not.toBeNull();
  expect(
    screen.getByRole('switch', { name: 'Show the brand watermark' }),
  ).toBeChecked();
});

it('shows a registered variant icon and summary on the rows of a shared entry card', async () => {
  const CHANNELS: ConfigNamedEntryGroupView = {
    path: 'acme.channels',
    section: 'acme',
    reserved: [],
    protected: [],
    discriminator: 'type',
    writable: true,
    apply: 'restart',
    variants: {
      webhook: { hasSecret: true, fields: [] },
      sms: { hasSecret: true, fields: [] },
    },
  };
  const Bot = ({ className }: { readonly className?: string }) => (
    <svg data-testid='bot-icon' className={className} />
  );
  await renderPage(
    (call) =>
      call.method === 'GET' && call.path === 'config'
        ? {
            data: [
              ...ITEMS,
              item('acme.channels.ops.type', { value: 'webhook' }),
              item('acme.channels.ops.url', {
                value: '[redacted]',
                secret: true,
              }),
              item('acme.channels.texts.type', { value: 'sms' }),
            ],
            meta: meta({}, [JOBS_BACKENDS, CHANNELS]),
          }
        : defaultHandler(call),
    '/?section=acme',
    config({
      variants: [
        {
          path: 'acme.channels',
          variant: 'webhook',
          icon: Bot,
          summarize: () => 'Webhook · HMAC-SHA256',
        },
      ],
    }),
  );
  const ops = within(
    await vi.waitFor(() =>
      document.querySelector<HTMLElement>('[data-entry="acme.channels.ops"]')!,
    ),
  );
  expect(ops.getByTestId('bot-icon')).toBeInTheDocument();
  expect(ops.getByText('Webhook · HMAC-SHA256')).toBeInTheDocument();
  const texts = document.querySelector<HTMLElement>(
    '[data-entry="acme.channels.texts"]',
  )!;
  expect(within(texts).queryByTestId('bot-icon')).toBeNull();
});

it('previews a logo config.yml sets as one path, and turns the default watermark off for it', async () => {
  const empty = CLIENT_ITEMS.filter(
    (leaf) => leaf.path !== 'client.layout.sidebarFooter.title',
  ).map((leaf) =>
    leaf.path === 'client.app.title' ? leaf : { ...leaf, value: null },
  );
  await renderPage(
    (call) =>
      call.method === 'GET' && call.path === 'config'
        ? {
            data: [
              ...ITEMS,
              ...empty,
              // One path for every variant: the list has the parent alone, without its four fields.
              item('client.app.logo', {
                value: '/assets/custom-logo.svg',
                source: 'deployment',
                sourceName: 'config.yml',
              }),
              item('client.layout.sidebarFooter', {
                type: 'boolean',
                value: false,
                source: 'deployment',
                sourceName: 'config.yml',
              }),
            ],
            meta: meta(),
          }
        : defaultHandler(call),
    '/?section=client',
  );
  const preview = await screen.findByRole('figure', { name: 'Live preview' });
  expect(preview.querySelector('img')).toHaveAttribute(
    'src',
    '/assets/custom-logo.svg',
  );
  // No empty, unexplained fields for the parts config.yml does not have: a note points at the setting below.
  expect(
    screen.queryByRole('textbox', { name: 'Logo (light mode)' }),
  ).toBeNull();
  expect(screen.queryByRole('textbox', { name: 'Title' })).toBeNull();
  for (const path of ['client.app.logo', 'client.layout.sidebarFooter'])
    expect(
      screen.getByText(
        `config.yml sets ${path} as a single value; view it in the list below and change it in config.yml.`,
      ),
    ).toBeVisible();
  expect(preview.querySelector('[data-preview-watermark]')).toBeNull();
  expect(
    screen.getByRole('switch', { name: 'Show the brand watermark' }),
  ).not.toBeChecked();
  // The setting itself stays listed with the other settings.
  expect(rowNow('client.app.logo')).not.toBeNull();
  await userEvent.click(screen.getByRole('radio', { name: /^Dark/u }));
  expect(preview.querySelector('img')).toHaveAttribute(
    'src',
    '/assets/custom-logo.svg',
  );
});

it('opens the section the address names from the toolbar select while searching', async () => {
  await renderPage(defaultHandler, '/?section=logging');
  await userEvent.type(screen.getByRole('searchbox'), 'redis');
  expect(screen.getByTestId('location')).toHaveTextContent(
    '?section=logging&q=redis',
  );
  await userEvent.click(
    screen.getAllByRole('button', {
      name: 'Show or hide the section list',
    })[0]!,
  );
  // No section is open while searching, so the select names none, and choosing the address's own opens its panel.
  const select = screen.getByRole('combobox', { name: 'Section' });
  expect(select).not.toHaveTextContent('Logging');
  await selectOption(select, /^Logging/u);
  expect(screen.getByTestId('location')).toHaveTextContent('?section=logging');
  expect(screen.getByTestId('location')).not.toHaveTextContent('q=');
  expect(screen.getByRole('searchbox')).toHaveValue('');
  expect(await row('logging.level')).not.toBeNull();
});
