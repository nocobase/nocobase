import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { RouteChildPage } from '../../client/components/route-child-page.js';
import { StandalonePageLayout } from '../../client/routing/standalone-page-layout.js';
import { AppThemeProvider } from '../../client/theme/index.js';

beforeEach(() => {
  // jsdom does not implement the media queries used by the real theme provider.
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addListener() {},
    removeListener() {},
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute('class');
  document.documentElement.removeAttribute('style');
  document.documentElement.removeAttribute('data-theme');
});

it.each(['/login', '/device'])(
  'renders standalone content at %s without an account menu',
  (path) => {
    render(
      <AppThemeProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route element={<StandalonePageLayout />}>
              <Route path={path} element={<h1>Standalone page</h1>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AppThemeProvider>,
    );
    expect(
      screen.getByRole('heading', { name: 'Standalone page' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Theme' }),
    ).not.toBeInTheDocument();
  },
);

it('leaves a covering child page in a standalone page without the shell content width', () => {
  render(
    <AppThemeProvider>
      <MemoryRouter initialEntries={['/board/42']}>
        <Routes>
          <Route element={<StandalonePageLayout />}>
            <Route
              path='/board/42'
              element={
                <RouteChildPage>
                  <h1>Card</h1>
                </RouteChildPage>
              }
            />
          </Route>
        </Routes>
      </MemoryRouter>
    </AppThemeProvider>,
  );
  const content = screen.getByRole('heading', { name: 'Card' })
    .parentElement as HTMLElement;
  // The layer takes the width the application shell publishes; a standalone page publishes none, so it spans the page.
  expect(content).toHaveClass('max-w-(--app-layout-content-width)');
  for (let node: HTMLElement | null = content; node; node = node.parentElement)
    expect(node.style.getPropertyValue('--app-layout-content-width')).toBe('');
});
