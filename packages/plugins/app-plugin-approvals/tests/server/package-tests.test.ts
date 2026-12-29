import {
  ApprovalFunctions,
  defineApprovalFunction,
} from '../../server/code/functions.js';
import { ApprovalExtensionRegistry } from '../../server/spi.js';
import { z } from 'zod';
// The package test runner (docs/approval/spec/agent-and-dev.md section 5): JSON cases run on a throwaway engine each,
// and the report says per case what happened. The check reports what is wrong with the test files.
import { expect, test, vi } from 'vitest';

import { checkApprovalPackageFully } from '../../server/code/check.js';
import { runPackageTests } from '../../server/package-tests/runner.js';
import { hasErrors } from '../../shared/definition/problems.js';
import { expensePackage } from '../fixtures/expense-package.js';

vi.setConfig({ testTimeout: 60_000 });

test('a package can supply a plugin result without invoking the live node', async () => {
  const runtime = new ApprovalExtensionRegistry();
  const live = vi.fn(async () => {
    throw new Error('live callback');
  });
  runtime.nodeTypes.set('audit', {
    type: 'audit',
    schema: { type: 'object' },
    outcomes: ['ok'],
    compile: () => null,
    enter: live,
    leave: live,
  });
  runtime.onDocumentEnd.add(live);
  const flow = JSON.parse(expensePackage().files.get('flow.json')!);
  flow.nodes.unshift({
    key: 'audit',
    type: 'audit',
    name: 'Audit',
    config: {},
  });
  const report = await runPackageTests(
    expensePackage({
      'flow.json': flow,
      'tests/plugin.test.json': {
        title: 'Plugin',
        steps: [
          { action: 'submit', valuesFrom: 'small' },
          {
            action: 'resumeNode',
            node: 'audit',
            result: {
              kind: 'complete',
              outcome: 'ok',
              save: { title: 'Checked' },
            },
          },
          { expect: 'document', status: 'running', data: { title: 'Checked' } },
        ],
      },
    }),
    { only: 'plugin', extensions: [{ runtime }] },
  );
  expect(report.problems).toEqual([]);
  expect(report.cases).toMatchObject([{ status: 'passed' }]);
  expect(live).not.toHaveBeenCalled();
});

test('assertions report the first mismatch after a matching expectation', async () => {
  const submit = { action: 'submit', valuesFrom: 'small' };
  const path = { expect: 'path', valuesFrom: 'small', nodes: ['mgr', 'fin'] };
  const precheck = { expect: 'precheck', event: 'start' };
  const writes = { expect: 'writes', collection: 'ledger' };
  const cases = {
    path: {
      steps: [path, { ...path, nodes: ['gm'] }],
      message: 'The path differs.',
      expected: ['gm'],
      actual: ['mgr', 'fin'],
    },
    calls: {
      steps: [
        { expect: 'calls', calls: [] },
        { expect: 'calls', calls: [{ name: 'book.post' }] },
      ],
      message: 'The approval function calls differ.',
      expected: [{ name: 'book.post' }],
      actual: [],
    },
    rows: {
      steps: [
        { ...writes, rows: [] },
        { ...writes, rows: [{ amount: 1 }] },
      ],
      message: 'The final collection rows differ.',
      expected: [{ amount: 1 }],
      actual: [],
    },
    delta: {
      steps: [
        { ...writes, delta: { amount: 0 } },
        { ...writes, delta: { amount: 2 } },
      ],
      message: 'The collection changes differ.',
      expected: { amount: 2 },
      actual: { amount: 0 },
    },
    precheck: {
      steps: [
        { action: 'save', valuesFrom: 'small' },
        { ...precheck, result: { ok: true } },
        { ...precheck, result: { ok: false } },
      ],
      message: 'The precheck result differs.',
      expected: { ok: false },
      actual: { ok: true },
    },
    tasks: {
      steps: [
        submit,
        { expect: 'pendingExactly', tasks: { mgr: ['mike'] } },
        { expect: 'pendingExactly', tasks: {} },
      ],
      message: 'The open tasks differ.',
      expected: {},
      actual: { mgr: ['mike'] },
    },
    document: {
      steps: [
        submit,
        { expect: 'document', status: 'running' },
        { expect: 'document', status: 'draft', title: 'wrong' },
      ],
      message: "The document's status differs.",
      expected: 'draft',
      actual: 'running',
    },
  };
  const files: Record<string, unknown> = {
    'tests/fixtures/records.json': {
      collections: { ledger: { fields: { amount: 'integer' } } },
    },
  };
  for (const [id, { steps }] of Object.entries(cases))
    files[`tests/${id}.test.json`] = { title: id, steps, tags: ['mismatch'] };
  const report = await runPackageTests(expensePackage(files), {
    tag: 'mismatch',
  });
  expect(report.cases).toHaveLength(Object.keys(cases).length);
  for (const [id, { steps, ...failure }] of Object.entries(cases))
    expect(report.cases.find((entry) => entry.id === id)).toMatchObject({
      status: 'failed',
      failedStep: steps.length,
      ...failure,
    });
});

test('test.run: the cases pass; a changed condition fails the case at the step, with the branch condition behind it', async () => {
  const passing = await runPackageTests(expensePackage());
  expect(passing.problems).toEqual([]);
  expect(passing.cases.map(({ id, status }) => ({ id, status }))).toEqual([
    { id: 'approve/amount-at-limit', status: 'passed' },
    { id: 'approve/small', status: 'passed' },
  ]);

  const flow = JSON.parse(expensePackage().files.get('flow.json')!);
  flow.nodes[1].branches[0].when = 'values.amount >= 5000';
  const failing = await runPackageTests(expensePackage({ 'flow.json': flow }), {
    only: 'approve/amount-at-limit',
  });
  expect(failing.summary).toMatchObject({ passed: 0, failed: 1 });
  expect(failing.cases[0]).toMatchObject({
    id: 'approve/amount-at-limit',
    status: 'failed',
    failedStep: 3,
    stepPath: '/steps/2',
    expected: { fin: ['fiona', 'frank'] },
    actual: { gm: ['grace'] },
    conditions: expect.arrayContaining([
      {
        node: 'gm',
        gate: 'amount',
        branch: 'large',
        when: 'values.amount >= 5000',
      },
    ]),
  });
});

test('test.report test.unsupported: each kind of case gets its own status; only passed cases pass', async () => {
  const report = await runPackageTests(
    expensePackage({
      'tests/page.test.json': {
        title: 'The finance page',
        runs: 'browser',
        steps: [{ open: 'fin', as: 'fiona' }],
      },
      'tests/changes.test.json': {
        title: 'A later assertion',
        steps: [
          { action: 'submit', valuesFrom: 'small' },
          { expect: 'changes' },
        ],
      },
      'tests/later.test.json': {
        title: 'Not yet',
        skip: 'Waits for the budget table.',
        steps: [{ action: 'submit', valuesFrom: 'small' }],
      },
      'tests/rules.test.json': {
        title: 'The manager cannot write the finance note',
        steps: [
          { action: 'submit', valuesFrom: 'small' },
          {
            action: 'approve',
            as: 'mike',
            values: { financeNote: 'x' },
            expectError: { reason: 'FIELD_NOT_WRITABLE', field: 'financeNote' },
          },
          {
            expect: 'visible',
            node: 'mgr',
            hidden: ['financeNote'],
            readonly: ['amount'],
          },
          { expect: 'path', as: 'mike', startable: false },
        ],
      },
      'tests/limits.test.ts': 'test("limits", () => {});\n',
    }),
  );
  const status = Object.fromEntries(report.cases.map((c) => [c.id, c.status]));
  expect(status).toEqual({
    'approve/amount-at-limit': 'passed',
    'approve/small': 'passed',
    later: 'skipped',
    page: 'needsBrowser',
    changes: 'unsupported',
    rules: 'passed',
    'tests/limits.test.ts': 'localOnly',
  });
  expect(report.cases.find((c) => c.id === 'changes')?.missing).toEqual([
    'changes',
  ]);
  expect(report.summary).toEqual({
    passed: 3,
    failed: 0,
    error: 0,
    skipped: 1,
    needsBrowser: 1,
    localOnly: 1,
    unsupported: 1,
  });
});

test('test.report: an expected error that does not come, or comes differently, fails the step', async () => {
  const report = await runPackageTests(
    expensePackage({
      'tests/wrong.test.json': {
        title: 'Expects the wrong thing',
        steps: [
          {
            action: 'submit',
            valuesFrom: 'small',
            expectError: { reason: 'FIELD_REQUIRED' },
          },
        ],
      },
      'tests/other.test.json': {
        title: 'Fails differently',
        steps: [
          { action: 'submit', valuesFrom: 'small' },
          {
            action: 'approve',
            as: 'fiona',
            expectError: { reason: 'NOT_ASSIGNEE' },
          },
        ],
      },
    }),
  );
  expect(report.cases.find((c) => c.id === 'wrong')).toMatchObject({
    status: 'failed',
    failedStep: 1,
    actual: 'success',
  });
  expect(report.cases.find((c) => c.id === 'other')).toMatchObject({
    status: 'failed',
    failedStep: 2,
    actual: { reason: 'TASK_NOT_FOUND' },
  });
});

test('test.run: without SQLite the cases that start a document are errors that say so; path cases still run', async () => {
  vi.doMock('@nocobase/db-sqlite', () => {
    throw new Error('Cannot find package');
  });
  try {
    vi.resetModules();
    const { runPackageTests: run } =
      await import('../../server/package-tests/runner.js');
    const report = await run(
      expensePackage({
        'tests/path.test.json': {
          title: 'Above 5000 the general manager approves',
          steps: [
            { expect: 'path', as: 'alice', startable: true },
            {
              expect: 'path',
              values: { title: 'Booth', amount: 8800 },
              nodes: ['mgr', 'gm', 'fin'],
              assignees: { fin: { users: ['fiona', 'frank'], mode: 'all' } },
            },
            { expect: 'visible', node: 'mgr', hidden: ['financeNote'] },
          ],
        },
      }),
    );
    const byId = Object.fromEntries(report.cases.map((c) => [c.id, c]));
    expect(byId['approve/small']).toMatchObject({
      status: 'error',
      missing: ['sqlite'],
      message: expect.stringContaining('@nocobase/db-sqlite'),
    });
    expect(byId['path']).toMatchObject({ status: 'passed' });
  } finally {
    vi.doUnmock('@nocobase/db-sqlite');
    vi.resetModules();
  }
});

test('test.check: unknown actors, nodes and documents are errors at their place; a misspelled file is a warning', async () => {
  const problems = await checkApprovalPackageFully(
    expensePackage({
      'tests/broken.test.json': {
        title: 'Broken',
        steps: [
          { action: 'submit', as: 'nobody', valuesFrom: 'missing' },
          { expect: 'pendingExactly', tasks: { ceo: ['mike'] } },
          { action: 'approve', node: 'mgr', as: 'mike' },
        ],
      },
      'tests/typo.tests.json': '{}\n',
      'tests/bad.test.json': '{ "title": ',
    }),
  );
  const tests = problems
    .filter((problem) => problem.file.startsWith('tests/'))
    .map(({ level, code, file, path }) => ({ level, code, file, path }));
  expect(tests).toEqual(
    expect.arrayContaining([
      {
        level: 'error',
        code: 'TEST_JSON',
        file: 'tests/bad.test.json',
        path: undefined,
      },
      {
        level: 'error',
        code: 'TEST_UNKNOWN_ACTOR',
        file: 'tests/broken.test.json',
        path: '/steps/0/as',
      },
      {
        level: 'error',
        code: 'TEST_UNKNOWN_DOCUMENT',
        file: 'tests/broken.test.json',
        path: '/steps/0/valuesFrom',
      },
      {
        level: 'error',
        code: 'TEST_UNKNOWN_NODE',
        file: 'tests/broken.test.json',
        path: '/steps/1/tasks/ceo',
      },
      {
        level: 'warning',
        code: 'TEST_FILE_IGNORED',
        file: 'tests/typo.tests.json',
        path: undefined,
      },
    ]),
  );
  expect(tests).toHaveLength(5);
  // They are reported, but they stop neither importing nor publishing: tests are not part of the definition.
  expect(hasErrors(problems)).toBe(false);
  // The package's own checks are not affected by its tests.
  expect(
    (await checkApprovalPackageFully(expensePackage())).filter(
      (problem) => problem.level === 'error',
    ),
  ).toEqual([]);
});

test('test.run: { "$file": … } stands for a file the actor uploaded, so attachment fields can be tested', async () => {
  const files = expensePackage().files;
  const model = JSON.parse(files.get('model.json')!);
  model.fields.push({ name: 'invoices', type: 'hasMany', target: 'files' });
  const permissions = JSON.parse(files.get('permissions.json')!);
  permissions.fields.invoices = {
    start: 'req',
    resubmit: 'edit',
    mgr: 'read',
    fin: 'read',
  };
  const report = await runPackageTests(
    expensePackage({
      'model.json': model,
      'permissions.json': permissions,
      'tests/approve/small.test.json': undefined,
      'tests/approve/amount-at-limit.test.json': undefined,
      'tests/invoices.test.json': {
        title: 'Invoices are required, and kept as references',
        steps: [
          {
            action: 'submit',
            valuesFrom: 'small',
            expectError: { reason: 'FIELD_REQUIRED', field: 'invoices' },
          },
          {
            action: 'submit',
            valuesFrom: 'small',
            values: { invoices: [{ $file: 'invoice.pdf' }] },
          },
          {
            expect: 'document',
            data: {
              invoices: [
                {
                  fileId: { $any: true },
                  filename: 'invoice.pdf',
                  mimeType: 'application/pdf',
                },
              ],
            },
          },
        ],
      },
    }),
  );
  expect(report.cases).toEqual([
    expect.objectContaining({ id: 'invoices', status: 'passed' }),
  ]);
});

test("test.run: the approval is imported in the application's default language, and an import error says why", async () => {
  const files = expensePackage().files;
  const chinese = expensePackage({
    'locales/zh-CN.json': { 'approval.name': '报销' },
    'approval.json': { name: 'approval.name', title: '{{title}}' },
  });
  const english = await runPackageTests(chinese, { only: 'approve/small' });
  expect(english.cases[0]).toMatchObject({
    status: 'error',
    message: expect.stringContaining('LOCALE_KEY_MISSING'),
  });
  const zh = await runPackageTests(chinese, {
    only: 'approve/small',
    defaultLocale: 'zh-CN',
  });
  expect(zh.cases[0]?.status).toBe('passed');
  expect(files.size).toBeGreaterThan(0);
});

test('test.run: a throwing function substitute rolls back the document, tasks and hook writes', async () => {
  const functions = new ApprovalFunctions();
  functions.register(
    defineApprovalFunction({
      name: 'book.post',
      title: 'Post a ledger entry',
      readOnly: false,
      args: z.object({ amount: z.number() }),
      result: z.null(),
      run() {
        throw new Error('The real application function must remain isolated.');
      },
    }),
  );
  const report = await runPackageTests(
    expensePackage({
      'hooks/afterStart.ts': `import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';
export default defineHook<Values, 'afterStart'>({
  id: 'event', title: 'Test event', description: 'Check the request', kind: 'custom',
  async run(ctx) {
          await ctx.db.repository('ledger').createOne({ values: { amount: 3 } });
          await ctx.fn('book.post', { amount: 3 });
}
});`,
      'tests/fixtures/records.json': {
        collections: { ledger: { fields: { amount: 'integer' } } },
      },
      'tests/fixtures/functions.json': {
        'book.post': { error: 'Unavailable' },
      },
      'tests/failed-hook.test.json': {
        title: 'An unavailable ledger leaves the approval as a draft',
        steps: [
          { action: 'save', valuesFrom: 'small' },
          { action: 'submit', expectError: { reason: 'HOOK_FAILED' } },
          { expect: 'document', status: 'draft' },
          { expect: 'pendingExactly', tasks: {} },
          { expect: 'writes', collection: 'ledger', rows: [] },
          {
            expect: 'calls',
            calls: [{ name: 'book.post', args: { amount: 3 } }],
          },
        ],
      },
    }),
    { only: 'failed-hook', functions },
  );
  expect(report.cases).toEqual([
    expect.objectContaining({ id: 'failed-hook', status: 'passed' }),
  ]);
});

test('copies, notices and participant detail assertions observe the running document', async () => {
  const flow = JSON.parse(expensePackage().files.get('flow.json')!);
  flow.nodes.unshift({
    key: 'copy',
    type: 'cc',
    name: 'Copy',
    to: [{ type: 'role', params: { roles: ['gm'] } }],
  });
  const cases = [
    [
      { expect: 'copies', actor: 'grace', count: 1, read: false },
      { expect: 'copies', actor: 'grace', count: 1, read: true },
      'The copy records differ.',
    ] as const,
    [
      {
        expect: 'notices',
        items: [{ type: 'todo', to: 'mike', channel: 'in-app' }],
      },
      {
        expect: 'notices',
        items: [{ type: 'todo', to: 'grace', channel: 'in-app' }],
      },
      'The notifications differ.',
    ] as const,
    [
      {
        expect: 'notices',
        items: [{ type: 'cc', to: 'grace', channel: 'web-push' }],
      },
      {
        expect: 'notices',
        exact: true,
        items: [{ type: 'todo', to: 'mike', channel: 'in-app' }],
      },
      'The notifications differ.',
    ] as const,
    [
      {
        expect: 'visible',
        as: 'alice',
        fields: ['amount'],
        hidden: ['financeNote'],
      },
      { expect: 'visible', as: 'alice', fields: ['financeNote'] },
      'financeNote is not visible at alice.',
    ] as const,
  ];
  const permissions = JSON.parse(
    expensePackage().files.get('permissions.json')!,
  );
  permissions.fields.title.copy = 'read';
  const files: Record<string, unknown> = { 'permissions.json': permissions };
  for (const [index, [pass, fail]] of cases.entries()) {
    for (const [outcome, assertion] of [
      ['pass', pass],
      ['fail', fail],
    ]) {
      files[`tests/observe/${index}-${outcome}.test.json`] = {
        title: 'Observe delivery',
        steps: [{ action: 'submit', valuesFrom: 'small' }, assertion],
        tags: ['observe'],
      };
    }
  }
  const results = await runPackageTests(
    expensePackage({ 'flow.json': flow, ...files }),
    { tag: 'observe' },
  );
  expect(results.cases).toHaveLength(cases.length * 2);
  for (const [index, [, , message]] of cases.entries()) {
    expect(
      results.cases.find((entry) => entry.id === `observe/${index}-pass`),
    ).toMatchObject({ status: 'passed' });
    expect(
      results.cases.find((entry) => entry.id === `observe/${index}-fail`),
    ).toMatchObject({ status: 'failed', failedStep: 2, message });
  }
});

test('test.check: a transfer step is an action only once an extension registers it', async () => {
  const { readTestSuite } = await import('../../server/package-tests/cases.js');
  const { files } = expensePackage({
    'tests/transfer.test.json': {
      title: 'Transfer',
      steps: [{ action: 'transfer', node: 'mgr', as: 'mike' }],
    },
  });
  const transferProblems = (actions?: ReadonlySet<string>) =>
    readTestSuite(files, actions).problems.filter(
      ({ path }) => path === '/steps/0/action',
    );
  expect(transferProblems()).toEqual([
    expect.objectContaining({
      code: 'TEST_SHAPE',
      message: '"transfer" is not an action.',
    }),
  ]);
  expect(transferProblems(new Set(['transfer']))).toEqual([]);
});

test('package tests drive a container through its child tasks', async () => {
  const runtime = new ApprovalExtensionRegistry();
  runtime.nodeTypes.set('group', {
    type: 'group',
    schema: { type: 'object' },
    outcomes: ['finished'],
    compile: () => null,
    async enter({ container }) {
      await container!.enterChildren(await container!.matched());
      return { kind: 'wait' };
    },
    container: {
      async onChildSettle() {
        return { kind: 'complete', outcome: 'finished' };
      },
    },
  });
  const flow = JSON.parse(expensePackage().files.get('flow.json')!);
  flow.nodes[0] = {
    type: 'group',
    key: 'group',
    config: { branches: [{ node: flow.nodes[0] }] },
  };
  const pkg = expensePackage({
    'flow.json': flow,
    'tests/group.test.json': {
      title: 'Group',
      steps: [
        { action: 'submit', valuesFrom: 'small' },
        { expect: 'pendingExactly', tasks: { mgr: ['mike'] } },
        { action: 'approve', as: 'mike' },
        { expect: 'pendingExactly', tasks: { fin: ['fiona', 'frank'] } },
      ],
    },
  });
  const missing = await checkApprovalPackageFully(pkg, {});
  expect(missing).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        code: 'FEATURE_UNAVAILABLE',
        path: '/nodes/0/type',
      }),
    ]),
  );
  const report = await runPackageTests(pkg, {
    only: 'group',
    extensions: [{ runtime }],
  });
  expect(report.problems).toEqual([]);
  expect(report.cases).toMatchObject([{ status: 'passed' }]);
});

test('test.check: every malformed step is reported in file order, each at its place', async () => {
  const { readTestSuite } = await import('../../server/package-tests/cases.js');
  const broken = (steps: unknown[], rest: object = {}) => ({
    title: 'Broken',
    steps,
    ...rest,
  });
  const { files } = expensePackage({
    'tests/fixtures/documents.json': ['not named'],
    'tests/fixtures/records.json': { collections: [], unknown: true },
    'tests/a.test.json': { title: 'No steps' },
    'tests/b.test.json': '{',
    'tests/c.test.json': broken(
      [
        'not an object',
        { as: 'ghost' },
        { expect: 'copies', actor: 'ghost', count: -1 },
        { expect: 'copies', actor: 'alice', count: 1, read: 'yes' },
        { expect: 'notices', exact: 1 },
        {
          expect: 'notices',
          items: ['x', { type: 'due', to: 1 }, { type: 'due', to: 'ghost' }],
        },
        { expect: 'visible', as: 'alice', node: 'mgr', fields: ['title'] },
        { expect: 'visible', as: 'alice', hidden: [1] },
        { action: 'return', node: 'gone', target: 'nowhere', userId: 'ghost' },
        {
          action: 'approve',
          nodes: ['mgr', 'lost'],
          userIds: ['alice', 'ghost'],
        },
        { action: 'submit', valuesFrom: 'missing' },
        { action: 'dance' },
        { expect: 'magic' },
        { expect: 'events' },
        { expect: 'page' },
        { clock: '+1d' },
        { open: 'start' },
        { fill: {} },
      ],
      {
        applicant: 'ghost',
        runs: 'browser',
        tags: ['a', 1],
        skip: 'later',
        clock: '2026-01-01',
      },
    ),
    'tests/code.test.ts': '',
    'tests/notes.md': '',
  });
  const suite = readTestSuite(files);
  expect(
    suite.problems.map(({ level, code, file, path }) =>
      [level, code, file.replace('tests/', ''), path].filter(Boolean).join(' '),
    ),
  ).toMatchInlineSnapshot(`
    [
      "error TEST_SHAPE fixtures/documents.json",
      "error TEST_SHAPE fixtures/records.json /collections",
      "error TEST_SHAPE fixtures/records.json /",
      "error TEST_SHAPE a.test.json",
      "error TEST_UNKNOWN_DOCUMENT approve/amount-at-limit.test.json /steps/0/valuesFrom",
      "error TEST_UNKNOWN_DOCUMENT approve/small.test.json /steps/0/valuesFrom",
      "error TEST_JSON b.test.json",
      "error TEST_SHAPE c.test.json /steps",
      "error TEST_UNKNOWN_ACTOR c.test.json /applicant",
      "error TEST_UNKNOWN_ACTOR c.test.json /steps/0/as",
      "error TEST_SHAPE c.test.json /steps/0",
      "error TEST_UNKNOWN_ACTOR c.test.json /steps/1/actor",
      "error TEST_SHAPE c.test.json /steps/1",
      "error TEST_SHAPE c.test.json /steps/2",
      "error TEST_SHAPE c.test.json /steps/3",
      "error TEST_SHAPE c.test.json /steps/3",
      "error TEST_SHAPE c.test.json /steps/4/items/0",
      "error TEST_SHAPE c.test.json /steps/4/items/1",
      "error TEST_UNKNOWN_ACTOR c.test.json /steps/4/items/2/to",
      "error TEST_SHAPE c.test.json /steps/5",
      "error TEST_SHAPE c.test.json /steps/6",
      "error TEST_UNKNOWN_NODE c.test.json /steps/7/node",
      "error TEST_UNKNOWN_NODE c.test.json /steps/7/target",
      "error TEST_UNKNOWN_ACTOR c.test.json /steps/7/userId",
      "error TEST_UNKNOWN_NODE c.test.json /steps/8/nodes/1",
      "error TEST_UNKNOWN_ACTOR c.test.json /steps/8/userIds/1",
      "error TEST_UNKNOWN_DOCUMENT c.test.json /steps/9/valuesFrom",
      "error TEST_SHAPE c.test.json /steps/10/action",
      "error TEST_SHAPE c.test.json /steps/11/expect",
      "warning TEST_FILE_IGNORED notes.md",
    ]
  `);
  expect(suite.codeFiles).toEqual(['tests/code.test.ts']);
  expect(suite.cases.find(({ id }) => id === 'c')).toMatchObject({
    file: 'tests/c.test.json',
    title: 'Broken',
    runs: 'browser',
    tags: ['a'],
    skip: 'later',
    clock: '2026-01-01',
    applicant: 'ghost',
  });
  expect(suite.cases.map(({ id }) => id)).not.toContain('a');
});
