import assert from 'node:assert/strict';
import test from 'node:test';
import {
  importsSchedulerTokens,
  policyErrors,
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
