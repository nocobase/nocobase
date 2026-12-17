import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useNavigate } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';

import config, { CONFIG_NAMESPACE } from '../../client/index.js';
import { reloadPage } from '../../client/lib/reload.js';
import type { ConfigItemView } from '../../client/pages/settings/api.js';
import AppearancePage from '../../client/pages/settings/appearance.js';

vi.mock('../../client/lib/reload.js', () => ({ reloadPage: vi.fn() }));

beforeEach(() => vi.mocked(reloadPage).mockClear());

const leaf = (
  path: string,
  overrides: Partial<ConfigItemView> = {},
): ConfigItemView => ({
  path,
  value: null,
  source: 'defaults',
  actions: ['set'],
  ...overrides,
});

const APPEARANCE = [
  leaf('client.app.title', {
    value: 'Acme',
    source: 'store',
    baseValue: 'NocoBase',
    actions: ['set', 'reset'],
  }),
  leaf('client.app.logo.light'),
  leaf('client.layout.sidebarVariant', {
    enum: ['sidebar', 'floating', 'inset'],
  }),
];

const view = (
  items: readonly ConfigItemView[],
  overrides: Record<string, unknown> = {},
) => ({
  revision: '7',
  storeEnabled: true,
  canManage: true,
  items,
  locales: [
    { locale: 'en-US', label: 'English' },
    { locale: 'zh-CN', label: '中文' },
  ],
  ...overrides,
});

type Call = { method: string; path: string; json?: unknown };

function Leave() {
  const navigate = useNavigate();
  return (
    <button type='button' onClick={() => void navigate('/elsewhere')}>
      Go elsewhere
    </button>
  );
}

async function open(handler: (call: Call) => unknown) {
  const api = vi.fn(handler);
  await renderWithApp(
    <>
      <AppearancePage />
      <Leave />
    </>,
    {
      plugins: [config()],
      namespace: CONFIG_NAMESPACE,
      fetch: answerApi(api),
    },
  );
  return api;
}

const refused = (status: number, reason: string, metadata = {}) =>
  Response.json(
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
const saves = (api: ReturnType<typeof vi.fn>) =>
  api.mock.calls
    .map(([call]) => call as Call)
    .filter((call) => call.method === 'PATCH');

it('saves every change of the appearance together, by field, and reloads the page to show them', async () => {
  const api = await open(({ method }) =>
    method === 'GET'
      ? { data: view(APPEARANCE) }
      : { data: { ...view(APPEARANCE), revision: '8', takesEffect: 'now' } },
  );
  const title = await screen.findByRole('textbox', {
    name: 'Application title',
  });
  expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
  // The form uses labels without configuration paths or technical notes.
  expect(screen.queryByText('client.app.*')).toBeNull();
  // An application that offers no sidebar footer text of its own, as Community, shows no footer group, and a setting
  // the page was not given has no control.
  expect(screen.queryByText('Sidebar footer')).toBeNull();
  expect(
    screen.queryByRole('radiogroup', { name: 'Default color scheme' }),
  ).toBeNull();
  expect(
    screen.queryByRole('textbox', { name: 'Browser tab icon' }),
  ).toBeNull();

  await userEvent.clear(title);
  await userEvent.type(title, 'Acme Cloud');
  await userEvent.click(screen.getByRole('radio', { name: 'Floating' }));
  expect(
    within(screen.getByRole('figure', { name: 'Live preview' })).getByText(
      'Acme Cloud',
    ),
  ).toBeVisible();
  // The save bar sits at the foot of the form column, so it lines up with the cards and stays clear of the preview.
  const column = screen
    .getByRole('button', { name: 'Save' })
    .closest('[data-form-column]');
  expect(column?.lastElementChild).toHaveAttribute('data-save-bar');
  expect(
    within(column as HTMLElement).queryByRole('figure', {
      name: 'Live preview',
    }),
  ).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));

  expect(
    await screen.findByText('Saved. Reloading the page to apply the change…'),
  ).toBeVisible();
  // The toast is read before the page reloads.
  expect(reloadPage).not.toHaveBeenCalled();
  await vi.waitFor(() => expect(reloadPage).toHaveBeenCalledTimes(1), {
    timeout: 3000,
  });
  expect(saves(api)).toMatchObject([
    {
      path: 'config/appearance',
      json: {
        revision: '7',
        title: 'Acme Cloud',
        sidebarVariant: 'floating',
      },
    },
  ]);
  expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
});

it('returns a setting to its default by removing the stored value', async () => {
  const api = await open(({ method }) =>
    method === 'GET'
      ? { data: view(APPEARANCE) }
      : { data: { ...view(APPEARANCE), takesEffect: 'now' } },
  );
  await userEvent.click(
    await screen.findByRole('button', {
      name: 'Reset to default: Application title',
    }),
  );
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  await vi.waitFor(() => expect(saves(api)).toHaveLength(1));
  expect(saves(api)[0]!.json).toEqual({ revision: '7', title: null });
});

it('names the value a save was refused for and keeps what was typed', async () => {
  await open(({ method }) =>
    method === 'GET'
      ? { data: view(APPEARANCE) }
      : refused(400, 'CONFIG_INVALID', {
          paths: [{ path: 'client.app.logo.light' }],
        }),
  );
  const logo = await screen.findByRole('textbox', {
    name: 'Logo (light mode)',
  });
  await userEvent.type(logo, 'nowhere');
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(
    await screen.findByText('Check these values: Logo (light mode)'),
  ).toBeVisible();
  expect(logo).toHaveValue('nowhere');
});

it('keeps the changes when someone saved first, and saves them at the new revision', async () => {
  let revision = '7';
  const api = await open(({ method, json }) => {
    if (method === 'GET') return { data: view(APPEARANCE, { revision }) };
    if ((json as { revision: string }).revision === '7') {
      revision = '8';
      return refused(409, 'CONFIG_REVISION_CONFLICT');
    }
    return { data: { ...view(APPEARANCE), takesEffect: 'now' } };
  });
  await userEvent.click(await screen.findByRole('radio', { name: 'Inset' }));
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  await screen.findByText(/Someone else changed the configuration first/u);
  await vi.waitFor(() => expect(api).toHaveBeenCalledTimes(3));
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  await screen.findByText('Saved. Reloading the page to apply the change…');
  expect(saves(api)[1]!.json).toEqual({
    revision: '8',
    sidebarVariant: 'inset',
  });
});

it('shows a setting an environment variable fixes with the value in use, locked', async () => {
  await open(() => ({
    data: view([
      leaf('client.app.title', {
        value: 'From the environment',
        source: 'env',
        variable: 'APP_TITLE',
        shadowedBy: 'APP_TITLE',
        storeValue: 'Stored',
      }),
    ]),
  }));
  const title = await screen.findByRole('textbox', {
    name: 'Application title',
  });
  expect(title).toHaveValue('From the environment');
  expect(title).toBeDisabled();
  expect(screen.getByText('APP_TITLE')).toBeVisible();
});

it('is read-only for someone who may only view', async () => {
  await open(() => ({
    data: view(
      APPEARANCE.map((item) => ({ ...item, actions: [] })),
      { canManage: false },
    ),
  }));
  expect(
    await screen.findByRole('textbox', { name: 'Application title' }),
  ).toBeDisabled();
});

it('asks before leaving with unsaved changes', async () => {
  await open(() => ({ data: view(APPEARANCE) }));
  await userEvent.click(await screen.findByRole('radio', { name: 'Inset' }));
  await userEvent.click(screen.getByRole('button', { name: 'Go elsewhere' }));
  const dialog = await screen.findByRole('alertdialog');
  await userEvent.click(
    within(dialog).getByRole('button', { name: 'Keep editing' }),
  );
  expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
});

it('changes the default language to one the application offers', async () => {
  const items = [leaf('i18n.defaultLocale', { value: 'en-US' })];
  const api = await open(({ method }) =>
    method === 'GET'
      ? { data: view(items) }
      : { data: { ...view(items), takesEffect: 'now' } },
  );
  const select = await screen.findByRole('combobox', {
    name: 'Default language',
  });
  expect(select).toHaveTextContent('English');
  await userEvent.click(select);
  await userEvent.click(await screen.findByRole('option', { name: '中文' }));
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  await screen.findByText('Saved. Reloading the page to apply the change…');
  expect(saves(api)).toMatchObject([
    {
      path: 'config/appearance',
      json: { revision: '7', defaultLocale: 'zh-CN' },
    },
  ]);
});

it('says a save waits for a restart, without reloading the page', async () => {
  const items = [leaf('i18n.defaultLocale', { value: 'en-US' })];
  await open(({ method }) =>
    method === 'GET'
      ? { data: view(items) }
      : { data: { ...view(items), takesEffect: 'restart' } },
  );
  await userEvent.click(
    await screen.findByRole('combobox', { name: 'Default language' }),
  );
  await userEvent.click(await screen.findByRole('option', { name: '中文' }));
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  await screen.findByText(
    'Saved. The change takes effect after the application restarts.',
  );
  expect(reloadPage).not.toHaveBeenCalled();
});

it('chooses the default color scheme and theme from pictures of each', async () => {
  const items = [
    leaf('client.app.defaultColorScheme', {
      enum: ['system', 'light', 'dark'],
    }),
    leaf('client.app.defaultTheme', { enum: ['compact', 'default'] }),
  ];
  const api = await open(({ method }) =>
    method === 'GET'
      ? { data: view(items) }
      : { data: { ...view(items), takesEffect: 'now' } },
  );
  const scheme = await screen.findByRole('radiogroup', {
    name: 'Default color scheme',
  });
  expect(
    within(scheme).getByRole('radio', { name: 'Follow the system' }),
  ).toBeChecked();
  const theme = screen.getByRole('radiogroup', { name: 'Default theme' });
  expect(
    within(theme)
      .getAllByRole('radio')
      .map((radio) => radio.textContent),
  ).toEqual(['Compact', 'Spacious']);
  await userEvent.click(within(scheme).getByRole('radio', { name: 'Dark' }));
  await userEvent.click(within(theme).getByRole('radio', { name: 'Spacious' }));
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  await vi.waitFor(() => expect(saves(api)).toHaveLength(1));
  expect(saves(api)[0]!.json).toEqual({
    revision: '7',
    defaultColorScheme: 'dark',
    defaultTheme: 'default',
  });
});

it('says a language waits for a restart where the application declares it so', async () => {
  await open(() => ({
    data: view([
      leaf('i18n.defaultLocale', {
        value: 'en-US',
        pendingValue: 'zh-CN',
        source: 'store',
      }),
    ]),
  }));
  expect(
    await screen.findByText(
      'Some saved changes take effect after the application restarts.',
    ),
  ).toBeVisible();
  expect(
    screen.getByRole('combobox', { name: 'Default language' }),
  ).toHaveTextContent('中文');
});

it('says which value in config.yml hides a group of fields, and how to change it here', async () => {
  await open(() => ({
    data: view([
      leaf('client.layout.sidebarFooter', {
        value: 'compact',
        source: 'deployment',
        actions: [],
      }),
    ]),
  }));
  expect(
    await screen.findByText(
      'Sidebar footer is set to compact in config.yml. Remove it there to change it here.',
    ),
  ).toBeVisible();
});
