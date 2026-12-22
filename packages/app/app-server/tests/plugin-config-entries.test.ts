// @vitest-environment node

import { describe, expect, it } from 'vitest';

import {
  addConfigSection,
  configSectionImport,
  isForwardingConfigFile,
  isSameConfigSource,
  listConfigSections,
  readPluginAppConfig,
  removeConfigSection,
} from '../src/plugins/config-entries.js';

const MAIL = '@nocobase/app-plugin-mail';

const ROOT = `import { defaultAppConfigs, type AppConfigFactory } from '@nocobase/app-server/config';
import app from './app.js';
import users from './users.js'; // people

const configs: AppConfigFactory<{
  app: ReturnType<typeof app>;
  users: ReturnType<typeof users>;
}> = defaultAppConfigs({
  app,
  users, // last, on purpose
});

export default configs;
`;

/** What enabling an Enterprise capability turns the root into; the original sections move to \`system.ts\`. */
const EXTENSION_ROOT = `import { defaultAppConfigs } from '@nocobase/app-server/config';
import system from './system.js';
import platform from './platform.js';

const extension = defaultAppConfigs({ platform });
export default Object.assign((runtime) => ({ ...system(runtime), ...extension(runtime) }), {});
`;

function added(source: string): string {
  const edit = addConfigSection(source, 'mail', './mail.js');
  expect(edit?.changed).toBe(true);
  return edit!.sourceText;
}

describe('addConfigSection and removeConfigSection', () => {
  it('adds the import, the entry and its type, keeping comments with the lines they describe', () => {
    expect(added(ROOT))
      .toBe(`import { defaultAppConfigs, type AppConfigFactory } from '@nocobase/app-server/config';
import app from './app.js';
import users from './users.js'; // people
import mail from './mail.js';

const configs: AppConfigFactory<{
  app: ReturnType<typeof app>;
  users: ReturnType<typeof users>;
  mail: ReturnType<typeof mail>;
}> = defaultAppConfigs({
  app,
  users, // last, on purpose
  mail,
});

export default configs;
`);
  });

  it.each([
    ['a root with section types', ROOT],
    [
      'a root without a trailing comma',
      ROOT.replace('users, // last, on purpose', 'users'),
    ],
    [
      'a root with CRLF line endings',
      ROOT.replaceAll('\n', '\r\n').replace('// last, on purpose', ''),
    ],
    [
      'a root without sections',
      "import { defaultAppConfigs } from '@nocobase/app-server/config';\nexport default defaultAppConfigs({});\n",
    ],
  ])(
    'leaves %s with the same sections after adding and removing',
    (_name, source) => {
      const removed = removeConfigSection(added(source), './mail.js');
      expect(listConfigSections(removed!.sourceText)).toEqual(
        listConfigSections(source),
      );
      // The separator an entry needed before it may stay; everything else is as it was.
      const bare = (text: string) => text.replace(/[\s,]/gu, '');
      expect(bare(removed!.sourceText)).toBe(bare(source));
    },
  );

  it('restores a root byte for byte when its lists end with separators', () => {
    expect(removeConfigSection(added(ROOT), './mail.js')).toEqual({
      changed: true,
      sourceText: ROOT,
    });
  });

  it('edits the map of a root an Enterprise capability extended', () => {
    const source = added(EXTENSION_ROOT);
    expect(listConfigSections(source)).toEqual(['platform', 'mail']);
    expect(source).toContain('...system(runtime), ...extension(runtime)');
  });

  it('removes an entry between others and one registered under another local name', () => {
    const source = ROOT.replace(
      "import app from './app.js';",
      "import app from './app.js';\nimport settings from './mail.js';",
    )
      .replace('  app,', '  app,\n  mail: settings,')
      .replace(
        '  app: ReturnType<typeof app>;',
        '  app: ReturnType<typeof app>;\n  mail: ReturnType<typeof settings>;',
      );
    expect(configSectionImport(source, 'mail')).toBe('./mail.js');
    expect(removeConfigSection(source, './mail.js')?.sourceText).toBe(ROOT);
  });

  it.each([
    [
      'after a comment, before another entry on its line',
      '// plugins\n  mail, users,\n  // core\n  app,',
      '// plugins\n  users,\n  // core\n  app,',
    ],
    [
      'before a closing brace on its line',
      'app, // core\n  mail',
      'app, // core\n  ',
    ],
    [
      'with a comment of its own',
      'app,\n  mail, // mailbox settings\n',
      'app,\n  // mailbox settings\n',
    ],
    ['on one line with the others', ' app, mail, users ', ' app, users '],
    ['with a comment before its comma', 'mail /* s */, app', '/* s */\napp'],
  ])(
    'removes an entry %s without touching the others',
    (_name, entries, remaining) => {
      const source = (map: string, extra = '') =>
        `import { defaultAppConfigs } from '@nocobase/app-server/config';\nimport app from './app.js';\nimport users from './users.js';\n${extra}export default defaultAppConfigs({\n  ${map}});\n`;
      expect(
        removeConfigSection(
          source(entries, "import mail from './mail.js';\n"),
          './mail.js',
        )?.sourceText,
      ).toBe(source(remaining));
    },
  );

  it('changes nothing when the section is registered', () => {
    const source = added(ROOT);
    expect(addConfigSection(source, 'mail', './mail.js')).toEqual({
      changed: false,
      sourceText: source,
    });
  });

  it('reuses an import that is there without an entry', () => {
    const source = ROOT.replace(
      "import app from './app.js';",
      "import app from './app.js';\nimport mail from './mail.js';",
    );
    expect(added(source).match(/from '\.\/mail\.js'/gu)).toHaveLength(1);
  });

  it.each([
    ['an import', "import { mail } from './other.js';"],
    ['a type import', "import type { mail } from './other.js';"],
    ['a constant', 'const mail = 1;'],
    ['a destructured constant', 'const { a: { mail } } = other;'],
    ['a renamed binding', 'const { a: mail } = other;'],
    ['an exported function', 'export function mail() {}'],
    ['a type', 'type mail = string;'],
  ])('refuses a name already bound by %s', (_name, statement) => {
    expect(() =>
      addConfigSection(`${ROOT}${statement}\n`, 'mail', './mail.js'),
    ).toThrow('already binds "mail" to something else');
  });

  it.each([
    ['no call', 'export default {};'],
    [
      'a call to something else of that name',
      'const defaultAppConfigs = (value) => value;\nexport default defaultAppConfigs({ app });',
    ],
    [
      'a variable instead of an object',
      "import { defaultAppConfigs } from '@nocobase/app-server/config';\nexport default defaultAppConfigs(sections);",
    ],
    [
      'a spread that may hide the section',
      "import { defaultAppConfigs } from '@nocobase/app-server/config';\nexport default defaultAppConfigs({ ...sections, app });",
    ],
    [
      'a computed key that may be the section',
      "import { defaultAppConfigs } from '@nocobase/app-server/config';\nexport default defaultAppConfigs({ ['mail']: app });",
    ],
    [
      'two calls',
      "import { defaultAppConfigs } from '@nocobase/app-server/config';\nexport const a = defaultAppConfigs({ app });\nexport const b = defaultAppConfigs({ users });",
    ],
    [
      'a syntax error',
      "import { defaultAppConfigs } from '@nocobase/app-server/config';\nexport default defaultAppConfigs({ app",
    ],
  ])('does not edit a root with %s', (_name, source) => {
    expect(addConfigSection(source, 'mail', './mail.js')).toBeUndefined();
    expect(removeConfigSection(source, './mail.js')).toBeUndefined();
    expect(listConfigSections(source)).toBeUndefined();
  });

  it.each([
    ['wrapped by application code', '\nexport const wrapped = extend(mail);\n'],
    ['exported again', '\nexport { mail };\n'],
    [
      'named by another type',
      '\nexport type Mail = ReturnType<typeof mail>;\n',
    ],
    ['imported a second time', "\nimport { extra } from './mail.js';\n"],
  ])('does not remove a section that is also %s', (_name, extra) => {
    expect(
      removeConfigSection(added(ROOT) + extra, './mail.js'),
    ).toBeUndefined();
  });

  it('ignores the same word as a property name', () => {
    const source = `${added(ROOT)}export const title = names.mail;\nexport const labels = { mail: 'Mail' };\n`;
    expect(removeConfigSection(source, './mail.js')?.changed).toBe(true);
  });
});

const TEMPLATE = `import { defineMailConfig, type MailConfig } from '${MAIL}/server';
import type { AppConfigFactory } from '@nocobase/app-server/config';

// Set values in config.yml.
const mail: AppConfigFactory<MailConfig> = defineMailConfig();

export default mail;
`;

describe('isSameConfigSource', () => {
  it('ignores quotes, semicolons, line breaks and trailing commas', () => {
    const reformatted = TEMPLATE.replace(
      '{ defineMailConfig, type MailConfig }',
      '{\n    defineMailConfig,\n    type MailConfig,\n}',
    )
      .replaceAll("'", '"')
      .replaceAll(';', '')
      .replaceAll('\n', '\r\n');
    expect(isSameConfigSource(reformatted, TEMPLATE)).toBe(true);
  });

  it.each([
    [
      'an argument',
      TEMPLATE.replace('defineMailConfig();', 'defineMailConfig({});'),
    ],
    [
      'another comment',
      TEMPLATE.replace('Set values', 'Ask ops, then set values'),
    ],
    ['an extra comment', `${TEMPLATE}// keep\n`],
    [
      'a removed comment',
      TEMPLATE.replace('// Set values in config.yml.\n', ''),
    ],
    ['another string', TEMPLATE.replace(`${MAIL}/server`, `${MAIL}/config`)],
    ['a syntax error', `${TEMPLATE}(`],
  ])('sees %s', (_name, source) => {
    expect(isSameConfigSource(source, TEMPLATE)).toBe(false);
  });
});

describe('isForwardingConfigFile', () => {
  const bare = TEMPLATE.replace('// Set values in config.yml.\n', '');

  it.each([
    ['a typed constant', bare],
    [
      'an exported factory',
      `import { mailConfig } from '${MAIL}/server';\n\nexport default mailConfig;\n`,
    ],
    [
      'an exported call',
      `import { defineMailConfig as define } from '${MAIL}';\nexport default define();`,
    ],
  ])('accepts %s', (_name, source) => {
    expect(isForwardingConfigFile(source, MAIL)).toBe(true);
  });

  it('accepts a comment only when asked to', () => {
    expect(isForwardingConfigFile(TEMPLATE, MAIL)).toBe(false);
    expect(
      isForwardingConfigFile(TEMPLATE, MAIL, { allowComments: true }),
    ).toBe(true);
  });

  it.each([
    [
      'an argument',
      bare.replace('defineMailConfig()', 'defineMailConfig({ jobs: 1 })'),
    ],
    [
      'a chained call',
      bare.replace('defineMailConfig()', 'defineMailConfig().extend()'),
    ],
    ['other code', `${bare}console.log(1);\n`],
    ['another export', `${bare}export const extra = mail;\n`],
    [
      'a second constant',
      bare.replace('export default', 'const other = mail;\nexport default'),
    ],
    ['a mutable binding', bare.replace('const mail', 'let mail')],
    ['no default export', bare.replace('export default mail;', '')],
    [
      'a value from elsewhere',
      `import { mailConfig } from './own.js';\nexport default mailConfig;`,
    ],
    ['an import with side effects', `import './setup.js';\n${bare}`],
    [
      'a package whose name only starts the same',
      bare.replace(`${MAIL}/server`, `${MAIL}-pro/server`),
    ],
    ['a directive', `'use strict';\n${bare}`],
  ])('refuses %s', (_name, source) => {
    expect(isForwardingConfigFile(source, MAIL)).toBe(false);
  });
});

describe('readPluginAppConfig', () => {
  const read = (appConfig: unknown) =>
    readPluginAppConfig({ nocobase: { appConfig } });

  it('reads a declaration and ignores a plugin without one', () => {
    expect(
      read({ namespace: 'demoMode', configFile: 'server/config/demo-mode.ts' }),
    ).toEqual({
      namespace: 'demoMode',
      configFile: 'server/config/demo-mode.ts',
    });
    expect(readPluginAppConfig({ name: MAIL })).toBeUndefined();
  });

  it.each([
    [
      { namespace: 'demo-mode', configFile: 'server/config/demo.ts' },
      'namespace',
    ],
    ...[
      'server/config/index.ts',
      'server/config/a/b.ts',
      'server/config/../app.ts',
      '../config/mail.ts',
      'client/config/mail.ts',
      undefined,
    ].map(
      (configFile) =>
        [{ namespace: 'mail', configFile }, 'configFile'] as const,
    ),
    [
      { namespace: 'mail', configFile: 'server/config/mail.ts', replaces: 1 },
      'replaces',
    ],
    ['mail', 'namespace'],
  ] as const)('refuses %j', (declaration, field) => {
    expect(() => read(declaration)).toThrow(`nocobase.appConfig.${field}`);
  });
});
