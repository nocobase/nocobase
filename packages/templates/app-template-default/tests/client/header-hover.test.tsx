import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, Outlet, Route, Routes } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { RouteDrawer } from '../../client/components/route-drawer';
import { RouteOverlayHost } from '../../client/components/route-overlay';
import { clearRouteOverlayUncoverHover } from '../../client/components/use-route-overlay';
import { AppThemeProvider } from '../../client/theme/theme-provider';
import { HeaderActions } from '../../client/layouts/components/header-actions';
import { UserMenu } from '../../client/layouts/components/user-menu';

import { renderAuthenticatedClient } from '../helpers/authenticated-client.js';

beforeEach(() => {
  // jsdom does not implement the media queries used by the real theme provider.
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
  }));
});

afterEach(() => {
  clearRouteOverlayUncoverHover();
  vi.unstubAllGlobals();
  localStorage.clear();
  document.documentElement.removeAttribute('class');
  document.documentElement.removeAttribute('style');
  document.documentElement.removeAttribute('data-theme');
});

const panels = [['Open account menu', UserMenu, 'menu']] as const;

it.each(panels)(
  'opens and closes %s on hover',
  async (label, Component, role) => {
    const user = userEvent.setup();
    await renderAuthenticatedClient(
      <AppThemeProvider>
        <Component />
      </AppThemeProvider>,
    );
    const trigger = screen.getByRole('button', { name: label });

    await user.hover(trigger);
    const panel = screen.getByRole(role);
    expect(trigger).not.toHaveAttribute('title');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    // Supply the destination because user-event does not set relatedTarget.
    fireEvent.mouseLeave(trigger, { relatedTarget: panel });
    fireEvent.mouseEnter(panel, { relatedTarget: trigger });
    fireEvent.mouseMove(panel);
    expect(panel).toBeVisible();

    fireEvent.mouseLeave(panel, { relatedTarget: document.body });
    fireEvent.mouseMove(document.body, { clientX: 1000, clientY: 1000 });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  },
);

it.each(panels)(
  'opens %s by keyboard and closes with Escape',
  async (label, Component, role) => {
    const user = userEvent.setup();
    await renderAuthenticatedClient(
      <AppThemeProvider>
        <Component />
      </AppThemeProvider>,
    );
    const trigger = screen.getByRole('button', { name: label });

    await user.tab();
    expect(trigger).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole(role)).toBeVisible();
    await user.keyboard('{Escape}');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  },
);

it('offers appearance only inside the account menu with keyboard selection', async () => {
  const user = userEvent.setup();
  await renderAuthenticatedClient(
    <AppThemeProvider>
      <HeaderActions />
    </AppThemeProvider>,
  );
  expect(
    screen.queryByRole('button', { name: 'Theme' }),
  ).not.toBeInTheDocument();
  await user.tab();
  await user.keyboard('{Enter}');
  const appearance = screen.getByRole('menuitem', { name: 'Theme' });
  appearance.focus();
  await user.keyboard('{ArrowRight}');
  expect(screen.getAllByRole('menuitemradio')).toHaveLength(5);
  await user.keyboard('{ArrowDown}{Enter}');
  expect(document.documentElement).toHaveClass('dark');
  expect(screen.getByRole('menuitemradio', { name: 'Dark' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await user.keyboard('{Escape}');
  expect(appearance).toHaveFocus();
  expect(screen.getByRole('menuitem', { name: 'Sign out' })).toBeVisible();
  await user.keyboard('{Escape}');
  expect(
    screen.getByRole('button', { name: 'Open account menu' }),
  ).toHaveFocus();
});

it('keeps the account menu closed and restores entry focus after closing an overlapping route drawer by mouse, then opens again on re-entry or click', async () => {
  const user = userEvent.setup();
  await renderAuthenticatedClient(
    <AppThemeProvider>
      <UserMenu />
      <Routes>
        <Route
          path='/'
          element={
            <>
              <Link to='/edit'>Open drawer</Link>
              <Outlet />
            </>
          }
        >
          <Route
            path='edit'
            element={
              <RouteOverlayHost drawer title='Edit record' ready>
                <RouteDrawer title='Edit record'>
                  <p>Drawer body</p>
                </RouteDrawer>
              </RouteOverlayHost>
            }
          />
        </Route>
      </Routes>
    </AppThemeProvider>,
  );

  const trigger = screen.getByRole('button', { name: 'Open account menu' });
  vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(1390, 10, 36, 36),
  );
  const entry = screen.getByRole('link', { name: 'Open drawer' });
  entry.focus();
  await user.click(entry);

  const drawer = await screen.findByRole('dialog', { name: 'Edit record' });
  const closeBtn = within(drawer).getByRole('button', { name: 'Close' });
  fireEvent.pointerDown(closeBtn, {
    pointerType: 'mouse',
    clientX: 1412,
    clientY: 28,
  });
  fireEvent.click(closeBtn, { detail: 1, clientX: 1412, clientY: 28 });

  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );

  // Synthetic hover under the stationary pointer is ignored; focus stays on the entry link.
  fireEvent.mouseEnter(trigger, {
    clientX: 1412,
    clientY: 28,
    relatedTarget: closeBtn,
  });
  fireEvent.mouseMove(trigger, { clientX: 1406, clientY: 32 });
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await waitFor(() => expect(entry).toHaveFocus());

  // Moving away and re-entering restores the zero-delay hover contract.
  fireEvent.mouseLeave(trigger, { relatedTarget: document.body });
  fireEvent.mouseEnter(trigger, {
    clientX: 1408,
    clientY: 28,
    relatedTarget: document.body,
  });
  expect(await screen.findByRole('menu')).toBeVisible();

  // Closing the menu, reopening/closing the drawer, and clicking the avatar directly still opens it.
  await user.keyboard('{Escape}');
  await waitFor(() =>
    expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
  );
  await user.click(entry);
  const secondDrawer = await screen.findByRole('dialog', {
    name: 'Edit record',
  });
  const secondClose = within(secondDrawer).getByRole('button', {
    name: 'Close',
  });
  fireEvent.pointerDown(secondClose, {
    pointerType: 'mouse',
    clientX: 1412,
    clientY: 28,
  });
  fireEvent.click(secondClose, { detail: 1, clientX: 1412, clientY: 28 });
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  fireEvent.mouseEnter(trigger, {
    clientX: 1412,
    clientY: 28,
    relatedTarget: secondClose,
  });
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  await user.click(trigger);
  expect(await screen.findByRole('menu')).toBeVisible();
});
