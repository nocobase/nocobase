import {
  resolveAppClientContributions,
  type AppClientRegisteredRoute,
} from '@nocobase/app-client/plugins';
import { renderWithApp } from '@nocobase/app-testing/client';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Bell } from 'lucide-react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import packageMetadata from '../../package.json' with { type: 'json' };
import enUS from '../../client/locales/en-US.js';
import zhCN from '../../client/locales/zh-CN.js';
import HomePage from '../../client/pages/home/index.js';
import {
  CAPABILITIES,
  type Capability,
} from '../../client/pages/home/capabilities.js';
import { capabilityTargets } from '../../client/pages/home/capability-targets.js';
import clientPlugins from '../../client/plugins.js';
import applicationRoutes from '../../client/routes.js';
import { RouteTreeProvider } from '../../client/routing/route-context.js';
import {
  routeKey,
  useRouteNavigation,
} from '../../client/routing/route-navigation.js';
import { withSettingsShell } from '../../client/routing/settings-shell.js';
import { createAuthenticatedClientRenderer } from '../helpers/authenticated-client.js';

// A commercial template lists its plugins' cards here; one pointing at an open-source page shows the badge.
vi.mock('../../client/pages/home/edition-capabilities.js', () => ({
  EDITION_CAPABILITIES: [
    {
      id: 'commercialNotifications',
      icon: Bell,
      routes: ['@nocobase/app-plugin-notification:notificationSettings'],
      edition: 'enterprise',
      copy: {
        'en-US': {
          title: 'Escalations',
          description: 'Escalate overdue work.',
        },
      },
    },
  ],
}));

const renderAuthenticatedClient = createAuthenticatedClientRenderer();

const { routes: registered } = resolveAppClientContributions([
  {
    packageName: packageMetadata.name,
    source: 'application',
    routes: applicationRoutes,
  },
  ...clientPlugins.plugins.map((plugin) => ({
    packageName: plugin.packageName,
    source: 'plugin' as const,
    routes: plugin.routes,
  })),
]);
const routes = withSettingsShell(registered);

function Shell({ children }: { children: ReactNode }) {
  const { denied, loading } = useRouteNavigation(routes);
  return (
    <RouteTreeProvider routes={routes} access={{ denied, loading }}>
      {children}
    </RouteTreeProvider>
  );
}

const writeText = vi.fn<(text: string) => Promise<void>>();
const clipboard = { fail: false };

/** `userEvent.setup()` installs a clipboard stub of its own, so the mock goes in after it. */
function setup(): ReturnType<typeof userEvent.setup> {
  const user = userEvent.setup();
  writeText
    .mockReset()
    .mockImplementation(() =>
      clipboard.fail ? Promise.reject(new Error('denied')) : Promise.resolve(),
    );
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  });
  return user;
}

function renderIntro() {
  return renderWithApp(<HomePage />, {
    namespace: packageMetadata.name,
    namespaces: { [packageMetadata.name]: enUS },
  });
}

describe('home page introduction', () => {
  beforeEach(() => {
    clipboard.fail = false;
  });

  it('tells people to build by asking their coding agent', async () => {
    await renderIntro();

    expect(
      screen.getByRole('heading', { level: 1, name: enUS.home.title }),
    ).toBeInTheDocument();
    expect(screen.getByText(enUS.home.platform)).toBeVisible();
    expect(screen.getByText(enUS.home.steps.describe.title)).toBeVisible();
  });

  it('copies the example request', async () => {
    const user = setup();
    const view = await renderIntro();

    await user.click(
      screen.getByRole('button', { name: enUS.home.prompt.copy }),
    );

    expect(writeText).toHaveBeenCalledWith(enUS.home.example.text);
    expect(view.toasts()).toEqual([
      expect.objectContaining({
        type: 'success',
        title: enUS.home.prompt.copied,
      }),
    ]);
  });

  it('reports a copy the browser refuses', async () => {
    clipboard.fail = true;
    const user = setup();
    const view = await renderIntro();

    await user.click(
      screen.getByRole('button', { name: enUS.home.prompt.copy }),
    );

    expect(view.toasts()).toEqual([
      expect.objectContaining({
        type: 'error',
        title: enUS.home.prompt.copyFailed,
      }),
    ]);
  });
});

describe('home page capabilities', () => {
  it('leads an administrator to the system settings', async () => {
    await renderAuthenticatedClient(
      <Shell>
        <HomePage />
      </Shell>,
    );

    const list = await screen.findByRole('region', {
      name: enUS.home.capabilitiesTitle,
    });
    const users = within(list).getByRole('link', {
      name: new RegExp(enUS.home.capabilities.users.title),
    });
    expect(users).toHaveAttribute('href', '/main/settings/users');
    expect(
      within(list).getByRole('link', {
        name: new RegExp(enUS.home.capabilities.authorization.title),
      }),
    ).toHaveAttribute('href', '/main/settings/roles');
    expect(
      within(list).getByRole('link', {
        name: new RegExp(enUS.home.capabilities.agents.title),
      }),
    ).toHaveAttribute('href', '/main/chat');
  });

  it('leads a member to their own pages and leaves out the rest', async () => {
    await renderAuthenticatedClient(
      <Shell>
        <HomePage />
      </Shell>,
      { member: true },
    );

    const list = await screen.findByRole('region', {
      name: enUS.home.capabilitiesTitle,
    });
    expect(
      within(list).getByRole('link', {
        name: new RegExp(enUS.home.capabilities.apiKeys.title),
      }),
    ).toHaveAttribute('href', '/main/me/api-keys');
    expect(
      within(list).getByRole('link', {
        name: new RegExp(enUS.home.capabilities.appearance.title),
      }),
    ).toHaveAttribute('href', '/main/me/preferences');
    expect(
      within(list).queryByRole('link', {
        name: new RegExp(enUS.home.capabilities.users.title),
      }),
    ).toBeNull();
  });

  it('shows a commercial capability with its edition and its own copy', async () => {
    await renderAuthenticatedClient(
      <Shell>
        <HomePage />
      </Shell>,
    );

    const list = await screen.findByRole('region', {
      name: enUS.home.capabilitiesTitle,
    });
    const card = within(list).getByRole('link', { name: /Escalations/ });
    expect(card).toHaveAttribute('href', '/main/settings/notifications');
    expect(card).toHaveTextContent('Escalate overdue work.');
    expect(card).toHaveTextContent('Enterprise');
  });
});

describe('capability targets', () => {
  const capability = (ids: readonly string[]): Capability => ({
    id: 'test',
    icon: Bell,
    routes: ids,
  });
  const find = (id: string): AppClientRegisteredRoute => {
    const search = (
      nodes: readonly AppClientRegisteredRoute[],
    ): AppClientRegisteredRoute | undefined => {
      for (const node of nodes) {
        if (node.id === id) return node;
        const child = search(node.children ?? []);
        if (child) return child;
      }
      return undefined;
    };
    const route = search(routes);
    if (!route) throw new Error(`${id} is not registered.`);
    return route;
  };

  it('falls back to the personal page when the settings page is denied', () => {
    const notifications = capability([
      '@nocobase/app-plugin-notification:notificationSettings',
      '@nocobase/app-plugin-notification:notificationPreferences',
    ]);
    const denied = new Set([
      routeKey(find('@nocobase/app-plugin-notification:notificationSettings')),
    ]);

    expect(capabilityTargets([notifications], routes, new Set())).toEqual([
      { capability: notifications, path: '/settings/notifications' },
    ]);
    expect(capabilityTargets([notifications], routes, denied)).toEqual([
      { capability: notifications, path: '/me/notifications' },
    ]);
  });

  it('leaves out a capability whose plugin is not registered', () => {
    expect(
      capabilityTargets(
        [capability(['@nocobase/app-plugin-knowledge:knowledge'])],
        routes,
        new Set(),
      ),
    ).toEqual([]);
  });

  it('opens the first page of a settings module the viewer may open', () => {
    const permissions = capability([
      '@nocobase/app-plugin-authorization:permissionManagement',
    ]);
    const denied = new Set([
      routeKey(find('@nocobase/app-plugin-authorization:settingsRoles')),
    ]);

    expect(capabilityTargets([permissions], routes, denied)).toEqual([
      { capability: permissions, path: '/settings/default-access' },
    ]);
  });
});

describe('home page copy', () => {
  it('names and describes every capability in English and Chinese', () => {
    for (const { id } of CAPABILITIES.filter(({ copy }) => !copy)) {
      for (const locale of [enUS, zhCN]) {
        const copy = (
          locale.home.capabilities as Record<
            string,
            { title: string; description: string }
          >
        )[id];
        expect({ id, ...copy }).toEqual({
          id,
          title: expect.any(String),
          description: expect.any(String),
        });
      }
    }
  });
});
