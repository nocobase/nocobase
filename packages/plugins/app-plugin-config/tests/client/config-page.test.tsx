import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { act, fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';

import type {
  ConfigFieldComponentProps,
  ConfigNamedEntryGroupView,
  ConfigSectionComponentProps,
  ConfigVariantFormProps,
} from '@nocobase/app-client/config';
import { useLocation, useNavigate } from 'react-router';

import config, {
  CONFIG_NAMESPACE,
  type ConfigClusterStatus,
  type ConfigItem,
  type ConfigListMeta,
} from '../../client/index.js';
import ConfigPage from '../../client/pages/config/index.js';

const permission = vi.hoisted(() => ({ canUpdate: true }));
vi.mock('@nocobase/app-plugin-authorization/client', () => ({
  useCan: () => ({
    can: permission.canUpdate,
    isPending: false,
    error: undefined,
    retry: () => undefined,
  }),
}));

beforeEach(() => {
  permission.canUpdate = true;
});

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

const UPDATE = {
  revision: '15',
  changed: true,
  changedPaths: ['logging.level'],
  applied: ['logging.level'],
  pendingRestart: [],
  pendingRestartAll: [],
  shadowed: [],
  warnings: [],
  dryRun: false,
  takesEffect: 'now',
  hint: '',
};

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

const defaultHandler: Handler = ({ method, path, json }) => {
  if (method === 'GET' && path === 'config')
    return { data: ITEMS, meta: meta() };
  if (method === 'GET' && path === 'config/status') return { data: STATUS };
  if (method === 'PATCH' && path === 'config')
    return {
      data: {
        ...UPDATE,
        dryRun: (json as { dryRun?: boolean }).dryRun === true,
      },
    };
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

/**
 * Picks an option without a pointer, as a draft changed behind an open dialog would be: the dialog keeps pointer events
 * away from the page, so the events go to the select directly.
 */
async function selectOptionBehind(
  combobox: HTMLElement,
  name: string,
): Promise<void> {
  fireEvent.click(combobox);
  const option = await screen.findByRole('option', { name, hidden: true });
  fireEvent.pointerDown(option);
  fireEvent.mouseDown(option);
  fireEvent.pointerUp(option);
  fireEvent.mouseUp(option);
  fireEvent.click(option);
}

/** The names of the options a select offers, read by opening it. */
async function optionNames(combobox: HTMLElement): Promise<string[]> {
  await userEvent.click(combobox);
  const listbox = await screen.findByRole('listbox');
  const names = within(listbox)
    .getAllByRole('option')
    .map((option) => option.textContent ?? '');
  await userEvent.keyboard('{Escape}');
  return names;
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
  expect(timeout.getByText('30s')).toHaveClass('line-through');
  expect(timeout.getByText('60s')).toBeInTheDocument();
  expect(
    within(await row('jobs.default')).getByText(
      'Needs every instance restarted',
    ),
  ).toBeInTheDocument();
  // `jobs.default` offers the jobs configurations the list shows.
  expect(
    await optionNames(within(await row('jobs.default')).getByRole('combobox')),
  ).toEqual(['memory', 'redis']);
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
  // A secret is a blank password field and the server's placeholder is never shown.
  const secret = within(
    await row('mailers.system.auth.password'),
  ).getByPlaceholderText(/leave blank to keep/u);
  expect(secret).toHaveAttribute('type', 'password');
  expect(secret).toHaveValue('');
  expect(screen.queryByText('[redacted]')).toBeNull();
  // A section no plugin registers is listed under Extensions by its key, with a control by type.
  const nav = screen.getByRole('navigation', {
    name: 'Configuration sections',
  });
  expect(
    nav.querySelector(
      '[data-category="extensions"] [data-section-link="acme"]',
    ),
  ).not.toBeNull();
  expect(
    within(await row('acme.feature.enabled')).getByRole('switch'),
  ).toBeInTheDocument();
  expect(
    within(await row('acme.allowedHosts')).getByRole('textbox'),
  ).toHaveValue('["a.example.com"]');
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

it('edits automatic sign-in and a token limit as a boolean and a number and shows both pending values', async () => {
  const signIn = 'auth.emailAndPassword.autoSignIn';
  const limit = 'ai.maxOutputTokens';
  const paths = [signIn, limit];
  let saved = false;
  const api = await renderPage((call) => {
    if (call.method === 'GET' && call.path === 'config') {
      const setting = (
        path: string,
        value: boolean | number,
        pendingValue: boolean | number,
      ) =>
        item(path, {
          ...editable,
          type: typeof value === 'boolean' ? 'boolean' : 'number',
          value,
          baseValue: value,
          actions: saved ? ['set', 'reset'] : ['set'],
          status: saved ? 'pendingRestart' : 'default',
          ...(saved ? { pendingValue, source: 'store' as const } : {}),
        });
      return {
        data: [setting(signIn, true, false), setting(limit, 8000, 16000)],
        meta: meta({
          pendingRestart: saved ? paths : [],
          pendingRestartAll: [],
        }),
      };
    }
    if (call.method === 'PATCH' && call.path === 'config') {
      saved = !isDryRun(call);
      return {
        data: {
          ...UPDATE,
          dryRun: !saved,
          changedPaths: paths,
          applied: [],
          pendingRestart: paths,
          takesEffect: 'restart',
        },
      };
    }
    return defaultHandler(call);
  });
  const toggle = await screen.findByRole('switch');
  expect(toggle).toBeChecked();
  await userEvent.click(toggle);
  const count = within(await row(limit)).getByRole('spinbutton');
  expect(count).toHaveValue(8000);
  fireEvent.change(count, { target: { value: '16000' } });
  await userEvent.click(
    screen.getByRole('button', { name: 'Check and save (2)' }),
  );
  const dialog = await screen.findByRole('dialog');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
  expect(api).toHaveBeenCalledWith(
    expect.objectContaining({
      method: 'PATCH',
      json: {
        expectedRevision: '14',
        changes: expect.arrayContaining([
          { op: 'set', path: signIn, value: false },
          { op: 'set', path: limit, value: 16000 },
        ]),
      },
    }),
  );
  expect(await screen.findByText('16000')).toBeInTheDocument();
  for (const path of paths) {
    const setting = within(await row(path));
    expect(setting.getByText('Waiting for restart')).toBeInTheDocument();
    expect(
      setting.getByRole('button', { name: 'Reset to default' }),
    ).toBeInTheDocument();
  }
});

it('saves a change after a dry run and reports that it applies now', async () => {
  const api = await renderPage(defaultHandler);
  await selectOption(
    within(await row('logging.level')).getByRole('combobox'),
    'debug',
  );
  expect(
    within(await row('logging.level')).getByText('Unsaved'),
  ).toBeInTheDocument();
  // The change list shows each unsaved change with its old and new value, and undoes one on its own.
  await userEvent.click(
    within(await row('acme.feature.enabled')).getByRole('switch'),
  );
  await userEvent.click(screen.getByRole('button', { name: 'View changes' }));
  const changes = await screen.findByRole('dialog', {
    name: 'Unsaved changes',
  });
  const level = changes.querySelector<HTMLElement>(
    '[data-draft-path="logging.level"]',
  )!;
  expect(within(level).getByText('info')).toHaveClass('line-through');
  expect(within(level).getByText('debug')).toBeInTheDocument();
  await userEvent.click(
    within(changes).getByRole('button', {
      name: 'Undo this change: acme.feature.enabled',
    }),
  );
  expect(
    changes.querySelector('[data-draft-path="acme.feature.enabled"]'),
  ).toBeNull();
  await userEvent.keyboard('{Escape}');
  await userEvent.click(
    screen.getByRole('button', { name: 'Check and save (1)' }),
  );
  const dialog = await screen.findByRole('dialog');
  expect(
    within(dialog).getByText(
      'Everything takes effect immediately; no restart needed.',
    ),
  ).toBeInTheDocument();
  expect(within(dialog).getByText('Immediately')).toBeInTheDocument();
  expect(api).toHaveBeenCalledWith(
    expect.objectContaining({
      method: 'PATCH',
      json: {
        expectedRevision: '14',
        dryRun: true,
        changes: [{ op: 'set', path: 'logging.level', value: 'debug' }],
      },
    }),
  );
  await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
  expect(
    await screen.findByText('Saved revision #15; the changes are in effect.'),
  ).toBeInTheDocument();
  expect(api).toHaveBeenCalledWith(
    expect.objectContaining({
      method: 'PATCH',
      json: {
        expectedRevision: '14',
        changes: [{ op: 'set', path: 'logging.level', value: 'debug' }],
      },
    }),
  );
  expect(screen.queryByRole('button', { name: /Check and save/u })).toBeNull();
});

it('shows an empty placeholder for unset select options and uses server-declared enums', async () => {
  const scheme = 'client.app.defaultColorScheme';
  const theme = 'client.app.defaultTheme';
  const api = await renderPage((call) => {
    if (call.method === 'GET' && call.path === 'config') {
      return {
        data: [
          item(scheme, {
            ...editable,
            type: 'string',
            value: null,
            apply: 'live',
            actions: ['set'],
            enum: ['light', 'dark', 'system'],
          }),
          item(theme, {
            ...editable,
            type: 'string',
            value: null,
            apply: 'live',
            actions: ['set'],
            enum: ['compact', 'default', 'brand'],
          }),
        ],
        meta: meta({ pendingRestart: [], pendingRestartAll: [] }),
      };
    }
    if (call.method === 'PATCH' && call.path === 'config') {
      return {
        data: {
          ...UPDATE,
          dryRun: isDryRun(call),
          changedPaths: [scheme, theme],
          applied: [scheme, theme],
          pendingRestart: [],
          takesEffect: 'now',
        },
      };
    }
    return defaultHandler(call);
  });
  // The client section has a panel of its own; a search lists its settings as generic rows.
  await userEvent.type(screen.getByRole('searchbox'), 'client.app.default');
  expect(
    within(await row(scheme)).getByText('Default color scheme'),
  ).toBeInTheDocument();
  expect(
    within(await row(theme)).getByText('Default theme'),
  ).toBeInTheDocument();
  const schemeSelect = within(await row(scheme)).getByRole('combobox');
  const themeSelect = within(await row(theme)).getByRole('combobox');
  // Nothing stored: each select says which value applies instead of showing an empty one.
  expect(schemeSelect).toHaveTextContent('Not set');
  expect(themeSelect).toHaveTextContent('Not set');
  expect(await optionNames(themeSelect)).toEqual([
    'compact',
    'default',
    'brand',
  ]);
  await selectOption(schemeSelect, 'light');
  await selectOption(themeSelect, 'brand');
  await userEvent.click(
    screen.getByRole('button', { name: 'Check and save (2)' }),
  );
  const dialog = await screen.findByRole('dialog');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
  expect(api).toHaveBeenCalledWith(
    expect.objectContaining({
      method: 'PATCH',
      json: {
        expectedRevision: '14',
        changes: expect.arrayContaining([
          { op: 'set', path: scheme, value: 'light' },
          { op: 'set', path: theme, value: 'brand' },
        ]),
      },
    }),
  );
});

it('sends a secret only when one is typed, and resets a stored value', async () => {
  const api = await renderPage(defaultHandler);
  const secret = within(
    await row('mailers.system.auth.password'),
  ).getByPlaceholderText(/leave blank to keep/u);
  await userEvent.type(secret, 'x');
  await userEvent.clear(secret);
  expect(screen.queryByRole('button', { name: /Check and save/u })).toBeNull();
  await userEvent.type(secret, 'n3w-pass');
  await userEvent.click(
    within(await row('api.timeout')).getByRole('button', {
      name: 'Reset to default',
    }),
  );
  expect(
    within(await row('api.timeout')).getByText('Resets to 30s'),
  ).toBeInTheDocument();
  await userEvent.click(
    screen.getByRole('button', { name: 'Check and save (2)' }),
  );
  const dialog = await screen.findByRole('dialog');
  // The dialog names a new secret without repeating it.
  expect(within(dialog).getByText('new secret')).toBeInTheDocument();
  expect(within(dialog).queryByText('n3w-pass')).toBeNull();
  expect(api).toHaveBeenCalledWith(
    expect.objectContaining({
      json: {
        expectedRevision: '14',
        dryRun: true,
        changes: [
          {
            op: 'set',
            path: 'mailers.system.auth.password',
            value: 'n3w-pass',
          },
          { op: 'unset', path: 'api.timeout' },
        ],
      },
    }),
  );
});

it('keeps the draft and offers a refresh when someone saved first', async () => {
  await renderPage((call) =>
    call.method === 'PATCH' && !(call.json as { dryRun?: boolean }).dryRun
      ? apiError(409, 'CONFIG_REVISION_CONFLICT', {
          current: '16',
          hint: 'Read GET /api/config again.',
        })
      : defaultHandler(call),
  );
  await userEvent.click(
    within(await row('acme.feature.enabled')).getByRole('switch'),
  );
  await userEvent.click(
    screen.getByRole('button', { name: 'Check and save (1)' }),
  );
  const dialog = await screen.findByRole('dialog');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
  expect(
    await within(dialog).findByText(
      /Someone else saved the configuration first \(now revision #16\)/u,
    ),
  ).toBeInTheDocument();
  expect(within(dialog).getByRole('button', { name: 'Save' })).toBeDisabled();
  await userEvent.click(
    within(dialog).getByRole('button', { name: 'Back to editing' }),
  );
  expect(
    screen.getByRole('button', { name: 'Check and save (1)' }),
  ).toBeInTheDocument();
});

it('asks for a restart and explains how to restart by hand when the deployment cannot', async () => {
  const api = await renderPage((call) =>
    call.method === 'POST' && call.path === 'config/restart'
      ? apiError(400, 'CONFIG_RESTART_UNAVAILABLE', {
          hint: 'Restart every instance through your process manager.',
        })
      : defaultHandler(call),
  );
  await userEvent.click(
    screen.getByRole('button', { name: 'Restart to apply' }),
  );
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText('api.timeout')).toBeInTheDocument();
  expect(within(dialog).getByText('redis')).toBeInTheDocument();
  await userEvent.click(
    within(dialog).getByRole('radio', { name: /^All at once/u }),
  );
  await userEvent.click(
    within(dialog).getByRole('button', { name: 'Restart' }),
  );
  expect(
    await within(dialog).findByText(
      'This deployment cannot restart instances from here.',
    ),
  ).toBeInTheDocument();
  expect(
    within(dialog).getByText(
      'Restart every instance through your process manager.',
    ),
  ).toBeInTheDocument();
  expect(api).toHaveBeenCalledWith(
    expect.objectContaining({ method: 'POST', json: { scope: 'all' } }),
  );
});

it('shows a viewer the values without any way to change them or restart', async () => {
  permission.canUpdate = false;
  const viewerItems = ITEMS.map((entry) => ({
    ...entry,
    editable: false,
    readonlyReason: 'noPermission' as const,
    actions: [],
  }));
  await renderPage((call) =>
    call.path === 'config'
      ? { data: viewerItems, meta: meta() }
      : defaultHandler(call),
  );
  expect(
    screen.getByText('You can view the configuration but not change it'),
  ).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Restart to apply' })).toBeNull();
  await expectNoEditors();
  expect(screen.queryByRole('button', { name: /Editable/u })).toBeNull();
  expect(
    within(await row('logging.level')).getByText('View only'),
  ).toBeInTheDocument();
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
  expect(
    screen.getByRole('button', { name: 'Restart waiting instances' }),
  ).toBeInTheDocument();
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

const isDryRun = (call: { json?: unknown }) =>
  (call.json as { dryRun?: boolean } | undefined)?.dryRun === true;

it('never shows a typed secret once its setting leaves the list, and refuses to send it', async () => {
  let listed = ITEMS;
  await renderPage((call) =>
    call.method === 'GET' && call.path === 'config'
      ? { data: listed, meta: meta() }
      : defaultHandler(call),
  );
  await userEvent.type(
    within(await row('mailers.system.auth.password')).getByPlaceholderText(
      /leave blank to keep/u,
    ),
    'n3w-pass',
  );
  listed = ITEMS.filter(
    (entry) => entry.path !== 'mailers.system.auth.password',
  );
  await userEvent.click(screen.getByRole('button', { name: 'Refresh' }));
  expect(
    await screen.findByText(
      /no longer offered as they were: mailers\.system\.auth\.password/u,
    ),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Check and save (1)' }),
  ).toBeDisabled();
  expect(document.body.textContent).not.toContain('n3w-pass');
});

it('saves exactly what the dry run checked, and keeps drafts made while saving', async () => {
  const dryRun = deferred<unknown>();
  const write = deferred<unknown>();
  const api = await renderPage((call) => {
    if (call.method === 'PATCH' && isDryRun(call)) {
      const value = (call.json as { changes: { value?: unknown }[] }).changes[0]
        ?.value;
      return value === 'debug'
        ? dryRun.promise
        : { data: { ...UPDATE, dryRun: true } };
    }
    if (call.method === 'PATCH') return write.promise;
    return defaultHandler(call);
  });
  const select = within(await row('logging.level')).getByRole('combobox');
  await selectOption(select, 'debug');
  await userEvent.click(
    screen.getByRole('button', { name: 'Check and save (1)' }),
  );
  // The draft changes while the dry run of `debug` is still running.
  await selectOptionBehind(select, 'warn');
  dryRun.resolve({ data: { ...UPDATE, dryRun: true } });
  const dialog = await screen.findByRole('dialog');
  expect(
    await within(dialog).findByText(/changed after the check/u),
  ).toBeInTheDocument();
  expect(within(dialog).getByRole('button', { name: 'Save' })).toBeDisabled();
  await userEvent.click(
    within(dialog).getByRole('button', { name: 'Check again' }),
  );
  await vi.waitFor(() =>
    expect(within(dialog).getByRole('button', { name: 'Save' })).toBeEnabled(),
  );
  expect(within(dialog).getByText('warn')).toBeInTheDocument();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
  await userEvent.click(
    within(dialog).getByRole('button', { name: 'Back to editing' }),
  );
  // A draft made while the save is under way survives its success.
  await userEvent.click(
    within(await row('acme.feature.enabled')).getByRole('switch'),
  );
  write.resolve({ data: UPDATE });
  expect(await screen.findByText(/Saved revision #15/u)).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Check and save (1)' }),
  ).toBeInTheDocument();
  const writes = api.mock.calls
    .map(([call]) => call)
    .filter((call) => call.method === 'PATCH' && !isDryRun(call));
  expect(writes).toEqual([
    expect.objectContaining({
      json: {
        expectedRevision: '14',
        changes: [{ op: 'set', path: 'logging.level', value: 'warn' }],
      },
    }),
  ]);
});

it('offers no editor to someone without the update permission, whatever the list says', async () => {
  permission.canUpdate = false;
  await renderPage(defaultHandler);
  expect(
    screen.getByText('You can view the configuration but not change it'),
  ).toBeInTheDocument();
  await expectNoEditors();
  expect(screen.queryByRole('button', { name: 'Reset to default' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Restart to apply' })).toBeNull();
  expect(
    within(await row('logging.level')).getByText('View only'),
  ).toBeInTheDocument();
});

it('restarts only for settings waiting on online instances, and says when every instance restarts', async () => {
  const settled = ITEMS.map((entry) =>
    entry.status === 'pendingRestart'
      ? { ...entry, status: 'customized' as const, pendingValue: undefined }
      : entry,
  );
  let nodes = [
    { ...NODE, nodeId: 'web-1' },
    {
      ...NODE,
      nodeId: 'web-2',
      online: false,
      pendingRestart: ['api.timeout'],
    },
  ];
  const handler: Handler = (call) => {
    if (call.path === 'config')
      return {
        data: settled,
        meta: meta({ pendingRestart: [], pendingRestartAll: [] }),
      };
    if (call.path === 'config/status')
      return { data: { ...STATUS, items: nodes } };
    return defaultHandler(call);
  };
  await renderPage(handler, '/?tab=nodes');
  await screen.findByText('web-2');
  // Only an offline instance waits: nothing to restart.
  expect(
    screen.queryByRole('button', { name: 'Restart waiting instances' }),
  ).toBeNull();
  expect(screen.queryByRole('button', { name: 'Restart to apply' })).toBeNull();
  nodes = [
    { ...NODE, nodeId: 'web-1' },
    { ...NODE, nodeId: 'web-2', pendingRestartAll: ['jobs.default'] },
  ];
  await userEvent.click(screen.getByRole('button', { name: 'Refresh' }));
  await userEvent.click(
    await screen.findByRole('button', { name: 'Restart waiting instances' }),
  );
  const dialog = await screen.findByRole('dialog');
  const target = within(
    dialog.querySelector<HTMLElement>('[data-path="jobs.default"]')!,
  );
  expect(
    target.getByText('Needs every instance restarted'),
  ).toBeInTheDocument();
  expect(
    target.getByText(/known only to the other instances/u),
  ).toBeInTheDocument();
  expect(
    within(dialog).getByText(/all instances restart/u),
  ).toBeInTheDocument();
  expect(
    within(dialog).queryByText('No setting is waiting for a restart.'),
  ).toBeNull();
});

it('trusts the dry run for a mix of a waiting value set back and an overridden one', async () => {
  // What the server answers when `api.timeout` goes back to the running value and `api.bodyLimit` is hidden by a variable.
  await renderPage((call) =>
    call.method === 'PATCH'
      ? {
          data: {
            ...UPDATE,
            dryRun: true,
            changedPaths: ['api.timeout', 'api.bodyLimit'],
            applied: [],
            pendingRestart: [],
            pendingRestartAll: [],
            shadowed: [{ path: 'api.bodyLimit', variable: 'API_BODY_LIMIT' }],
            takesEffect: 'shadowed',
          },
        }
      : defaultHandler(call),
  );
  const timeout = within(await row('api.timeout')).getByRole('textbox');
  await userEvent.clear(timeout);
  await userEvent.type(timeout, '30s');
  // The editor starts from the stored value, not the one the variable sets.
  const bodyLimit = within(await row('api.bodyLimit')).getByRole('textbox');
  expect(bodyLimit).toHaveValue('10mb');
  await userEvent.clear(bodyLimit);
  await userEvent.type(bodyLimit, '15mb');
  await userEvent.click(
    screen.getByRole('button', { name: 'Check and save (2)' }),
  );
  const dialog = await screen.findByRole('dialog');
  expect(
    await within(dialog).findByText(
      'An environment variable overrides some changes, so the running value stays.',
    ),
  ).toBeInTheDocument();
  const entry = (path: string) =>
    within(dialog.querySelector<HTMLElement>(`[data-path="${path}"]`)!);
  expect(entry('api.timeout').getByText('Immediately')).toBeInTheDocument();
  expect(
    entry('api.bodyLimit').getByText('Overridden by environment'),
  ).toBeInTheDocument();
  expect(within(dialog).queryByText(/restart/iu)).toBeNull();
  expect(entry('api.bodyLimit').getByText('10mb')).toHaveClass('line-through');
  expect(entry('api.bodyLimit').queryByText('20mb')).toBeNull();
});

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

it('never puts a typed secret into an editor once the setting stops being secret, and saves the rest after it is undone', async () => {
  let listed = ITEMS;
  const api = await renderPage((call) =>
    call.method === 'GET' && call.path === 'config'
      ? { data: listed, meta: meta() }
      : defaultHandler(call),
  );
  await selectOption(
    within(await row('logging.level')).getByRole('combobox'),
    'debug',
  );
  await userEvent.type(
    within(await row('mailers.system.auth.password')).getByPlaceholderText(
      /leave blank to keep/u,
    ),
    'n3w-pass',
  );
  // Same path, still writable, but no longer secret.
  listed = ITEMS.map((entry) =>
    entry.path === 'mailers.system.auth.password'
      ? { ...entry, secret: false, value: 'plain', baseValue: 'plain' }
      : entry,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Refresh' }));
  const password = within(await row('mailers.system.auth.password'));
  expect(
    await password.findByText(/whether the setting is secret has changed/u),
  ).toBeInTheDocument();
  expect(password.queryByRole('textbox')).toBeNull();
  for (const input of document.querySelectorAll('input'))
    expect(input.value).not.toContain('n3w-pass');
  expect(document.body.textContent).not.toContain('n3w-pass');
  expect(
    screen.getByRole('button', { name: 'Check and save (2)' }),
  ).toBeDisabled();
  await userEvent.click(
    password.getByRole('button', { name: 'Undo invalid change' }),
  );
  // The other draft stays and can be saved; the setting can be edited afresh.
  expect(password.getByRole('textbox')).toHaveValue('plain');
  await userEvent.click(
    screen.getByRole('button', { name: 'Check and save (1)' }),
  );
  const dialog = await screen.findByRole('dialog');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
  expect(await screen.findByText(/Saved revision #15/u)).toBeInTheDocument();
  const sent = api.mock.calls
    .map(([call]) => call)
    .filter((call) => call.method === 'PATCH');
  expect(JSON.stringify(sent)).not.toContain('n3w-pass');
  expect(sent.at(-1)).toEqual(
    expect.objectContaining({
      json: {
        expectedRevision: '14',
        changes: [{ op: 'set', path: 'logging.level', value: 'debug' }],
      },
    }),
  );
});

it.each([
  {
    name: 'withdraws the change',
    list: () =>
      ITEMS.map((entry) =>
        entry.path === 'logging.level' ? { ...entry, actions: [] } : entry,
      ),
  },
  {
    name: 'changes the setting type',
    list: () =>
      ITEMS.map((entry) =>
        entry.path === 'logging.level'
          ? { ...entry, type: 'array' as const, value: ['info'] }
          : entry,
      ),
  },
  {
    name: 'takes away the update permission',
    list: () => {
      permission.canUpdate = false;
      return ITEMS;
    },
  },
])(
  'stops an open review from saving or checking again once a refresh at the same revision $name',
  async ({ list }) => {
    const refreshed = deferred<unknown>();
    let refreshing = false;
    const api = await renderPage((call) => {
      if (call.method === 'GET' && call.path === 'config' && refreshing)
        return refreshed.promise;
      return defaultHandler(call);
    });
    const select = within(await row('logging.level')).getByRole('combobox');
    await selectOption(select, 'debug');
    // A refresh is under way when the dry run is asked for.
    refreshing = true;
    await userEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await userEvent.click(
      screen.getByRole('button', { name: 'Check and save (1)' }),
    );
    const dialog = await screen.findByRole('dialog');
    await vi.waitFor(() =>
      expect(
        within(dialog).getByRole('button', { name: 'Save' }),
      ).toBeEnabled(),
    );
    // The draft changes after the check, so the dialog offers to check again.
    await selectOptionBehind(select, 'warn');
    expect(
      within(dialog).getByRole('button', { name: 'Check again' }),
    ).toBeEnabled();
    const dryRuns = api.mock.calls.filter(
      ([call]) => call.method === 'PATCH' && isDryRun(call),
    ).length;
    // It comes back at the same revision, and the draft no longer fits.
    refreshed.resolve({ data: list(), meta: meta() });
    expect(
      await within(dialog).findByText(/can no longer be saved as they are/u),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(
      within(dialog).queryByRole('button', { name: 'Check again' }),
    ).toBeNull();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    const patches = api.mock.calls.filter(([call]) => call.method === 'PATCH');
    expect(patches.some(([call]) => !isDryRun(call))).toBe(false);
    expect(patches).toHaveLength(dryRuns);
  },
);

it('blocks drafts whose setting changed type or that the caller may no longer make', async () => {
  let listed = ITEMS;
  await renderPage((call) =>
    call.method === 'GET' && call.path === 'config'
      ? { data: listed, meta: meta() }
      : defaultHandler(call),
  );
  await userEvent.click(
    within(await row('acme.feature.enabled')).getByRole('switch'),
  );
  listed = ITEMS.map((entry) =>
    entry.path === 'acme.feature.enabled'
      ? { ...entry, type: 'string' as const, value: 'off' }
      : entry,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Refresh' }));
  expect(
    await within(await row('acme.feature.enabled')).findByText(
      /the setting's type has changed/u,
    ),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Check and save (1)' }),
  ).toBeDisabled();
  await userEvent.click(
    screen.getByRole('button', { name: 'Undo invalid changes' }),
  );
  expect(screen.queryByRole('button', { name: /Check and save/u })).toBeNull();
  // Losing the update permission turns every draft into one that can only be undone.
  await selectOption(
    within(await row('logging.level')).getByRole('combobox'),
    'debug',
  );
  permission.canUpdate = false;
  await userEvent.click(screen.getByRole('button', { name: 'Refresh' }));
  expect(
    await within(await row('logging.level')).findByText(
      /you can no longer change settings/u,
    ),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Check and save (1)' }),
  ).toBeDisabled();
});

it('drops a slow dry run that a newer check has replaced', async () => {
  const slow = deferred<unknown>();
  const api = await renderPage((call) => {
    if (call.method === 'PATCH' && isDryRun(call)) {
      const value = (call.json as { changes: { value?: unknown }[] }).changes[0]
        ?.value;
      return value === 'debug'
        ? slow.promise
        : { data: { ...UPDATE, dryRun: true } };
    }
    return defaultHandler(call);
  });
  const select = within(await row('logging.level')).getByRole('combobox');
  await selectOption(select, 'debug');
  await userEvent.click(
    screen.getByRole('button', { name: 'Check and save (1)' }),
  );
  const dialog = await screen.findByRole('dialog');
  await selectOptionBehind(select, 'warn');
  await userEvent.click(
    within(dialog).getByRole('button', { name: 'Check again' }),
  );
  await vi.waitFor(() =>
    expect(within(dialog).getByRole('button', { name: 'Save' })).toBeEnabled(),
  );
  // The earlier check of `debug` answers last, and differently; it changes nothing.
  await act(async () => {
    slow.resolve({
      data: {
        ...UPDATE,
        dryRun: true,
        applied: [],
        pendingRestart: ['logging.level'],
        takesEffect: 'restart',
      },
    });
    await slow.promise;
  });
  expect(api).toHaveBeenCalledTimes(4);
  expect(within(dialog).getByText('Immediately')).toBeInTheDocument();
  expect(within(dialog).queryByText('After restart')).toBeNull();
  expect(within(dialog).getByRole('button', { name: 'Save' })).toBeEnabled();
});

it('stops a restart once the caller loses the permission while the dialog is open', async () => {
  const refreshed = deferred<unknown>();
  let refreshing = false;
  const api = await renderPage((call) =>
    call.method === 'GET' && call.path === 'config' && refreshing
      ? refreshed.promise
      : defaultHandler(call),
  );
  refreshing = true;
  await userEvent.click(screen.getByRole('button', { name: 'Refresh' }));
  await userEvent.click(
    screen.getByRole('button', { name: 'Restart to apply' }),
  );
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByRole('button', { name: 'Restart' })).toBeEnabled();
  permission.canUpdate = false;
  refreshed.resolve({ data: ITEMS, meta: meta() });
  await vi.waitFor(() =>
    expect(
      within(dialog).getByRole('button', { name: 'Restart' }),
    ).toBeDisabled(),
  );
  await userEvent.click(
    within(dialog).getByRole('button', { name: 'Restart' }),
  );
  expect(api.mock.calls.some(([call]) => call.path === 'config/restart')).toBe(
    false,
  );
});

it('agrees on what waits for a restart across the banner, the filter and the dialog', async () => {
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
  const expected = ['jobs.backends.redis.adapter', 'jobs.default'];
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
  await userEvent.click(
    screen.getByRole('button', { name: 'Restart to apply' }),
  );
  const dialog = await screen.findByRole('dialog');
  expect(
    [...dialog.querySelectorAll<HTMLElement>('[data-path]')]
      .map((element) => element.dataset.path)
      .sort(),
  ).toEqual(expected);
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
  expect(
    screen.getByRole('button', { name: 'Restart to apply' }),
  ).toBeEnabled();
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
  expect(screen.queryByRole('button', { name: 'Restart to apply' })).toBeNull();
  expect(
    screen.queryByRole('button', { name: 'Restart waiting instances' }),
  ).toBeNull();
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
  expect(
    screen.getByRole('button', { name: 'Restart waiting instances' }),
  ).toBeEnabled();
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
  await userEvent.click(
    screen.getByRole('button', { name: 'Restart to apply' }),
  );
  const dialog = await screen.findByRole('dialog');
  expect(
    [...dialog.querySelectorAll<HTMLElement>('[data-path]')]
      .map((element) => element.dataset.path)
      .sort(),
  ).toEqual(expected);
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
  expect(limit.getByText('20mb')).toHaveClass('line-through');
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

const changesOf = (call: { json?: unknown }) =>
  (call.json as { changes: unknown[] }).changes;

it('adds a mail provider to an empty group after a dry run, pointing at the field the server refuses', async () => {
  let stored = false;
  const api = await renderPage((call) => {
    if (call.method === 'GET' && call.path === 'config')
      return {
        data: stored
          ? [
              ...ITEMS,
              item('mail.providers.work.type', {
                value: undefined,
                pendingValue: 'imap-smtp',
                source: 'store',
                status: 'pendingRestart',
              }),
            ]
          : ITEMS,
        meta: meta({}, [JOBS_BACKENDS, MAIL_PROVIDERS]),
      };
    if (call.method === 'PATCH') {
      const [change] = changesOf(call) as [
        { value: { imap: { host: string } } },
      ];
      if (change.value.imap.host === 'bad')
        return apiError(400, 'CONFIG_INVALID', {
          paths: [
            {
              path: 'mail.providers.work.imap.host',
              message: 'Not a host name.',
            },
          ],
        });
      stored = !isDryRun(call);
      return {
        data: { ...UPDATE, dryRun: isDryRun(call), takesEffect: 'restart' },
      };
    }
    return defaultHandler(call);
  }, '/?section=mail');
  // An unsaved change elsewhere survives the entry being written.
  await selectOption(
    within(await row('logging.level')).getByRole('combobox'),
    'debug',
  );
  const providers = within(await openSection('mail'));
  expect(providers.getByText('Mail providers')).toBeInTheDocument();
  expect(
    providers.getByText('No entries yet. Add one to use it.'),
  ).toBeInTheDocument();
  await userEvent.click(providers.getByRole('button', { name: 'Add' }));
  const dialog = within(await screen.findByRole('dialog'));
  await userEvent.type(dialog.getByRole('textbox', { name: /^Name/u }), 'work');
  // Closing with input asks first; keeping it leaves the form as it was.
  await userEvent.keyboard('{Escape}');
  const discard = within(
    await screen.findByRole('alertdialog', {
      name: 'Discard unsaved changes?',
    }),
  );
  await userEvent.click(discard.getByRole('button', { name: 'Keep editing' }));
  expect(dialog.getByRole('textbox', { name: /^Name/u })).toHaveValue('work');
  await userEvent.click(dialog.getByRole('radio', { name: /imap-smtp/u }));
  expect(dialog.getByRole('spinbutton', { name: /imap\.port/u })).toHaveValue(
    993,
  );
  await userEvent.type(
    dialog.getByRole('textbox', { name: /imap\.host/u }),
    'bad',
  );
  await userEvent.click(dialog.getByRole('button', { name: 'Check and save' }));
  expect(await dialog.findByText('Not a host name.')).toBeInTheDocument();
  // The refused check never wrote anything.
  expect(
    api.mock.calls.filter(([call]) => call.method === 'PATCH'),
  ).toHaveLength(1);
  // Another type starts over: the refused check's note and marks on fields not filled yet go away.
  await userEvent.click(dialog.getByRole('radio', { name: /gmail/u }));
  expect(dialog.queryByRole('alert')).toBeNull();
  expect(dialog.queryByText('Required.')).toBeNull();
  await userEvent.click(dialog.getByRole('radio', { name: /imap-smtp/u }));
  await userEvent.clear(dialog.getByRole('textbox', { name: /imap\.host/u }));
  await userEvent.type(
    dialog.getByRole('textbox', { name: /imap\.host/u }),
    'imap.example.com',
  );
  await userEvent.click(dialog.getByRole('button', { name: 'Check and save' }));
  expect(
    await screen.findByText(
      'Saved revision #15; some changes take effect after a restart.',
    ),
  ).toBeInTheDocument();
  const writes = api.mock.calls
    .map(([call]) => call)
    .filter((call) => call.method === 'PATCH')
    .slice(1);
  const change = {
    op: 'set',
    path: 'mail.providers.work',
    value: { type: 'imap-smtp', imap: { host: 'imap.example.com', port: 993 } },
  };
  expect(writes.map((call) => call.json)).toEqual([
    { expectedRevision: '14', dryRun: true, changes: [change] },
    { expectedRevision: '14', changes: [change] },
  ]);
  const work = within(await screen.findByText('work')).getByText;
  expect(work).toBeDefined();
  expect(
    within(
      document.querySelector<HTMLElement>(
        '[data-entry="mail.providers.work"]',
      )!,
    ).getByText('Waiting for restart'),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Check and save (1)' }),
  ).toBeInTheDocument();
});

it('keeps a stored secret when an entry is edited, and blocks a new one without secrets keys', async () => {
  const api = await renderPage(
    (call) =>
      call.method === 'GET' && call.path === 'config'
        ? {
            data: [...ITEMS, ...GOOGLE],
            meta: meta(
              { store: { name: 'database', shared: true, sealed: false } },
              [JOBS_BACKENDS, MAIL_PROVIDERS],
            ),
          }
        : defaultHandler(call),
    '/?section=mail',
  );
  const google = within(
    document.querySelector<HTMLElement>(
      '[data-entry="mail.providers.google"]',
    )!,
  );
  expect(
    google.getByText('client.apps.googleusercontent.com'),
  ).toBeInTheDocument();
  expect(document.body.textContent).not.toContain('[redacted]');
  await userEvent.click(google.getByRole('button', { name: 'Edit' }));
  const dialog = within(await screen.findByRole('dialog'));
  expect(dialog.getByText('Secrets keys are not set')).toBeInTheDocument();
  const secret = dialog.getByPlaceholderText(
    'Stored encrypted · leave blank to keep',
  );
  expect(secret).toHaveValue('');
  await userEvent.type(secret, 'new-secret');
  expect(
    dialog.getByText('Cannot be saved until secrets keys are set.'),
  ).toBeInTheDocument();
  expect(dialog.getByRole('button', { name: 'Check and save' })).toBeDisabled();
  await userEvent.clear(secret);
  await userEvent.click(dialog.getByRole('button', { name: 'Check and save' }));
  await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(
    api.mock.calls
      .map(([call]) => call)
      .filter((call) => call.method === 'PATCH')
      .at(-1)?.json,
  ).toEqual({
    expectedRevision: '14',
    changes: [
      {
        op: 'set',
        path: 'mail.providers.google',
        value: {
          type: 'gmail',
          clientId: 'client.apps.googleusercontent.com',
          clientSecret: '[redacted]',
        },
      },
    ],
  });
  // A stored entry is deleted after a dry run.
  await userEvent.click(google.getByRole('button', { name: 'Delete' }));
  const remove = within(await screen.findByRole('alertdialog'));
  await userEvent.click(remove.getByRole('button', { name: 'Delete' }));
  await vi.waitFor(() =>
    expect(
      api.mock.calls
        .map(([call]) => call)
        .filter((call) => call.method === 'PATCH')
        .at(-1)?.json,
    ).toEqual({
      expectedRevision: '14',
      changes: [{ op: 'unset', path: 'mail.providers.google' }],
    }),
  );
});

it('keeps an entry dialog open from its dry run until the write is stored, and an earlier failed check never unlocks it', async () => {
  const checks = [deferred<unknown>(), deferred<unknown>()];
  const stored = [deferred<unknown>(), deferred<unknown>()];
  let checked = 0;
  let written = 0;
  const api = await renderPage((call) => {
    if (call.method === 'GET' && call.path === 'config')
      return {
        data: [...ITEMS, ...GOOGLE],
        meta: meta({}, [JOBS_BACKENDS, MAIL_PROVIDERS]),
      };
    if (call.method === 'PATCH' && isDryRun(call))
      return checks[checked++]!.promise;
    if (call.method === 'PATCH')
      return stored[written++]!.promise.then(() => ({
        data: { ...UPDATE, dryRun: false },
      }));
    return defaultHandler(call);
  }, '/?section=mail');
  const google = () =>
    within(
      document.querySelector<HTMLElement>(
        '[data-entry="mail.providers.google"]',
      )!,
    );
  const writes = () =>
    api.mock.calls.filter(
      ([call]) => call.method === 'PATCH' && !isDryRun(call),
    );
  /** Cancel, × and Escape all leave the dialog open, and nothing asks to discard. */
  const expectLocked = async (role: 'dialog' | 'alertdialog') => {
    const open = within(screen.getByRole(role));
    expect(open.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    expect(open.queryByRole('button', { name: 'Close' })).toBeNull();
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole(role)).toBeInTheDocument();
    expect(
      screen.queryByRole('alertdialog', { name: 'Discard unsaved changes?' }),
    ).toBeNull();
  };
  await userEvent.click(google().getByRole('button', { name: 'Edit' }));
  let dialog = within(await screen.findByRole('dialog'));
  const clientId = dialog.getByRole('textbox', { name: /clientId/u });
  await userEvent.clear(clientId);
  await userEvent.type(clientId, 'other.apps.googleusercontent.com');
  // The dry run already locks the dialog and freezes its inputs.
  await userEvent.click(dialog.getByRole('button', { name: 'Check and save' }));
  expect(clientId).toBeDisabled();
  await expectLocked('dialog');
  // A failed check unlocks it with the input kept; checking again locks it until the write is stored.
  await act(async () =>
    checks[0]!.resolve(
      apiError(409, 'CONFIG_REVISION_CONFLICT', { current: '16', hint: '' }),
    ),
  );
  expect(
    await dialog.findByText(/Someone else saved the configuration first/u),
  ).toBeInTheDocument();
  expect(dialog.getByRole('button', { name: 'Cancel' })).toBeEnabled();
  expect(clientId).toHaveValue('other.apps.googleusercontent.com');
  expect(writes()).toHaveLength(0);
  await userEvent.click(dialog.getByRole('button', { name: 'Check and save' }));
  await act(async () =>
    checks[1]!.resolve({ data: { ...UPDATE, dryRun: true } }),
  );
  await vi.waitFor(() => expect(writes()).toHaveLength(1));
  await expectLocked('dialog');
  await act(async () => stored[0]!.resolve(undefined));
  await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(writes()).toHaveLength(1);
  // A deletion is locked the same way while it writes.
  checks.push(deferred<unknown>());
  await userEvent.click(google().getByRole('button', { name: 'Delete' }));
  dialog = within(await screen.findByRole('alertdialog'));
  await userEvent.click(dialog.getByRole('button', { name: 'Delete' }));
  await expectLocked('alertdialog');
  await act(async () =>
    checks[2]!.resolve({ data: { ...UPDATE, dryRun: true } }),
  );
  await vi.waitFor(() => expect(writes()).toHaveLength(2));
  await expectLocked('alertdialog');
  await act(async () => stored[1]!.resolve(undefined));
  await vi.waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
});

/** A mail panel an application registers, made of the page's building blocks. */
function MailForm({ items, ui }: ConfigSectionComponentProps) {
  return (
    <div>
      <p>Mail console</p>
      <ui.DefaultSection />
      <ui.ItemList items={items} />
    </div>
  );
}

function PortPicker({ onChange }: ConfigFieldComponentProps) {
  return (
    <button type='button' onClick={() => onChange(1993)}>
      Use port 1993
    </button>
  );
}

it('composes a registered panel from the building blocks and uses a field control the section registers in the entry dialog', async () => {
  const api = await renderPage(
    (call) =>
      call.method === 'GET' && call.path === 'config'
        ? {
            data: [...ITEMS, ...GOOGLE],
            meta: meta({}, [JOBS_BACKENDS, MAIL_PROVIDERS]),
          }
        : defaultHandler(call),
    '/?section=mail',
    config({
      sections: [
        {
          section: 'mail',
          component: MailForm,
          fields: { 'providers.*.imap.port': { component: PortPicker } },
        },
      ],
    }),
  );
  expect(await screen.findByText('Mail console')).toBeInTheDocument();
  // The default panel shows the open section; the item list leaves the card's leaves out.
  expect(
    document.querySelectorAll('[data-entry="mail.providers.google"]'),
  ).toHaveLength(1);
  expect(rowNow('mail.providers.google.clientId')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Add' }));
  const dialog = within(await screen.findByRole('dialog'));
  await userEvent.type(dialog.getByRole('textbox', { name: /^Name/u }), 'work');
  await userEvent.click(dialog.getByRole('radio', { name: /imap-smtp/u }));
  await userEvent.type(
    dialog.getByRole('textbox', { name: /imap\.host/u }),
    'imap.example.com',
  );
  await userEvent.click(dialog.getByRole('button', { name: 'Use port 1993' }));
  await userEvent.click(dialog.getByRole('button', { name: 'Check and save' }));
  await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(
    api.mock.calls
      .map(([call]) => call)
      .filter((call) => call.method === 'PATCH')
      .at(-1)?.json,
  ).toEqual({
    expectedRevision: '14',
    changes: [
      {
        op: 'set',
        path: 'mail.providers.work',
        value: {
          type: 'imap-smtp',
          imap: { host: 'imap.example.com', port: 1993 },
        },
      },
    ],
  });
});

it('hands a registered type form what the built-in form knows: kept secrets, overriding variables and secrets keys', async () => {
  const received: ConfigVariantFormProps[] = [];
  function GmailForm(props: ConfigVariantFormProps) {
    received.push(props);
    return <p>Gmail console</p>;
  }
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
                      source: 'env' as const,
                      variable: 'GOOGLE_CLIENT_ID',
                    }
                  : leaf,
              ),
            ],
            meta: meta(
              { store: { name: 'database', shared: true, sealed: false } },
              [JOBS_BACKENDS, MAIL_PROVIDERS],
            ),
          }
        : defaultHandler(call),
    '/?section=mail',
    config({
      variants: [
        { path: 'mail.providers', variant: 'gmail', component: GmailForm },
      ],
    }),
  );
  await userEvent.click(
    within(
      document.querySelector<HTMLElement>(
        '[data-entry="mail.providers.google"]',
      )!,
    ).getByRole('button', { name: 'Edit' }),
  );
  expect(await screen.findByText('Gmail console')).toBeInTheDocument();
  expect(received.at(-1)).toMatchObject({
    mode: 'edit',
    keepsSecret: ['clientSecret'],
    shadowed: { clientId: 'GOOGLE_CLIENT_ID' },
    sealed: false,
  });
});

it('says to add an entry first when a field refers to a group that has none', async () => {
  const senders: ConfigNamedEntryGroupView = {
    ...MAIL_PROVIDERS,
    path: 'acme.senders',
    section: 'acme',
    discriminator: 'provider',
    variants: { smtp: { hasSecret: false, fields: [] } },
  };
  const channels: ConfigNamedEntryGroupView = {
    ...MAIL_PROVIDERS,
    path: 'notification.channels',
    section: 'notification',
    variants: {
      email: {
        hasSecret: false,
        fields: [
          { path: 'mailer', type: 'string', references: 'acme.senders' },
        ],
      },
    },
  };
  await renderPage(
    (call) =>
      call.method === 'GET' && call.path === 'config'
        ? { data: ITEMS, meta: meta({}, [senders, channels]) }
        : defaultHandler(call),
    '/?section=notification',
  );
  await userEvent.click(within(panel()).getByRole('button', { name: 'Add' }));
  const dialog = within(await screen.findByRole('dialog'));
  expect(dialog.getByRole('combobox', { name: /mailer/u })).toHaveTextContent(
    'Not set',
  );
  expect(
    dialog.getByText(/^No .+ yet\. Add one in its section first/u),
  ).toBeInTheDocument();
});

it('shows read-only groups and an entry group without permission on the same card, only to view', async () => {
  permission.canUpdate = false;
  await renderPage(
    (call) =>
      call.method === 'GET' && call.path === 'config'
        ? {
            data: [...ITEMS, ...GOOGLE],
            meta: meta({}, [
              JOBS_BACKENDS,
              {
                ...MAIL_PROVIDERS,
                writable: false,
                readonlyReason: 'noPermission',
              },
            ]),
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
  await userEvent.click(screen.getByRole('button', { name: 'Turn on' }));
  expect(
    screen.getByRole('button', { name: 'Check and save (1)' }),
  ).toBeInTheDocument();
  expect(
    within(
      nav.querySelector<HTMLElement>('[data-section-link="acme"]')!
        .parentElement!,
    ).getByLabelText('Unsaved changes: 1'),
  ).toHaveTextContent('1');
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
  permission.canUpdate = false;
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

it('edits the client section in its own panel, previewing every unsaved change, and saves them with the save bar', async () => {
  const api = await renderPage(
    (call) =>
      call.method === 'GET' && call.path === 'config'
        ? { data: [...ITEMS, ...CLIENT_ITEMS], meta: meta() }
        : defaultHandler(call),
    '/?section=client',
  );
  const preview = await screen.findByRole('figure', { name: 'Live preview' });
  expect(preview).toHaveAttribute('data-sidebar', 'sidebar');
  expect(within(preview).getByText('NocoBase')).toBeInTheDocument();
  const title = screen.getByRole('textbox', { name: 'Application title' });
  await userEvent.clear(title);
  await userEvent.type(title, 'Acme Cloud');
  await userEvent.click(screen.getByRole('radio', { name: /^Dark/u }));
  await userEvent.click(screen.getByRole('radio', { name: /^Floating/u }));
  await userEvent.click(
    screen.getByRole('radio', { name: /^Header, beside the avatar/u }),
  );
  await userEvent.click(
    screen.getByRole('switch', { name: 'Show the brand watermark' }),
  );
  expect(preview.querySelector('[data-preview-title]')).toHaveTextContent(
    'Acme Cloud',
  );
  expect(preview).toHaveAttribute('data-scheme', 'dark');
  expect(preview).toHaveAttribute('data-sidebar', 'floating');
  expect(preview).toHaveAttribute('data-entry', 'header');
  expect(preview.querySelector('[data-preview-watermark]')).not.toBeNull();
  // A setting without a control of its own is listed below, with the generic rows.
  expect(rowNow('client.personalSettings.openMode')).not.toBeNull();
  await userEvent.click(
    screen.getByRole('button', { name: /Check and save/u }),
  );
  const dialog = within(await screen.findByRole('dialog'));
  await userEvent.click(await dialog.findByRole('button', { name: 'Save' }));
  await vi.waitFor(() =>
    expect(
      api.mock.calls
        .map(([call]) => call)
        .filter((call) => call.method === 'PATCH' && !isDryRun(call)),
    ).toHaveLength(1),
  );
  const saved = api.mock.calls
    .map(([call]) => call)
    .filter((call) => call.method === 'PATCH')
    .at(-1)!;
  expect(changesOf(saved)).toEqual(
    expect.arrayContaining([
      { op: 'set', path: 'client.app.title', value: 'Acme Cloud' },
      { op: 'set', path: 'client.app.defaultColorScheme', value: 'dark' },
      { op: 'set', path: 'client.layout.sidebarVariant', value: 'floating' },
      { op: 'set', path: 'client.systemSettings.entry', value: 'header' },
      { op: 'set', path: 'client.app.watermark', value: true },
    ]),
  );
});

it('keeps a cleared title empty while config.yml has one, and drops the stored title only on an explicit reset', async () => {
  const overridden = CLIENT_ITEMS.map((leaf) =>
    leaf.path === 'client.app.title'
      ? {
          ...leaf,
          value: 'Acme Cloud',
          source: 'store' as const,
          baseValue: 'NocoBase',
          baseSource: {
            source: 'deployment' as const,
            sourceName: 'config.yml',
          },
          actions: ['set', 'reset'] as ConfigItem['actions'],
        }
      : leaf,
  );
  const api = await renderPage(
    (call) =>
      call.method === 'GET' && call.path === 'config'
        ? { data: [...ITEMS, ...overridden], meta: meta() }
        : defaultHandler(call),
    '/?section=client',
  );
  const title = await screen.findByRole('textbox', {
    name: 'Application title',
  });
  await userEvent.clear(title);
  // Cleared to retype, not back to config.yml's title.
  expect(title).toHaveValue('');
  await userEvent.type(title, 'Acme');
  expect(title).toHaveValue('Acme');
  await userEvent.click(
    screen.getByRole('button', { name: 'Reset to default: Application title' }),
  );
  expect(title).toHaveValue('NocoBase');
  expect(
    screen.queryByRole('button', {
      name: 'Reset to default: Application title',
    }),
  ).toBeNull();
  await userEvent.click(
    screen.getByRole('button', { name: /Check and save/u }),
  );
  const dialog = within(await screen.findByRole('dialog'));
  await userEvent.click(await dialog.findByRole('button', { name: 'Save' }));
  await vi.waitFor(() =>
    expect(
      api.mock.calls
        .map(([call]) => call)
        .filter((call) => call.method === 'PATCH' && !isDryRun(call)),
    ).toHaveLength(1),
  );
  const saved = api.mock.calls
    .map(([call]) => call)
    .filter((call) => call.method === 'PATCH')
    .at(-1)!;
  expect(changesOf(saved)).toEqual([{ op: 'unset', path: 'client.app.title' }]);
});

it('disables every control of the client panel for a caller who cannot change settings', async () => {
  permission.canUpdate = false;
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

it('gives a registered panel row actions on the entry card and shows an unsaved default there at once', async () => {
  const DISKS: ConfigNamedEntryGroupView = {
    path: 'drive.disks',
    section: 'drive',
    reserved: [],
    protected: [],
    discriminator: 'driver',
    writable: true,
    apply: 'restart',
    variants: { fs: { hasSecret: false, fields: [] } },
  };
  const disk = (name: string, pending: boolean) =>
    item(`drive.disks.${name}.driver`, {
      value: pending ? undefined : 'fs',
      ...(pending ? { pendingValue: 'fs', status: 'pendingRestart' } : {}),
      source: 'store',
    });
  function DriveForm({
    ui,
    namedEntries,
    onDraft,
  }: ConfigSectionComponentProps) {
    return (
      <ui.NamedEntriesCard
        group={namedEntries[0]!}
        renderActions={(entry) => (
          <button
            type='button'
            disabled={entry.pending}
            onClick={() =>
              onDraft('drive.default', { op: 'set', value: entry.name })
            }
          >
            {`Use ${entry.name}`}
          </button>
        )}
      />
    );
  }
  await renderPage(
    (call) =>
      call.method === 'GET' && call.path === 'config'
        ? {
            data: [
              ...ITEMS,
              item('drive.default', {
                ...editable,
                value: 'local',
                actions: ['set'],
              }),
              disk('local', false),
              disk('backup', false),
              disk('archive', true),
            ],
            meta: meta({}, [JOBS_BACKENDS, DISKS]),
          }
        : defaultHandler(call),
    '/?section=drive',
    config({ sections: [{ section: 'drive', component: DriveForm }] }),
  );
  const row = (name: string) =>
    within(
      document.querySelector<HTMLElement>(
        `[data-entry="drive.disks.${name}"]`,
      )!,
    );
  expect(row('local').getByText('Current default')).toBeInTheDocument();
  // The row says whether the entry waits for a restart.
  expect(
    row('archive').getByRole('button', { name: 'Use archive' }),
  ).toBeDisabled();
  await userEvent.click(
    row('backup').getByRole('button', { name: 'Use backup' }),
  );
  expect(row('backup').getByText('Current default')).toBeInTheDocument();
  expect(row('local').queryByText('Current default')).toBeNull();
  expect(screen.getByText('1 unsaved change')).toBeInTheDocument();
});

it('previews the shell as the template shows empty settings: the first preset, the watermark until a logo of its own, and the logo fallbacks', async () => {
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
  // An address the shell would not load, such as one with no leading slash or blanks only, is no logo of its own.
  for (const value of ['mark.svg', '   ', '//cdn.example.com/mark.svg']) {
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Logo mark (light mode)' }),
      { target: { value } },
    );
    expect(preview.querySelector('img')).toBeNull();
    expect(preview.querySelector('[data-preview-watermark]')).not.toBeNull();
  }
  // A mark alone stands in for the main logo too, and a logo of its own turns the watermark off.
  fireEvent.change(
    screen.getByRole('textbox', { name: 'Logo mark (light mode)' }),
    {
      target: { value: '/mark.svg' },
    },
  );
  expect(preview.querySelector('img')).toHaveAttribute('src', '/mark.svg');
  expect(preview.querySelector('[data-preview-watermark]')).toBeNull();
  await userEvent.click(screen.getByRole('radio', { name: /^Default/u }));
  expect(shell).toHaveAttribute('data-theme', 'default');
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

it('never shows in the change list a value typed for a setting that has since become secret', async () => {
  let listed = ITEMS;
  await renderPage((call) =>
    call.method === 'GET' && call.path === 'config'
      ? { data: listed, meta: meta() }
      : defaultHandler(call),
  );
  const timeout = within(await row('api.timeout')).getByRole('textbox');
  await userEvent.clear(timeout);
  await userEvent.type(timeout, 'leaky-value');
  // Same path, now secret: the server answers it redacted.
  listed = ITEMS.map((entry) =>
    entry.path === 'api.timeout'
      ? { ...entry, secret: true, value: '[redacted]', baseValue: '[redacted]' }
      : entry,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Refresh' }));
  expect(
    await within(await row('api.timeout')).findByText(
      /whether the setting is secret has changed/u,
    ),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'View changes' }));
  const changes = await screen.findByRole('dialog', {
    name: 'Unsaved changes',
  });
  expect(
    within(changes).getByText(/whether the setting is secret has changed/u),
  ).toBeInTheDocument();
  expect(document.body.textContent).not.toContain('leaky-value');
  // Undoing the last change closes the list; the next change does not reopen it.
  await userEvent.click(
    within(changes).getByRole('button', {
      name: 'Undo this change: api.timeout',
    }),
  );
  await vi.waitFor(() =>
    expect(
      screen.queryByRole('dialog', { name: 'Unsaved changes' }),
    ).toBeNull(),
  );
  await userEvent.click(
    within(await row('acme.feature.enabled')).getByRole('switch'),
  );
  expect(
    screen.getByRole('button', { name: 'View changes' }),
  ).toBeInTheDocument();
  expect(screen.queryByRole('dialog', { name: 'Unsaved changes' })).toBeNull();
});

/** Opens the Google mail provider's editor and types another client ID. */
async function editGoogleClientId(): Promise<HTMLElement> {
  await userEvent.click(
    within(
      document.querySelector<HTMLElement>(
        '[data-entry="mail.providers.google"]',
      )!,
    ).getByRole('button', { name: 'Edit' }),
  );
  const dialog = within(await screen.findByRole('dialog'));
  const clientId = dialog.getByRole('textbox', { name: /clientId/u });
  await userEvent.clear(clientId);
  await userEvent.type(clientId, 'other.apps.googleusercontent.com');
  return clientId;
}

/** Clicks a control the open dialog keeps out of reach of the pointer, as a link or the browser's Back still works. */
const clickBehind = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name, hidden: true }));

it('asks before leaving the page with an edited entry, and refuses to leave while it is checked and written', async () => {
  const check = deferred<unknown>();
  const write = deferred<unknown>();
  const api = await renderPage((call) => {
    if (call.method === 'GET' && call.path === 'config')
      return {
        data: [...ITEMS, ...GOOGLE],
        meta: meta({}, [JOBS_BACKENDS, MAIL_PROVIDERS]),
      };
    if (call.method === 'PATCH')
      return (isDryRun(call) ? check : write).promise.then(() => ({
        data: { ...UPDATE, dryRun: isDryRun(call) },
      }));
    return defaultHandler(call);
  }, '/before');
  const writes = () =>
    api.mock.calls.filter(
      ([call]) => call.method === 'PATCH' && !isDryRun(call),
    );
  await userEvent.click(
    screen.getByRole('button', { name: 'Open mail settings' }),
  );
  expect(screen.getByTestId('location')).toHaveTextContent('?section=mail');
  const clientId = await editGoogleClientId();
  const dialog = within(screen.getByRole('dialog'));
  // Leaving with the form's input asks first, and staying keeps it.
  clickBehind('Go elsewhere');
  let leave = within(
    await screen.findByRole('alertdialog', {
      name: 'Discard unsaved changes?',
    }),
  );
  await userEvent.click(leave.getByRole('button', { name: 'Keep editing' }));
  expect(screen.getByTestId('location')).toHaveTextContent('?section=mail');
  expect(clientId).toHaveValue('other.apps.googleusercontent.com');
  // Back during the dry run neither asks nor leaves, and the answer is written once, as the save asked.
  await userEvent.click(dialog.getByRole('button', { name: 'Check and save' }));
  clickBehind('Go back');
  await act(async () => {
    await new Promise((done) => setTimeout(done, 0));
  });
  expect(
    screen.queryByRole('alertdialog', { name: 'Discard unsaved changes?' }),
  ).toBeNull();
  expect(screen.getByTestId('location')).toHaveTextContent('?section=mail');
  expect(writes()).toHaveLength(0);
  await act(async () => check.resolve(undefined));
  await vi.waitFor(() => expect(writes()).toHaveLength(1));
  // Nor while it writes.
  clickBehind('Go elsewhere');
  await act(async () => {
    await new Promise((done) => setTimeout(done, 0));
  });
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(screen.getByTestId('location')).toHaveTextContent('?section=mail');
  await act(async () => write.resolve(undefined));
  await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(writes()).toHaveLength(1);
  // Once the entry is saved, Back leaves without asking.
  await userEvent.click(screen.getByRole('button', { name: 'Go back' }));
  await vi.waitFor(() =>
    expect(screen.getByTestId('location')).toBeEmptyDOMElement(),
  );
  leave = within(document.body);
  expect(leave.queryByRole('alertdialog')).toBeNull();
});

it('asks before Back to the search results unmounts an edited entry, while a draft moves between filters freely', async () => {
  await renderPage(
    (call) =>
      call.method === 'GET' && call.path === 'config'
        ? {
            data: [...ITEMS, ...GOOGLE],
            meta: meta({}, [JOBS_BACKENDS, MAIL_PROVIDERS]),
          }
        : defaultHandler(call),
    '/?section=mail&q=google',
  );
  await userEvent.click(screen.getByRole('button', { name: 'Open mail' }));
  expect(screen.getByTestId('location')).toHaveTextContent('?section=mail');
  const clientId = await editGoogleClientId();
  // Back would swap the panel for the results and lose the input, so it asks; staying keeps the address and the input.
  clickBehind('Go back');
  let leave = within(
    await screen.findByRole('alertdialog', {
      name: 'Discard unsaved changes?',
    }),
  );
  await userEvent.click(leave.getByRole('button', { name: 'Keep editing' }));
  await vi.waitFor(() =>
    expect(screen.getByTestId('location')).toHaveTextContent(
      /^\?section=mail$/u,
    ),
  );
  expect(clientId).toHaveValue('other.apps.googleusercontent.com');
  // Discarding goes back to the results.
  clickBehind('Go back');
  leave = within(
    await screen.findByRole('alertdialog', {
      name: 'Discard unsaved changes?',
    }),
  );
  await userEvent.click(
    leave.getByRole('button', { name: 'Discard and leave' }),
  );
  await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(screen.getByTestId('location')).toHaveTextContent(
    '?section=mail&q=google',
  );
  expect(screen.getByRole('searchbox')).toHaveValue('google');
  // A draft of the page itself never asks while moving between searches and sections.
  await userEvent.clear(screen.getByRole('searchbox'));
  await userEvent.click(
    within(await row('acme.feature.enabled')).getByRole('switch'),
  );
  expect(
    screen.getByRole('button', { name: 'Check and save (1)' }),
  ).toBeInTheDocument();
  await userEvent.type(screen.getByRole('searchbox'), 'redis');
  await userEvent.click(
    document.querySelector<HTMLElement>('[data-section-link="jobs"]')!,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Go back' }));
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(
    screen.getByRole('button', { name: 'Check and save (1)' }),
  ).toBeInTheDocument();
});

it('keeps every control of an entry form, Base UI radios, switches and selects included, locked while it is checked', async () => {
  const check = deferred<unknown>();
  const providers: ConfigNamedEntryGroupView = {
    ...MAIL_PROVIDERS,
    variants: {
      ...MAIL_PROVIDERS.variants,
      'imap-smtp': {
        hasSecret: true,
        fields: [
          { path: 'imap.host', type: 'string', required: true },
          { path: 'imap.port', type: 'number', required: true, default: 993 },
          { path: 'imap.secure', type: 'boolean' },
          { path: 'imap.auth', type: 'string', enum: ['plain', 'login'] },
        ],
      },
    },
  };
  const api = await renderPage((call) => {
    if (call.method === 'GET' && call.path === 'config')
      return { data: ITEMS, meta: meta({}, [JOBS_BACKENDS, providers]) };
    if (call.method === 'PATCH' && isDryRun(call))
      return check.promise.then(() => ({ data: { ...UPDATE, dryRun: true } }));
    return defaultHandler(call);
  }, '/?section=mail');
  await userEvent.click(within(panel()).getByRole('button', { name: 'Add' }));
  const dialog = within(await screen.findByRole('dialog'));
  await userEvent.type(dialog.getByRole('textbox', { name: /^Name/u }), 'work');
  await userEvent.click(dialog.getByRole('radio', { name: /imap-smtp/u }));
  await userEvent.type(
    dialog.getByRole('textbox', { name: /imap\.host/u }),
    'imap.example.com',
  );
  await userEvent.click(dialog.getByRole('button', { name: 'Check and save' }));
  await vi.waitFor(() =>
    expect(
      api.mock.calls.filter(
        ([call]) => call.method === 'PATCH' && isDryRun(call),
      ),
    ).toHaveLength(1),
  );
  // While the check runs, choosing another type, flipping a switch or picking an option changes nothing.
  const imap = dialog.getByRole('radio', { name: /imap-smtp/u });
  const gmail = dialog.getByRole('radio', { name: /gmail/u });
  expect(gmail).toHaveAttribute('aria-disabled', 'true');
  fireEvent.click(gmail);
  expect(imap).toHaveAttribute('aria-checked', 'true');
  expect(dialog.getByRole('textbox', { name: /imap\.host/u })).toHaveValue(
    'imap.example.com',
  );
  const secure = dialog.getByRole('switch');
  expect(secure).toHaveAttribute('aria-disabled', 'true');
  fireEvent.click(secure);
  expect(secure).toHaveAttribute('aria-checked', 'false');
  const auth = dialog.getByRole('combobox', { name: /imap\.auth/u });
  expect(auth).toBeDisabled();
  await act(async () => check.resolve(undefined));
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
