import {
  APP_CLIENT_NAMESPACE,
  appClientLocales,
  buildDefaultSettingsMenu,
} from '@nocobase/app-client';
import {
  defineSystemSettingsRoutes,
  resolveAppClientContributions,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientPluginFactory,
  type AppClientPluginRegistration,
  type AppClientRegisteredRoute,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';
import foundation from '@nocobase/app-plugin-foundation/client';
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
import {
  capabilityTargets,
  unregisteredCapabilities,
} from '../../client/pages/home/capability-targets.js';
import clientPlugins from '../../client/plugins.js';
import applicationRoutes from '../../client/routes.js';
import { RouteTreeProvider } from '../../client/routing/route-context.js';
import {
  buildSettingsNavigation,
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

const renderClient = createAuthenticatedClientRenderer();

/** The home page in the shell, with the plugins page's translations its enable dialog uses. */
function renderHome(options: Parameters<typeof renderClient>[1] = {}) {
  return renderClient(
    <Shell>
      <HomePage />
    </Shell>,
    {
      ...options,
      namespaces: { '@nocobase/app-plugin-foundation': foundation().locales! },
    },
  );
}

/** The capabilities list, once the plugins the viewer may enable have been read. */
async function findCapabilities(): Promise<HTMLElement> {
  return screen.findByRole('region', { name: enUS.home.capabilitiesTitle });
}

function cardLink(list: HTMLElement, title: string): HTMLElement {
  return within(list).getByRole('link', { name: new RegExp(`^${title}`) });
}

function notEnabledLabel(title: string): string {
  return enUS.home.notEnabledLabel.replace('{{title}}', title);
}

/** A message by its key, nested or written flat with dots. */
function message(messages: unknown, key: string): unknown {
  const flat = (messages as Record<string, unknown>)[key];
  if (flat !== undefined) return flat;
  return key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node as Record<string, unknown> | undefined)?.[part],
      messages,
    );
}

const PLUGIN_LIST = '/api/foundation/plugins';

const foundationEnUS = (
  (await foundation().locales!['en-US']!()) as {
    default: { page: { deployed: string } };
  }
).default;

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
    await renderHome();

    const list = await findCapabilities();
    const { capabilities } = enUS.home;
    expect(cardLink(list, capabilities.users.title)).toHaveAttribute(
      'href',
      '/main/settings/users',
    );
    expect(cardLink(list, capabilities.authorization.title)).toHaveAttribute(
      'href',
      '/main/settings/roles',
    );
    expect(cardLink(list, capabilities.agents.title)).toHaveAttribute(
      'href',
      '/main/settings/agents',
    );
    expect(cardLink(list, capabilities.appearance.title)).toHaveAttribute(
      'href',
      '/main/settings/appearance',
    );
  });

  it('leads a member to their own pages and never asks which plugins are installed', async () => {
    const requests: string[] = [];
    await renderHome({
      member: true,
      beforeRequest: (request) => {
        requests.push(new URL(request.url).pathname);
      },
    });

    const list = await findCapabilities();
    const { capabilities } = enUS.home;
    expect(cardLink(list, capabilities.apiKeys.title)).toHaveAttribute(
      'href',
      '/main/me/api-keys',
    );
    expect(cardLink(list, capabilities.appearance.title)).toHaveAttribute(
      'href',
      '/main/me/preferences',
    );
    expect(cardLink(list, capabilities.agents.title)).toHaveAttribute(
      'href',
      '/main/chat',
    );
    expect(
      within(list).queryByRole('link', {
        name: new RegExp(capabilities.users.title),
      }),
    ).toBeNull();
    expect(within(list).queryByText(enUS.home.notEnabled)).toBeNull();
    expect(within(list).queryByText(capabilities.knowledge.title)).toBeNull();
    expect(screen.getByText(enUS.home.capabilitiesDescription)).toBeVisible();
    expect(requests).not.toContainEqual(expect.stringMatching(PLUGIN_LIST));
  });

  it('shows the preinstalled plugins in their place in the list, marked as not enabled', async () => {
    await renderHome();

    const list = await findCapabilities();
    const { capabilities } = enUS.home;
    const knowledge = await within(list).findByRole('button', {
      name: notEnabledLabel(capabilities.knowledge.title),
    });
    expect(knowledge).toHaveAccessibleDescription(
      capabilities.knowledge.description,
    );
    expect(within(knowledge).getByText(enUS.home.notEnabled)).toBeVisible();
    for (const id of ['mail', 'approvals'] as const)
      expect(
        within(list).getByRole('button', {
          name: notEnabledLabel(capabilities[id].title),
        }),
      ).toBeVisible();
    // The catalog's order: the mailboxes after the notifications, and the knowledge base, which has no System settings
    // entry, after every other card but the commercial ones.
    const titles = within(list)
      .getAllByRole('listitem')
      .map(
        (item) => item.querySelector('[data-slot="card-title"]')?.textContent,
      );
    expect(titles[0]).toBe(capabilities.users.title);
    expect(titles.slice(-3)).toEqual([
      capabilities.appearance.title,
      capabilities.knowledge.title,
      'Escalations',
    ]);
    expect(titles.indexOf(capabilities.mail.title)).toBe(
      titles.indexOf(capabilities.notification.title) + 1,
    );
    expect(
      screen.getByText(enUS.home.capabilitiesDescriptionWithNotEnabled),
    ).toBeVisible();
  });

  it('opens the command that enables a preinstalled plugin', async () => {
    await renderHome();
    const user = userEvent.setup();

    const list = await findCapabilities();
    await user.click(
      await within(list).findByRole('button', {
        name: notEnabledLabel(enUS.home.capabilities.mail.title),
      }),
    );

    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText('pnpm nocobase plugin register mail'),
    ).toBeVisible();
    expect(within(dialog).queryByText(foundationEnUS.page.deployed)).toBeNull();
  });

  it('says a deployment enables a plugin in its source project', async () => {
    await renderHome({
      // A deployment lists the plugins its build recorded; the test application runs from source.
      afterResponse: async (request, response) => {
        if (!new URL(request.url).pathname.endsWith(PLUGIN_LIST)) return;
        const body = (await response.json()) as {
          meta: Record<string, unknown>;
        };
        return Response.json({
          ...body,
          meta: { ...body.meta, deployed: true },
        });
      },
    });
    const user = userEvent.setup();

    const list = await findCapabilities();
    await user.click(
      await within(list).findByRole('button', {
        name: notEnabledLabel(enUS.home.capabilities.approvals.title),
      }),
    );

    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText('pnpm nocobase plugin register approvals'),
    ).toBeVisible();
    expect(
      within(dialog).getByText(foundationEnUS.page.deployed),
    ).toBeVisible();
  });

  it('shows a commercial capability with its edition and its own copy', async () => {
    await renderHome();

    const list = await findCapabilities();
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

  it('takes a plugin as enabled when any of its pages is registered, even one the viewer may not open', () => {
    const users: Capability = {
      ...capability(['@nocobase/app-plugin-users:settingsUsers']),
      packageName: '@nocobase/app-plugin-users',
    };
    const knowledge: Capability = {
      ...capability(['@nocobase/app-plugin-knowledge:knowledge']),
      packageName: '@nocobase/app-plugin-knowledge',
    };

    expect(unregisteredCapabilities([users, knowledge], routes)).toEqual([
      knowledge,
    ]);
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

describe('capability catalog', () => {
  const declared = {
    ...packageMetadata.dependencies,
    ...packageMetadata.devDependencies,
  };
  const installed = CAPABILITIES.filter(
    ({ packageName }) =>
      packageName !== undefined && Object.hasOwn(declared, packageName),
  );

  /** The application's plugins and the ones it has installed without enabling them, with their default options. */
  async function everyPlugin(): Promise<AppClientPluginRegistration[]> {
    const registered = new Set(
      clientPlugins.plugins.map(({ packageName }) => packageName),
    );
    const plugins: AppClientPluginRegistration[] = [...clientPlugins.plugins];
    for (const packageName of new Set(
      installed.flatMap(({ packageName }) =>
        packageName && !registered.has(packageName) ? [packageName] : [],
      ),
    )) {
      const entry = (await import(`${packageName}/client`)) as {
        default: AppClientPluginFactory;
      };
      plugins.push(entry.default());
    }
    return plugins;
  }

  function resolveRoutes(
    plugins: readonly AppClientPluginRegistration[],
    ...extra: AppClientRouteContribution[]
  ): readonly AppClientRegisteredRoute[] {
    return withSettingsShell(
      resolveAppClientContributions([
        {
          packageName: packageMetadata.name,
          source: 'application',
          routes: [...applicationRoutes, ...extra],
        },
        ...plugins.map((plugin) => ({
          packageName: plugin.packageName,
          source: 'plugin' as const,
          routes: plugin.routes,
        })),
      ]).routes,
    );
  }

  it('leads every plugin capability to a page its plugin registers', async () => {
    const all = resolveRoutes(await everyPlugin());

    expect(installed.map(({ id }) => id)).toEqual(
      expect.arrayContaining(['knowledge', 'mail', 'approvals']),
    );
    for (const capability of installed) {
      // The card leads first to a page of its own plugin.
      expect({
        id: capability.id,
        first: capability.routes[0]?.split(':')[0],
      }).toEqual({ id: capability.id, first: capability.packageName });
      // Every page it names exists and is a page to open, never one that needs a record.
      for (const ref of capability.routes)
        expect({
          id: capability.id,
          ref,
          targets: capabilityTargets(
            [{ ...capability, routes: [ref] }],
            all,
            new Set(),
          ).map(({ path }) => path),
        }).toEqual({
          id: capability.id,
          ref,
          targets: [expect.stringMatching(/^\/[^:]*$/u)],
        });
    }
  });

  it('follows the order and the titles of the System settings menu, then lists the rest', async () => {
    const plugins = await everyPlugin();
    // The module an application registers with its first process, as `settings-navigation.md` describes it.
    const workflowManagement = defineSystemSettingsRoutes([
      {
        parent: SYSTEM_SETTINGS_CATEGORIES.automation,
        name: 'workflowManagement',
        path: '/workflows',
        authz: 'skip',
        navigation: { title: 'Workflow management' },
        componentLoader: async () => ({ default: () => null }),
      },
    ]);
    const all = resolveRoutes(plugins, workflowManagement);
    // The menu's entries, each with the pages it opens. A collapsed suite, such as AI, is one entry holding its pages.
    const entries = buildDefaultSettingsMenu(
      buildSettingsNavigation(all, new Set()),
    ).flatMap((node) => {
      if (node.kind === 'item') {
        const { route, moduleRoute } = node.item;
        return [{ route: moduleRoute ?? route, paths: [route.path] }];
      }
      if (node.kind !== 'submenu' || !node.route) return [];
      const paths = node.children.flatMap((child) =>
        child.kind === 'item' ? [child.item.route.path] : [],
      );
      return [{ route: node.route, paths }];
    });
    const cards = capabilityTargets(
      CAPABILITIES.filter(({ edition }) => !edition),
      all,
      new Set(),
    ).map(({ capability: { id }, path }) => ({
      id,
      position: entries.findIndex(({ paths }) => paths.includes(path)),
    }));
    const listed = cards.filter(({ position }) => position >= 0);

    expect(cards.map(({ id }) => id)).toEqual([
      ...[...listed]
        .sort((left, right) => left.position - right.position)
        .map(({ id }) => id),
      'knowledge',
    ]);

    const locales = new Map<string, AppClientPluginRegistration['locales']>([
      [APP_CLIENT_NAMESPACE, appClientLocales],
      ...plugins.map(
        ({ packageName, locales }) => [packageName, locales] as const,
      ),
    ]);
    for (const [locale, own] of [
      ['en-US', enUS],
      ['zh-CN', zhCN],
    ] as const) {
      const titles: Record<string, unknown> = {};
      for (const { id, position } of listed) {
        // An application names its own workflow module.
        if (id === 'workflow') continue;
        const { route } = entries[position]!;
        const messages =
          route.packageName === packageMetadata.name
            ? own
            : (
                (await locales.get(route.packageName)![locale]!()) as {
                  default: unknown;
                }
              ).default;
        titles[id] = message(messages, route.navigation!.title);
      }
      expect(
        Object.fromEntries(
          Object.keys(titles).map((id) => [
            id,
            message(own, `home.capabilities.${id}.title`),
          ]),
        ),
      ).toEqual(titles);
    }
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
