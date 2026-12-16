import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';

import AppearancePage from '../../client/pages/me/appearance.js';
import {
  AppThemeProvider,
  ThemeAccountSync,
} from '../../client/theme/index.js';
import { createAuthenticatedClientRenderer } from '../helpers/authenticated-client.js';

const render = createAuthenticatedClientRenderer();

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
  }));
});

const page = (
  <AppThemeProvider>
    <ThemeAccountSync />
    <AppearancePage />
  </AppThemeProvider>
);

it('offers the language, color mode and theme preset as titled sections', async () => {
  await render(page);
  expect(
    screen.getByRole('heading', { level: 1, name: 'Preferences' }),
  ).toBeVisible();
  const language = screen.getByRole('region', { name: 'Language and region' });
  expect(
    within(language).getByRole('combobox', { name: 'Interface language' }),
  ).toHaveTextContent('English');
  const appearance = screen.getByRole('region', {
    name: 'Appearance and density',
  });
  const mode = within(appearance).getByRole('radiogroup', {
    name: 'Color mode',
  });
  expect(within(mode).getAllByRole('radio')).toHaveLength(3);
  // System shows which mode it currently gives.
  expect(within(mode).getByRole('radio', { name: /System/ })).toHaveTextContent(
    'System· Light',
  );
  const preset = within(appearance).getByRole('radiogroup', {
    name: 'Theme preset',
  });
  expect(
    within(preset)
      .getAllByRole('radio')
      .map((radio) => radio.textContent),
  ).toEqual(['Compact', 'Spacious']);
});

it('saves a color mode and preset to the account and applies them', async () => {
  const saved: [string, unknown][] = [];
  await render(page, {
    beforeRequest: async (request) => {
      if (request.method === 'PUT' && request.url.includes('/preferences/'))
        saved.push([
          decodeURIComponent(request.url.split('/').at(-1) ?? ''),
          ((await request.clone().json()) as { value: unknown }).value,
        ]);
    },
  });
  const user = userEvent.setup();
  await user.click(screen.getByRole('radio', { name: 'Dark' }));
  await user.click(screen.getByRole('radio', { name: 'Spacious' }));
  expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked();
  expect(document.documentElement).toHaveClass('dark');
  expect(document.documentElement.dataset.theme).toBe('default');
  await waitFor(() =>
    expect(saved).toEqual([
      ['theme.mode', 'dark'],
      ['theme.preset', 'default'],
    ]),
  );
});

it('applies the account’s saved choices over this browser’s', async () => {
  localStorage.setItem('nocobase:main:theme:color-scheme', 'light');
  await render(page, {
    prepare: async (server, session) => {
      for (const [key, value] of [
        ['theme.mode', 'dark'],
        ['theme.preset', 'default'],
      ]) {
        const response = await server.request(`/users/me/preferences/${key}`, {
          method: 'PUT',
          headers: {
            cookie: session.cookie,
            origin: 'http://localhost',
            'content-type': 'application/json',
          },
          body: JSON.stringify({ value }),
        });
        expect(response.ok).toBe(true);
      }
    },
  });
  // next-themes sets the class in an effect that runs after the checked radio renders, so wait for the class as well.
  await waitFor(() => {
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Spacious' })).toBeChecked();
    expect(document.documentElement).toHaveClass('dark');
  });
});

it('gives an account without saved choices the defaults, not the previous account’s, even when its preferences cannot be read', async () => {
  // What the previous account left in this browser's first-paint cache.
  localStorage.setItem('nocobase:main:theme:color-scheme', 'dark');
  localStorage.setItem('nocobase:main:theme:preset', 'default');
  await render(page, {
    beforeRequest: (request) => {
      if (request.method === 'GET' && request.url.includes('/preferences'))
        throw new TypeError('Failed to fetch');
    },
  });
  await waitFor(() => {
    expect(screen.getByRole('radio', { name: /System/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Compact' })).toBeChecked();
    expect(document.documentElement).not.toHaveClass('dark');
  });
  // Another tab signed in as someone else writes the shared cache; this tab keeps its account's appearance.
  act(() => {
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: 'nocobase:main:theme:color-scheme',
        newValue: 'dark',
      }),
    );
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: 'nocobase:main:theme:preset',
        newValue: 'default',
      }),
    );
  });
  expect(screen.getByRole('radio', { name: /System/ })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'Compact' })).toBeChecked();
  expect(document.documentElement).not.toHaveClass('dark');
});

it('finds a language by its own name, its name here or its code', async () => {
  await render(page);
  const user = userEvent.setup();
  await user.click(
    screen.getByRole('combobox', { name: 'Interface language' }),
  );
  const search = await screen.findByRole('combobox', {
    name: 'Search languages',
  });
  await user.type(search, 'zh-cn');
  expect(screen.getAllByRole('option')).toHaveLength(1);
  await user.clear(search);
  await user.type(search, 'chinese');
  expect(screen.getByRole('option')).toHaveTextContent('中文Chinese (China)');
  await user.clear(search);
  await user.type(search, '中文');
  expect(screen.getByRole('option')).toHaveTextContent('中文');
  await user.clear(search);
  await user.type(search, 'klingon');
  expect(screen.queryByRole('option')).toBeNull();
  expect(screen.getByText('No languages found')).toBeVisible();
});
