import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { usePluginRows } from '../../client/page-kit.js';
import plugin from '../../client/plugin.js';
import PluginsPage from '../../client/pages/plugins-page.js';
import { FOUNDATION_PACKAGE } from '../../shared/access.js';
import { FoundationPluginCatalog } from '../../server/plugins.js';
import type { FoundationPluginView } from '../../shared/plugins.js';
import { createApplicationFixture } from '../helpers/application.js';

function view(
  name: string,
  overrides: Partial<FoundationPluginView> = {},
): FoundationPluginView {
  return {
    packageName: `@nocobase/app-plugin-${name}`,
    name,
    version: '1.0.0',
    source: 'official',
    dependencyField: 'dependencies',
    enabled: true,
    state: 'registered',
    skillsOnly: false,
    registrationUnknown: false,
    issues: [],
    unregisteredEntries: [],
    requires: [],
    optionalRequires: [],
    missingRequires: [],
    referencedBy: [],
    ...overrides,
  };
}

const PLUGINS: FoundationPluginView[] = [
  view('mail', {
    title: { 'en-US': 'Mail', 'zh-CN': '邮件' },
    description: { 'en-US': 'Team mail', 'zh-CN': '团队邮件' },
    requires: ['@nocobase/app-plugin-authentication'],
  }),
  view('authentication', {
    title: { 'en-US': 'Sign-in', 'zh-CN': '登录与认证' },
  }),
  view('database-explorer', {
    title: { 'en-US': 'Database' },
    state: 'inconsistent',
    issues: ['PARTIALLY_REGISTERED'],
    unregisteredEntries: ['server'],
  }),
  view('agents', {
    title: 'Agents',
    enabled: false,
    state: 'unregistered',
  }),
  view('knowledge', {
    title: { 'en-US': 'Knowledge', 'zh-CN': '知识库' },
    enabled: false,
    state: 'unregistered',
    requires: ['@nocobase/app-plugin-agents'],
    missingRequires: ['@nocobase/app-plugin-agents'],
  }),
  view('template-print', {
    enabled: false,
    state: 'preinstalled',
    dependencyField: 'devDependencies',
  }),
];

async function renderPage(
  options: {
    readonly plugins?: readonly FoundationPluginView[];
    readonly deployed?: boolean;
    readonly locale?: string;
    readonly packageManager?: 'pnpm' | 'npm' | 'yarn';
    /** Answers the request with this response instead of the list, from the call it numbers (1 is the first). */
    readonly respond?: (
      call: number,
    ) => Response | readonly FoundationPluginView[] | undefined;
    /** Holds the answer to a call back until the promise it returns settles. */
    readonly hold?: (call: number) => Promise<unknown> | undefined;
  } = {},
) {
  const calls: { path: string; query?: unknown }[] = [];
  const rendered = await renderWithApp(
    <QueryClientProvider client={new QueryClient()}>
      <PluginsPage />
    </QueryClientProvider>,
    {
      plugins: [plugin()],
      namespace: FOUNDATION_PACKAGE,
      locale: options.locale,
      fetch: answerApi(async (call) => {
        calls.push(call);
        await options.hold?.(calls.length);
        const answer = options.respond?.(calls.length);
        if (answer instanceof Response) return answer;
        return {
          data: answer ?? options.plugins ?? PLUGINS,
          meta: {
            deployed: options.deployed ?? false,
            packageManager: options.packageManager ?? 'pnpm',
          },
        };
      }),
    },
  );
  await screen.findByRole('heading', { level: 1 });
  await waitFor(() => expect(calls.length).toBeGreaterThan(0));
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: /Retrying/ })).toBeNull(),
  );
  return { ...rendered, calls };
}

async function openCommands(title: string): Promise<HTMLElement> {
  fireEvent.click(
    await within(await findRow(title)).findByRole('button', {
      name: `Commands for ${title}`,
    }),
  );
  return screen.findByRole('dialog');
}

async function findRow(title: string): Promise<HTMLElement> {
  return (await screen.findByText(title, { selector: 'div' })).closest('li')!;
}

/** Stands in for the browser clipboard; each call's promise settles when the test says. */
function mockClipboard() {
  const writeText = vi.fn<(text: string) => Promise<void>>(() =>
    Promise.resolve(),
  );
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  });
  return writeText;
}

afterEach(() => {
  Reflect.deleteProperty(navigator, 'clipboard');
});

function rowOf(title: string): HTMLElement {
  return screen.getByText(title, { selector: 'div' }).closest('li')!;
}

describe('plugins page', () => {
  it('lists enabled and not-enabled plugins, those needing attention first', async () => {
    const { calls } = await renderPage();

    expect(calls[0]).toMatchObject({
      path: 'foundation/plugins',
      query: { client: '@nocobase/app-plugin-foundation' },
    });
    const items = [
      ...document.querySelectorAll<HTMLElement>('li[data-package]'),
    ];
    // One list without group headings: enabled plugins, then the others.
    expect(items.map((item) => item.dataset.package)).toEqual([
      '@nocobase/app-plugin-database-explorer',
      '@nocobase/app-plugin-mail',
      '@nocobase/app-plugin-authentication',
      '@nocobase/app-plugin-agents',
      '@nocobase/app-plugin-knowledge',
      '@nocobase/app-plugin-template-print',
    ]);
    expect(new Set(items.map((item) => item.parentElement)).size).toBe(1);
    const enabled = items.slice(0, 3);
    const disabled = items.slice(3);
    expect(enabled[0]).toHaveTextContent('Enabled · Needs attention');
    expect(enabled[0]).toHaveTextContent(
      'Only partly enabled: its data and API are not registered, so nothing it serves loads.',
    );
    expect(enabled[0].textContent).not.toMatch(/server|client/i);
    expect(enabled[1]).toHaveTextContent('Team mail');
    expect(enabled[1]).toHaveTextContent('1.0.0');
    // Without a title, the short name.
    expect(disabled[2]).toHaveTextContent('template-print');
    // A development dependency is told apart from a plugin that is only declared.
    expect(
      within(disabled[2]).getByText('Not enabled · Preinstalled'),
    ).toBeVisible();
    expect(within(disabled[0]).getByText('Not enabled')).toBeVisible();
    expect(disabled[1]).toHaveTextContent(
      'Enable first: Agents (the enable command includes it)',
    );
    expect(
      screen.getByText('1 plugin needs attention and is listed first.'),
    ).toBeInTheDocument();
    // Names are not links: there is no detail page.
    expect(screen.queryAllByRole('link')).toEqual([]);
  });

  it('filters and searches by name or package', async () => {
    await renderPage();

    const packages = () =>
      screen.getAllByRole('listitem').map((item) => item.dataset.package);
    fireEvent.click(screen.getByRole('tab', { name: 'Needs attention 1' }));
    await waitFor(() => expect(packages()).toHaveLength(1));

    fireEvent.click(screen.getByRole('tab', { name: 'Not enabled 3' }));
    await waitFor(() => expect(packages()).toHaveLength(3));

    fireEvent.click(screen.getByRole('tab', { name: 'All 6' }));
    fireEvent.change(screen.getByRole('searchbox'), {
      target: { value: 'app-plugin-mai' },
    });
    await waitFor(() =>
      expect(packages()).toEqual(['@nocobase/app-plugin-mail']),
    );
    fireEvent.change(screen.getByRole('searchbox'), {
      target: { value: 'knowl' },
    });
    await waitFor(() =>
      expect(packages()).toEqual(['@nocobase/app-plugin-knowledge']),
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Not enabled 3' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(packages()).toHaveLength(6));
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(screen.getByRole('tab', { name: 'All 6' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.queryByRole('button', { name: 'Reset' })).toBeNull();
  });

  describe('with plugins of its own', () => {
    const MIXED = [
      view('mail', { title: 'Mail' }),
      view('import-export', { title: 'Import', source: 'custom' }),
      view('global-search', {
        title: 'Global search',
        source: 'custom',
        enabled: false,
        state: 'preinstalled',
        dependencyField: 'devDependencies',
      }),
      view('reports', { title: 'Reports', source: 'third-party' }),
    ];
    const titles = () =>
      screen
        .queryAllByRole('listitem')
        .map((item) => item.dataset.package?.split('app-plugin-')[1]);

    it('marks custom and third-party plugins, and no official one', async () => {
      await renderPage({ plugins: MIXED });

      expect(
        within(await findRow('Import')).getByText('Custom'),
      ).toBeInTheDocument();
      expect(
        within(rowOf('Reports')).getByText('Third-party'),
      ).toBeInTheDocument();
      expect(rowOf('Mail')).not.toHaveTextContent('Official');
    });

    it('combines the source with the state and the search', async () => {
      await renderPage({ plugins: MIXED });
      await findRow('Mail');

      fireEvent.click(screen.getByRole('combobox', { name: 'Source' }));
      const custom = await screen.findByRole('option', { name: 'Custom 2' });
      fireEvent.pointerDown(custom);
      fireEvent.click(custom);
      await waitFor(() =>
        expect(titles()).toEqual(['import-export', 'global-search']),
      );
      // The state filter counts what it would show from that source.
      fireEvent.click(screen.getByRole('tab', { name: 'Not enabled 1' }));
      await waitFor(() => expect(titles()).toEqual(['global-search']));
      fireEvent.change(screen.getByRole('searchbox'), {
        target: { value: 'import' },
      });
      await waitFor(() => expect(titles()).toEqual([]));

      fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
      await waitFor(() => expect(titles()).toHaveLength(4));
      expect(
        screen.getByRole('combobox', { name: 'Source' }),
      ).toHaveTextContent('All sources');
    });

    it('puts the source beside the state in the phone’s filter sheet', async () => {
      const { matchMedia } = window;
      window.matchMedia = ((query: string) => ({
        matches: true,
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      })) as unknown as typeof window.matchMedia;
      try {
        await renderPage({ plugins: MIXED });
        await findRow('Mail');
        fireEvent.click(screen.getByRole('button', { name: 'Show' }));
        const sheet = await screen.findByRole('dialog');
        const source = within(sheet).getByRole('group', { name: 'Source' });
        fireEvent.click(within(source).getByRole('button', { name: /Custom/ }));
        fireEvent.click(
          within(sheet).getByRole('button', { name: /^Not enabled/ }),
        );
        fireEvent.click(within(sheet).getByRole('button', { name: 'Done' }));
        await waitFor(() => expect(titles()).toEqual(['global-search']));
        expect(
          await screen.findByRole('button', { name: 'Show (2)' }),
        ).toBeInTheDocument();
      } finally {
        window.matchMedia = matchMedia;
      }
    });

    it.each(['official', 'unknown'] as const)(
      'offers no source filter and no badge when every plugin is %s',
      async (source) => {
        await renderPage({
          plugins: MIXED.map((plugin) => ({ ...plugin, source })),
        });

        const row = await findRow('Import');
        expect(screen.queryByRole('combobox', { name: 'Source' })).toBeNull();
        expect(row).not.toHaveTextContent(/Custom|Official|Unknown/);
      },
    );
  });

  it('gives the enable command with the plugins it needs first', async () => {
    await renderPage();

    fireEvent.click(
      within(rowOf('Knowledge')).getByRole('button', {
        name: 'How to enable Knowledge',
      }),
    );

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Enable Knowledge');
    expect(
      within(dialog).getByText(
        'pnpm nocobase plugin register agents knowledge',
      ),
    ).toBeInTheDocument();
    expect(dialog).toHaveTextContent(
      'Knowledge needs Agents, which is not enabled yet either; the command enables it first.',
    );
    expect(
      within(dialog).getByRole('button', {
        name: 'Copy pnpm nocobase plugin register agents knowledge',
      }),
    ).toBeInTheDocument();
  });

  it('keeps optional plugins out of the enable command and lists them apart', async () => {
    await renderPage({
      plugins: [
        view('agents', {
          title: 'Agents',
          enabled: false,
          state: 'unregistered',
        }),
        view('knowledge', {
          title: 'Knowledge',
          enabled: false,
          state: 'unregistered',
          requires: ['@nocobase/app-plugin-agents'],
          optionalRequires: ['@nocobase/app-plugin-agents'],
        }),
      ],
    });

    fireEvent.click(
      within(rowOf('Knowledge')).getByRole('button', {
        name: 'How to enable Knowledge',
      }),
    );

    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText('pnpm nocobase plugin register knowledge'),
    ).toBeInTheDocument();
    expect(dialog).toHaveTextContent(
      'Agents is optional: Knowledge works without it and uses it for more features once it is enabled.',
    );
    expect(dialog).not.toHaveTextContent('not enabled yet either');
  });

  it('gives update and disable commands with the enabled plugins that depend on one', async () => {
    await renderPage();

    fireEvent.click(
      within(rowOf('Sign-in')).getByRole('button', {
        name: 'Commands for Sign-in',
      }),
    );

    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText('pnpm nocobase plugin update authentication'),
    ).toBeInTheDocument();
    // Mail cannot start without it, so the dialog gives the order instead of a command that would be refused.
    expect(within(dialog).queryByText(/plugin unregister/)).toBeNull();
    expect(dialog).toHaveTextContent(
      'It can’t be disabled on its own: Mail depends on it. Disable them in this order: Mail and Sign-in.',
    );
  });

  it('lists every plugin that depends on one through another, in the order to disable them', async () => {
    await renderPage({
      plugins: [
        view('agents', { title: 'Agents' }),
        view('knowledge', {
          title: 'Knowledge',
          requires: ['@nocobase/app-plugin-agents'],
        }),
        view('knowledge-search', {
          title: 'Search',
          requires: ['@nocobase/app-plugin-knowledge'],
        }),
      ],
    });

    const dialog = await openCommands('Agents');
    expect(dialog).toHaveTextContent(
      'Search and Knowledge depend on it. Disable them in this order: Search, Knowledge, and Agents.',
    );
    expect(within(dialog).queryByText(/plugin unregister/)).toBeNull();
  });

  it('gives no disable command for a plugin the application’s own code imports', async () => {
    await renderPage({
      plugins: [
        view('i18n', {
          title: 'Languages',
          referencedBy: ['client/pages/me/appearance.tsx'],
        }),
      ],
    });

    const dialog = await openCommands('Languages');
    expect(dialog).toHaveTextContent(
      'the application’s own code imports it in client/pages/me/appearance.tsx. Remove that import first.',
    );
    expect(within(dialog).queryByText(/plugin unregister/)).toBeNull();
  });

  it('asks to restore a missing dependency declaration before disabling', async () => {
    await renderPage({
      plugins: [
        view('mail', {
          title: 'Mail',
          state: 'inconsistent',
          dependencyField: undefined,
          issues: ['DEPENDENCY_MISSING'],
        }),
      ],
    });

    expect(rowOf('Mail')).toHaveTextContent(
      'the application’s package.json does not declare it',
    );
    const dialog = await openCommands('Mail');
    expect(
      within(dialog).getByText('pnpm nocobase plugin register mail'),
    ).toBeInTheDocument();
    expect(dialog).toHaveTextContent(
      'Its declaration is missing from the application’s package.json.',
    );
    expect(within(dialog).queryByText(/plugin unregister/)).toBeNull();
  });

  it('copies each command on its own, never together with the disable command', async () => {
    const writeText = mockClipboard();
    await renderPage();

    const dialog = await openCommands('Database');
    const update = 'pnpm nocobase plugin update database-explorer';
    fireEvent.click(
      within(dialog).getByRole('button', { name: `Copy ${update}` }),
    );

    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText).toHaveBeenCalledWith(update);
    expect(
      await within(dialog).findByRole('button', { name: `Copied ${update}` }),
    ).toHaveTextContent('Copied');
    // Announced politely to screen readers.
    expect(dialog.querySelector('[aria-live="polite"]')).toHaveTextContent(
      `Copied ${update}`,
    );

    const repair = 'pnpm nocobase plugin register database-explorer';
    const unregister = 'pnpm nocobase plugin unregister database-explorer';
    for (const line of [repair, unregister]) {
      fireEvent.click(
        within(dialog).getByRole('button', { name: `Copy ${line}` }),
      );
      await waitFor(() => expect(writeText).toHaveBeenLastCalledWith(line));
    }
    for (const [text] of writeText.mock.calls)
      expect(text.split('\n')).toHaveLength(1);
    expect(
      within(dialog).getByRole('region', { name: 'Disable' }),
    ).toHaveTextContent(unregister);
  });

  it('does not show a copy that finished after its dialog closed as copied in the next one', async () => {
    let finish: () => void = () => undefined;
    const writeText = mockClipboard();
    writeText.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    await renderPage();

    let dialog = await openCommands('Database');
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: 'Copy pnpm nocobase plugin update database-explorer',
      }),
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'Got it' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    finish();

    dialog = await openCommands('Database');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(within(dialog).queryByText('Copied')).toBeNull();
  });

  it('starts commands with the application’s package manager', async () => {
    await renderPage({ packageManager: 'npm' });

    const dialog = await openCommands('Sign-in');
    expect(
      within(dialog).getByText(
        'npm run nocobase -- plugin update authentication',
      ),
    ).toBeInTheDocument();
  });

  it('separates the plugins that only use one optionally from those that need it', async () => {
    await renderPage({
      plugins: [
        view('agents', { title: 'Agents' }),
        view('knowledge', {
          title: 'Knowledge',
          requires: ['@nocobase/app-plugin-agents'],
          optionalRequires: ['@nocobase/app-plugin-agents'],
        }),
        view('agent-sessions', {
          title: 'Sessions',
          requires: ['@nocobase/app-plugin-agents'],
        }),
      ],
    });

    fireEvent.click(
      within(rowOf('Agents')).getByRole('button', {
        name: 'Commands for Agents',
      }),
    );

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent(
      'It can’t be disabled on its own: Sessions depends on it.',
    );
    expect(dialog).toHaveTextContent(
      'Knowledge uses it optionally. It keeps working without it but loses the features that need it.',
    );
    expect(dialog).not.toHaveTextContent(/Knowledge depends/);
  });

  it('does not ask to disable a plugin that only uses one optionally', async () => {
    await renderPage({
      plugins: [
        view('agents', { title: 'Agents' }),
        view('knowledge', {
          title: 'Knowledge',
          requires: ['@nocobase/app-plugin-agents'],
          optionalRequires: ['@nocobase/app-plugin-agents'],
        }),
      ],
    });

    fireEvent.click(
      within(rowOf('Agents')).getByRole('button', {
        name: 'Commands for Agents',
      }),
    );

    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText('pnpm nocobase plugin unregister agents'),
    ).toBeInTheDocument();
    expect(dialog).toHaveTextContent('Knowledge uses it optionally.');
  });

  it.each([
    [
      'cli/plugins.ts keeps its import but does not register it',
      {
        source: [
          "import { defineCliPlugins } from '@nocobase/app-cli';",
          "import tools from '@acme/app-plugin-tools/cli';",
          "// import older from '@acme/app-plugin-tools/cli';",
          'if (true) /[/*]/.test("a");',
          'export default defineCliPlugins([]);',
        ].join('\n'),
      },
    ],
    [
      "the deployment's cli/plugins.json does not list it",
      { deployed: true, plugins: [] },
    ],
  ])('offers to enable a CLI-only plugin when %s', async (_, cli) => {
    const cliOnly = '@acme/app-plugin-tools';
    const app = await createApplicationFixture({
      dependencies: [cliOnly],
      installed: [
        {
          name: cliOnly,
          entries: ['cli'],
          nocobase: { title: 'Tools' },
        },
      ],
      cli,
    });
    try {
      const { data } = await new FoundationPluginCatalog({
        rootDir: app.rootDir,
        serverPlugins: () => [],
      }).list([]);
      await renderPage({ plugins: data });

      expect(rowOf('Tools')).toHaveTextContent('Not enabled');
      fireEvent.click(
        within(rowOf('Tools')).getByRole('button', {
          name: 'How to enable Tools',
        }),
      );
      expect(
        within(await screen.findByRole('dialog')).getByText(
          `pnpm nocobase plugin register ${cliOnly}`,
        ),
      ).toBeInTheDocument();
    } finally {
      await app.cleanup();
    }
  });

  it('gives no enable command for a CLI-only plugin whose registration a deployment cannot tell', async () => {
    const cliOnly = '@acme/app-plugin-tools';
    const app = await createApplicationFixture({
      dependencies: [cliOnly],
      installed: [
        { name: cliOnly, entries: ['cli'], nocobase: { title: 'Tools' } },
      ],
      cli: { legacyBuild: true, plugins: [cliOnly] },
    });
    try {
      const { data } = await new FoundationPluginCatalog({
        rootDir: app.rootDir,
        serverPlugins: () => [],
      }).list([]);
      await renderPage({ plugins: data, deployed: true });

      const row = rowOf('Tools');
      expect(row).toHaveTextContent("Can't tell · Rebuild");
      expect(row).toHaveTextContent('Run pnpm build again and redeploy');
      expect(within(row).queryByRole('button')).toBeNull();
    } finally {
      await app.cleanup();
    }
  });

  it.each([
    ['an enabled', true],
    ['a not-enabled', false],
  ])(
    'neither flags nor registers a requirement a deployment cannot tell for %s dependent',
    async (_, enabled) => {
      const tools = '@acme/app-plugin-tools';
      const reports = '@acme/app-plugin-reports';
      const app = await createApplicationFixture({
        dependencies: [tools, reports],
        installed: [
          { name: tools, entries: ['cli'], nocobase: { title: 'Tools' } },
          { name: reports, peers: [tools], nocobase: { title: 'Reports' } },
        ],
        cli: { legacyBuild: true, plugins: [tools] },
      });
      try {
        const registered = enabled ? [reports] : [];
        const { data } = await new FoundationPluginCatalog({
          rootDir: app.rootDir,
          serverPlugins: () =>
            registered.map((packageName) => ({
              packageName,
              version: '1.0.0',
            })),
        }).list(registered);
        await renderPage({ plugins: data, deployed: true });

        const row = rowOf('Reports');
        expect(row).not.toHaveTextContent('needs');
        expect(row).not.toHaveTextContent('Enable first');
        expect(
          screen.queryByText(/plugin register .*app-plugin-tools/),
        ).toBeNull();
        if (enabled) {
          expect(within(row).getByText('Enabled')).toBeVisible();
        } else {
          fireEvent.click(
            within(row).getByRole('button', { name: 'How to enable Reports' }),
          );
          expect(
            within(await screen.findByRole('dialog')).getByText(
              `pnpm nocobase plugin register ${reports}`,
            ),
          ).toBeInTheDocument();
        }
      } finally {
        await app.cleanup();
      }
    },
  );

  it('offers the fixing command for a plugin that needs attention', async () => {
    await renderPage();

    fireEvent.click(
      within(rowOf('Database')).getByRole('button', {
        name: 'Commands for Database',
      }),
    );

    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText(
        'pnpm nocobase plugin register database-explorer',
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        'pnpm nocobase plugin unregister database-explorer',
      ),
    ).toBeInTheDocument();
  });

  it('explains every situation that needs attention without naming sides', async () => {
    await renderPage({
      plugins: [
        view('users', {
          title: 'Users',
          state: 'inconsistent',
          issues: ['PARTIALLY_REGISTERED'],
          unregisteredEntries: ['client'],
        }),
        // Only its commands are registered; it has no server entry at all.
        view('tools', {
          title: 'Tools',
          state: 'inconsistent',
          issues: ['PARTIALLY_REGISTERED'],
          unregisteredEntries: ['client'],
        }),
        // Registered for its commands only, out of all three entries.
        view('scheduler', {
          title: 'Scheduler',
          state: 'inconsistent',
          issues: ['PARTIALLY_REGISTERED'],
          unregisteredEntries: ['client', 'server'],
        }),
        view('reports', {
          title: 'Reports',
          state: 'inconsistent',
          issues: ['PARTIALLY_REGISTERED'],
          unregisteredEntries: ['cli'],
        }),
        view('notification-web-push', {
          title: 'Web push',
          state: 'inconsistent',
          dependencyField: 'devDependencies',
          issues: ['REGISTERED_DEV_DEPENDENCY'],
        }),
        view('knowledge', {
          title: 'Knowledge',
          requires: ['@nocobase/app-plugin-agents'],
          missingRequires: ['@nocobase/app-plugin-agents'],
        }),
        view('agents', {
          title: 'Agents',
          enabled: false,
          state: 'unregistered',
        }),
      ],
    });

    expect(rowOf('Web push')).toHaveTextContent(
      'Enabled, but not included when the application is deployed',
    );
    expect(rowOf('Knowledge')).toHaveTextContent(
      '“Knowledge” needs Agents, which is not enabled.',
    );
    const pages = 'its pages are not registered, so they do not appear.';
    const data =
      'its data and API are not registered, so nothing it serves loads.';
    expect(rowOf('Users')).toHaveTextContent(pages);
    expect(rowOf('Users')).not.toHaveTextContent(data);
    // Missing pages say nothing about data the plugin does not have.
    expect(rowOf('Tools')).toHaveTextContent(pages);
    expect(rowOf('Tools')).not.toHaveTextContent(/data/);
    expect(rowOf('Scheduler')).toHaveTextContent(pages);
    expect(rowOf('Scheduler')).toHaveTextContent(data);
    expect(rowOf('Scheduler')).not.toHaveTextContent('Not set up completely');
    expect(rowOf('Reports')).toHaveTextContent(
      'its pnpm nocobase commands are missing.',
    );
    for (const item of screen.getAllByRole('listitem'))
      expect(item.textContent).not.toMatch(/server|client/i);
  });

  it('shows development plugins as not enabled in a deployment', async () => {
    await renderPage({ deployed: true });

    expect(
      screen.getByText(/register it in the source project/),
    ).toBeInTheDocument();
    expect(
      within(rowOf('template-print')).getByText('Not enabled · Preinstalled'),
    ).toBeInTheDocument();

    // The dialog says so too, for wherever else it opens.
    fireEvent.click(
      within(rowOf('template-print')).getByRole('button', {
        name: 'How to enable template-print',
      }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText(/register it in the source project/),
    ).toBeVisible();
    expect(
      within(dialog).getByText('pnpm nocobase plugin register template-print'),
    ).toBeVisible();
  });

  it('leaves the deployment notice out of the enable dialog of a source checkout', async () => {
    await renderPage();

    fireEvent.click(
      within(rowOf('template-print')).getByRole('button', {
        name: 'How to enable template-print',
      }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).queryByText(/register it in the source project/),
    ).toBeNull();
  });

  it('shows the edition a commercial plugin needs and a deprecated plugin', async () => {
    await renderPage({
      plugins: [
        view('audit', { title: 'Audit', edition: 'enterprise' }),
        view('legacy', { title: 'Legacy', pluginPolicy: 'deprecated' }),
      ],
    });

    expect(within(rowOf('Audit')).getByText('Enterprise')).toBeVisible();
    expect(within(rowOf('Legacy')).getByText('Deprecated')).toBeVisible();
  });

  it('keeps the attention filter selectable once nothing needs attention, and clears it from the empty list', async () => {
    const { calls } = await renderPage({
      respond: (call) =>
        call > 1
          ? PLUGINS.map((item) => ({
              ...item,
              state: 'registered' as const,
              issues: [],
            }))
          : undefined,
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Needs attention 1' }));
    await waitFor(() =>
      expect(screen.getAllByRole('listitem')).toHaveLength(1),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => expect(calls).toHaveLength(2));

    expect(
      await screen.findByRole('tab', { name: 'Needs attention 0' }),
    ).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('No plugins match')).toBeInTheDocument();
    // The message clears the filters, so the filters offer no second button for it.
    expect(screen.queryByRole('button', { name: 'Reset' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() =>
      expect(screen.getAllByRole('listitem')).toHaveLength(6),
    );
    expect(screen.queryByRole('tab', { name: /Needs attention/ })).toBeNull();
  });

  it('keeps the list when a refresh fails', async () => {
    await renderPage({
      respond: (call) =>
        call > 1
          ? Response.json({ error: { message: 'down' } }, { status: 500 })
          : undefined,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));

    expect(
      await screen.findByText(
        'Refresh failed; showing the plugins loaded earlier',
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(6);
  });

  it.each([
    [401, 'Your session has expired; sign in again'],
    [403, 'You do not have permission to view plugins'],
    [500, 'The plugins could not be loaded'],
  ])('tells a %i apart when nothing was loaded', async (status, message) => {
    await renderPage({
      respond: () => Response.json({ error: { message: 'no' } }, { status }),
    });

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.queryAllByRole('listitem')).toEqual([]);
  });

  it('retries a failed first load in place', async () => {
    let answer: ((value: Response | undefined) => void) | undefined;
    await renderPage({
      respond: (call) =>
        call === 1
          ? Response.json({ error: { message: 'down' } }, { status: 503 })
          : undefined,
      hold: (call) =>
        call === 2
          ? new Promise((resolve) => {
              answer = resolve;
            })
          : undefined,
    });

    const alert = await screen.findByText('The plugins could not be loaded');
    expect(screen.queryByRole('searchbox')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(answer).toBeDefined());
    expect(alert).toBeVisible();
    answer!(undefined);
    await waitFor(() =>
      expect(screen.getAllByRole('listitem')).toHaveLength(6),
    );
  });

  it('hides the search and the filters while the application has no plugins', async () => {
    await renderPage({ plugins: [] });

    expect(await screen.findByText('No plugins')).toBeVisible();
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(screen.queryByRole('tab')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull();
  });

  it('shows the names and descriptions in the current language', async () => {
    await renderPage({ locale: 'zh-CN' });

    expect(
      within(rowOf('template-print')).getByText('未启用 · 已预装'),
    ).toBeVisible();
    expect(within(rowOf('Agents')).getByText('未启用')).toBeVisible();
    expect(rowOf('邮件')).toHaveTextContent('团队邮件');
    expect(rowOf('知识库')).toHaveTextContent('需要先启用：Agents');
    // A plugin without Chinese text falls back to English.
    expect(rowOf('Database')).toHaveTextContent('已启用 · 需要注意');
  });
});

describe('usePluginRows', () => {
  function Rows({ enabled }: { readonly enabled?: boolean }) {
    const { query, rows, packageManager, deployed } = usePluginRows({
      enabled,
    });
    return (
      <output>
        {JSON.stringify({
          fetching: query.fetchStatus !== 'idle',
          rows: rows.map(({ plugin, status }) => [plugin.name, status]),
          packageManager,
          deployed,
        })}
      </output>
    );
  }

  async function renderRows(enabled?: boolean) {
    const calls: unknown[] = [];
    await renderWithApp(
      <QueryClientProvider client={new QueryClient()}>
        <Rows enabled={enabled} />
      </QueryClientProvider>,
      {
        plugins: [plugin()],
        namespace: FOUNDATION_PACKAGE,
        fetch: answerApi((call) => {
          calls.push(call);
          return {
            data: PLUGINS,
            meta: { deployed: true, packageManager: 'npm' },
          };
        }),
      },
    );
    return calls;
  }

  it('reads the rows the plugins page lists, in its order', async () => {
    const calls = await renderRows();

    await waitFor(() =>
      expect(JSON.parse(screen.getByRole('status').textContent!)).toEqual({
        fetching: false,
        rows: [
          ['database-explorer', 'enabledAttention'],
          ['mail', 'enabled'],
          ['authentication', 'enabled'],
          ['agents', 'disabled'],
          ['knowledge', 'disabled'],
          ['template-print', 'preinstalled'],
        ],
        packageManager: 'npm',
        deployed: true,
      }),
    );
    expect(calls).toEqual([
      expect.objectContaining({ path: 'foundation/plugins' }),
    ]);
  });

  it('asks nothing while it is not enabled', async () => {
    const calls = await renderRows(false);

    // A query that may run starts fetching as it mounts; this one stays idle.
    expect(JSON.parse(screen.getByRole('status').textContent!)).toEqual({
      fetching: false,
      rows: [],
      deployed: false,
    });
    expect(calls).toEqual([]);
  });
});
