import { AppThemeProvider } from '../../client/theme/index.js';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { rememberDevice } from '@nocobase/app-plugin-notification-web-push/client';
import { UserMenu } from '../../client/layouts/components/user-menu.tsx';
import { renderAuthenticatedClient } from '../helpers/authenticated-client.js';

// jsdom has no media queries; the real account menu includes the theme provider.
beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addListener() {},
    removeListener() {},
  }));
});

async function openAccountMenu(): Promise<void> {
  act(() => screen.getByRole('button', { name: 'Open account menu' }).focus());
  await userEvent.keyboard('{Enter}');
}
async function signOutFromMenu() {
  await openAccountMenu();
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Sign out' }));
}

describe('account menu sign out', () => {
  it('ends the server session and refreshes the displayed identity', async () => {
    const view = await renderAuthenticatedClient(
      <AppThemeProvider>
        <UserMenu />
      </AppThemeProvider>,
    );
    await signOutFromMenu();
    await waitFor(() => expect(view.identity().session).toBeNull());
    expect(
      await (await view.session.fetch('/auth/get-session')).json(),
    ).toBeNull();
    expect(view.toasts()).toHaveLength(0);
    await openAccountMenu();
    expect(screen.queryByText(view.session.user.email)).not.toBeInTheDocument();
  });
  it('leaves the signed-in page once the server confirms the sign-out, even when the next session read fails', async () => {
    let signedOutOnServer = false;
    const view = await renderAuthenticatedClient(
      <AppThemeProvider>
        <UserMenu />
      </AppThemeProvider>,
      {
        beforeRequest(request) {
          // The server is unreachable for every session read after the sign-out it confirmed.
          if (signedOutOnServer && request.url.includes('/get-session'))
            throw new TypeError('Failed to fetch');
        },
        afterResponse(request, response) {
          if (request.url.endsWith('/sign-out') && response.ok)
            signedOutOnServer = true;
        },
      },
    );
    await signOutFromMenu();
    await waitFor(() => expect(view.identity().session).toBeNull());
    expect(view.toasts()).toHaveLength(0);
  });
  it('removes this browser’s push device first and still signs out when the server no longer has it', async () => {
    const requests: string[] = [];
    let removal: number | undefined;
    // A well-formed device ID the server does not have, so the removal answers 404.
    const unknownDevice = '00000000-0000-4000-8000-000000000000';
    const view = await renderAuthenticatedClient(
      <AppThemeProvider>
        <UserMenu />
      </AppThemeProvider>,
      {
        beforeRequest(request) {
          requests.push(`${request.method} ${new URL(request.url).pathname}`);
        },
        afterResponse(request, response) {
          if (request.url.endsWith(`/webPush/subscriptions/${unknownDevice}`))
            removal = response.status;
        },
      },
    );
    rememberDevice(
      view.server.publicBasePath,
      view.session.user.id,
      unknownDevice,
    );
    await signOutFromMenu();
    await waitFor(() => expect(view.identity().session).toBeNull());
    const removed = requests.findIndex((request) =>
      request.endsWith(`/webPush/subscriptions/${unknownDevice}`),
    );
    expect(requests[removed]).toMatch(/^DELETE /u);
    expect(removal).toBe(404);
    expect(removed).toBeLessThan(
      requests.findIndex((request) => request.endsWith('/sign-out')),
    );
    expect(view.toasts()).toHaveLength(0);
  });
  it('keeps Sign out disabled when the menu is reopened before the server answers', async () => {
    let release!: () => void;
    const answered = new Promise<void>((resolve) => (release = resolve));
    let signOutRequests = 0;
    const view = await renderAuthenticatedClient(
      <AppThemeProvider>
        <UserMenu />
      </AppThemeProvider>,
      {
        async beforeRequest(request) {
          if (!request.url.endsWith('/sign-out')) return;
          signOutRequests += 1;
          await answered;
        },
      },
    );
    await signOutFromMenu();
    await waitFor(() => expect(signOutRequests).toBe(1));
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    await openAccountMenu();
    const pending = await screen.findByRole('menuitem', {
      name: 'Signing out…',
    });
    expect(pending).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(pending);
    release();
    await waitFor(() => expect(view.identity().session).toBeNull());
    expect(signOutRequests).toBe(1);
    expect(view.toasts()).toHaveLength(0);
  });
  it('reports a rejected origin without pretending the session ended', async () => {
    const view = await renderAuthenticatedClient(
      <AppThemeProvider>
        <UserMenu />
      </AppThemeProvider>,
      {
        beforeRequest(request) {
          // Exercise the real origin guard and error resolver, not a fabricated authentication result.
          if (request.url.endsWith('/sign-out'))
            request.headers.set('origin', 'https://untrusted.example');
        },
      },
    );
    await signOutFromMenu();
    await waitFor(() => expect(view.toasts()).toHaveLength(1));
    expect(view.toasts()[0]).toMatchObject({
      type: 'error',
      title: expect.stringContaining('This origin is not trusted.'),
    });
    expect(view.identity().session?.user.id).toBe(view.session.user.id);
    expect(
      await (await view.session.fetch('/auth/get-session')).json(),
    ).toMatchObject({ user: { id: view.session.user.id } });
    await openAccountMenu();
    expect(
      await screen.findByRole('menuitem', { name: 'Sign out' }),
    ).not.toHaveAttribute('aria-disabled', 'true');
  });
  it('reports a network failure and successfully retries sign-out', async () => {
    let offline = true;
    const view = await renderAuthenticatedClient(
      <AppThemeProvider>
        <UserMenu />
      </AppThemeProvider>,
      {
        beforeRequest(request) {
          // Network loss cannot be produced by the in-process server.
          if (offline && request.url.endsWith('/sign-out'))
            throw new TypeError('Failed to fetch');
        },
      },
    );
    await signOutFromMenu();
    await waitFor(() => expect(view.toasts()).toHaveLength(1));
    expect(view.toasts()[0]).toMatchObject({
      type: 'error',
      title: 'Could not reach the server. Check your connection and try again.',
    });
    expect(view.identity().session?.user.id).toBe(view.session.user.id);
    expect(
      await (await view.session.fetch('/auth/get-session')).json(),
    ).toMatchObject({ user: { id: view.session.user.id } });
    offline = false;
    await signOutFromMenu();
    await waitFor(() => expect(view.identity().session).toBeNull());
    expect(
      await (await view.session.fetch('/auth/get-session')).json(),
    ).toBeNull();
    expect(view.toasts()).toHaveLength(1);
  });
});
