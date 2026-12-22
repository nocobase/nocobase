// @vitest-environment node

import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import {
  findPluginSourceReferences,
  planConfigRegistration,
  planConfigUnregistration,
  type ConfigFileEdit,
} from '../src/plugins/index.js';

const MAIL = '@nocobase/app-plugin-mail';
const FLOWS = '@nocobase/app-plugin-flows';
const FLOWS_PRO = '@nocobase/app-plugin-flows-pro';
const INDEX = 'server/config/index.ts';

const roots: string[] = [];
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});

const ROOT = `import { defaultAppConfigs } from '@nocobase/app-server/config';
import app from './app.js';

export default defaultAppConfigs({
  app,
});
`;
const APP = 'export default () => ({});\n';

function template(packageName: string, comment = '// Set values here.\n') {
  return `import { config } from '${packageName}/server';\n\n${comment}export default config;\n`;
}

function plugin(
  packageName: string,
  appConfig?: Record<string, string>,
  text = template(packageName),
): Record<string, string> {
  const directory = `node_modules/${packageName}`;
  return {
    [`${directory}/package.json`]: JSON.stringify({
      name: packageName,
      ...(appConfig ? { nocobase: { appConfig } } : {}),
    }),
    ...(appConfig
      ? { [`${directory}/templates/${appConfig.configFile}`]: text }
      : {}),
  };
}

const mail = plugin(MAIL, {
  namespace: 'mail',
  configFile: 'server/config/mail.ts',
});
const flows = plugin(FLOWS, {
  namespace: 'flows',
  configFile: 'server/config/flows.ts',
});
const flowsPro = plugin(FLOWS_PRO, {
  namespace: 'flows',
  configFile: 'server/config/flows.ts',
  replaces: FLOWS,
});

async function app(files: Record<string, string>): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), 'nb-plugin-config-'));
  roots.push(root);
  await apply(
    root,
    Object.entries({
      [INDEX]: ROOT,
      'server/config/app.ts': APP,
      ...files,
    }).map(([file, sourceText]) => ({ path: file, sourceText })),
  );
  return root;
}

async function apply(
  root: string,
  edits: readonly ConfigFileEdit[],
): Promise<void> {
  for (const { path: file, sourceText } of edits) {
    const target = path.join(root, file);
    if (sourceText === null) await rm(target);
    else {
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, sourceText);
    }
  }
}

const read = (root: string, file: string) =>
  readFile(path.join(root, file), 'utf8');

/** Registers a plugin's section and returns the application. */
async function registered(
  files: Record<string, string>,
  ...packageNames: string[]
): Promise<string> {
  const root = await app(files);
  for (const packageName of packageNames)
    await apply(root, (await planConfigRegistration(root, packageName)).edits);
  return root;
}

/** Unregistering must refuse exactly when an import of the plugin would be left behind. */
async function expectRetained(
  root: string,
  packageName: string,
  retained: unknown[],
): Promise<void> {
  expect(await planConfigUnregistration(root, packageName)).toEqual({
    edits: [],
    retained,
  });
  expect(await findPluginSourceReferences(root, [packageName])).toEqual(
    new Map([[packageName, [path.join('server', 'config', 'mail.ts')]]]),
  );
}

describe('planConfigRegistration', () => {
  it('copies the template and registers its section', async () => {
    const root = await app(mail);
    const { edits, skipped } = await planConfigRegistration(root, MAIL);
    expect(skipped).toBeUndefined();
    expect(edits.map((edit) => edit.path)).toEqual([
      'server/config/mail.ts',
      INDEX,
    ]);
    expect(edits[0].sourceText).toBe(template(MAIL));
    await apply(root, edits);
    expect(await planConfigRegistration(root, MAIL)).toMatchObject({
      edits: [],
      skipped: 'section-exists',
    });
  });

  it('keeps a file that is already there and only registers it', async () => {
    const own = 'export default () => ({ jobs: "slow" });\n';
    const root = await app({ ...mail, 'server/config/mail.ts': own });
    const { edits } = await planConfigRegistration(root, MAIL);
    expect(edits.map((edit) => edit.path)).toEqual([INDEX]);
  });

  it('refuses a file of that name which is no section', async () => {
    const root = await app({
      ...mail,
      'server/config/mail.ts': 'export const mail = 1;\n',
    });
    await expect(planConfigRegistration(root, MAIL)).rejects.toThrow(
      'server/config/mail.ts already exists without a default export',
    );
  });

  it('finds the section in another file under server/config', async () => {
    const root = await app({
      ...mail,
      'server/config/system.ts': ROOT.replace('  app,', '  app,\n  mail: app,'),
    });
    expect(await planConfigRegistration(root, MAIL)).toMatchObject({
      edits: [],
      skipped: 'section-exists',
    });
  });

  it.each([
    ['is missing', undefined, 'unsupported-config-root'],
    [
      'has another form',
      'export default combine(sections);\n',
      'unsupported-config-root',
    ],
    // Its import is all there is to tell that the application registered the section by hand.
    [
      'has another form that imports the file',
      "import mail from './mail.js';\nexport default combine({ mail });\n",
      'section-exists',
    ],
  ])('writes nothing when the root %s', async (_name, source, skipped) => {
    const root = await app(mail);
    if (source === undefined) await rm(path.join(root, INDEX));
    else await writeFile(path.join(root, INDEX), source);
    expect(await planConfigRegistration(root, MAIL)).toMatchObject({
      edits: [],
      skipped,
      section: 'mail',
      configFile: 'server/config/mail.ts',
    });
  });

  it('reports a plugin without a section and one without its template', async () => {
    const root = await app({ ...plugin(FLOWS), ...mail });
    await rm(path.join(root, 'node_modules', MAIL, 'templates'), {
      recursive: true,
    });
    expect((await planConfigRegistration(root, FLOWS)).skipped).toBe(
      'no-config',
    );
    expect((await planConfigRegistration(root, MAIL)).skipped).toBe(
      'no-template',
    );
  });
});

describe('planConfigUnregistration', () => {
  it('restores the application and leaves no reference to the plugin', async () => {
    const root = await registered(mail, MAIL);
    expect(await findPluginSourceReferences(root, [MAIL])).toEqual(new Map());
    const { edits } = await planConfigUnregistration(root, MAIL);
    expect(edits).toEqual([
      { path: INDEX, sourceText: ROOT },
      { path: 'server/config/mail.ts', sourceText: null },
    ]);
  });

  it.each([
    [
      'the template in another format',
      template(MAIL).replaceAll("'", '"').replaceAll(';', ''),
    ],
    ['a file written after the README', template(MAIL, '')],
  ])('deletes %s', async (_name, source) => {
    const root = await registered(mail, MAIL);
    await writeFile(path.join(root, 'server/config/mail.ts'), source);
    expect((await planConfigUnregistration(root, MAIL)).edits).toHaveLength(2);
    expect(await findPluginSourceReferences(root, [MAIL])).toEqual(new Map());
  });

  it.each([
    [
      'an argument',
      template(MAIL).replace(
        'export default config',
        'export default config({ jobs: 1 })',
      ),
    ],
    ['other code', `${template(MAIL)}export const extra = 1;\n`],
    ['a comment', template(MAIL, '// Agreed with ops.\n')],
  ])('keeps a file with %s of the application', async (_name, source) => {
    const root = await registered(mail, MAIL);
    await writeFile(path.join(root, 'server/config/mail.ts'), source);
    await expectRetained(root, MAIL, [
      { path: 'server/config/mail.ts', reason: 'customized' },
    ]);
  });

  it.each([
    ['server/providers/mail.ts', "import mail from '../config/mail.js';"],
    ['tests/server/mail.test.ts', "vi.mock('../../server/config/mail.js');"],
    ['server/routes/mail.ts', "import type Mail from '@/server/config/mail';"],
    ['server/config/other.ts', "export { default } from './mail.js';"],
    ['server/types.d.ts', "type Mail = typeof import('./config/mail');"],
    ['shared/mail.ts', "import mail from '../server/config/mail.js';"],
    ['vite.config.ts', "import mail from './server/config/mail.ts';"],
    ['server/storage/mail.ts', "import mail from '../config/mail.js';"],
  ])('keeps a file %s uses', async (file, source) => {
    const root = await registered({ ...mail, [file]: `${source}\n` }, MAIL);
    await expectRetained(root, MAIL, [
      {
        path: 'server/config/mail.ts',
        reason: 'referenced',
        usedBy: [file],
      },
    ]);
  });

  it('keeps a file the root uses for more than its section', async () => {
    const root = await registered(mail, MAIL);
    const index = await read(root, INDEX);
    await writeFile(path.join(root, INDEX), `${index}export { mail };\n`);
    await expectRetained(root, MAIL, [
      {
        path: 'server/config/mail.ts',
        reason: 'referenced',
        usedBy: [INDEX],
      },
    ]);
  });

  it('finds a use below a linked source directory', async () => {
    const root = await registered(
      { ...mail, 'server/providers/mail.ts': "import '../config/mail.js';\n" },
      MAIL,
    );
    await rename(path.join(root, 'server'), path.join(root, '.server'));
    await symlink('.server', path.join(root, 'server'), 'dir');
    expect((await planConfigUnregistration(root, MAIL)).retained).toEqual([
      {
        path: 'server/config/mail.ts',
        reason: 'referenced',
        usedBy: ['server/providers/mail.ts'],
      },
    ]);
  });

  it.skipIf(process.platform === 'win32' || process.getuid?.() === 0)(
    'ignores a directory at the root it may not read',
    async () => {
      const root = await registered(mail, MAIL);
      const data = path.join(root, 'data');
      await mkdir(data);
      await chmod(data, 0);
      try {
        expect((await planConfigUnregistration(root, MAIL)).edits).toHaveLength(
          2,
        );
      } finally {
        await chmod(data, 0o700);
      }
    },
  );

  it('keeps a file the root names in another spelling', async () => {
    const root = await registered(mail, MAIL);
    const index = await read(root, INDEX);
    await writeFile(
      path.join(root, INDEX),
      `${index}export type Mail = typeof import('./mail');\n`,
    );
    await expectRetained(root, MAIL, [
      { path: 'server/config/mail.ts', reason: 'referenced', usedBy: [INDEX] },
    ]);
  });

  it('keeps a changed file that only imports a type of the plugin', async () => {
    const root = await registered(mail, MAIL);
    await writeFile(
      path.join(root, 'server/config/mail.ts'),
      `import type { MailConfig } from '${MAIL}/server';\n\nexport default (): MailConfig => ({});\n`,
    );
    await expectRetained(root, MAIL, [
      { path: 'server/config/mail.ts', reason: 'customized' },
    ]);
  });

  it.each([
    ['server/config/mail.js', './mail.js'],
    ['server/config/mail/index.ts', './mail'],
  ])('leaves %s of the application registered', async (file, specifier) => {
    const root = await registered(mail, MAIL);
    const index = (await read(root, INDEX)).replace('./mail.js', specifier);
    await rm(path.join(root, 'server/config/mail.ts'));
    await apply(root, [
      { path: file, sourceText: 'export default () => ({});\n' },
      { path: INDEX, sourceText: index },
    ]);
    expect(await planConfigUnregistration(root, MAIL)).toEqual({
      edits: [],
      retained: [],
    });
    // Nor does registering put a second module of that name beside it.
    await writeFile(path.join(root, INDEX), ROOT);
    await expect(planConfigRegistration(root, MAIL)).rejects.toThrow(
      'is already there in place of server/config/mail.ts',
    );
  });

  it('removes the entry of a file the application deleted', async () => {
    const root = await registered(mail, MAIL);
    await rm(path.join(root, 'server/config/mail.ts'));
    expect((await planConfigUnregistration(root, MAIL)).edits).toEqual([
      { path: INDEX, sourceText: ROOT },
    ]);
    expect((await planConfigUnregistration(root, FLOWS)).edits).toEqual([]);
  });

  it('judges a plugin that is no longer installed by the file alone', async () => {
    const root = await registered(mail, MAIL);
    await rm(path.join(root, 'node_modules', MAIL), { recursive: true });
    expect((await planConfigUnregistration(root, MAIL)).edits).toEqual([]);
    await writeFile(
      path.join(root, 'server/config/mail.ts'),
      template(MAIL, ''),
    );
    expect((await planConfigUnregistration(root, MAIL)).edits).toHaveLength(2);
  });

  it('keeps the file of an installed plugin that could not create it again', async () => {
    const root = await registered(mail, MAIL);
    await apply(
      root,
      Object.entries(plugin(MAIL)).map(([file, sourceText]) => ({
        path: file,
        sourceText,
      })),
    );
    await writeFile(
      path.join(root, 'server/config/mail.ts'),
      template(MAIL, ''),
    );
    await expectRetained(root, MAIL, []);
  });

  it('unregisters a section an Enterprise capability moved to another root', async () => {
    const root = await registered(mail, MAIL);
    const system = await read(root, INDEX);
    await writeFile(path.join(root, 'server/config/system.ts'), system);
    await writeFile(
      path.join(root, INDEX),
      "import { defaultAppConfigs } from '@nocobase/app-server/config';\nimport system from './system.js';\nimport app from './app.js';\nconst extension = defaultAppConfigs({ platform: app });\nexport default combine(system, extension);\n",
    );
    expect((await planConfigUnregistration(root, MAIL)).edits).toEqual([
      { path: 'server/config/system.ts', sourceText: ROOT },
      { path: 'server/config/mail.ts', sourceText: null },
    ]);
  });
});

describe('a plugin that takes a section over from another', () => {
  const file = 'server/config/flows.ts';
  const serverPlugins = {
    'server/plugins.ts': `import { defineServerPlugins } from '@nocobase/app-server/plugins';\nimport flows from '${FLOWS}/server';\nimport flowsPro from '${FLOWS_PRO}/server';\nexport default defineServerPlugins([flows, flowsPro]);\n`,
  };
  const both = { ...flows, ...flowsPro, ...serverPlugins };

  it('puts its own file in place and gives the other one back', async () => {
    const root = await registered(both, FLOWS);
    const index = await read(root, INDEX);
    const takeover = await planConfigRegistration(root, FLOWS_PRO);
    expect(takeover.edits).toEqual([
      { path: file, sourceText: template(FLOWS_PRO) },
    ]);
    await apply(root, takeover.edits);
    expect((await planConfigRegistration(root, FLOWS_PRO)).skipped).toBe(
      'section-exists',
    );
    // Registering the other plugin afterwards does not take the section back.
    expect((await planConfigRegistration(root, FLOWS)).skipped).toBe(
      'section-exists',
    );

    const { edits } = await planConfigUnregistration(root, FLOWS_PRO);
    expect(edits).toEqual([{ path: file, sourceText: template(FLOWS) }]);
    const references = await findPluginSourceReferences(root, [FLOWS_PRO]);
    // Only the simulated `server/plugins.ts` edit and the configuration file name it.
    expect(references).toEqual(new Map());
    expect(await read(root, INDEX)).toBe(index);
  });

  it('gives the file back after the application deleted its changed one', async () => {
    const root = await registered(both, FLOWS, FLOWS_PRO);
    await rm(path.join(root, file));
    expect((await planConfigUnregistration(root, FLOWS_PRO)).edits).toEqual([
      { path: file, sourceText: template(FLOWS) },
    ]);
  });

  it('gives back only the file of the section it took over', async () => {
    const own = `import { slaConfig } from '${FLOWS_PRO}/server';\n\nexport default slaConfig;\n`;
    const root = await registered(
      { ...both, 'server/config/sla.ts': own },
      FLOWS,
      FLOWS_PRO,
    );
    expect((await planConfigUnregistration(root, FLOWS_PRO)).edits).toEqual([
      { path: file, sourceText: template(FLOWS) },
    ]);
    // The other file still runs an import of the plugin, so the application has to deal with it.
    expect(await findPluginSourceReferences(root, [FLOWS_PRO])).toEqual(
      new Map([[FLOWS_PRO, [path.join('server', 'config', 'sla.ts')]]]),
    );
  });

  it('keeps a section the other plugin still needs but cannot put back', async () => {
    const root = await registered(
      { ...plugin(FLOWS), ...flowsPro, ...serverPlugins },
      FLOWS_PRO,
    );
    expect(await planConfigUnregistration(root, FLOWS_PRO)).toEqual({
      edits: [],
      retained: [{ path: file, reason: 'shared', usedBy: [FLOWS] }],
    });
    expect(await findPluginSourceReferences(root, [FLOWS_PRO])).toEqual(
      new Map([[FLOWS_PRO, [path.join('server', 'config', 'flows.ts')]]]),
    );
  });

  it('removes the section when the other plugin is not registered', async () => {
    const root = await registered({ ...flows, ...flowsPro }, FLOWS_PRO);
    expect((await planConfigUnregistration(root, FLOWS_PRO)).edits).toEqual([
      { path: INDEX, sourceText: ROOT },
      { path: file, sourceText: null },
    ]);
  });

  it('keeps a section the application changed and says which file to edit', async () => {
    const root = await registered(both, FLOWS);
    await writeFile(
      path.join(root, file),
      `${template(FLOWS)}export const extra = 1;\n`,
    );
    expect(await planConfigRegistration(root, FLOWS_PRO)).toEqual({
      edits: [],
      skipped: 'section-customized',
      section: 'flows',
      configFile: file,
      templateText: template(FLOWS_PRO),
    });
  });
});
