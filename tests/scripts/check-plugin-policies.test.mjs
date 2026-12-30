import assert from 'node:assert/strict';
import test from 'node:test';
import {
  appConfigErrors,
  declaredPluginConfigSections,
  importsSchedulerTokens,
  importsLegacyNotification,
  policyErrors,
  requiredConfigSections,
} from '../../scripts/check-plugin-policies.mjs';

const name = '@nocobase/app-plugin-knowledge';
function check(policy, sections, registered = [], extra = {}) {
  const template = Object.fromEntries(
    sections.map((key) => [key, { [name]: 'workspace:*' }]),
  );
  const registrations = Object.fromEntries(
    ['server', 'client', 'cli'].map((side) => [
      side,
      new Set(registered.includes(side) ? [name] : []),
    ]),
  );
  return policyErrors(
    {
      name,
      exports: { './server': {}, './client': {}, ...extra.exports },
      nocobase: {
        ...extra.nocobase,
        pluginPolicy: policy,
        title: { 'en-US': 'Knowledge', 'zh-CN': '知识库' },
        description: { 'en-US': 'Search documents', 'zh-CN': '搜索文档' },
      },
    },
    template,
    registrations,
  );
}

test('only preinstalled plugins belong exclusively in devDependencies and have no registrations', () => {
  assert.deepEqual(check('preinstall-only', ['devDependencies']), []);
  assert.match(
    check('preinstall-only', ['dependencies'])[0],
    /expected devDependencies in Default, found dependencies/,
  );
  assert.equal(
    check('preinstall-only', ['dependencies', 'devDependencies']).length,
    1,
  );
  assert.match(
    check('preinstall-only', ['devDependencies'], ['client'])[0],
    /unexpected registration/,
  );
});

test('enabled plugins require their exported entry points and a runtime dependency', () => {
  assert.deepEqual(
    check('preinstall-and-enable', ['dependencies'], ['server', 'client']),
    [],
  );
  assert.match(
    check('preinstall-and-enable', ['dependencies'], ['server'])[0],
    /missing registration in Default client/,
  );
  assert.equal(
    check('preinstall-and-enable', [], ['server', 'client']).length,
    1,
  );
});

test('enabled plugins need no registration for a deprecated entry and must not add one', () => {
  const deprecatedCli = {
    exports: { './cli': {} },
    nocobase: { deprecatedEntries: ['cli'] },
  };
  assert.deepEqual(
    check(
      'preinstall-and-enable',
      ['dependencies'],
      ['server', 'client'],
      deprecatedCli,
    ),
    [],
  );
  assert.match(
    check(
      'preinstall-and-enable',
      ['dependencies'],
      ['server', 'client', 'cli'],
      deprecatedCli,
    )[0],
    /unexpected registration in Default cli/,
  );
  assert.match(
    check('preinstall-and-enable', ['dependencies'], ['server', 'client'], {
      exports: { './cli': {} },
    })[0],
    /missing registration in Default cli/,
  );
});

test('excluded and deprecated plugins are absent; missing and unknown policies fail', () => {
  for (const policy of ['do-not-preinstall', 'deprecated']) {
    assert.deepEqual(check(policy, []), []);
    assert.equal(check(policy, ['devDependencies'], ['server']).length, 2);
  }
  for (const policy of [undefined, 'unknown'])
    assert.match(check(policy, [])[0], /nocobase.pluginPolicy/);
});

test('requires nonblank English and Chinese titles and descriptions', () => {
  const errors = policyErrors(
    {
      name,
      nocobase: {
        pluginPolicy: 'do-not-preinstall',
        title: { 'en-US': '   ', 'zh-CN': 42 },
        description: 'Search documents',
      },
    },
    {},
    {},
  );
  assert.deepEqual(errors, [
    'nocobase.title.en-US must be a non-empty string',
    'nocobase.title.zh-CN must be a non-empty string',
    'nocobase.description.en-US must be a non-empty string',
    'nocobase.description.zh-CN must be a non-empty string',
  ]);
});

test('built-in plugins must not import the deprecated scheduler token', () => {
  const target = '@nocobase/app-plugin-scheduler/server/tokens';
  for (const source of [
    `import { schedulerServiceToken } from '${target}'`,
    `export * from '${target}'`,
    `await import('${target}')`,
    `require('${target}')`,
  ])
    assert.equal(importsSchedulerTokens(source), true);
  assert.equal(importsSchedulerTokens(`// import '${target}'`), false);
  assert.equal(
    importsSchedulerTokens(
      "import {jobExecutorServiceToken} from '@nocobase/app-server/jobs'",
    ),
    false,
  );
});

const appConfig = {
  namespace: 'knowledge',
  configFile: 'server/config/knowledge.ts',
};
const thin = `import { defineKnowledgeConfig } from '${name}/config';\n\n// Set values in config.yml.\nexport default defineKnowledgeConfig();\n`;
function checkConfig({ template = thin, ...rest } = {}) {
  const { files = ['dist', 'templates'], ...options } = rest;
  // `declared: undefined` stands for a plugin without a declaration.
  const declared = 'declared' in rest ? rest.declared : appConfig;
  return appConfigErrors(
    { name, files, nocobase: { appConfig: declared } },
    {
      readTemplate: (file) =>
        file === 'templates/server/config/knowledge.ts' ? template : undefined,
      manifestOf: () => ({}),
      templateSections: new Set(['app']),
      ...options,
    },
  );
}

test('a configuration template is published and only forwards the plugin factory', () => {
  assert.deepEqual(checkConfig(), []);
  assert.deepEqual(
    checkConfig({ files: ['templates/server/config/knowledge.ts'] }),
    [],
  );
  assert.match(
    checkConfig({ files: ['dist', 'templates/other'] })[0],
    /files must publish templates\/server\/config\/knowledge\.ts/,
  );
  for (const template of [
    thin.replace('Config();', 'Config({ jobs: 1 });'),
    `${thin}console.log(1);\n`,
    thin.replace(name, './own.js'),
  ])
    assert.match(checkConfig({ template })[0], /must only export/);
  assert.match(
    checkConfig({
      declared: { ...appConfig, configFile: 'server/config/other.ts' },
    })[0],
    /templates\/server\/config\/other\.ts does not exist/,
  );
  assert.match(
    checkConfig({ declared: { ...appConfig, configFile: 'config.ts' } })[0],
    /appConfig\.configFile/,
  );
});

test('a required section that Default does not register has to be declared', () => {
  assert.deepEqual(checkConfig({ required: ['app', 'knowledge'] }), []);
  assert.deepEqual(checkConfig({ declared: undefined, required: ['app'] }), []);
  assert.deepEqual(
    checkConfig({
      declared: undefined,
      required: ['example'],
      declaredConfigSections: ['example'],
    }),
    [],
  );
  assert.match(
    checkConfig({ required: ['search'] })[0],
    /names "search", which Default does not register/,
  );
  assert.deepEqual(
    requiredConfigSections(
      "const a = { requiredConfigSections: ['mail'] }; class P { static readonly requiredConfigSections = ['jobs'] as const; } // requiredConfigSections: ['no']",
    ),
    ['mail', 'jobs'],
  );
  assert.deepEqual(
    declaredPluginConfigSections(
      "export default defineServerPlugin({ packageName: '@example/p', config: { example: defineExampleConfig(), 'extra': { factory: extraConfig, replaces: '@example/other' }, shorthand } }); // defineServerPlugin({ config: { commented: f } })",
    ),
    ['example', 'extra', 'shorthand'],
  );
  assert.deepEqual(
    declaredPluginConfigSections(
      `defineServerPlugin({ packageName: '@example/p', "config": { example: f, ...rest, [computed]: f } as const });`,
    ),
    ['example'],
  );
});

test('a plugin only takes over a section the other plugin declares', () => {
  const declared = { ...appConfig, replaces: '@nocobase/app-plugin-other' };
  assert.match(
    checkConfig({ declared })[0],
    /does not declare the "knowledge"/,
  );
  assert.deepEqual(
    checkConfig({
      declared,
      manifestOf: () => ({ nocobase: { appConfig } }),
    }),
    [],
  );
});
test('blocks new legacy server imports but permits plugin installation and exact compatibility bridges', () => {
  const source =
    "import { notificationServiceToken as service } from '@nocobase/app-plugin-notification/server'";
  assert.equal(
    importsLegacyNotification(
      "declare module '@nocobase/app-plugin-notification' { interface NotificationChannelSchemas {} }",
      'plugins/app-plugin-new/server/index.ts',
    ),
    true,
  );
  assert.equal(
    importsLegacyNotification(source, 'plugins/app-plugin-new/server/index.ts'),
    true,
  );
  for (const channel of ['providers', 'in-app', 'web-push']) {
    const dir = `plugins/app-plugin-notification-${channel}/server`;
    assert.equal(
      importsLegacyNotification(source, `${dir}/compatibility.ts`),
      false,
    );
    assert.equal(
      importsLegacyNotification(source, `${dir}/nested/compatibility.ts`),
      true,
    );
  }
  for (const name of [
    'users',
    'authentication',
    'api-keys',
    'verification',
    'approvals',
  ]) {
    assert.equal(
      importsLegacyNotification(
        source,
        `plugins/app-plugin-${name}/server/compatibility.ts`,
      ),
      true,
    );
  }
  assert.equal(
    importsLegacyNotification(
      source,
      'examples/app-plugin-notification-example/server/index.ts',
    ),
    true,
  );
  assert.equal(
    importsLegacyNotification(
      "export type { NotificationChannelSchemas } from '@nocobase/app-plugin-notification'",
      'plugins/app-plugin-new/server/index.ts',
    ),
    true,
  );
  assert.equal(
    importsLegacyNotification(
      "import notification from '@nocobase/app-plugin-notification/server'",
      'plugins/app-plugin-new/server/index.ts',
    ),
    false,
  );
});
