import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { FoundationPluginCatalog } from '../../server/plugins.js';
import { createApplicationFixture } from '../helpers/application.js';

const cleanups: (() => Promise<void>)[] = [];
afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((cleanup) => cleanup()));
});

const AGENTS = '@nocobase/app-plugin-agents';
const KNOWLEDGE = '@nocobase/app-plugin-knowledge';
const MAIL = '@nocobase/app-plugin-mail';
const PUSH = '@nocobase/app-plugin-notification-web-push';
const PRINT = '@nocobase/app-plugin-template-print';
const EXPLORER = '@nocobase/app-plugin-database-explorer';

async function catalog(
  fixture: Parameters<typeof createApplicationFixture>[0],
  serverPlugins: readonly string[],
  prepare?: (rootDir: string) => Promise<void>,
) {
  const app = await createApplicationFixture(fixture);
  cleanups.push(app.cleanup);
  await prepare?.(app.rootDir);
  return new FoundationPluginCatalog({
    rootDir: app.rootDir,
    serverPlugins: () =>
      serverPlugins.map((packageName) => ({ packageName, version: '0.0.0' })),
  });
}

describe('FoundationPluginCatalog', () => {
  it('classifies each plugin as plugin inspect does', async () => {
    const plugins = await catalog(
      {
        dependencies: [MAIL, AGENTS, KNOWLEDGE, PRINT],
        devDependencies: [PUSH],
        installed: [
          {
            name: MAIL,
            version: '1.0.0-beta.26',
            nocobase: {
              title: { 'en-US': 'Mail', 'zh-CN': '邮件' },
              description: { 'en-US': 'Team mail', 'zh-CN': '团队邮件' },
            },
          },
          { name: AGENTS },
          { name: KNOWLEDGE, peers: [AGENTS, '@nocobase/app-server'] },
          { name: PUSH },
          { name: PRINT, entries: [] },
        ],
      },
      [MAIL],
    );

    const { data, meta } = await plugins.list([MAIL]);

    expect(meta).toEqual({
      total: data.length,
      deployed: false,
      packageManager: 'pnpm',
    });
    const byName = Object.fromEntries(data.map((item) => [item.name, item]));
    expect(byName.mail).toMatchObject({
      packageName: MAIL,
      version: '1.0.0-beta.26',
      title: { 'en-US': 'Mail', 'zh-CN': '邮件' },
      description: { 'en-US': 'Team mail', 'zh-CN': '团队邮件' },
      enabled: true,
      state: 'registered',
      issues: [],
    });
    expect(byName.agents).toMatchObject({
      state: 'unregistered',
      enabled: false,
    });
    expect(byName.knowledge).toMatchObject({
      state: 'unregistered',
      requires: [AGENTS],
      missingRequires: [AGENTS],
    });
    expect(byName['notification-web-push']).toMatchObject({
      state: 'preinstalled',
      dependencyField: 'devDependencies',
    });
    expect(byName['template-print']).toMatchObject({
      state: 'registered',
      skillsOnly: true,
      enabled: true,
    });
    // Registered plugins come first, in registration order.
    expect(data[0].packageName).toBe(MAIL);
  });

  it('reports the three situations that need attention', async () => {
    const plugins = await catalog(
      {
        dependencies: [EXPLORER, KNOWLEDGE, AGENTS],
        devDependencies: [PUSH],
        installed: [
          { name: EXPLORER },
          { name: PUSH },
          { name: KNOWLEDGE, peers: [AGENTS] },
          { name: AGENTS },
        ],
      },
      [EXPLORER, PUSH, KNOWLEDGE],
    );

    const { data } = await plugins.list([PUSH, KNOWLEDGE]);
    const byName = Object.fromEntries(data.map((item) => [item.name, item]));

    // Registered on the server only.
    expect(byName['database-explorer']).toMatchObject({
      state: 'inconsistent',
      enabled: true,
      issues: ['PARTIALLY_REGISTERED'],
    });
    expect(byName['notification-web-push']).toMatchObject({
      state: 'inconsistent',
      issues: ['REGISTERED_DEV_DEPENDENCY'],
    });
    expect(byName.knowledge).toMatchObject({
      state: 'registered',
      enabled: true,
      missingRequires: [AGENTS],
    });
  });

  it('never counts an optional requirement as missing, enabled or not', async () => {
    const USERS = '@nocobase/app-plugin-users';
    const NOTIFICATION = '@nocobase/app-plugin-notification';
    const plugins = await catalog(
      {
        dependencies: [KNOWLEDGE, AGENTS, USERS, NOTIFICATION],
        installed: [
          { name: KNOWLEDGE, optionalPeers: [AGENTS] },
          { name: AGENTS },
          { name: USERS, optionalPeers: [NOTIFICATION] },
          { name: NOTIFICATION },
        ],
      },
      [USERS],
    );

    const { data } = await plugins.list([USERS]);
    const byName = Object.fromEntries(data.map((item) => [item.name, item]));

    expect(byName.knowledge).toMatchObject({
      enabled: false,
      requires: [AGENTS],
      optionalRequires: [AGENTS],
      missingRequires: [],
    });
    expect(byName.users).toMatchObject({
      enabled: true,
      requires: [NOTIFICATION],
      missingRequires: [],
    });
  });

  it('takes the server registration for the browser when it is not told', async () => {
    const plugins = await catalog(
      {
        dependencies: [MAIL, EXPLORER],
        installed: [{ name: MAIL }, { name: EXPLORER, entries: ['server'] }],
      },
      [MAIL, EXPLORER],
    );

    const { data } = await plugins.list();

    expect(data).toMatchObject([
      { packageName: MAIL, state: 'registered' },
      { packageName: EXPLORER, state: 'registered', issues: [] },
    ]);
  });

  it('supports an older deployment without development plugin metadata', async () => {
    const plugins = await catalog(
      {
        dependencies: [MAIL],
        installed: [{ name: MAIL }],
        builtAt: '2026-11-22T00:00:00.000Z',
      },
      [MAIL],
    );

    const { data, meta } = await plugins.list([MAIL]);

    expect(meta).toEqual({
      total: data.length,
      deployed: true,
      packageManager: 'pnpm',
    });
    expect(data).toMatchObject([{ packageName: MAIL, source: 'unknown' }]);
  });

  it('lists development plugins from the build without installing them, including transitive production packages', async () => {
    const portal = '@acme/app-portal-help';
    const plugins = await catalog(
      {
        dependencies: [MAIL, PUSH],
        installed: [{ name: MAIL }],
        builtAt: '2026-11-22T00:00:00.000Z',
        developmentPlugins: {
          [PUSH]: {
            version: '2.0.0',
            exports: { './client': true },
            nocobase: { title: { 'zh-CN': '推送' } },
            peerDependencies: { [MAIL]: '*' },
          },
          [portal]: { version: '1.0.0', exports: {} },
        },
        pluginSources: { [MAIL]: 'official', [PUSH]: 'custom' },
        cli: { deployed: true },
      },
      [MAIL],
    );
    const { data } = await plugins.list([MAIL]);
    expect(data).toHaveLength(3);
    expect(data.filter((plugin) => !plugin.enabled)).toMatchObject([
      {
        packageName: portal,
        source: 'unknown',
        dependencyField: 'devDependencies',
        state: 'preinstalled',
        skillsOnly: true,
        issues: [],
      },
      {
        packageName: PUSH,
        source: 'custom',
        dependencyField: 'devDependencies',
        state: 'preinstalled',
        version: '2.0.0',
        title: { 'zh-CN': '推送' },
        requires: [MAIL],
        issues: [],
      },
    ]);
  });

  it('only answers for the plugins the application declares or registers, whatever the browser names', async () => {
    const stray = '@acme/app-plugin-stray';
    const plugins = await catalog(
      {
        dependencies: [MAIL],
        // Installed but not declared: only a request names it.
        installed: [{ name: MAIL }, { name: stray }],
        // A deployment, whose manifests are cached.
        builtAt: '2026-11-22T00:00:00.000Z',
      },
      [MAIL],
    );
    const installed = Reflect.get(plugins, 'installed') as Map<string, unknown>;

    const { data } = await plugins.list([
      MAIL,
      stray,
      '@acme/app-plugin-never-installed',
      '../../etc/app-plugin-x',
      'not a package',
    ]);

    expect(data.map(({ packageName }) => packageName)).toEqual([MAIL]);
    // Nothing the request named beyond the application's own plugins was looked up or cached.
    expect([...installed.keys()]).toEqual([MAIL]);
    await plugins.list(
      Array.from({ length: 50 }, (_, index) => `@acme/app-plugin-p${index}`),
    );
    expect([...installed.keys()]).toEqual([MAIL]);
  });

  it.each([
    ['cli/plugins.ts of a source checkout', false],
    ['cli/plugins.json of a deployment', true],
  ] as const)(
    'takes a plugin with only a CLI entry as registered exactly when %s registers it',
    async (_, deployed) => {
      const cliOnly = '@acme/app-plugin-tools';
      const fixture = {
        dependencies: [cliOnly],
        installed: [{ name: cliOnly, entries: ['cli'] as const }],
      };

      const registered = await catalog(
        { ...fixture, cli: { deployed, plugins: [cliOnly] } },
        [],
      );
      expect((await registered.list([])).data).toMatchObject([
        {
          packageName: cliOnly,
          state: 'registered',
          enabled: true,
          issues: [],
        },
      ]);

      const unregistered = await catalog(
        { ...fixture, cli: { deployed, plugins: [] } },
        [],
      );
      expect((await unregistered.list([])).data).toMatchObject([
        { packageName: cliOnly, state: 'unregistered', enabled: false },
      ]);
    },
  );

  it('cannot tell whether a CLI-only plugin is enabled in a deployment built without cli/plugins.json', async () => {
    const cliOnly = '@acme/app-plugin-tools';
    const plugins = await catalog(
      {
        dependencies: [cliOnly, MAIL],
        installed: [{ name: cliOnly, entries: ['cli'] }, { name: MAIL }],
        cli: { legacyBuild: true, plugins: [cliOnly] },
      },
      [MAIL],
    );

    expect((await plugins.list([MAIL])).data).toMatchObject([
      // A plugin the server registers is told apart as before.
      { packageName: MAIL, state: 'registered', registrationUnknown: false },
      {
        packageName: cliOnly,
        enabled: false,
        registrationUnknown: true,
      },
    ]);
  });

  it.each([
    ['enabled', true],
    ['not enabled', false],
  ] as const)(
    'does not count a requirement whose registration cannot be told as missing for an %s dependent',
    async (_, enabled) => {
      const tools = '@acme/app-plugin-tools';
      const reports = '@acme/app-plugin-reports';
      const plugins = await catalog(
        {
          dependencies: [tools, reports],
          installed: [
            { name: tools, entries: ['cli'] },
            { name: reports, peers: [tools] },
          ],
          cli: { legacyBuild: true, plugins: [tools] },
        },
        enabled ? [reports] : [],
      );

      const { data } = await plugins.list(enabled ? [reports] : []);
      expect(data).toMatchObject([
        { packageName: reports, enabled, issues: [], missingRequires: [] },
        { packageName: tools, registrationUnknown: true },
      ]);
    },
  );

  describe('a CLI-only plugin and a cli/plugins.ts the compiler parses', () => {
    const cliOnly = '@acme/app-plugin-tools';
    const classify = async (body: string) => {
      const plugins = await catalog(
        {
          dependencies: [cliOnly],
          installed: [{ name: cliOnly, entries: ['cli'] }],
          cli: {
            source: `import { defineCliPlugins, type AppCliPlugins } from '@nocobase/app-cli';
import tools from '${cliOnly}/cli';
${body}
export default cliPlugins;
`,
          },
        },
        [],
      );
      return (await plugins.list([])).data;
    };
    const enabled = [{ state: 'registered', enabled: true }];
    const notEnabled = [{ state: 'unregistered', enabled: false }];

    it('is enabled when the array passes it', async () => {
      expect(
        await classify(
          'const cliPlugins: AppCliPlugins = defineCliPlugins([tools]);',
        ),
      ).toMatchObject(enabled);
    });

    it('is not enabled when its import stays but the array no longer passes it', async () => {
      expect(
        await classify(
          'const cliPlugins: AppCliPlugins = defineCliPlugins([]);',
        ),
      ).toMatchObject(notEnabled);
    });

    it('is not enabled when its entry is commented out', async () => {
      expect(
        await classify(
          `// const old = defineCliPlugins([tools]);
/* defineCliPlugins([tools]) */
const cliPlugins: AppCliPlugins = defineCliPlugins([/* tools */]);`,
        ),
      ).toMatchObject(notEnabled);
    });

    it('is not enabled by a call written in a string or a template literal', async () => {
      expect(
        await classify(
          `const help = 'defineCliPlugins([tools])';
const example = \`Register it: defineCliPlugins([tools]) \${help}\`;
const cliPlugins: AppCliPlugins = defineCliPlugins([]);`,
        ),
      ).toMatchObject(notEnabled);
    });

    it.each([
      [
        'an assignment',
        'const commentStart = /[/*]/;\nconst ratio = 4 / 2 / 1;',
      ],
      ['an if condition', 'if (true) /[/*]/.test("a");'],
      [
        'a return inside a template interpolation',
        'const label = `${(() => { return /[/*]/.test("a"); })()}`;',
      ],
    ])(
      'stays enabled after a regular expression holding comment characters in %s',
      async (_, before) => {
        expect(
          await classify(
            `${before}\nconst cliPlugins: AppCliPlugins = defineCliPlugins([tools]);`,
          ),
        ).toMatchObject(enabled);
      },
    );
  });

  it('tells the application’s own plugins from installed ones, enabled or not', async () => {
    const acme = '@acme/app-plugin-reports';
    const plugins = await catalog(
      {
        dependencies: [MAIL, AGENTS],
        devDependencies: [PUSH, acme],
        installed: [{ name: MAIL }, { name: acme }],
      },
      [MAIL, AGENTS],
      async (rootDir) => {
        for (const name of [AGENTS, PUSH]) {
          const directory = path.join(rootDir, 'packages', path.basename(name));
          await mkdir(directory, { recursive: true });
          await writeFile(
            path.join(directory, 'package.json'),
            JSON.stringify({ name, version: '1.0.0' }),
          );
          await symlink(
            directory,
            path.join(rootDir, 'node_modules', name),
            'dir',
          );
        }
      },
    );

    const { data } = await plugins.list();

    expect(
      Object.fromEntries(
        data.map(({ packageName, source }) => [packageName, source]),
      ),
    ).toEqual({
      [MAIL]: 'official',
      [AGENTS]: 'custom',
      [PUSH]: 'custom',
      [acme]: 'third-party',
    });
  });

  it('lists a third-party plugin with the name and description it declares', async () => {
    const plugin = '@acme/app-plugin-orders';
    const plugins = await catalog(
      {
        dependencies: [plugin],
        installed: [
          {
            name: plugin,
            nocobase: {
              title: 'Orders',
              description: { 'en-US': 'Sales orders' },
            },
          },
        ],
      },
      [plugin],
    );

    const { data } = await plugins.list([plugin]);

    expect(data).toMatchObject([
      {
        packageName: plugin,
        name: plugin,
        title: 'Orders',
        description: { 'en-US': 'Sales orders' },
        state: 'registered',
      },
    ]);
  });

  it('requires the plugins a plugin depends on directly, and its non-optional peers', async () => {
    const plugins = await catalog(
      {
        dependencies: [KNOWLEDGE, AGENTS, MAIL],
        installed: [
          { name: KNOWLEDGE, dependencies: [AGENTS], optionalPeers: [MAIL] },
          { name: AGENTS },
          { name: MAIL },
        ],
      },
      [],
    );

    const { data } = await plugins.list([]);

    expect(data.find(({ name }) => name === 'knowledge')).toMatchObject({
      requires: [AGENTS, MAIL],
      optionalRequires: [MAIL],
      missingRequires: [AGENTS],
    });
  });

  it('passes on the edition and installation policy, and only web addresses for documentation', async () => {
    const plugins = await catalog(
      {
        dependencies: [MAIL, AGENTS],
        installed: [
          {
            name: MAIL,
            nocobase: {
              edition: 'enterprise',
              pluginPolicy: 'preinstall-only',
              docs: {
                'en-US': 'https://docs.example.com/mail',
                'zh-CN': 'javascript:alert(1)',
              },
            },
          },
          {
            name: AGENTS,
            nocobase: { edition: 'platinum', docs: 'file:///etc/passwd' },
          },
        ],
      },
      [],
    );

    const { data } = await plugins.list([]);
    const byName = Object.fromEntries(data.map((item) => [item.name, item]));

    expect(byName.mail).toMatchObject({
      edition: 'enterprise',
      pluginPolicy: 'preinstall-only',
      docs: { 'en-US': 'https://docs.example.com/mail' },
    });
    expect(byName.agents).not.toHaveProperty('edition');
    expect(byName.agents).not.toHaveProperty('docs');
  });

  it('does not count an entry its exports exclude with null', async () => {
    const plugins = await catalog(
      {
        dependencies: [EXPLORER],
        installed: [
          {
            name: EXPLORER,
            exports: { './client': null, './server': './server/index.js' },
          },
        ],
      },
      [EXPLORER],
    );

    expect((await plugins.list([]))?.data).toMatchObject([
      { packageName: EXPLORER, state: 'registered', issues: [] },
    ]);
  });

  it('reports a plugin whose commands are not registered as only partly registered, unless the deployment cannot tell', async () => {
    const tools = '@acme/app-plugin-tools';
    const fixture = {
      dependencies: [tools],
      installed: [
        { name: tools, entries: ['client', 'server', 'cli'] as const },
      ],
    };

    const source = await catalog({ ...fixture, cli: { plugins: [] } }, [tools]);
    expect((await source.list([tools])).data).toMatchObject([
      {
        state: 'inconsistent',
        issues: ['PARTIALLY_REGISTERED'],
        unregisteredEntries: ['cli'],
      },
    ]);

    const legacy = await catalog(
      { ...fixture, cli: { legacyBuild: true, plugins: [tools] } },
      [tools],
    );
    expect((await legacy.list([tools])).data).toMatchObject([
      { state: 'registered', issues: [], unregisteredEntries: [] },
    ]);
  });

  it('does not require an entry the plugin declares deprecated, whether or not the application still registers it', async () => {
    const scheduler = '@nocobase/app-plugin-scheduler';
    const installed = [
      {
        name: scheduler,
        entries: ['client', 'server', 'cli'] as const,
        nocobase: { deprecatedEntries: ['cli'] },
      },
    ];
    for (const cli of [
      { plugins: [] },
      { plugins: [scheduler] },
      { deployed: true, plugins: [] },
    ]) {
      const plugins = await catalog(
        { dependencies: [scheduler], installed, cli },
        [scheduler],
      );
      expect((await plugins.list([scheduler])).data).toMatchObject([
        {
          enabled: true,
          state: 'registered',
          issues: [],
          unregisteredEntries: [],
        },
      ]);
    }
  });

  it('lists the application files that would still import a plugin once its registration is removed', async () => {
    const plugins = await catalog(
      {
        dependencies: [MAIL, AGENTS],
        installed: [{ name: MAIL }, { name: AGENTS }],
      },
      [MAIL, AGENTS],
      async (rootDir) => {
        await mkdir(path.join(rootDir, 'client', 'pages'), { recursive: true });
        // The registrations, and one more import from the Agents entry, which unregistering it would leave behind.
        await writeFile(
          path.join(rootDir, 'client', 'plugins.ts'),
          `import mail from '${MAIL}/client';\nimport agents from '${AGENTS}/client';\nimport { agentsOptions } from '${AGENTS}/client';\nexport default defineClientPlugins([mail(), agents(agentsOptions)]);\n`,
        );
        await writeFile(
          path.join(rootDir, 'client', 'pages', 'inbox.tsx'),
          `import { useMail } from '${MAIL}/client';\nimport type { Agent } from '${AGENTS}/client';\n`,
        );
      },
    );

    const { data } = await plugins.list([MAIL, AGENTS]);
    const byName = Object.fromEntries(data.map((item) => [item.name, item]));

    expect(byName.mail.referencedBy).toEqual([
      path.join('client', 'pages', 'inbox.tsx'),
    ]);
    // A type-only import disappears from the built code; the extra import in the composition root does not.
    expect(byName.agents.referencedBy).toEqual([
      path.join('client', 'plugins.ts'),
    ]);
  });

  it('leaves the plugin imports of a deployment to the command line', async () => {
    const plugins = await catalog(
      {
        dependencies: [MAIL],
        installed: [{ name: MAIL }],
        builtAt: '2026-11-22T00:00:00.000Z',
      },
      [MAIL],
      async (rootDir) => {
        await mkdir(path.join(rootDir, 'client'), { recursive: true });
        await writeFile(
          path.join(rootDir, 'client', 'inbox.tsx'),
          `import { useMail } from '${MAIL}/client';\n`,
        );
      },
    );

    const { data } = await plugins.list([MAIL]);

    expect(data[0].referencedBy).toEqual([]);
  });

  it.each([
    ['its packageManager field', { packageManager: 'yarn@4.1.0' }, 'yarn'],
    ['its lockfile', { lockfile: 'package-lock.json' }, 'npm'],
  ] as const)(
    "tells the application's package manager from %s",
    async (_, setup, expected) => {
      const plugins = await catalog({ installed: [] }, [], async (rootDir) => {
        const file = path.join(rootDir, 'package.json');
        if ('packageManager' in setup)
          await writeFile(
            file,
            JSON.stringify({
              name: 'app',
              packageManager: setup.packageManager,
            }),
          );
        else await writeFile(path.join(rootDir, setup.lockfile), '{}');
      });

      expect((await plugins.list([])).meta.packageManager).toBe(expected);
    },
  );

  it('reads a source checkout again on every call, so a plugin added under pnpm dev shows', async () => {
    let root = '';
    const plugins = await catalog(
      { dependencies: [MAIL], installed: [{ name: MAIL }, { name: AGENTS }] },
      [],
      async (rootDir) => {
        root = rootDir;
      },
    );
    expect((await plugins.list([])).data).toHaveLength(1);

    await writeFile(
      path.join(root, 'package.json'),
      JSON.stringify({
        name: 'app',
        dependencies: { [MAIL]: '*', [AGENTS]: '*' },
      }),
    );

    expect((await plugins.list([])).data).toHaveLength(2);
  });

  it('fails a call on a manifest it cannot read, and reads it again on the next instead of caching the failure', async () => {
    let manifest = '';
    const plugins = await catalog(
      {
        dependencies: [MAIL],
        installed: [{ name: MAIL }],
        builtAt: '2026-11-22T00:00:00.000Z',
      },
      [MAIL],
      async (rootDir) => {
        manifest = path.join(rootDir, 'node_modules', MAIL, 'package.json');
        await writeFile(manifest, '{ "name": ');
      },
    );

    await expect(plugins.list([MAIL])).rejects.toThrow(SyntaxError);

    await writeFile(manifest, JSON.stringify({ name: MAIL, version: '2.0.0' }));
    expect((await plugins.list([MAIL])).data).toMatchObject([
      { packageName: MAIL, version: '2.0.0' },
    ]);
  });

  it('looks for installed plugins no further up than the application', async () => {
    const outer = await mkdtemp(path.join(os.tmpdir(), 'foundation-host-'));
    cleanups.push(() => rm(outer, { recursive: true, force: true }));
    // A host-level node_modules above the application, as on a machine that hosts several of them.
    await mkdir(path.join(outer, 'node_modules', MAIL), { recursive: true });
    await writeFile(
      path.join(outer, 'node_modules', MAIL, 'package.json'),
      JSON.stringify({ name: MAIL, version: '9.9.9' }),
    );
    const rootDir = path.join(outer, 'app');
    await mkdir(rootDir);
    await writeFile(
      path.join(rootDir, 'package.json'),
      JSON.stringify({ name: 'app', dependencies: { [MAIL]: '*' } }),
    );

    const { data } = await new FoundationPluginCatalog({
      rootDir,
      serverPlugins: () => [],
    }).list([]);

    expect(data).toMatchObject([
      { packageName: MAIL, issues: ['PLUGIN_NOT_INSTALLED'] },
    ]);
    expect(data[0]).not.toHaveProperty('version');
  });

  it('looks for the workspace root again after a failed lookup, instead of keeping the failure', async () => {
    const outer = await mkdtemp(
      path.join(os.tmpdir(), 'foundation-workspace-'),
    );
    cleanups.push(() => rm(outer, { recursive: true, force: true }));
    // The workspace manifest above the application cannot be read for now.
    await writeFile(path.join(outer, 'package.json'), '{ "workspaces": ');
    const rootDir = path.join(outer, 'app');
    await mkdir(path.join(rootDir, 'node_modules', MAIL), { recursive: true });
    await writeFile(
      path.join(rootDir, 'node_modules', MAIL, 'package.json'),
      JSON.stringify({ name: MAIL, version: '1.0.0' }),
    );
    await writeFile(
      path.join(rootDir, 'package.json'),
      JSON.stringify({
        name: 'app',
        nocobase: { builtAt: '2026-11-22T00:00:00.000Z' },
        dependencies: { [MAIL]: '*' },
      }),
    );
    const plugins = new FoundationPluginCatalog({
      rootDir,
      serverPlugins: () => [{ packageName: MAIL }],
    });

    await expect(plugins.list([MAIL])).rejects.toThrow(SyntaxError);

    await writeFile(
      path.join(outer, 'package.json'),
      JSON.stringify({ workspaces: ['app'] }),
    );
    expect((await plugins.list([MAIL])).data).toMatchObject([
      { packageName: MAIL, version: '1.0.0' },
    ]);
  });
});
