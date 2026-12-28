import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { fireEvent, screen, within } from '@testing-library/react';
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

async function open(
  handler: (call: Call) => unknown,
  clientConfig?: Readonly<Record<string, unknown>>,
) {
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
      ...(clientConfig ? { config: clientConfig } : {}),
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
  // The preview's browser tab and its sidebar both carry the new name.
  expect(
    within(screen.getByRole('figure', { name: 'Live preview' })).getAllByText(
      'Acme Cloud',
    ),
  ).toHaveLength(2);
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
  await userEvent.type(logo, '/nowhere.svg');
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  const alert = (
    await screen.findByText('Check these values: Logo (light mode)')
  ).closest('[role=alert]')!;
  // Above the form, not in a toast, and again below the field it is about until that changes.
  expect(
    alert.compareDocumentPosition(
      screen.getByRole('textbox', { name: 'Application title' }),
    ) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(logo).toHaveValue('/nowhere.svg');
  expect(logo).toHaveAccessibleDescription('This value was not accepted.');
  await userEvent.type(logo, 'z');
  expect(logo).not.toHaveAttribute('aria-invalid');
  await userEvent.click(screen.getByRole('button', { name: 'Discard' }));
  expect(
    screen.queryByText('Check these values: Logo (light mode)'),
  ).toBeNull();
});

it('says above the form that a save failed, and keeps the change', async () => {
  await open(({ method }) =>
    method === 'GET'
      ? { data: view(APPEARANCE) }
      : Response.json({ error: { message: 'Down' } }, { status: 503 }),
  );
  const title = await screen.findByRole('textbox', {
    name: 'Application title',
  });
  await userEvent.type(title, ' Cloud');
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  const alert = await screen.findByText('The changes could not be saved.');
  expect(alert.closest('section')).toContainElement(title);
  expect(title).toHaveValue('Acme Cloud');
  expect(title).not.toHaveAttribute('aria-invalid');
  // With the change taken back by hand there is nothing left to save, so a later change starts without the failure.
  await userEvent.clear(title);
  await userEvent.type(title, 'Acme');
  expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
  await userEvent.type(title, ' Two');
  expect(screen.getByRole('button', { name: 'Save' })).toBeVisible();
  expect(screen.queryByText('The changes could not be saved.')).toBeNull();
});

it('drops a refusal once the refused value is taken back, while other changes wait', async () => {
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
  const title = screen.getByRole('textbox', { name: 'Application title' });
  await userEvent.type(title, ' Cloud');
  await userEvent.type(logo, '/x');
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  const message = 'Check these values: Logo (light mode)';
  await screen.findByText(message);
  // Another change taken back leaves the refusal standing.
  await userEvent.clear(title);
  await userEvent.type(title, 'Acme');
  expect(screen.getByText(message)).toBeVisible();
  await userEvent.type(title, ' Cloud');
  await userEvent.clear(logo);
  expect(screen.queryByText(message)).toBeNull();
  expect(title).toHaveValue('Acme Cloud');
  expect(screen.getByRole('button', { name: 'Save' })).toBeVisible();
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
      [...APPEARANCE, leaf('client.app.favicon')].map((item) => ({
        ...item,
        actions: [],
      })),
      { canManage: false, uploadsEnabled: true },
    ),
  }));
  expect(
    await screen.findByRole('textbox', { name: 'Application title' }),
  ).toBeDisabled();
  expect(
    screen.getByRole('button', { name: 'Upload: Browser tab icon' }),
  ).toBeDisabled();
  // Looking at the preview changes nothing, so it still switches.
  const card = screen.getByRole('region', { name: 'Live preview' });
  await userEvent.click(within(card).getByRole('button', { name: 'Dark' }));
  expect(
    within(card).getByRole('figure', { name: 'Live preview' }),
  ).toHaveAttribute('data-scheme', 'dark');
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
  // The preview counts the language among the unsaved changes, as the save bar does.
  expect(screen.getByText('Includes unsaved changes')).toBeVisible();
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

/** A browser tab icon uploaded and saved earlier. */
const SAVED_ICON =
  '/api/config/appearance/assets/6c1e2d3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f.ico';

const BRAND = [
  leaf('client.app.title', { value: 'Acme' }),
  leaf('client.app.logo.light', { value: '/logo.svg' }),
  leaf('client.app.logo.dark'),
  leaf('client.app.logo.mark'),
  leaf('client.app.logo.markDark', {
    value: '/mark-dark.svg',
    source: 'store',
    actions: ['set', 'reset'],
  }),
  leaf('client.app.favicon', { value: SAVED_ICON }),
  leaf('client.app.watermark'),
];

const pictureOf = (label: string) =>
  screen
    .getByRole('textbox', { name: label })
    .closest('[data-path]')!
    .querySelector('[data-thumbnail]')!;

it('draws each brand image on a ground that shows it, below the mount path, and says what is wrong with an address', async () => {
  await open(() => ({ data: view(BRAND) }), { app: { basePath: '/main/' } });
  const light = await screen.findByRole('textbox', {
    name: 'Logo (light mode)',
  });
  // A path is loaded below the mount path, as the sidebar and the browser tab load it.
  expect(pictureOf('Logo (light mode)').querySelector('img')).toHaveAttribute(
    'src',
    '/main/logo.svg',
  );
  expect(pictureOf('Logo (light mode)')).toHaveAttribute(
    'data-thumbnail',
    'light',
  );
  expect(pictureOf('Logo mark (dark mode)')).toHaveAttribute(
    'data-thumbnail',
    'dark',
  );
  expect(
    pictureOf('Logo mark (dark mode)').querySelector('img'),
  ).toHaveAttribute('src', '/main/mark-dark.svg');
  // An uploaded image is served by the application, so it follows the mount path too.
  expect(pictureOf('Browser tab icon').querySelector('img')).toHaveAttribute(
    'src',
    `/main${SAVED_ICON}`,
  );
  // An empty setting shows a placeholder picture and says what stands in for it.
  expect(pictureOf('Logo (dark mode)').querySelector('img')).toBeNull();
  expect(pictureOf('Logo (dark mode)').querySelector('svg')).not.toBeNull();
  expect(
    screen.getByRole('textbox', { name: 'Logo (dark mode)' }),
  ).toHaveAttribute('placeholder', 'Not set: uses the light logo');
  expect(screen.getAllByText('Dark preview')).toHaveLength(2);
  // The browser tab icon sits with the logos, and the preview's tab shows the application's name.
  expect(
    within(screen.getByRole('region', { name: 'Brand' })).getByRole('textbox', {
      name: 'Browser tab icon',
    }),
  ).toBeVisible();

  await userEvent.clear(light);
  await userEvent.type(light, 'logo.svg');
  expect(
    screen.getByText(
      'A local path starts with /, such as /logo.svg, or use an https:// link',
    ),
  ).toBeVisible();
  expect(light).toHaveAttribute('aria-invalid', 'true');

  await userEvent.clear(light);
  await userEvent.type(light, '/missing.svg');
  fireEvent.error(pictureOf('Logo (light mode)').querySelector('img')!);
  expect(
    await screen.findByText(
      'The image could not be loaded. Check the address.',
    ),
  ).toBeVisible();
  // The preview falls back to the name, as the sidebar does.
  const preview = screen.getByRole('figure', { name: 'Live preview' });
  fireEvent.error(preview.querySelector('[data-preview-logo]')!);
  expect(preview.querySelector('[data-preview-title]')).toHaveTextContent(
    'Acme',
  );
});

it('uploads an image into the unsaved changes, and saves or discards it with them', async () => {
  const url =
    '/api/config/appearance/assets/0f9a4a38-7a4e-4c8f-9a51-6b7f1c2d3e4f.png';
  const api = await open(({ method, path }) => {
    if (method === 'GET')
      return { data: view(BRAND, { uploadsEnabled: true }) };
    if (path === 'config/appearance/assets')
      return Response.json({ data: { url } }, { status: 201 });
    return { data: { ...view(BRAND), takesEffect: 'now' } };
  });
  const favicon = await screen.findByRole('textbox', {
    name: 'Browser tab icon',
  });
  const input = favicon
    .closest('[data-path]')!
    .querySelector<HTMLInputElement>('input[type=file]')!;

  // A file of another kind is refused before anything is sent.
  await userEvent.upload(
    input,
    new File(['text'], 'notes.txt', { type: 'text/plain' }),
    { applyAccept: false },
  );
  expect(
    screen.getByText('Use a PNG, JPEG, WebP, SVG or ICO image.'),
  ).toBeVisible();

  await userEvent.upload(
    input,
    new File([new Uint8Array([0x89, 0x50])], 'icon.png', { type: 'image/png' }),
  );
  await vi.waitFor(() => expect(favicon).toHaveValue(url));
  expect(
    api.mock.calls.filter(([call]) => (call as Call).method === 'POST'),
  ).toHaveLength(1);
  // The picture and the preview's browser tab show the new icon at once.
  expect(pictureOf('Browser tab icon').querySelector('img')).toHaveAttribute(
    'src',
    url,
  );
  expect(
    screen
      .getByRole('figure', { name: 'Live preview' })
      .querySelector('[data-preview-favicon]'),
  ).toHaveAttribute('src', url);

  await userEvent.click(screen.getByRole('button', { name: 'Discard' }));
  expect(favicon).toHaveValue(SAVED_ICON);

  await userEvent.upload(
    input,
    new File([new Uint8Array([0x89, 0x50])], 'icon.png', { type: 'image/png' }),
  );
  await vi.waitFor(() => expect(favicon).toHaveValue(url));
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  await vi.waitFor(() => expect(saves(api)).toHaveLength(1));
  expect(saves(api)[0]!.json).toEqual({ revision: '7', favicon: url });
});

it('drops an upload the person moved on from, and saves only once every upload is in', async () => {
  const waiting: ((url: string) => void)[] = [];
  const api = await open(({ method, path }) => {
    if (method === 'GET')
      return { data: view(BRAND, { uploadsEnabled: true }) };
    if (path === 'config/appearance/assets')
      return new Promise((resolve) =>
        waiting.push((url) =>
          resolve(Response.json({ data: { url } }, { status: 201 })),
        ),
      );
    return { data: { ...view(BRAND), takesEffect: 'now' } };
  });
  const favicon = await screen.findByRole('textbox', {
    name: 'Browser tab icon',
  });
  const light = screen.getByRole('textbox', { name: 'Logo (light mode)' });
  const fileOf = (label: string) =>
    screen
      .getByRole('textbox', { name: label })
      .closest('[data-path]')!
      .querySelector<HTMLInputElement>('input[type=file]')!;
  const png = () =>
    new File([new Uint8Array([0x89, 0x50])], 'icon.png', { type: 'image/png' });
  const answer = async (url: string) => {
    await vi.waitFor(() => expect(waiting.length).toBeGreaterThan(0));
    waiting.shift()!(url);
  };

  // Discarded while it uploads: the answer is dropped.
  await userEvent.clear(favicon);
  await userEvent.type(favicon, '/before.png');
  await userEvent.upload(fileOf('Browser tab icon'), png());
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: 'Discard' }));
  await answer('/api/config/appearance/assets/late-1.png');
  await vi.waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull(),
  );
  expect(favicon).toHaveValue(SAVED_ICON);

  // Another address typed while it uploads stays.
  await userEvent.upload(fileOf('Browser tab icon'), png());
  await userEvent.clear(favicon);
  await userEvent.type(favicon, '/new.png');
  await answer('/api/config/appearance/assets/late-2.png');
  await vi.waitFor(() =>
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled(),
  );
  expect(favicon).toHaveValue('/new.png');

  // Two fields uploading at once each get their own image, and Save waits for both.
  await userEvent.upload(fileOf('Logo (light mode)'), png());
  await userEvent.upload(fileOf('Logo mark (dark mode)'), png());
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  await answer('/api/config/appearance/assets/light.png');
  await vi.waitFor(() =>
    expect(light).toHaveValue('/api/config/appearance/assets/light.png'),
  );
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  await answer('/api/config/appearance/assets/mark-dark.png');
  await vi.waitFor(() =>
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled(),
  );
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  await vi.waitFor(() => expect(saves(api)).toHaveLength(1));
  expect(saves(api)[0]!.json).toEqual({
    revision: '7',
    favicon: '/new.png',
    logoLight: '/api/config/appearance/assets/light.png',
    logoMarkDark: '/api/config/appearance/assets/mark-dark.png',
  });
});

it('keeps paths and links but offers no upload where the application cannot store images', async () => {
  await open(() => ({ data: view(BRAND, { uploadsEnabled: false }) }));
  expect(
    await screen.findByRole('button', { name: 'Upload: Browser tab icon' }),
  ).toBeDisabled();
  expect(
    screen.getByText(
      'Enter an HTTPS address or a local path. Uploading needs a default file storage disk. The local file public/logo.svg is /logo.svg.',
    ),
  ).toBeVisible();
  expect(
    screen.getByRole('textbox', { name: 'Browser tab icon' }),
  ).toBeEnabled();
});

it('offers the way back to a default on the label row of every kind of field', async () => {
  const stored = { source: 'store', actions: ['set', 'reset'] } as const;
  const api = await open(({ method }) =>
    method === 'GET'
      ? {
          data: view([
            leaf('client.app.title', { ...stored, value: 'Acme' }),
            leaf('client.app.logo.light', { ...stored, value: '/a.svg' }),
            leaf('client.app.watermark', { ...stored, value: false }),
            leaf('client.layout.sidebarVariant', {
              ...stored,
              value: 'inset',
              enum: ['sidebar', 'floating', 'inset'],
            }),
            leaf('client.systemSettings.entry', { ...stored, value: 'none' }),
          ]),
        }
      : { data: { ...view([]), takesEffect: 'now' } },
  );
  for (const label of [
    'Application title',
    'Logo (light mode)',
    'Brand watermark',
    'Sidebar style',
    'System settings entry',
  ]) {
    const reset = await screen.findByRole('button', {
      name: `Reset to default: ${label}`,
    });
    // A small labelled button with a restore icon on the label row, recognisable without hovering.
    expect(reset).toHaveTextContent('Reset to default');
    expect(reset.querySelector('svg')).not.toBeNull();
    expect(reset.parentElement).toHaveTextContent(label);
    await userEvent.click(reset);
  }
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  await vi.waitFor(() => expect(saves(api)).toHaveLength(1));
  expect(saves(api)[0]!.json).toEqual({
    revision: '7',
    title: null,
    logoLight: null,
    watermark: null,
    sidebarVariant: null,
    systemSettingsEntry: null,
  });
});

it('lays the six brand images out alike and keeps the built-in watermark, an image of its own, or none apart', async () => {
  const items = [...BRAND.slice(0, -1), leaf('client.app.watermark')];
  const api = await open(
    ({ method, path }) =>
      method === 'GET'
        ? { data: view(items, { uploadsEnabled: true }) }
        : path === 'config/appearance/assets'
          ? Response.json(
              { data: { url: '/api/config/appearance/assets/w.png' } },
              { status: 201 },
            )
          : { data: { ...view(items), takesEffect: 'now' } },
    { app: { basePath: '/main/' } },
  );
  const watermark = await screen.findByRole('textbox', {
    name: 'Brand watermark',
  });
  // One grid of six image fields, the watermark last, and no switch.
  const grid = document.querySelector('[data-brand-images]')!;
  expect(
    [...grid.querySelectorAll(':scope > [data-path]')].map((field) =>
      field.getAttribute('data-path'),
    ),
  ).toEqual([
    'client.app.logo.light',
    'client.app.logo.dark',
    'client.app.logo.mark',
    'client.app.logo.markDark',
    'client.app.favicon',
    'client.app.watermark',
  ]);
  expect(screen.queryByRole('switch')).toBeNull();
  const preview = screen.getByRole('figure', { name: 'Live preview' });
  const field = () => watermark.closest('[data-path]')!;
  // Left out, the built-in watermark, whatever the logo, in the field and the preview.
  expect(field()).toHaveAttribute('data-image-state', 'builtin');
  expect(watermark).toHaveAttribute('placeholder', 'Default: NocoBase');
  expect(
    preview.querySelector('[data-preview-watermark=builtin]'),
  ).not.toBeNull();

  // Emptied, none, which the preview shows at once; back to the built-in one from the label row.
  await userEvent.click(
    screen.getByRole('button', { name: 'Hide the watermark: Brand watermark' }),
  );
  expect(field()).toHaveAttribute('data-image-state', 'empty');
  expect(watermark).toHaveAttribute('placeholder', 'Empty: no watermark');
  expect(preview.querySelector('[data-preview-watermark]')).toBeNull();
  await userEvent.click(
    screen.getByRole('button', { name: 'Reset to default: Brand watermark' }),
  );
  expect(field()).toHaveAttribute('data-image-state', 'builtin');
  expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();

  // An image of its own, uploaded, below the mount path in the field and the preview.
  await userEvent.upload(
    document.querySelector<HTMLInputElement>(
      '[data-upload="client.app.watermark"]',
    )!,
    new File([new Uint8Array([0x89, 0x50])], 'w.png', { type: 'image/png' }),
  );
  await vi.waitFor(() =>
    expect(watermark).toHaveValue('/api/config/appearance/assets/w.png'),
  );
  expect(field().querySelector('img')).toHaveAttribute(
    'src',
    '/main/api/config/appearance/assets/w.png',
  );
  expect(
    preview.querySelector('[data-preview-watermark=image]'),
  ).toHaveAttribute('src', '/main/api/config/appearance/assets/w.png');

  // Clearing the address hides the watermark rather than bringing the built-in one back, and is saved as empty.
  await userEvent.clear(watermark);
  expect(field()).toHaveAttribute('data-image-state', 'empty');
  expect(preview.querySelector('[data-preview-watermark]')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  await vi.waitFor(() => expect(saves(api)).toHaveLength(1));
  expect(saves(api)[0]!.json).toEqual({ revision: '7', watermark: '' });
});

it('keeps a watermark turned off in an earlier version off, and one turned on the built-in one', async () => {
  const stored = { source: 'store', actions: ['set', 'reset'] } as const;
  await open(() => ({
    data: view([leaf('client.app.watermark', { ...stored, value: false })]),
  }));
  const watermark = await screen.findByRole('textbox', {
    name: 'Brand watermark',
  });
  expect(watermark).toHaveValue('');
  expect(watermark.closest('[data-path]')).toHaveAttribute(
    'data-image-state',
    'empty',
  );
  expect(document.querySelector('[data-preview-watermark]')).toBeNull();
});

it.each([
  [
    'config.yml turns it off',
    leaf('client.app.watermark', { value: false, source: 'deployment' }),
  ],
  [
    'config.yml names an image and the page stored none over it',
    leaf('client.app.watermark', {
      value: '',
      baseValue: '/assets/w.svg',
      source: 'store',
      actions: ['set', 'reset'],
    }),
  ],
])(
  'brings the built-in watermark back with Reset to default where %s',
  async (_case, item) => {
    const api = await open(({ method }) =>
      method === 'GET'
        ? { data: view([item]) }
        : { data: { ...view([item]), takesEffect: 'now' } },
    );
    const watermark = await screen.findByRole('textbox', {
      name: 'Brand watermark',
    });
    const field = watermark.closest('[data-path]')!;
    expect(field).toHaveAttribute('data-image-state', 'empty');
    await userEvent.click(
      screen.getByRole('button', { name: 'Reset to default: Brand watermark' }),
    );
    expect(field).toHaveAttribute('data-image-state', 'builtin');
    expect(
      screen
        .getByRole('figure', { name: 'Live preview' })
        .querySelector('[data-preview-watermark=builtin]'),
    ).not.toBeNull();
    // Already the built-in one: nothing to reset.
    expect(
      screen.queryByRole('button', {
        name: 'Reset to default: Brand watermark',
      }),
    ).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await vi.waitFor(() => expect(saves(api)).toHaveLength(1));
    // `true` is the built-in watermark over config.yml; removing the stored value would bring config.yml's back.
    expect(saves(api)[0]!.json).toEqual({ revision: '7', watermark: true });
  },
);

it('locks a watermark an environment variable sets, without a way back', async () => {
  await open(() => ({
    data: view([
      leaf('client.app.watermark', {
        value: '',
        source: 'env',
        variable: 'APP_WATERMARK',
        actions: [],
      }),
    ]),
  }));
  const watermark = await screen.findByRole('textbox', {
    name: 'Brand watermark',
  });
  expect(watermark).toBeDisabled();
  expect(screen.getByText('APP_WATERMARK')).toBeVisible();
  expect(
    screen.queryByRole('button', { name: 'Reset to default: Brand watermark' }),
  ).toBeNull();
  expect(
    screen.queryByRole('button', {
      name: 'Hide the watermark: Brand watermark',
    }),
  ).toBeNull();
});

it('chooses the sidebar style from pictures and the settings entries from compact segments', async () => {
  const items = [
    leaf('client.layout.sidebarVariant', {
      enum: ['sidebar', 'floating', 'inset'],
    }),
    leaf('client.systemSettings.entry'),
    leaf('client.personalSettings.openMode'),
  ];
  const api = await open(({ method }) =>
    method === 'GET'
      ? { data: view(items) }
      : { data: { ...view(items), takesEffect: 'now' } },
  );
  const style = await screen.findByRole('radiogroup', {
    name: 'Sidebar style',
  });
  for (const radio of within(style).getAllByRole('radio'))
    expect(radio.querySelector('[data-sidebar-thumbnail]')).not.toBeNull();
  const entry = screen.getByRole('radiogroup', {
    name: 'System settings entry',
  });
  expect(
    within(entry).getByRole('radio', { name: 'Sidebar, bottom left' }),
  ).toBeChecked();
  expect(
    screen.getByText(
      'Save the System settings address before hiding the entry.',
    ),
  ).toBeVisible();
  // The address is shown as a link of its own, under the application's base path.
  expect(screen.getByRole('link', { name: '/settings' })).toHaveAttribute(
    'href',
    '/settings',
  );
  expect(
    screen.getByRole('button', { name: 'Go to Preferences' }),
  ).toBeVisible();
  await userEvent.click(within(style).getByRole('radio', { name: 'Floating' }));
  await userEvent.click(within(entry).getByRole('radio', { name: 'Hidden' }));
  await userEvent.click(
    within(
      screen.getByRole('radiogroup', { name: 'Personal settings open mode' }),
    ).getByRole('radio', { name: 'Dialog' }),
  );
  const preview = screen.getByRole('figure', { name: 'Live preview' });
  expect(preview).toHaveAttribute('data-sidebar', 'floating');
  expect(preview).toHaveAttribute('data-entry', 'none');
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  await vi.waitFor(() => expect(saves(api)).toHaveLength(1));
  expect(saves(api)[0]!.json).toEqual({
    revision: '7',
    sidebarVariant: 'floating',
    systemSettingsEntry: 'none',
    personalSettingsOpenMode: 'dialog',
  });
});

it('previews the brand in either scheme, expanded or collapsed, as the shell shows it', async () => {
  await open(() => ({
    data: view([
      leaf('client.app.title', { value: 'Acme' }),
      leaf('client.app.defaultColorScheme', {
        value: 'light',
        enum: ['system', 'light', 'dark'],
      }),
      leaf('client.app.logo.light', { value: '/light.svg' }),
      leaf('client.app.logo.dark', { value: '/dark.svg' }),
      leaf('client.app.logo.mark', { value: '/mark.svg' }),
      leaf('client.app.logo.markDark', { value: '/mark-dark.svg' }),
      leaf('client.app.favicon', { value: '/favicon.ico' }),
    ]),
  }));
  const card = await screen.findByRole('region', { name: 'Live preview' });
  const preview = within(card).getByRole('figure', { name: 'Live preview' });
  const logo = () => preview.querySelector('[data-preview-logo]');
  expect(preview).toHaveAttribute('data-scheme', 'light');
  // The whole logo stands alone, without the name beside it.
  expect(logo()).toHaveAttribute('src', '/light.svg');
  expect(preview.querySelector('[data-preview-title]')).toBeNull();
  expect(preview.querySelector('[data-preview-favicon]')).toHaveAttribute(
    'src',
    '/favicon.ico',
  );
  expect(preview.querySelector('[data-preview-tab-title]')).toHaveTextContent(
    'Acme',
  );

  await userEvent.click(within(card).getByRole('button', { name: 'Dark' }));
  expect(preview).toHaveAttribute('data-scheme', 'dark');
  expect(logo()).toHaveAttribute('src', '/dark.svg');
  await userEvent.click(
    within(card).getByRole('button', { name: 'Collapsed' }),
  );
  expect(logo()).toHaveAttribute('src', '/mark-dark.svg');
  await userEvent.click(within(card).getByRole('button', { name: 'Light' }));
  expect(logo()).toHaveAttribute('src', '/mark.svg');

  // A change of the default color scheme brings the preview back to it, even to the scheme it had before the pick.
  await userEvent.click(within(card).getByRole('button', { name: 'Dark' }));
  const scheme = screen.getByRole('radiogroup', {
    name: 'Default color scheme',
  });
  await userEvent.click(within(scheme).getByRole('radio', { name: 'Dark' }));
  expect(preview).toHaveAttribute('data-scheme', 'dark');
  await userEvent.click(within(scheme).getByRole('radio', { name: 'Light' }));
  expect(preview).toHaveAttribute('data-scheme', 'light');
  // The sidebar stays as it was looked at.
  expect(logo()).toHaveAttribute('src', '/mark.svg');
});

it("draws both schemes in the edited theme's own colors, whatever scheme the page is in", async () => {
  const styles = document.createElement('style');
  styles.textContent = `
    :root[data-theme='default'] { --primary: #010203; }
    :root.dark[data-theme='default'] { --primary: #040506; }
    :root[data-theme='compact'] { --primary: #070809; }
    :root.dark[data-theme='compact'] { --primary: #0a0b0c; }
  `;
  document.head.append(styles);
  const root = document.documentElement;
  root.dataset.theme = 'default';
  root.classList.add('dark');
  try {
    await open(() => ({
      data: view([
        leaf('client.app.defaultTheme', {
          value: 'default',
          enum: ['compact', 'default'],
        }),
      ]),
    }));
    const theme = await screen.findByRole('radiogroup', {
      name: 'Default theme',
    });
    const color = (scheme: string) =>
      document
        .querySelector<HTMLElement>('[data-client-panel]')!
        .style.getPropertyValue(`--preview-${scheme}-primary`);
    expect([color('light'), color('dark')]).toEqual(['#010203', '#040506']);
    await userEvent.click(
      within(theme).getByRole('radio', { name: 'Compact' }),
    );
    expect([color('light'), color('dark')]).toEqual(['#070809', '#0a0b0c']);
    // The page keeps its own scheme and theme, and the frame the colors were read in is gone.
    expect(root).toHaveClass('dark');
    expect(root.dataset.theme).toBe('default');
    expect(document.querySelector('iframe')).toBeNull();
  } finally {
    styles.remove();
    delete root.dataset.theme;
    root.classList.remove('dark');
  }
});
